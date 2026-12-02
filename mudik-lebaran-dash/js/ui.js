(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const el = {
    hud: $('hud'),
    hudSpeed: $('hud-speed'),
    hudDist: $('hud-dist'),
    hudBest: $('hud-best'),
    hudCityTitle: $('hud-city-title'),
    hudCityBarFill: $('hud-city-bar-fill'),
    hudCityNext: $('hud-city-next'),
    btnPause: $('btn-pause'),
    btnSound: $('btn-sound'),
    iconOn: $('icon-sound-on'),
    iconOff: $('icon-sound-off'),
    cityPopup: $('city-popup'),
    cityPopupTitle: $('city-popup-title'),
    cityPopupDesc: $('city-popup-desc'),
    screenStart: $('screen-start'),
    panelHowto: $('panel-howto'),
    btnHowto: $('btn-howto'),
    btnHowtoClose: $('btn-howto-close'),
    startBest: $('start-best'),
    startRoute: $('start-route-text'),
    panelPause: $('panel-pause'),
    panelGO: $('panel-gameover'),
    panelArrival: $('panel-arrival'),
    btnContinue: $('btn-continue'),
    btnArrivalMenu: $('btn-arrival-menu'),
    btnStart: $('btn-start'),
    btnResume: $('btn-resume'),
    btnRestartPause: $('btn-restart-pause'),
    btnMenuPause: $('btn-menu-pause'),
    btnMenuGameOver: $('btn-menu-gameover'),
    btnRestart: $('btn-restart'),
    goDist: $('go-dist'),
    goBest: $('go-best'),
    goNewRec: $('go-new-record'),
  };

  const popupQueue = [];
  let popupActive = false;
  let popupTimer = null;
  let popupExitTimer = null;

  function show(e) { e && e.classList.remove('hidden'); }
  function hide(e) { e && e.classList.add('hidden'); }

  function showMenu() {
    howtoCloseCb = null;
    show(el.screenStart);
    hide(el.panelHowto);
    hide(el.panelPause);
    hide(el.panelGO);
    hide(el.panelArrival);
    hide(el.hud);
    hide(el.btnPause);
  }

  function showArrival() {
    show(el.panelArrival);
  }

  function hideArrival() {
    hide(el.panelArrival);
  }

  function isArrivalOpen() {
    return !!el.panelArrival && !el.panelArrival.classList.contains('hidden');
  }

  function showPause() {
    hide(el.screenStart);
    hide(el.panelHowto);
    show(el.panelPause);
    hide(el.panelGO);
    hide(el.panelArrival);
  }

  function showGameOver(distKm, bestKm, isNewRecord) {
    hide(el.screenStart);
    hide(el.panelHowto);
    hide(el.panelPause);
    show(el.panelGO);
    hide(el.hud);
    hide(el.btnPause);

    el.goDist.textContent = distKm.toFixed(2) + ' km';
    el.goBest.textContent = bestKm.toFixed(2) + ' km';

    if (isNewRecord) {
      show(el.goNewRec);
      el.goBest.classList.add('new-record');
    } else {
      hide(el.goNewRec);
      el.goBest.classList.remove('new-record');
    }

    el.panelGO.querySelector('.modal-box').style.animation = 'none';
    void el.panelGO.querySelector('.modal-box').offsetHeight;
    el.panelGO.querySelector('.modal-box').style.animation = '';
  }

  function showPlaying() {
    hide(el.screenStart);
    hide(el.panelHowto);
    hide(el.panelPause);
    hide(el.panelGO);
    hide(el.panelArrival);
    show(el.hud);
    show(el.btnPause);
  }

  let howtoCloseCb = null;
  function showHowto(onClose) {
    howtoCloseCb = typeof onClose === 'function' ? onClose : null;
    show(el.panelHowto);
  }
  function hideHowto() {
    hide(el.panelHowto);
    const cb = howtoCloseCb;
    howtoCloseCb = null;
    if (cb) cb();
  }
  function isHowtoOpen() {
    return !!el.panelHowto && !el.panelHowto.classList.contains('hidden');
  }

  function setStartBest(bestKm) {
    if (el.startBest) el.startBest.textContent = bestKm.toFixed(2) + ' km';
  }

  function setStartRoute() {
    if (!el.startRoute) return;
    const cps = CONFIG.CHECKPOINTS;
    const last = cps[cps.length - 1];
    el.startRoute.textContent =
      cps[0].nama + ' ke ' + last.nama + ' \u00b7 ' + last.km + ' km \u00b7 ' + cps.length + ' kota';
  }

  function updateHUD(speedKmh, distKm, bestKm) {
    _setHudValue(el.hudSpeed, Math.round(speedKmh), ' km/j');
    _setHudValue(el.hudDist, distKm.toFixed(2), ' km');
    _setHudValue(el.hudBest, bestKm.toFixed(2), ' km');
  }

  function _setHudValue(block, val, unit) {
    const valEl = block.querySelector('.hud-value');
    const unitEl = block.querySelector('.hud-unit');
    if (!valEl) return;
    valEl.firstChild.nodeValue = String(val);
    if (unitEl) unitEl.textContent = unit;
  }

  function updateCityChip(kotaState) {
    if (!kotaState) return;
    if (el.hudCityTitle) {
      el.hudCityTitle.textContent = kotaState.nama;
    }
    if (el.hudCityBarFill) {
      el.hudCityBarFill.style.transform = 'scaleX(' + kotaState.progres.toFixed(4) + ')';
    }
    if (el.hudCityNext) {
      if (kotaState.isLast) {
        el.hudCityNext.textContent = CONFIG.ARRIVAL.HUD_TEXT;
      } else {
        el.hudCityNext.textContent = kotaState.sisaKm.toFixed(1) + ' km lagi ke ' + kotaState.namaBerikutnya;
      }
    }
  }

  function showCityPopup(nama, desc) {
    popupQueue.push({ nama, desc });
    if (!popupActive) _processPopupQueue();
  }

  function _processPopupQueue() {
    if (popupQueue.length === 0) {
      popupActive = false;
      return;
    }
    popupActive = true;
    const item = popupQueue.shift();
    _displayPopup(item.nama, item.desc);
  }

  function _displayPopup(nama, desc) {
    const popup = el.cityPopup;
    if (!popup) return;

    if (el.cityPopupTitle) el.cityPopupTitle.textContent = nama;
    if (el.cityPopupDesc) el.cityPopupDesc.textContent = desc || '';

    popup.classList.remove('city-popup-hidden', 'city-popup-enter', 'city-popup-exit');

    void popup.offsetHeight;
    popup.classList.add('city-popup-enter');

    if (popupTimer) clearTimeout(popupTimer);
    if (popupExitTimer) clearTimeout(popupExitTimer);

    popupTimer = setTimeout(() => {
      popup.classList.remove('city-popup-enter');
      popup.classList.add('city-popup-exit');
      popupExitTimer = setTimeout(() => {
        popup.classList.add('city-popup-hidden');
        popup.classList.remove('city-popup-exit');
        _processPopupQueue();
      }, 400);
    }, 2500);
  }

  function resetPopupQueue() {
    if (popupTimer) clearTimeout(popupTimer);
    if (popupExitTimer) clearTimeout(popupExitTimer);
    popupTimer = null;
    popupExitTimer = null;
    popupQueue.length = 0;
    popupActive = false;
    if (el.cityPopup) {
      el.cityPopup.classList.add('city-popup-hidden');
      el.cityPopup.classList.remove('city-popup-enter', 'city-popup-exit');
    }
  }

  function setSoundIcon(isOn) {
    if (isOn) { show(el.iconOn); hide(el.iconOff); }
    else { hide(el.iconOn); show(el.iconOff); }
  }

  function init(callbacks) {
    el.btnContinue.addEventListener('click', () => callbacks.onContinue && callbacks.onContinue());
    el.btnStart.addEventListener('click', () => callbacks.onStart && callbacks.onStart());
    el.btnResume.addEventListener('click', () => callbacks.onResume && callbacks.onResume());
    el.btnRestart.addEventListener('click', () => callbacks.onRestart && callbacks.onRestart());
    el.btnRestartPause.addEventListener('click', () => callbacks.onRestart && callbacks.onRestart());
    el.btnArrivalMenu.addEventListener('click', () => callbacks.onArrivalMenu && callbacks.onArrivalMenu());
    el.btnMenuPause.addEventListener('click', () => callbacks.onMenu && callbacks.onMenu());
    el.btnMenuGameOver.addEventListener('click', () => callbacks.onMenu && callbacks.onMenu());
    el.btnPause.addEventListener('click', () => callbacks.onPause && callbacks.onPause());

    el.btnHowto.addEventListener('click', () => showHowto());
    el.btnHowtoClose.addEventListener('click', hideHowto);
    el.panelHowto.addEventListener('click', e => {

      if (e.target === el.panelHowto) hideHowto();
    });

    setStartRoute();

    el.btnSound.addEventListener('click', () => {
      if (callbacks.onSound) callbacks.onSound();
    });
  }

  window.UI = {
    init,
    showMenu,
    showHowto,
    hideHowto,
    isHowtoOpen,
    setStartBest,
    showPause,
    showGameOver,
    showPlaying,
    showArrival,
    hideArrival,
    isArrivalOpen,
    updateHUD,
    updateCityChip,
    showCityPopup,
    resetPopupQueue,
    setSoundIcon,

    showCheckpoint: (nama) => showCityPopup(nama, ''),
  };

})();