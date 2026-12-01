// Turbo mode: larger 40ms slices without frame waits while loading screen covers the UI
let _turbo = false;
export function setTurbo(on) { _turbo = !!on; }
export const isTurbo = () => _turbo;

export function paintFrame() {
    return new Promise((resolve) => {
        let done = false;
        const finish = () => { if (!done) { done = true; resolve(); } };
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => setTimeout(finish, 0));
        setTimeout(finish, 120);
    });
}

export function nextSlice() {
    if (_turbo) return new Promise((resolve) => setTimeout(resolve, 0));
    return new Promise((resolve) => {
        let done = false;
        const finish = () => { if (!done) { done = true; resolve(); } };
        if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => setTimeout(finish, 0));
        }
        // Fallback when rAF pauses in background tabs
        setTimeout(finish, 120);
    });
}

export function idleSlice(urgent) {
    if (_turbo || (urgent && urgent())) return new Promise((r) => setTimeout(r, 0));
    return new Promise((resolve) => {
        if (typeof requestIdleCallback === 'function') requestIdleCallback(() => resolve(), { timeout: 400 });
        else setTimeout(resolve, 60);
    });
}

export const delay = (ms) => new Promise((r) => setTimeout(r, ms));

export function runSync(gen) {
    let r;
    do { r = gen.next(); } while (!r.done);
    return r.value;
}

export async function runSliced(gen, budgetMs = 9) {
    let t0 = performance.now();
    for (; ;) {
        const r = gen.next();
        if (r.done) return r.value;
        if (performance.now() - t0 > (_turbo ? 40 : budgetMs)) {
            await nextSlice();
            t0 = performance.now();
        }
    }
}

export function isGenerator(x) {
    return !!x && typeof x.next === 'function' && typeof x[Symbol.iterator] === 'function';
}