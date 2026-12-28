import { GAME_CONFIG } from '../config/gameConfig.js';
import { setBallScale } from '../config/ballConfig.js';
import { BOARD_PATH_CONFIG } from '../config/pathConfig.js';
import { SpriteCache } from './SpriteCache.js';
import { GameLoop } from './GameLoop.js';
import { SceneManager, SCENES } from './SceneManager.js';
import { InputManager } from './InputManager.js';

import { Path } from '../environment/Path.js';
import { Gate } from '../environment/Gate.js';
import { Background } from '../environment/Background.js';

import { BallChain } from '../gameplay/BallChain.js';
import { BallSpawner } from '../gameplay/BallSpawner.js';
import { BallMatcher } from '../gameplay/BallMatcher.js';
import { Cannon } from '../gameplay/Cannon.js';
import { ProjectilePool } from '../gameplay/Projectile.js';
import { SpecialBallExecutor } from '../gameplay/SpecialBall.js';

import { StorageManager } from '../systems/StorageManager.js';
import { DifficultyManager } from '../systems/DifficultyManager.js';
import { ScoreManager } from '../systems/ScoreManager.js';
import { PowerUpManager } from '../systems/PowerUpManager.js';
import { EndlessManager } from '../systems/EndlessManager.js';
import { EffectsManager } from '../systems/EffectsManager.js';
import { AudioManager } from '../systems/AudioManager.js';
import { RouteIntro } from '../systems/RouteIntro.js';

import { MainMenu } from '../ui/MainMenu.js';
import { GameplayHUD } from '../ui/GameplayHUD.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { GameOverScreen } from '../ui/GameOverScreen.js';
import { SettingsMenu } from '../ui/SettingsMenu.js';
import { HowToPlay } from '../ui/HowToPlay.js';
import { CatalogScreen } from '../ui/CatalogScreen.js';
import { Tutorial } from '../ui/Tutorial.js';

export class Game {
  constructor() {
    this.bgCanvas = document.getElementById('bg-canvas');
    this.gameCanvas = document.getElementById('game-canvas');
    this.ctx = this.gameCanvas.getContext('2d');
    this.uiLayer = document.getElementById('ui-layer');

    this.storage = new StorageManager();
    this.audio = new AudioManager(this.storage);
    this.spriteCache = new SpriteCache();
    this.sceneManager = new SceneManager();
    this.input = new InputManager(this.gameCanvas);

    this.boardWidth = GAME_CONFIG.boardWidth;
    this.boardHeight = GAME_CONFIG.boardHeight;

    this.path = new Path();
    this.gate = new Gate(this.path, this.spriteCache);
    this.background = new Background(this.bgCanvas, this.path);

    this.matcher = new BallMatcher(this.path);
    this.chain = new BallChain(this.path, this.matcher);
    this.spawner = new BallSpawner();
    const debugMode =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('debug') === 'powerups';
    this.spawner.setDebugPowerups(debugMode);

    this.cannon = new Cannon(this.spriteCache);
    this.cannon.setPosition(BOARD_PATH_CONFIG.cannon.x, BOARD_PATH_CONFIG.cannon.y);
    this.projectiles = new ProjectilePool();

    this.difficulty = new DifficultyManager();
    this.score = new ScoreManager(this.storage);
    this.powerUps = new PowerUpManager();
    this.endless = new EndlessManager(this.path, this.difficulty, this.spawner, this.chain);
    this.effects = new EffectsManager(this.spriteCache);
    this.routeIntro = new RouteIntro(this.uiLayer, this.path);

    this.cannon.aimGuideEnabled = this.storage.getAimGuide();
    this.vibrationEnabled = this.storage.getVibration();
    this.catalogReturnScene = SCENES.MENU;
    this.backdropMode = null;

    this.dpr = 1;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    this.loop = new GameLoop(
      (dt) => this.update(dt),
      () => this.render()
    );

    this._initUI();
    this._bindCallbacks();
  }

  _openCatalog(fromScene) {
    this.catalogReturnScene = fromScene;
    this.sceneManager.setScene(SCENES.CATALOG);
  }

  _resolveBackdropMode(scene) {
    const isMenuCatalog = scene === SCENES.CATALOG && this.catalogReturnScene === SCENES.MENU;
    const isMenuFlow =
      scene === SCENES.MENU ||
      scene === SCENES.SETTINGS ||
      scene === SCENES.HOW_TO_PLAY ||
      isMenuCatalog;
    return isMenuFlow ? 'menu' : 'board';
  }

