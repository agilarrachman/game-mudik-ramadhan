import { GAME_CONFIG } from '../config/gameConfig.js';
import { UI_TOKENS } from '../ui/uiTokens.js';

const TRAVEL_DURATION = 2.6;
const REDUCED_TRAVEL_DURATION = 0.5;
const HOLD_DURATION = 1.3;
const FADE_IN_DURATION = 0.25;
const FADE_OUT_DURATION = 0.4;
const CHEVRON_SPACING = 96;
const CHEVRON_FLOW_SPEED = 150;
const TRAIL_STEP = 4;
const TAG_FONT = `800 20px ${UI_TOKENS.fontFamily}`;

const TITLE_FOLLOW = 'Bola keluar dari sini dan mengikuti jalur ini';
const TITLE_WARN = 'Jangan biarkan bola sampai ke gerbang!';

const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
const easeOutBack = (p) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));

export class RouteIntro {
    constructor(container, path) {
        this.path = path;
        this.active = false;
        this.time = 0;
        this.onDone = null;
        this.travelDuration = TRAVEL_DURATION;
        this.totalDuration = TRAVEL_DURATION + HOLD_DURATION;
        this.currentTitle = '';
        this.startPoint = { x: 0, y: 0, tx: 1, ty: 0 };
        this.gatePoint = { x: 0, y: 0, tx: 1, ty: 0 };
        this.scratch = { x: 0, y: 0, tx: 1, ty: 0 };

        this.el = document.createElement('div');
        this.el.className = 'route-intro hidden';
        this.el.setAttribute('role', 'status');
        this.el.innerHTML = `
      <div class="route-intro-title"></div>
      <div class="route-intro-hint">Ketuk layar untuk melewati</div>
    `;
        container.appendChild(this.el);
        this.titleEl = this.el.querySelector('.route-intro-title');
    }

    start(onDone) {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.travelDuration = reduced ? REDUCED_TRAVEL_DURATION : TRAVEL_DURATION;
        this.totalDuration = this.travelDuration + HOLD_DURATION;
        this.path.getPointAtDistance(0, this.startPoint);
        this.path.getPointAtDistance(this.path.getGateVisualDistance(), this.gatePoint);
        this.onDone = onDone || null;
        this.time = 0;
        this.active = true;
        this.currentTitle = '';
        this._setTitle(TITLE_FOLLOW);
        this.el.classList.remove('hidden');
    }

    skip() {
        if (!this.active) return;
        this._finish();
    }

    cancel() {
        this.active = false;
        this.onDone = null;
        this.el.classList.add('hidden');
    }

    _finish() {
        const callback = this.onDone;
        this.cancel();
        if (callback) callback();
    }

    _setTitle(text) {
        if (this.currentTitle === text) return;
        this.currentTitle = text;
        this.titleEl.textContent = text;
    }

    update(dt) {
        if (!this.active) return;
        this.time += dt;
        this._setTitle(this.time < this.travelDuration ? TITLE_FOLLOW : TITLE_WARN);
        if (this.time >= this.totalDuration) this._finish();
    }

    draw(ctx) {
        if (!this.active) return;

        const gateDist = this.path.getGateDistance();
        const progress = clamp01(this.time / this.travelDuration);
        const headDist = easeInOut(progress) * gateDist;
        const alpha = clamp01(
            Math.min(
                this.time / FADE_IN_DURATION,
                (this.totalDuration - this.time) / FADE_OUT_DURATION
            )
        );

        ctx.save();
        ctx.globalAlpha = alpha;
        this._drawTrail(ctx, headDist);
        this._drawChevrons(ctx, headDist);
        this._drawGateRing(ctx);
        if (progress < 1) this._drawScout(ctx, headDist);
        this._drawTag(ctx, 'MASUK', this.startPoint.x + 20, this.startPoint.y + 62, UI_TOKENS.colors.green, 0);
        this._drawTag(
            ctx,
            'GERBANG',
            this.gatePoint.x + 30,
            this.gatePoint.y + 58,
            UI_TOKENS.colors.red,
            this.travelDuration * 0.7
        );
        ctx.restore();
    }

