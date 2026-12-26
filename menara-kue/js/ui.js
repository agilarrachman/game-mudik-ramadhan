(function(global) {
  'use strict';

  let highscore = 0;
  let isSoundOn = true;
  let isPaused = false;
  let perfectTimeout = null;
  let elapsedSec = 0;
  let timerInterval = null;
  let howtoCloseCb = null;

  const hud = document.getElementById('hud');
  const hudScore = document.getElementById('hud-score');
  const hudHighScore = document.getElementById('hud-highscore');
  const hudTime = document.getElementById('hud-time');
  const hudCombo = document.getElementById('hud-combo');
  const perfectPopup = document.getElementById('perfect-popup');

  const screenMenu = document.getElementById('screen-menu');
  const screenGameOver = document.getElementById('screen-game-over');
  const screenPause = document.getElementById('screen-pause');
  const screenHowto = document.getElementById('screen-howto');
  const screenCatalog = document.getElementById('screen-catalog');
  const screenSettings = document.getElementById('screen-settings');

  const menuHighScore = document.getElementById('menu-highscore');
  const goScore = document.getElementById('go-score');
  const goHighScore = document.getElementById('go-highscore');
  const badgeNewRecord = document.getElementById('badge-new-record');

  const btnPlay = document.getElementById('btn-play');
  const btnHowto = document.getElementById('btn-howto');
  const btnHowtoClose = document.getElementById('btn-howto-close');
  const btnHowtoX = document.getElementById('btn-howto-x');
  const btnCatalog = document.getElementById('btn-catalog');
  const btnCatalogClose = document.getElementById('btn-catalog-close');
  const btnCatalogX = document.getElementById('btn-catalog-x');
  const catalogList = document.getElementById('cookie-catalog-list');
  const btnSettings = document.getElementById('btn-settings');
  const btnSettingsClose = document.getElementById('btn-settings-close');
  const btnSettingsX = document.getElementById('btn-settings-x');
  const toggleSoundSettings = document.getElementById('toggle-sound-settings');
  const toggleSoundPause = document.getElementById('toggle-sound-pause');

  const btnRestart = document.getElementById('btn-restart');
  const btnToMenu = document.getElementById('btn-to-menu');
  const btnToMenuGameOver = document.getElementById('btn-to-menu-gameover');
  const btnGoClose = document.getElementById('btn-go-close');
  const btnResume = document.getElementById('btn-resume');
  const btnPauseClose = document.getElementById('btn-pause-close');
  const btnRestartPause = document.getElementById('btn-restart-pause');
  const btnDrop = document.getElementById('btn-drop');

  const btnSound = document.getElementById('btn-sound');
  const iconSoundOn = document.getElementById('icon-sound-on');
  const iconSoundOff = document.getElementById('icon-sound-off');

  const btnPause = document.getElementById('btn-pause');

  const btnFullscreen = document.getElementById('btn-fullscreen');
  const iconFsEnter = document.getElementById('icon-fs-enter');
  const iconFsExit = document.getElementById('icon-fs-exit');

  function loadHighScore() {
    try {
      const val = localStorage.getItem(CONFIG.STORAGE_KEY);
      highscore = val ? parseInt(val, 10) || 0 : 0;
    } catch (e) {
      highscore = 0;
    }
    if (hudHighScore) hudHighScore.textContent = highscore;
    if (goHighScore) goHighScore.textContent = highscore;
    if (menuHighScore) menuHighScore.textContent = highscore;
  }

  function saveHighScore(newScore) {
    if (newScore > highscore) {
      highscore = newScore;
      try {
        localStorage.setItem(CONFIG.STORAGE_KEY, highscore.toString());
      } catch (e) {
        // Abaikan jika localStorage tidak tersedia
      }
      if (hudHighScore) hudHighScore.textContent = highscore;
      if (goHighScore) goHighScore.textContent = highscore;
      if (menuHighScore) menuHighScore.textContent = highscore;
      return true;
    }
    return false;
  }

  function initUI() {
    loadHighScore();
    setupFullscreen();
    setupSound();
    setupButtons();
  }

  function isFullscreenSupported() {
    return !!(
      document.fullscreenEnabled ||
      document.webkitFullscreenEnabled ||
      document.mozFullScreenEnabled ||
      document.msFullscreenEnabled
    );
  }

  function isFullscreenActive() {
    return !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );
  }

  function toggleFullscreen() {
    if (!isFullscreenSupported()) return;

    if (!isFullscreenActive()) {
      const docEl = document.documentElement;
      const req = docEl.requestFullscreen ||
                  docEl.webkitRequestFullscreen ||
                  docEl.mozRequestFullScreen ||
                  docEl.msRequestFullscreen;
      if (req) {
        req.call(docEl).catch(err => {
          console.warn('Gagal masuk fullscreen:', err);
        });
      }
    } else {
      const exit = document.exitFullscreen ||
                   document.webkitExitFullscreen ||
                   document.mozCancelFullScreen ||
                   document.msExitFullscreen;
      if (exit) {
        exit.call(document).catch(err => {
          console.warn('Gagal keluar fullscreen:', err);
        });
      }
    }
  }

  function updateFullscreenIcons() {
    const active = isFullscreenActive();
    if (iconFsEnter && iconFsExit) {
      if (active) {
        iconFsEnter.classList.add('hidden');
        iconFsExit.classList.remove('hidden');
      } else {
        iconFsEnter.classList.remove('hidden');
        iconFsExit.classList.add('hidden');
      }
    }
  }

  function setupFullscreen() {
    if (!isFullscreenSupported()) {
      if (btnFullscreen) btnFullscreen.classList.add('fullscreen-unsupported');
      return;
    }

    if (btnFullscreen) {
      btnFullscreen.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFullscreen();
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'f' || e.key === 'F') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          toggleFullscreen();
        }
      }
    });

    ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(evt => {
      document.addEventListener(evt, updateFullscreenIcons);
    });
  }

  function applySoundState(enabled) {
    isSoundOn = !!enabled;
    if (window.GameAudio) GameAudio.setEnabled(isSoundOn);
    if (iconSoundOn && iconSoundOff) {
      if (isSoundOn) {
        iconSoundOn.classList.remove('hidden');
        iconSoundOff.classList.add('hidden');
      } else {
        iconSoundOn.classList.add('hidden');
        iconSoundOff.classList.remove('hidden');
      }
    }
    if (btnSound) {
      btnSound.classList.toggle('btn-secondary', isSoundOn);
      btnSound.classList.toggle('btn-muted', !isSoundOn);
      btnSound.setAttribute('aria-pressed', String(!isSoundOn));
    }
    if (toggleSoundSettings) toggleSoundSettings.checked = isSoundOn;
    if (toggleSoundPause) toggleSoundPause.checked = isSoundOn;
  }

  function setupSound() {
    if (btnSound) {
      btnSound.addEventListener('click', (e) => {
        e.stopPropagation();
        applySoundState(!isSoundOn);
      });
    }
    if (toggleSoundSettings) {
      toggleSoundSettings.addEventListener('change', (e) => {
        applySoundState(e.target.checked);
      });
    }
    if (toggleSoundPause) {
      toggleSoundPause.addEventListener('change', (e) => {
        applySoundState(e.target.checked);
      });
    }
  }

  function populateCatalog() {
    if (!catalogList || !window.Cookies3D || !Cookies3D.COOKIE_DEFS) return;
    const keys = Cookies3D.PHASE2_IDS || Object.keys(Cookies3D.COOKIE_DEFS);
    catalogList.innerHTML = keys.map((kId) => {
      const def = Cookies3D.COOKIE_DEFS[kId];
      if (!def) return '';
      const hex = '#' + def.baseColor.toString(16).padStart(6, '0');
      return `<li class="catalog-item"><span class="catalog-swatch" style="background:${hex};"></span><span class="catalog-name">${def.name}</span></li>`;
    }).join('');
  }

  function showHowto(onClose) {
    howtoCloseCb = typeof onClose === 'function' ? onClose : null;
    if (screenHowto) screenHowto.classList.add('visible');
  }

  function hideHowto() {
    if (screenHowto) screenHowto.classList.remove('visible');
    const cb = howtoCloseCb;
    howtoCloseCb = null;
    if (cb) cb();
  }

  function bindModal(triggerBtn, modalEl, closeBtns) {
    if (triggerBtn && modalEl) {
      triggerBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
      triggerBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        modalEl.classList.add('visible');
      });
    }
    closeBtns.forEach((btn) => {
      if (!btn || !modalEl) return;
      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        modalEl.classList.remove('visible');
      });
    });
    if (modalEl) {
      modalEl.addEventListener('click', (e) => {
        if (e.target === modalEl) modalEl.classList.remove('visible');
      });
    }
  }

  function setupButtons() {
    if (btnPlay) {
      btnPlay.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      btnPlay.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (global.GameEngine && global.GameEngine.startGame) {
          global.GameEngine.startGame();
          isPaused = true;
          showHowto(() => {
            isPaused = false;
          });
        }
      });
    }

    if (btnRestart) {
      btnRestart.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      btnRestart.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (global.GameEngine && global.GameEngine.restartGame) {
          global.GameEngine.restartGame();
        }
      });
    }

    const bindToMenuButton = (btn) => {
      if (!btn) return;
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (global.GameEngine && global.GameEngine.toMainMenu) {
          global.GameEngine.toMainMenu();
        }
      });
    };

    bindToMenuButton(btnToMenu);
    bindToMenuButton(btnToMenuGameOver);
    bindToMenuButton(btnGoClose);

    populateCatalog();
    if (btnHowto) {
      btnHowto.addEventListener('pointerdown', (e) => e.stopPropagation());
      btnHowto.addEventListener('click', (e) => {
        e.stopPropagation();
        showHowto(null);
      });
    }
    [btnHowtoClose, btnHowtoX].forEach((btn) => {
      if (!btn) return;
      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        hideHowto();
      });
    });
    if (screenHowto) {
      screenHowto.addEventListener('click', (e) => {
        if (e.target === screenHowto) hideHowto();
      });
    }
    window.addEventListener('keydown', (e) => {
      if (screenHowto && screenHowto.classList.contains('visible')) {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation();
          hideHowto();
        }
      }
    }, true);

    bindModal(btnCatalog, screenCatalog, [btnCatalogClose, btnCatalogX]);
    bindModal(btnSettings, screenSettings, [btnSettingsClose, btnSettingsX]);

    if (btnDrop) {
      btnDrop.addEventListener('pointerdown', (e) => e.stopPropagation());
      btnDrop.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (global.GameEngine && global.GameEngine.handleInput) {
          global.GameEngine.handleInput('button', 'click');
        }
      });
    }

    if (btnPause) {
      btnPause.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      btnPause.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (global.GameEngine && global.GameEngine.togglePause) {
          global.GameEngine.togglePause();
        }
      });
    }

    if (btnRestartPause) {
      btnRestartPause.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      btnRestartPause.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        setPauseVisible(false);
        if (global.GameEngine && global.GameEngine.restartGame) {
          global.GameEngine.restartGame();
        }
      });
    }

    if (btnResume) {
      btnResume.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      btnResume.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (global.GameEngine && global.GameEngine.togglePause) {
          global.GameEngine.togglePause();
        }
      });
    }

    if (btnPauseClose) {
      btnPauseClose.addEventListener('pointerdown', (e) => e.stopPropagation());
      btnPauseClose.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (global.GameEngine && global.GameEngine.togglePause) {
          global.GameEngine.togglePause();
        }
      });
    }
  }

  function formatTime(sec) {
    const total = Math.max(0, Math.floor(sec));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function startHudTimer() {
    stopHudTimer();
    elapsedSec = 0;
    if (hudTime) hudTime.textContent = '00:00';
    let lastTick = performance.now();
    timerInterval = setInterval(() => {
      const now = performance.now();
      if (!isPaused) {
        elapsedSec += (now - lastTick) / 1000;
        if (hudTime) hudTime.textContent = formatTime(elapsedSec);
      }
      lastTick = now;
    }, 250);
  }

  function stopHudTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function showMenu() {
    stopHudTimer();
    isPaused = false;
    if (screenMenu) screenMenu.classList.remove('hidden');
    if (hud) hud.classList.add('hidden');
    if (screenGameOver) screenGameOver.classList.remove('visible');
    if (screenPause) screenPause.classList.remove('visible');
    if (screenHowto) screenHowto.classList.remove('visible');
    if (screenCatalog) screenCatalog.classList.remove('visible');
    if (screenSettings) screenSettings.classList.remove('visible');
    loadHighScore();
  }

  function showGameplay() {
    isPaused = false;
    if (screenMenu) screenMenu.classList.add('hidden');
    if (hud) hud.classList.remove('hidden');
    if (screenGameOver) screenGameOver.classList.remove('visible');
    if (screenPause) screenPause.classList.remove('visible');
    if (screenHowto) screenHowto.classList.remove('visible');
    if (screenCatalog) screenCatalog.classList.remove('visible');
    if (screenSettings) screenSettings.classList.remove('visible');
    updateScore(0, 0);
    startHudTimer();
  }

  function showGameOver(finalScore, isNewRecord, reasonText) {
    stopHudTimer();
    if (screenGameOver) {
      if (goScore) goScore.textContent = finalScore;
      if (goHighScore) goHighScore.textContent = highscore;
      if (badgeNewRecord) {
        if (isNewRecord) badgeNewRecord.classList.remove('hidden');
        else badgeNewRecord.classList.add('hidden');
      }
      let reasonEl = document.getElementById('go-reason');
      if (reasonEl) {
        reasonEl.textContent = reasonText || 'Kue meleset dari tumpukan';
      }
      screenGameOver.classList.add('visible');
    }
  }

  function setPauseVisible(visible) {
    isPaused = visible;
    if (screenPause) {
      if (visible) screenPause.classList.add('visible');
      else screenPause.classList.remove('visible');
    }
  }

  function updateScore(score, combo) {
    if (hudScore) hudScore.textContent = score;
    if (hudCombo) {
      if (combo >= 2) {
        hudCombo.textContent = `Kombo x${combo}`;
        hudCombo.classList.add('visible');
      } else {
        hudCombo.classList.remove('visible');
      }
    }
  }

  function triggerPerfectPopup() {
    if (!perfectPopup) return;
    if (perfectTimeout) clearTimeout(perfectTimeout);
    perfectPopup.classList.add('show');
    perfectTimeout = setTimeout(() => {
      perfectPopup.classList.remove('show');
    }, CONFIG.PERFECT_POPUP_MS);
  }

  global.UIManager = {
    initUI,
    loadHighScore,
    saveHighScore,
    showMenu,
    showGameplay,
    showGameOver,
    setPauseVisible,
    updateScore,
    triggerPerfectPopup,
    isSoundActive: () => isSoundOn,
    getHighScore: () => highscore
  };

})(window);