  _renderBackdrop(force = false) {
    const mode = this._resolveBackdropMode(this.sceneManager.current);
    if (!force && mode === this.backdropMode) return;
    this.backdropMode = mode;
    if (mode === 'menu') {
      this.background.renderMenu(this.dpr);
    } else {
      this.background.renderStatic(this.dpr, this.scale, this.offsetX, this.offsetY);
    }
  }

  _performSwap() {
    if (this.sceneManager.current !== SCENES.PLAYING) return;
    if (this.endless.isGameOverAnimating || this.routeIntro.active) return;
    if (this.tutorial.active && this.tutorial.step !== 'swap') return;
    this.cannon.swap();
    if (this.tutorial.active) this.tutorial.handleSwap();
    this.hud.triggerSwapFeedback();
    this.audio.playClick();
  }

  _requestNewGame() {
    this.audio.unlock();
    this.audio.playClick();
    this.howToPlay.show('start');
  }

  _initUI() {
    this.mainMenu = new MainMenu(this.uiLayer, {
      onPlay: () => this._requestNewGame(),
      onHowToPlay: () => {
        this.audio.unlock();
        this.audio.playClick();
        this.howToPlay.show('info');
      },
      onCatalog: () => {
        this.audio.unlock();
        this.audio.playClick();
        this._openCatalog(SCENES.MENU);
      },
      onSettings: () => {
        this.audio.unlock();
        this.audio.playClick();
        this.sceneManager.setScene(SCENES.SETTINGS);
      },
    });

    this.hud = new GameplayHUD(this.uiLayer, {
      onPause: () => {
        this.audio.playClick();
        if (this.sceneManager.current === SCENES.PLAYING && !this.endless.isGameOverAnimating) {
          this.sceneManager.setScene(SCENES.PAUSED);
        }
      },
      onSwap: () => this._performSwap(),
      onCatalog: () => {
        if (this.sceneManager.current !== SCENES.PLAYING || this.endless.isGameOverAnimating) return;
        this.audio.playClick();
        this._openCatalog(SCENES.PAUSED);
      },
      onToggleSound: () => {
        const isCurrentlyOn = this.audio.musicVolume > 0 || this.audio.sfxVolume > 0;
        if (isCurrentlyOn) {
          this._savedMusicVol = this.audio.musicVolume || 0.45;
          this._savedSfxVol = this.audio.sfxVolume || 0.7;
          this.audio.setMusicVolume(0);
          this.audio.setSfxVolume(0);
          this.hud.setSoundEnabled(false);
        } else {
          this.audio.setMusicVolume(this._savedMusicVol ?? 0.45);
          this.audio.setSfxVolume(this._savedSfxVol ?? 0.7);
          this.hud.setSoundEnabled(true);
          this.audio.playClick();
        }
      },
    });
    this.hud.setSoundEnabled(this.audio.musicVolume > 0 || this.audio.sfxVolume > 0);

    this.pauseMenu = new PauseMenu(this.uiLayer, {
      onResume: () => {
        this.audio.playClick();
        this.loop.resetTimestamp();
        this.sceneManager.setScene(SCENES.PLAYING);
      },
      onCatalog: () => {
        this.audio.playClick();
        this._openCatalog(SCENES.PAUSED);
      },
      onRetry: () => this._requestNewGame(),
      onHome: () => {
        this.audio.playClick();
        this.returnToMenu();
      },
      onMusicChange: (v) => {
        this.audio.setMusicVolume(v);
        this.hud.setSoundEnabled(this.audio.musicVolume > 0 || this.audio.sfxVolume > 0);
      },
      onSfxChange: (v) => {
        this.audio.setSfxVolume(v);
        this.hud.setSoundEnabled(this.audio.musicVolume > 0 || this.audio.sfxVolume > 0);
      },
    });

    this.gameOverScreen = new GameOverScreen(this.uiLayer, {
      onRetry: () => this._requestNewGame(),
      onHome: () => {
        this.audio.playClick();
        this.returnToMenu();
      },
    });

    this.settingsMenu = new SettingsMenu(this.uiLayer, {
      onBack: () => {
        this.audio.playClick();
        this.sceneManager.setScene(SCENES.MENU);
      },
      onMusicChange: (v) => {
        this.audio.setMusicVolume(v);
        this.hud.setSoundEnabled(this.audio.musicVolume > 0 || this.audio.sfxVolume > 0);
      },
      onSfxChange: (v) => {
        this.audio.setSfxVolume(v);
        this.hud.setSoundEnabled(this.audio.musicVolume > 0 || this.audio.sfxVolume > 0);
      },
      onAimGuideChange: (enabled) => {
        this.cannon.aimGuideEnabled = enabled;
        this.storage.setAimGuide(enabled);
      },
      onVibrationChange: (enabled) => {
        this.vibrationEnabled = enabled;
        this.storage.setVibration(enabled);
      },
    });

    this.howToPlay = new HowToPlay(this.uiLayer, {
      onCloseInfo: () => {
        this.audio.playClick();
      },
      onConfirmStart: () => {
        this.audio.unlock();
        this.audio.playClick();
        this.loop.resetTimestamp();
        this.startNewGame();
      },
      onCatalog: () => {
        this.audio.playClick();
        this._openCatalog(SCENES.MENU);
      },
    });

    this.tutorial = new Tutorial(this, { onFinish: () => this._finishTutorial() });

    this.catalogScreen = new CatalogScreen(this.uiLayer, {
      onBack: () => {
        this.audio.playClick();
        this.sceneManager.setScene(this.catalogReturnScene);
      },
    });

    this.sceneManager.onChange((scene) => this._syncUI(scene));
  }