    _drawTrail(ctx, headDist) {
        const path = this.path;
        const endIdx = Math.floor((headDist / path.totalLength) * path.sampleCount);
        if (endIdx < 1) return;

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(path.xs[0], path.ys[0]);
        for (let i = TRAIL_STEP; i <= endIdx; i += TRAIL_STEP) {
            ctx.lineTo(path.xs[i], path.ys[i]);
        }
        ctx.lineTo(path.xs[endIdx], path.ys[endIdx]);

        ctx.strokeStyle = 'rgba(246, 196, 83, 0.3)';
        ctx.lineWidth = 32;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 241, 214, 0.9)';
        ctx.lineWidth = 5;
        ctx.setLineDash([1, 15]);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    _drawChevrons(ctx, headDist) {
        const phase = (this.time * CHEVRON_FLOW_SPEED) % CHEVRON_SPACING;
        const point = this.scratch;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let d = phase; d < headDist; d += CHEVRON_SPACING) {
            this.path.getPointAtDistance(d, point);
            const fade = clamp01((headDist - d) / 160);
            ctx.save();
            ctx.translate(point.x, point.y);
            ctx.rotate(Math.atan2(point.ty, point.tx));
            ctx.globalAlpha *= fade;
            ctx.beginPath();
            ctx.moveTo(-6, -9);
            ctx.lineTo(6, 0);
            ctx.lineTo(-6, 9);
            ctx.strokeStyle = GAME_CONFIG.palette.outline;
            ctx.lineWidth = 7;
            ctx.stroke();
            ctx.strokeStyle = '#FFF1D6';
            ctx.lineWidth = 3.5;
            ctx.stroke();
            ctx.restore();
        }
    }

    _drawScout(ctx, headDist) {
        const point = this.path.getPointAtDistance(headDist, this.scratch);
        const pulse = 1 + 0.12 * Math.sin(this.time * 18);
        const glow = ctx.createRadialGradient(point.x, point.y, 2, point.x, point.y, 42 * pulse);
        glow.addColorStop(0, 'rgba(255, 241, 214, 0.95)');
        glow.addColorStop(0.35, 'rgba(246, 196, 83, 0.55)');
        glow.addColorStop(1, 'rgba(246, 196, 83, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(point.x, point.y, 42 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#F6C453';
        ctx.strokeStyle = GAME_CONFIG.palette.outline;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(point.x, point.y, 12 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFF1D6';
        ctx.beginPath();
        ctx.arc(point.x - 3, point.y - 3, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    _drawGateRing(ctx) {
        const appear = clamp01((this.time - this.travelDuration * 0.7) / 0.4);
        if (appear <= 0) return;
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 7);
        ctx.save();
        ctx.globalAlpha *= appear * (0.45 + pulse * 0.45);
        ctx.strokeStyle = '#D8503F';
        ctx.lineWidth = 4 + pulse * 3;
        ctx.beginPath();
        ctx.arc(this.gatePoint.x, this.gatePoint.y, 46 + pulse * 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    _drawTag(ctx, text, x, y, fill, appearAt) {
        const local = clamp01((this.time - appearAt) / 0.3);
        if (local <= 0) return;

        ctx.save();
        ctx.font = TAG_FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const width = ctx.measureText(text).width + 32;
        const height = 38;
        const radius = height / 2;

        ctx.translate(x, y);
        ctx.scale(easeOutBack(local), easeOutBack(local));
        ctx.globalAlpha *= local;

        // 3D bottom lip
        ctx.fillStyle = fill === UI_TOKENS.colors.green ? UI_TOKENS.colors.greenDark : UI_TOKENS.colors.redDark;
        ctx.beginPath();
        ctx.roundRect(-width / 2, -height / 2 + 4, width, height, radius);
        ctx.fill();

        // Pill body
        ctx.fillStyle = fill;
        ctx.strokeStyle = UI_TOKENS.colors.white;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-width / 2, -height / 2, width, height, radius);
        ctx.fill();
        ctx.stroke();

        // Top gloss highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.beginPath();
        ctx.roundRect(-width / 2 + 8, -height / 2 + 4, width - 16, height * 0.36, radius);
        ctx.fill();

        ctx.fillStyle = UI_TOKENS.colors.white;
        ctx.fillText(text, 0, 1);
        ctx.restore();
    }
}