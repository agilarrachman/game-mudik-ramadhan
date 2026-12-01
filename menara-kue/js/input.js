(function(global) {
  'use strict';

  let lastActionTime = 0;
  const DEBOUNCE_MS = 200;

  function onActionTriggered(source, evt) {
    if (global.GameEngine && global.GameEngine.isInputLocked && global.GameEngine.isInputLocked()) {
      return;
    }

    const now = performance.now();
    if (now - lastActionTime < DEBOUNCE_MS) {
      return;
    }
    lastActionTime = now;

    if (global.GameEngine && global.GameEngine.handleInput) {
      global.GameEngine.handleInput(source, evt ? evt.type : 'manual');
    }
  }

  function initInput(canvas) {
    // Jalur tunggal Pointer Events agar tidak bentrok dengan click sintetis
    window.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary) return;
      if (e.target.closest('.interactive')) return;
      if (e.button !== undefined && e.button !== 0) return;

      onActionTriggered(e.pointerType || 'pointer', e);
    }, { passive: true });

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON') return;
      // Abaikan keydown berulang agar menahan tombol tidak menjatuhkan kue berikutnya
      if (e.repeat) return;

      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        onActionTriggered('keyboard', e);
      }
    });
  }

  global.InputManager = {
    initInput
  };

})(window);