  _bindCallbacks() {
    const unlockOnGesture = () => {
      this.audio.unlock();
      if (this.audio.ctx?.state === 'running') {
        window.removeEventListener('pointerdown', unlockOnGesture, true);
        window.removeEventListener('keydown', unlockOnGesture, true);
      }
    };
    window.addEventListener('pointerdown', unlockOnGesture, true);
    window.addEventListener('keydown', unlockOnGesture, true);

    this.input.onFirstInteraction = () => {
      this.audio.unlock();
      this.audio.startMusic();
    };

    this.input.onShoot = (x, y) => {
      if (this.howToPlay.isOpen()) return;
      if (this.sceneManager.current !== SCENES.PLAYING) return;
      if (this.routeIntro.active) {
        this.routeIntro.skip();
        return;
      }
      if (this.endless.isGameOverAnimating) return;
      if (this.tutorial.active && !this.tutorial.canShoot()) return;
      this.cannon.aimAt(x, y);
      const isDouble = this.powerUps.hasDoubleShot();
      if (this.cannon.shoot(this.projectiles, this.chain, this.effects, isDouble)) {
        if (isDouble) this.powerUps.consumeDoubleShot();
        this.audio.playShoot();
        if (this.tutorial.active) this.tutorial.handleShot();
      }
    };

    this.input.onSwap = () => {
      if (this.howToPlay.isOpen()) return;
      this._performSwap();
    };

    this.input.onPauseToggle = () => {
      if (this.howToPlay.isOpen()) return;
      if (this.sceneManager.current === SCENES.PLAYING && !this.endless.isGameOverAnimating) {
        this.sceneManager.setScene(SCENES.PAUSED);
      } else if (this.sceneManager.current === SCENES.PAUSED) {
        this.loop.resetTimestamp();
        this.sceneManager.setScene(SCENES.PLAYING);
      }
    };

    this.spawner.onSpecialSpawned = (specialType) => {
      const isNew = this.storage.markSpecialSeen(specialType);
      if (isNew) {
        this.hud.setCatalogBadge(true);
        this.hud.showToast('Bola baru! Lihat di Katalog Bola');
      }
    };

    this.chain.onMatch = (matchedBalls, isChainReaction) => {
      if (this.tutorial.active) {
        const center = matchedBalls[Math.floor(matchedBalls.length / 2)];
        this.effects.spawnMatchBurst(center.x, center.y, 1);
        this.effects.spawnPopup(center.x, center.y - 12, 'Bagus!', '#FFF1D6');
        return;
      }
      const pts = this.score.scoreMatch(matchedBalls, isChainReaction);
      if (pts <= 0) return;

      const mid = matchedBalls[Math.floor(matchedBalls.length / 2)];
      const intensity = this.score.comboCount + (isChainReaction ? 2 : 0);

      for (let i = 0; i < matchedBalls.length; i++) {
        const b = matchedBalls[i];
        this.effects.spawnParticles(b.x, b.y, this.effects.getBallColor(b.type), 5);
      }
      this.effects.spawnMatchBurst(mid.x, mid.y, intensity);
      this.effects.spawnPopup(mid.x, mid.y - 12, `+${pts}`, '#FFF1D6');

      if (this.score.comboCount >= 2) {
        this.effects.spawnPopup(
          this.cannon.x,
          this.cannon.y - 68,
          `Combo ${this.score.comboCount}x!`,
          '#F6C453',
          1.15
        );
      }

      if (isChainReaction) {
        this.audio.playChainReaction(this.score.chainReactionLevel);
      } else {
        this.audio.playMatch(this.score.comboCount);
      }

      for (let i = 0; i < matchedBalls.length; i++) {
        const b = matchedBalls[i];
        if (b.specialType && !b.covered) {
          SpecialBallExecutor.activate(
            b,
            this.chain,
            this.powerUps,
            this.score,
            this.effects,
            this.audio
          );
        }
      }

      if (this.vibrationEnabled && navigator.vibrate) {
        navigator.vibrate(20);
      }
    };

    this.chain.onPathCleared = () => {
      if (this.tutorial.active) return;
      const bonus = this.score.scoreClearPath();
      this.effects.spawnPopup(
        this.cannon.x,
        this.cannon.y - 84,
        `Jalur Bersih +${bonus}!`,
        '#F6C453',
        1.2
      );
      this.spawner.spawnInitialChain(
        this.chain,
        Math.min(8, this.difficulty.initialBalls),
        this.difficulty.activeColorCount
      );
    };
  }

