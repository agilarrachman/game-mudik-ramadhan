(function () {
  'use strict';

  const STATE = { MENU: 'MENU', PLAYING: 'PLAYING', PAUSED: 'PAUSED', GAME_OVER: 'GAME_OVER', HOWTO: 'HOWTO', ARRIVAL: 'ARRIVAL' };
  let currentState = STATE.MENU;

  function setState(newState) {
    currentState = newState;
  }

  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, CONFIG.PIXEL_RATIO_MAX));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc8daf5, CONFIG.FOG_NEAR, CONFIG.FOG_FAR);
  scene.background = new THREE.Color('#7CC8FF');

  const camera = new THREE.PerspectiveCamera(
    CONFIG.FOV_BASE,
    window.innerWidth / window.innerHeight,
    0.1,
    320
  );
  camera.position.set(CONFIG.CAMERA_POS.x, CONFIG.CAMERA_POS.y, CONFIG.CAMERA_POS.z);
  camera.lookAt(CONFIG.CAMERA_TARGET.x, CONFIG.CAMERA_TARGET.y, CONFIG.CAMERA_TARGET.z);

  const hemiLight = new THREE.HemisphereLight(0xCBEBFF, 0x8FD14F, 0.7);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xFFFDF0, 1.0);
  dirLight.position.set(5, 12, 8);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 1024;
  dirLight.shadow.mapSize.height = 1024;
  dirLight.shadow.camera.near = 0.5;
  dirLight.shadow.camera.far = 50;
  dirLight.shadow.camera.left = -15;
  dirLight.shadow.camera.right = 15;
  dirLight.shadow.camera.top = 15;
  dirLight.shadow.camera.bottom = -15;
  dirLight.shadow.radius = 4;
  scene.add(dirLight);

  const fillLight = new THREE.DirectionalLight(0xFFF4DA, 0.3);
  fillLight.position.set(-3, 2, 5);
  scene.add(fillLight);

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', onResize);

  const urlParams = new URLSearchParams(location.search);
  const isPreview = urlParams.get('preview') === '1';
  const kmParam = parseFloat(urlParams.get('km'));
  const hasKmParam = !isNaN(kmParam) && kmParam >= 0;

  function initPreview() {
    document.getElementById('ui-layer').style.display = 'none';

    const bar = document.createElement('div');
    bar.id = 'preview-bar';
    bar.innerHTML =
      '<b>Pratinjau Mobil</b>' +
      '<button id="prev-ang1" class="btn-secondary" style="font-size:12px;padding:4px 10px;min-height:30px;">3/4 Depan (Ref)</button>' +
      '<button id="prev-ang2" class="btn-secondary" style="font-size:12px;padding:4px 10px;min-height:30px;">Samping</button>' +
      '<button id="prev-ang3" class="btn-secondary" style="font-size:12px;padding:4px 10px;min-height:30px;">Depan</button>' +
      '<button id="prev-ang-rear" class="btn-secondary" style="font-size:12px;padding:4px 10px;min-height:30px;background:#FFD34D;color:#1F2A44;">Belakang (Kamera Game)</button>' +
      '<button id="prev-ang-all" class="btn-secondary" style="font-size:12px;padding:4px 10px;min-height:30px;">Semua Tipe</button>' +
      '<span style="margin-left:auto;">Klik dan seret untuk memutar bebas</span>';
    document.body.appendChild(bar);

    const ambPrev = new THREE.AmbientLight(0xfff6ec, 0.75);
    scene.add(ambPrev);

    scene.background = new THREE.Color('#FCEAD2');
    const floorGeo = new THREE.PlaneGeometry(120, 120);
    const floorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#F7DCB9').convertSRGBToLinear(),
      roughness: 0.85,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const featured = buatMobil({ tipe: 'hatchback', warna: CONFIG.COLOR.PLAYER });
    featured.group.position.set(0, 0, 0);
    scene.add(featured.group);

    const otherGroups = [];
    const types = ['hatchback', 'van', 'bus', 'truck'];
    const colors = [
      CONFIG.COLOR.OBSTACLE[0],
      CONFIG.COLOR.OBSTACLE[1],
      CONFIG.COLOR.OBSTACLE[2],
      CONFIG.COLOR.OBSTACLE[3],
    ];

    types.forEach((type, ti) => {
      colors.forEach((color, ci) => {
        const item = buatMobil({ tipe: type, warna: color });
        item.group.position.set(
          (ci - 1.5) * 3.8,
          0,
          -6.0 - ti * 4.2
        );
        scene.add(item.group);
        otherGroups.push(item);
      });
    });

    let targetCamPos = new THREE.Vector3(-3.2, 1.85, 3.8);
    let targetCamLook = new THREE.Vector3(0, 0.82, 0);
    let autoRotate = urlParams.get('autorotate') !== '0';

    function setAnglePreset(preset) {
      if (preset === 1) {
        targetCamPos.set(-3.2, 1.85, -3.8);
        targetCamLook.set(0, 0.82, 0);
        autoRotate = false;
      } else if (preset === 2) {
        targetCamPos.set(-4.5, 1.15, 0);
        targetCamLook.set(0, 0.82, 0);
        autoRotate = false;
      } else if (preset === 3) {
        targetCamPos.set(0.0, 1.45, -4.4);
        targetCamLook.set(0, 0.75, 0);
        autoRotate = false;
      } else if (preset === 4 || preset === 'rear') {
        targetCamPos.set(0.0, 1.85, 4.4);
        targetCamLook.set(0, 0.85, 0);
        autoRotate = false;
      } else {
        targetCamPos.set(0, 6.0, 14.0);
        targetCamLook.set(0, 0.8, -4.0);
        autoRotate = true;
      }
      camera.position.copy(targetCamPos);
      camera.lookAt(targetCamLook);
    }

    const angleRaw = urlParams.get('angle');
    if (angleRaw === 'rear' || angleRaw === '4') {
      setAnglePreset(4);
    } else {
      const angleParam = parseInt(angleRaw, 10);
      if (angleParam >= 1 && angleParam <= 3) {
        setAnglePreset(angleParam);
      } else {
        setAnglePreset(1);
      }
    }

    const b1 = document.getElementById('prev-ang1');
    const b2 = document.getElementById('prev-ang2');
    const b3 = document.getElementById('prev-ang3');
    const bRear = document.getElementById('prev-ang-rear');
    const bAll = document.getElementById('prev-ang-all');
    if (b1) b1.onclick = () => setAnglePreset(1);
    if (b2) b2.onclick = () => setAnglePreset(2);
    if (b3) b3.onclick = () => setAnglePreset(3);
    if (bRear) bRear.onclick = () => setAnglePreset(4);
    if (bAll) bAll.onclick = () => setAnglePreset(5);

    let isDragging = false;
    let prevMX = 0, prevMY = 0;
    let orbitH = -0.7;
    let orbitV = 0.35;
    let orbitDist = 5.2;

    canvas.addEventListener('mousedown', e => {
      isDragging = true;
      prevMX = e.clientX;
      prevMY = e.clientY;
      autoRotate = false;
    });
    window.addEventListener('mouseup', () => { isDragging = false; });
    window.addEventListener('mousemove', e => {
      if (!isDragging) return;
      orbitH += (e.clientX - prevMX) * 0.01;
      orbitV = Math.max(-0.05, Math.min(1.2, orbitV - (e.clientY - prevMY) * 0.006));
      prevMX = e.clientX;
      prevMY = e.clientY;
      camera.position.x = Math.sin(orbitH) * orbitDist * Math.cos(orbitV);
      camera.position.z = Math.cos(orbitH) * orbitDist * Math.cos(orbitV);
      camera.position.y = orbitDist * Math.sin(orbitV) + 0.8;
      camera.lookAt(0, 0.82, 0);
    });

    let pt = performance.now();
    function previewLoop() {
      requestAnimationFrame(previewLoop);
      const now = performance.now();
      const dt = (now - pt) / 1000;
      pt = now;

      if (autoRotate) {
        featured.group.rotation.y += 0.35 * dt;
        otherGroups.forEach(r => {
          r.group.rotation.y += 0.35 * dt;
          if (r.wheels) r.wheels.forEach(w => { w.rotation.x -= 0.8 * dt; });
        });
      }

      if (featured.wheels) {
        featured.wheels.forEach(w => { w.rotation.x -= 0.6 * dt; });
      }

      renderer.render(scene, camera);
    }
    previewLoop();
  }

  function initGame() {
    World.init(scene);
    Game.init(scene, camera, renderer);
    Input.init();

    Input.setShiftCallback(dir => {
      if (currentState !== STATE.PLAYING) return true;
      return Game.requestLaneShift(dir);
    });

    Input.setPauseCallback(() => {
      if (currentState === STATE.PLAYING) doPause();
      else if (currentState === STATE.PAUSED) doResume();
      else if ((currentState === STATE.MENU || currentState === STATE.HOWTO) && UI.isHowtoOpen()) UI.hideHowto();
    });

    Input.setConfirmCallback(() => {
      if (currentState === STATE.MENU) {
        if (UI.isHowtoOpen()) UI.hideHowto();
        else doStart();
      } else if (currentState === STATE.HOWTO) {
        UI.hideHowto();
      } else if (currentState === STATE.ARRIVAL) {
        doContinue();
      } else if (currentState === STATE.GAME_OVER) doRestart();
    });

    window._onArrival = () => {
      if (currentState !== STATE.PLAYING) return;
      setState(STATE.ARRIVAL);
      UI.showArrival();
    };

    window._onCrashComplete = (distKm, bestKm) => {
      const isNewRecord = distKm >= bestKm - 0.001;
      UI.showGameOver(distKm, bestKm, isNewRecord);
      Audio3D.gameOver(isNewRecord && distKm > 0);
      setState(STATE.GAME_OVER);
    };

    UI.init({
      onStart: doStart,
      onResume: doResume,
      onRestart: doRestart,
      onContinue: doContinue,
      onArrivalMenu: doArrivalMenu,
      onMenu: doMenu,
      onPause: doPause,
      onSound: toggleSound,
    });

    try {
      const savedSound = localStorage.getItem('mudik_sound');
      if (savedSound === 'off') {
        Audio3D.setEnabled(false);
        UI.setSoundIcon(false);
      }
    } catch (e) { }

    document.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('button');
      if (b && b.id !== 'btn-sound') Audio3D.playSFX('click');
    });

    UI.showMenu();
    UI.setStartBest(Game.getBestKm());
    UI.updateHUD(0, 0, Game.getBestKm());
    Audio3D.startMenuMusic();
  }

  function doStart() {
    Audio3D.startGame();
    Game.resetGame();
    let resumeKm = 0;
    try {
      resumeKm = parseFloat(localStorage.getItem('mudik_saved_km')) || 0;
      localStorage.removeItem('mudik_saved_km');
    } catch (e) { }

    if (hasKmParam && kmParam > 0) {
      Game.setStartKm(kmParam);
    } else if (resumeKm > 0) {
      Game.setStartKm(resumeKm);
    }
    setState(STATE.PLAYING);
    UI.showPlaying();
    const distKm = Game.getDistKm();
    UI.updateHUD(0, distKm, Game.getBestKm());
    if (hasKmParam) {
      UI.updateCityChip(CONFIG.getKotaState(distKm));
    }

    Audio3D.pauseGame();
    setState(STATE.HOWTO);
    UI.showHowto(resumeAfterHowto);
  }

  function resumeAfterHowto() {
    if (currentState !== STATE.HOWTO) return;
    Audio3D.resumeGame();
    setState(STATE.PLAYING);
    Game.start();
  }

  function doContinue() {
    if (currentState !== STATE.ARRIVAL) return;
    UI.hideArrival();
    Game.continueJourney();
    setState(STATE.PLAYING);
  }

  function doArrivalMenu() {
    if (currentState !== STATE.ARRIVAL) return;

    const currentKm = Game.getDistKm();
    try {
      localStorage.setItem('mudik_saved_km', String(currentKm));
    } catch (e) { }

    Audio3D.stopGame();
    Game.resetGame();
    setState(STATE.MENU);
    UI.showMenu();
    UI.setStartBest(Game.getBestKm());
    UI.updateHUD(0, currentKm, Game.getBestKm());
    Audio3D.startMenuMusic();
  }

  function doPause() {
    if (currentState !== STATE.PLAYING) return;
    Game.pause();
    Audio3D.pauseGame();
    setState(STATE.PAUSED);
    UI.showPause();
  }

  function doResume() {
    if (currentState !== STATE.PAUSED) return;
    Game.resume();
    Audio3D.resumeGame();
    setState(STATE.PLAYING);
    UI.showPlaying();
  }

  function doRestart() {
    Audio3D.startGame();
    Game.resetGame();
    Game.start();
    setState(STATE.PLAYING);
    UI.showPlaying();
    UI.updateHUD(0, 0, Game.getBestKm());
  }

  function doMenu() {
    if (currentState !== STATE.PAUSED && currentState !== STATE.GAME_OVER) return;
    Audio3D.stopGame();
    Game.resetGame();
    setState(STATE.MENU);
    UI.showMenu();
    UI.setStartBest(Game.getBestKm());
    UI.updateHUD(0, 0, Game.getBestKm());
    Audio3D.startMenuMusic();
  }

  function toggleSound() {
    const wasEnabled = Audio3D.isEnabled();
    Audio3D.setEnabled(!wasEnabled);
    UI.setSoundIcon(!wasEnabled);
    try {
      localStorage.setItem('mudik_sound', !wasEnabled ? 'on' : 'off');
    } catch (e) { }
  }

  let lastTime = performance.now();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && currentState === STATE.PLAYING) doPause();
  });

  function loop() {
    requestAnimationFrame(loop);

    const now = performance.now();
    const rawDt = Math.min((now - lastTime) / 1000, CONFIG.DELTA_MAX);
    lastTime = now;

    if (currentState === STATE.PLAYING || currentState === STATE.ARRIVAL || currentState === STATE.GAME_OVER) {
      Game.step(rawDt);
    } else if (currentState === STATE.MENU) {
      Game.stepMenu(rawDt);
    }

    if (currentState === STATE.PLAYING || currentState === STATE.ARRIVAL) {
      const kmh = Game.getSpeed() * CONFIG.KMH_FACTOR;
      UI.updateHUD(kmh, Game.getDistKm(), Game.getBestKm());
    }

    renderer.render(scene, camera);
  }

  if (isPreview) {
    initPreview();
  } else {
    initGame();
    loop();
  }

  window._camera = camera;
  window._renderer = renderer;

})();