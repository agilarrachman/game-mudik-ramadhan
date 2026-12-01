import { INGREDIENT_MAP } from './data.js';

const TICK_FRAMES = 6;
const SNAP_PX = 6;
const QUIET_RESUME_MS = 500;
const MIN_CYCLE_MS = 1800;
const MAX_CYCLE_MS = 2800;
const CONTAINER_RING_PX = 72;
const PLATE_RING_PX = 96;
const CUSTOMER_RING_W = 104;
const CUSTOMER_RING_H = 124;
const CUSTOMER_CHEST_HEIGHT = 0.9;
const RECT_RING_PADDING = 10;

const HAND_SVG = `
  <svg class="gg-hand" viewBox="0 0 24 24" aria-hidden="true">
    <path class="gg-hand-fill" d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15V4a2 2 0 0 1 4 0v5.5"/>
    <path class="gg-hand-line" d="M22 14a8 8 0 0 1-8 8"/>
    <path class="gg-hand-line" d="M18 11v-1a2 2 0 0 0-2-2 2 2 0 0 0-2 2"/>
    <path class="gg-hand-line" d="M14 10V9a2 2 0 0 0-2-2 2 2 0 0 0-2 2v1"/>
    <path class="gg-hand-line" d="M10 9.5V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v10"/>
  </svg>`;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class GestureGuide {
    constructor(game, scene, canvas) {
        this.game = game;
        this.scene = scene;
        this.canvas = canvas;
        this.frame = 0;
        this.signature = '';
        this.animation = null;
        this.focusEl = null;
        this.quietTimer = null;

        this._build();

        this._onPointerDown = () => this._setQuiet(true);
        this._onPointerUp = () => this._releaseQuiet();
        canvas.addEventListener('pointerdown', this._onPointerDown);
        canvas.addEventListener('pointerup', this._onPointerUp);
        canvas.addEventListener('pointercancel', this._onPointerUp);
    }

    update() {
        if (++this.frame % TICK_FRAMES !== 0) return;

        const step = this._resolveStep();
        const geometry = step && this._resolveGeometry(step);
        if (!geometry) {
            this._hide();
            return;
        }

        const signature = this._signatureOf(step, geometry);
        if (signature === this.signature) return;
        this.signature = signature;
        this._render(step, geometry);
    }

    destroy() {
        this.canvas.removeEventListener('pointerdown', this._onPointerDown);
        this.canvas.removeEventListener('pointerup', this._onPointerUp);
        this.canvas.removeEventListener('pointercancel', this._onPointerUp);
        clearTimeout(this.quietTimer);
        this.animation?.cancel();
        this._setFocus(null);
        this.root.remove();
    }

    _build() {
        const root = document.createElement('div');
        root.className = 'gg-root gg-hidden';
        root.innerHTML = `
      <svg class="gg-trail" aria-hidden="true"><path d=""/></svg>
      <div class="gg-ring gg-ring-start"></div>
      <div class="gg-ring gg-ring-end"></div>
      <div class="gg-pointer"><span class="gg-dot"></span>${HAND_SVG}</div>
      <div class="gg-caption" role="status">
        <span class="gg-step"></span>
        <span class="gg-text"></span>
      </div>`;
        document.getElementById('screen-game').appendChild(root);

        this.root = root;
        this.trail = root.querySelector('.gg-trail path');
        this.ringStart = root.querySelector('.gg-ring-start');
        this.ringEnd = root.querySelector('.gg-ring-end');
        this.pointer = root.querySelector('.gg-pointer');
        this.caption = root.querySelector('.gg-caption');
        this.stepBadge = root.querySelector('.gg-step');
        this.captionText = root.querySelector('.gg-text');
    }

    _resolveStep() {
        const game = this.game;
        if (!game.isGuided() || game.paused || game.finished) return null;

        const customer = game.customers.find(c => c.guided && (c.state === 'WAITING' || c.state === 'IMPATIENT'));
        if (!customer) return null;

        const plateKey = game.activePlate;
        const plate = game.plates[plateKey];
        const total = customer.order.length + 1;

        const wrongItem = plate.find(id => !customer.order.includes(id));
        if (wrongItem) {
            return { kind: 'discard', plateKey, customerId: customer.id, text: 'Bahan keliru, seret piring ke tong sampah' };
        }

        const missingItem = customer.order.find(id => !plate.includes(id));
        if (missingItem) {
            return {
                kind: 'add',
                plateKey,
                customerId: customer.id,
                ingredientId: missingItem,
                index: plate.length + 1,
                total,
                text: `Seret ${INGREDIENT_MAP[missingItem].name} ke piring`,
            };
        }

        return { kind: 'serve', plateKey, customerId: customer.id, index: total, total, text: 'Seret piring ke pelanggan' };
    }

    _resolveGeometry(step) {
        const plate = this._plateTarget(step.plateKey);
        if (!plate) return null;

        if (step.kind === 'add') {
            const source = this._containerTarget(step.ingredientId);
            return source ? { start: source, end: plate } : null;
        }

        if (step.kind === 'discard') {
            const trash = this._rectTarget(document.getElementById('trash-zone'));
            return trash ? { start: plate, end: trash } : null;
        }

        const customer = this._customerTarget(step.customerId);
        return customer ? { start: plate, end: customer } : null;
    }

    _customerTarget(customerId) {
        const entry = this.scene.customers3D.get(customerId);
        if (!entry) return null;
        const { position } = entry.group;
        const world = position.clone().setY(position.y + CUSTOMER_CHEST_HEIGHT);
        return this._fromCanvas(this.scene._projectToScreen(world), CUSTOMER_RING_W, CUSTOMER_RING_H, 32);
    }

    _containerTarget(ingredientId) {
        const entry = this.scene.containers.get(ingredientId);
        if (!entry?.unlocked) return null;
        const world = entry.basePos.clone().setY(entry.basePos.y + 0.24);
        return this._fromCanvas(this.scene._projectToScreen(world), CONTAINER_RING_PX, CONTAINER_RING_PX, CONTAINER_RING_PX / 2);
    }

    _plateTarget(plateKey) {
        const point = this.scene.getPlateScreenPos(plateKey);
        return point ? this._fromCanvas(point, PLATE_RING_PX, PLATE_RING_PX, PLATE_RING_PX / 2) : null;
    }

    _rectTarget(el) {
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return null;
        const origin = this.root.getBoundingClientRect();
        return {
            x: rect.left + rect.width / 2 - origin.left,
            y: rect.top + rect.height / 2 - origin.top,
            w: rect.width + RECT_RING_PADDING,
            h: rect.height + RECT_RING_PADDING,
            radius: 16,
        };
    }

    _fromCanvas(point, w, h, radius) {
        const canvasRect = this.canvas.getBoundingClientRect();
        const origin = this.root.getBoundingClientRect();
        return {
            x: point.x + canvasRect.left - origin.left,
            y: point.y + canvasRect.top - origin.top,
            w,
            h,
            radius,
        };
    }

    _bubbleOf(customerId) {
        return document.querySelector(`.order-bubble[data-customer-id="${customerId}"]`);
    }

    _signatureOf(step, { start, end }) {
        const quantized = [start.x, start.y, end.x, end.y].map(v => Math.round(v / SNAP_PX));
        return [step.kind, step.ingredientId, step.customerId, step.index, ...quantized].join('|');
    }

    _render(step, { start, end }) {
        this.root.classList.remove('gg-hidden');
        this.root.dataset.kind = step.kind;

        this._placeRing(this.ringStart, start);
        this._placeRing(this.ringEnd, end);
        this.trail.setAttribute('d', `M ${start.x} ${start.y} L ${end.x} ${end.y}`);

        this._renderCaption(step, start);
        this._animatePointer(start, end);
        this._setFocus(this._focusTarget(step));
    }

    _placeRing(ring, target) {
        ring.style.left = `${target.x - target.w / 2}px`;
        ring.style.top = `${target.y - target.h / 2}px`;
        ring.style.width = `${target.w}px`;
        ring.style.height = `${target.h}px`;
        ring.style.borderRadius = `${target.radius}px`;
    }

    _renderCaption(step, start) {
        const hasStep = step.index !== undefined;
        this.stepBadge.hidden = !hasStep;
        this.stepBadge.textContent = hasStep ? `${step.index}/${step.total}` : '';
        this.captionText.textContent = step.text;

        const width = this.caption.offsetWidth;
        const height = this.caption.offsetHeight;
        const maxLeft = this.root.clientWidth - width - 8;
        const left = clamp(start.x - width / 2, 8, Math.max(8, maxLeft));
        const above = start.y - start.h / 2 - height - 12;
        const top = above >= 8 ? above : start.y + start.h / 2 + 12;

        this.caption.style.left = `${left}px`;
        this.caption.style.top = `${top}px`;
    }

    _animatePointer(start, end) {
        this.animation?.cancel();

        const distance = Math.hypot(end.x - start.x, end.y - start.y);
        const duration = clamp(1500 + distance * 2, MIN_CYCLE_MS, MAX_CYCLE_MS);
        const at = (p, scale) => `translate(${p.x}px, ${p.y}px) scale(${scale})`;

        this.animation = this.pointer.animate([
            { transform: at(start, 1.2), opacity: 0, offset: 0 },
            { transform: at(start, 1.2), opacity: 1, offset: 0.14 },
            { transform: at(start, 0.9), opacity: 1, offset: 0.26, easing: 'ease-in-out' },
            { transform: at(end, 0.9), opacity: 1, offset: 0.78 },
            { transform: at(end, 1.2), opacity: 1, offset: 0.88 },
            { transform: at(end, 1.2), opacity: 0, offset: 1 },
        ], { duration, iterations: Infinity });
    }

    _focusTarget(step) {
        const bubble = this._bubbleOf(step.customerId);
        if (!bubble) return null;
        if (step.kind !== 'add') return null;
        return bubble.querySelector(`.bubble-food[data-ingredient="${step.ingredientId}"]`);
    }

    _setFocus(el) {
        if (this.focusEl === el) return;
        this.focusEl?.classList.remove('gg-focus');
        this.focusEl = el;
        this.focusEl?.classList.add('gg-focus');
    }

    _hide() {
        if (this.root.classList.contains('gg-hidden')) return;
        this.root.classList.add('gg-hidden');
        this.animation?.cancel();
        this.animation = null;
        this.signature = '';
        this._setFocus(null);
    }

    _setQuiet(active) {
        clearTimeout(this.quietTimer);
        this.root.classList.toggle('gg-quiet', active);
    }

    _releaseQuiet() {
        clearTimeout(this.quietTimer);
        this.quietTimer = setTimeout(() => {
            this.root.classList.remove('gg-quiet');
            if (this.animation) this.animation.currentTime = 0;
        }, QUIET_RESUME_MS);
    }
}