  _syncUI(scene) {
    this._renderBackdrop();
    this.audio.setMuffled(scene === SCENES.PAUSED || scene === SCENES.GAME_OVER);
    if (scene === SCENES.MENU || scene === SCENES.GAME_OVER) this.audio.setIntensity(0.2);
    this.mainMenu.hide();
    this.hud.hide();
    this.pauseMenu.hide();
    this.gameOverScreen.hide();
    this.settingsMenu.hide();
    this.howToPlay.hide();
    this.catalogScreen.hide();

    switch (scene) {
      case SCENES.MENU:
        this.mainMenu.show(this.storage.getBestScore());
        break;
      case SCENES.PLAYING:
        this.hud.show();
        break;
      case SCENES.PAUSED:
        this.hud.show();
        this.pauseMenu.show(this.audio.musicVolume, this.audio.sfxVolume);
        break;
      case SCENES.GAME_OVER:
        this.gameOverScreen.show({
          score: this.score.score,
          bestScore: this.score.bestScore,
          isNewRecord: this.score.isNewRecord,
          elapsedTime: this.difficulty.elapsedTime,
          ballsDestroyed: this.score.ballsDestroyed,
          highestCombo: this.score.highestCombo,
        });
        break;
      case SCENES.SETTINGS:
        this.settingsMenu.show({
          musicVol: this.audio.musicVolume,
          sfxVol: this.audio.sfxVolume,
          aimGuide: this.cannon.aimGuideEnabled,
          vibration: this.vibrationEnabled,
        });
        break;
      case SCENES.HOW_TO_PLAY:
        this.mainMenu.show(this.storage.getBestScore());
        this.howToPlay.show('info');
        break;
      case SCENES.CATALOG:
        this.catalogScreen.show();
        break;
      default:
        break;
    }
  }

  async _loadFonts() {
    if (!document.fonts || typeof document.fonts.load !== 'function') return;
    try {
      const loadFonts = Promise.allSettled([
        document.fonts.load('700 16px "Baloo 2"'),
        document.fonts.load('800 24px "Baloo 2"'),
      ]);
      const timeout = new Promise((resolve) => setTimeout(resolve, 1500));
      await Promise.race([loadFonts, timeout]);
    } catch {
    }
  }

  async init() {
    this.dpr = Math.min(window.devicePixelRatio || 1, GAME_CONFIG.maxDpr);
    await Promise.all([
      this.spriteCache.loadAll(this.dpr),
      this.background.loadAssets(),
      this._loadFonts(),
    ]);
    await this.handleResize();

    window.addEventListener('resize', () => this.handleResize());
    window.addEventListener('orientationchange', () => this.handleResize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.sceneManager.current === SCENES.PLAYING) {
        this.sceneManager.setScene(SCENES.PAUSED);
      } else if (!document.hidden) {
        this.loop.resetTimestamp();
      }
    });

    this._syncUI(this.sceneManager.current);
    this.audio.startMusic();
    this.audio.unlock();
    this.loop.start();
  }

  startNewGame() {
    this.tutorial.cancel();
    this.score.reset();
    this.powerUps.reset();
    this.projectiles.reset();
    this.effects.reset();
    this.endless.startNewRun();
    this.chain.reset();
    this.cannon.reset(this.chain);
    this.loop.resetTimestamp();
    this.sceneManager.setScene(SCENES.PLAYING);
    this.audio.startMusic();
    this.audio.setIntensity(0.25);
    this._startRouteIntro();
  }

  _startRouteIntro() {
    this.routeIntro.start(() => {
      this.loop.resetTimestamp();
      this.tutorial.start();
    });
    this.audio.playRouteReveal(this.routeIntro.travelDuration);
  }

  _finishTutorial() {
    this.score.reset();
    this.powerUps.reset();
    this.projectiles.reset();
    this.endless.startNewRun();
    this.cannon.reset(this.chain);
    this.loop.resetTimestamp();
    this.audio.playGo();
    this.effects.spawnPopup(this.cannon.x, this.cannon.y - 84, 'Mulai!', '#F6C453', 1.2);
  }

  returnToMenu() {
    this.tutorial.cancel();
    this.routeIntro.cancel();
    this.projectiles.reset();
    this.effects.reset();
    this.chain.reset();
    this.powerUps.reset();
    this.sceneManager.setScene(SCENES.MENU);
  }

  async handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const newDpr = Math.min(window.devicePixelRatio || 1, GAME_CONFIG.maxDpr);

    if (Math.abs(newDpr - this.dpr) > 0.01) {
      this.dpr = newDpr;
      await this.spriteCache.loadAll(this.dpr);
    } else {
      this.dpr = newDpr;
    }

    this.bgCanvas.width = Math.floor(w * this.dpr);
    this.bgCanvas.height = Math.floor(h * this.dpr);
    this.gameCanvas.width = Math.floor(w * this.dpr);
    this.gameCanvas.height = Math.floor(h * this.dpr);

    const isPortrait = h >= w;
    if (isPortrait) {
      const topReserve = h < 700 ? 94 : 104;
      const bottomReserve = h < 700 ? 102 : 112;
      const availW = w;
      const availH = Math.max(200, h - topReserve - bottomReserve);

      this.boardWidth = GAME_CONFIG.boardWidth;
      this.scale = availW / this.boardWidth;
      this.boardHeight = Math.max(GAME_CONFIG.boardHeight, availH / this.scale);
      this.offsetX = 0;
      this.offsetY = topReserve + (availH - this.boardHeight * this.scale) * 0.5;

      const xScale = 1.04;
      const yScale = this.boardHeight / GAME_CONFIG.boardHeight;
      const ballScale = 1.15;
      const pathScale = 1.15;
      const cannonScale = 1.4;
      const cannonX = BOARD_PATH_CONFIG.cannon.x;
      const cannonY = 560 * yScale;

      setBallScale(ballScale);
      Object.assign(GAME_CONFIG.layout, {
        isPortrait: true,
        boardWidth: this.boardWidth,
        boardHeight: this.boardHeight,
        xScale,
        yScale,
        ballScale,
        pathScale,
        cannonScale,
        cannonX,
        cannonY,
      });

      this.path.rebuild(xScale, yScale);
      this.gate.refreshPosition();
      this.cannon.setPosition(cannonX, cannonY);
    } else {
      this.boardWidth = GAME_CONFIG.boardWidth;
      this.boardHeight = GAME_CONFIG.boardHeight;
      this.scale = Math.min(w / this.boardWidth, h / this.boardHeight);
      this.offsetX = (w - this.boardWidth * this.scale) * 0.5;
      this.offsetY = (h - this.boardHeight * this.scale) * 0.5;

      setBallScale(1);
      Object.assign(GAME_CONFIG.layout, {
        isPortrait: false,
        boardWidth: this.boardWidth,
        boardHeight: this.boardHeight,
        xScale: 1,
        yScale: 1,
        ballScale: 1,
        pathScale: 1,
        cannonScale: 1,
        cannonX: BOARD_PATH_CONFIG.cannon.x,
        cannonY: BOARD_PATH_CONFIG.cannon.y,
      });

      this.path.rebuild(1, 1);
      this.gate.refreshPosition();
      this.cannon.setPosition(BOARD_PATH_CONFIG.cannon.x, BOARD_PATH_CONFIG.cannon.y);
    }

    this.input.setTransform(
      this.scale,
      this.offsetX,
      this.offsetY,
      this.boardWidth,
      this.boardHeight
    );
    this._renderBackdrop(true);
    this.tutorial.reseed();
  }

  _updateTutorial(dt) {
    this.cannon.update(dt, this.input.pointerX, this.input.pointerY);
    this.chain.update(dt, 0);
    this.projectiles.update(
      dt,
      this.chain,
      this.boardWidth,
      this.boardHeight,
      (projectile) => {
        this.audio.playCollision();
        this.chain.insertFromProjectile(projectile);
      },
      (x, y) => this.effects.spawnTrailStar(x, y)
    );
    this.tutorial.update(dt);
    this.gate.update(dt, this.chain.getFrontDistance());
    this.effects.update(dt);
    this._updateHud();
  }

  update(dt) {
    if (this.sceneManager.current !== SCENES.PLAYING) return;

    if (this.routeIntro.active) {
      this.cannon.update(dt, this.input.pointerX, this.input.pointerY);
      this.routeIntro.update(dt);
      this.gate.update(dt, this.chain.getFrontDistance());
      this.effects.update(dt);
      this._updateHud();
      return;
    }

    if (this.tutorial.active) {
      this._updateTutorial(dt);
      return;
    }

    if (!this.endless.isGameOverAnimating) {
      this.cannon.update(dt, this.input.pointerX, this.input.pointerY);
      this.cannon.doubleActive = this.powerUps.hasDoubleShot();
      this.score.update(dt);

      const { isRewinding, rewindDelta } = this.powerUps.update(dt, this.chain);
      const effectiveSpeed = this.difficulty.ballSpeed * this.powerUps.getSpeedMultiplier();

      this.endless.update(dt, effectiveSpeed, isRewinding, rewindDelta, null);

      this.projectiles.update(
        dt,
        this.chain,
        this.boardWidth,
        this.boardHeight,
        (proj) => {
          this.audio.playCollision();
          const prevDestroyed = this.score.ballsDestroyed;
          const insertedIdx = this.chain.insertFromProjectile(proj);
          if (insertedIdx !== -1 && !proj.isTwin && this.score.ballsDestroyed === prevDestroyed) {
            this.score.resetComboOnMiss();
          }
        },
        (tx, ty) => this.effects.spawnTrailStar(tx, ty)
      );

      this.cannon.ensureValidAmmo(this.chain);
    } else {
      this.endless.update(dt, 0, false, 0, () => {
        this.score.commitBestScore();
        this.audio.playGameOver();
        this.sceneManager.setScene(SCENES.GAME_OVER);
      });
    }

    this.gate.update(dt, this.chain.getFrontDistance());
    this.effects.update(dt);
    this._updateAudioIntensity();
    this._updateHud();
  }

  _updateAudioIntensity() {
    const danger = Math.max(0, this.gate.dangerRatio - 0.4) * 1.2;
    this.audio.setIntensity(0.25 + this.difficulty.difficulty * 0.4 + danger);
  }

  _updateHud() {
    this.hud.update(
      this.score.score,
      this.score.bestScore,
      this.difficulty.elapsedTime,
      this.powerUps.getActiveHudEffects()
    );
  }

  render() {
    const now = performance.now();
    const bgDt = Math.min(0.05, Math.max(0, (now - (this._lastBgTime || now)) * 0.001));
    this._lastBgTime = now;
    this.background.updateAndDraw(bgDt);
    this.tutorial.render(this.sceneManager.current === SCENES.PLAYING);

    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.gameCanvas.width, this.gameCanvas.height);

    if (this.backdropMode === 'menu') return;

    ctx.setTransform(
      this.dpr * this.scale,
      0,
      0,
      this.dpr * this.scale,
      this.dpr * this.offsetX,
      this.dpr * this.offsetY
    );

    const scene = this.sceneManager.current;
    const isGameplayVisible =
      scene === SCENES.PLAYING ||
      scene === SCENES.PAUSED ||
      scene === SCENES.GAME_OVER ||
      (scene === SCENES.CATALOG && this.catalogReturnScene === SCENES.PAUSED);

    this.path.drawStartTunnel(ctx);

    if (isGameplayVisible) {
      this.chain.draw(ctx, this.spriteCache);
    }

    this.path.drawTunnels(ctx, this.spriteCache);
    this.gate.draw(ctx);

    if (isGameplayVisible) {
      this.routeIntro.draw(ctx);
      this.cannon.draw(ctx, this.boardWidth, this.boardHeight);
      this.projectiles.draw(ctx, this.spriteCache);
      this.effects.draw(ctx);
    }
  }
}