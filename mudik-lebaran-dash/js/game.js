(function () {
  'use strict';

  let scene, camera, renderer;

  let playerCar = null;
  let playerLane = 1;
  let laneAnimProgress = 1;
  let laneAnimDir = 0;
  let laneAnimFrom = 1;
  let laneAnimTo = 1;
  let laneAnimTime = CONFIG.LANE_ANIM_MS / 1000;

  let speed = CONFIG.SPEED_START;
  let distance = 0;
  let elapsed = 0;
  let timeScale = 1.0;

  let distKm = 0;
  let bestKm = 0;
  let debugRun = false;

  let lastCheckpointKm = -1;
  let lastCityIndex = -1;

  const obstaclePool = [];
  const activeObstacles = [];
  let lastSpawnZ = -CONFIG.SPAWN_DISTANCE;
  let lastSpawnLane = 1;
  let nextRow = null;

  let crashed = false;
  let crashTimer = 0;
  let crashBody = null;
  let crashVelY = 0;
  let crashRotSpd = 0;
  let crashDone = false;

  const dustParticles = [];

  let shakeAmp = 0;
  let shakeTimer = 0;
  let cameraBase = new THREE.Vector3();
  let shakeOffset = new THREE.Vector3();

  let speedLinesGroup = null;
  let speedLinesVisible = false;

  let isPlaying = false;

  let hornCooldown = 0;

  function difficultyT(spd) {
    return Math.max(0, Math.min(1, (spd - CONFIG.SPEED_START) / (CONFIG.SPEED_KNEE - CONFIG.SPEED_START)));
  }

  function speedAt(t) {
    const early = CONFIG.SPEED_START + CONFIG.ACCEL * t;
    if (early <= CONFIG.SPEED_KNEE) return early;
    const kneeTime = (CONFIG.SPEED_KNEE - CONFIG.SPEED_START) / CONFIG.ACCEL;
    return Math.min(CONFIG.SPEED_MAX, CONFIG.SPEED_KNEE + CONFIG.ACCEL_LATE * (t - kneeTime));
  }

  function getLaneX(lane) {
    const laneW = CONFIG.LANE_WIDTH;
    return (lane - 1) * laneW;
  }

  function getObstacleColor(exclude) {
    const palette = CONFIG.COLOR.OBSTACLE.filter(c => c !== exclude && c !== CONFIG.COLOR.PLAYER);
    return palette[Math.floor(Math.random() * palette.length)];
  }

  function getObstacleType(km) {
    const available = CONFIG.VEHICLE_TYPES.filter(v => v.minKm <= km);
    return available[Math.floor(Math.random() * available.length)];
  }

  function createObstacle(sc) {
    const tipe = 'hatchback';
    const warna = CONFIG.COLOR.OBSTACLE[0];
    const result = buatMobil({ tipe, warna });
    result.group.visible = false;
    result.active = false;
    result.lane = 0;
    result.type = tipe;
    sc.add(result.group);
    return result;
  }

  function getFromPool(sc) {
    for (let i = 0; i < obstaclePool.length; i++) {
      if (!obstaclePool[i].active) return obstaclePool[i];
    }
    const obs = createObstacle(sc);
    obstaclePool.push(obs);
    return obs;
  }

  function recycleObstacle(obs) {
    obs.active = false;
    obs.group.visible = false;
    const idx = activeObstacles.indexOf(obs);
    if (idx !== -1) activeObstacles.splice(idx, 1);
  }

  function computeMinGap(spd, fromLane, toLane) {
    const relSpeed = Math.max(0, spd - CONFIG.OBSTACLE_SPEED);
    const t = difficultyT(spd);
    const reactionT = CONFIG.MIN_REACTION_T_START + t * (CONFIG.MIN_REACTION_T_END - CONFIG.MIN_REACTION_T_START);
    const rt = Math.max(CONFIG.MIN_REACTION_T_MIN, reactionT);
    const laneDiff = (fromLane !== undefined && toLane !== undefined) ?
      Math.abs(fromLane - toLane) : 2;
    const minGap = relSpeed * (CONFIG.LANE_CHANGE_TIME * laneDiff + rt);
    const obstacleGap = CONFIG.OBSTACLE_MAX_LENGTH + CONFIG.OBSTACLE_MARGIN;
    return Math.max(minGap, obstacleGap);
  }

  function chooseEmptyLane(prevEmpty, spd) {
    const t = difficultyT(spd);
    const lateT = Math.max(0, Math.min(1, (spd - CONFIG.SPEED_KNEE) / (CONFIG.SPEED_MAX - CONFIG.SPEED_KNEE)));
    const density = CONFIG.DENSITY_MIN + t * (CONFIG.DENSITY_MAX - CONFIG.DENSITY_MIN)
      + lateT * (CONFIG.DENSITY_LATE_MAX - CONFIG.DENSITY_MAX);

    const fillCount = Math.random() < density ? 2 : 1;
    const lanes = [0, 1, 2];

    let candidates = lanes.slice();

    if (fillCount === 2) {
      candidates = lanes.filter(l => Math.abs(l - prevEmpty) <= 1 || Math.abs(l - prevEmpty) <= 2);
    }

    const emptyLane = candidates[Math.floor(Math.random() * candidates.length)];
    const filledLanes = lanes.filter(l => l !== emptyLane);
    if (fillCount === 1) {
      const fillLane = filledLanes[Math.floor(Math.random() * filledLanes.length)];
      return { empty: emptyLane, filled: [fillLane] };
    }

    return { empty: emptyLane, filled: filledLanes };
  }

  let lastRowColors = {};

  function spawnRow(zPos, sc, row) {
    const { empty: emptyLane, filled: filledLanes } = row;
    lastSpawnLane = emptyLane;

    const rowColors = {};
    filledLanes.forEach((lane) => {
      const obs = getFromPool(sc);
      const type = getObstacleType(distKm);

      const adjacentColor = rowColors[lane - 1] || rowColors[lane + 1] || CONFIG.COLOR.PLAYER;
      const warna = getObstacleColor(adjacentColor);
      rowColors[lane] = warna;

      obs.active = true;
      obs.group.visible = true;
      obs.lane = lane;
      obs.type = type.id;
      obs.group.position.set(getLaneX(lane), 0, zPos);
      obs.prevZ = zPos;
      obs.group.rotation.set(0, 0, 0);
      obs.group.scale.set(0.01, 0.01, 0.01);

      _recolorObstacle(obs, warna, type.id);

      activeObstacles.push(obs);
    });

    return { emptyLane, filledLanes };
  }

  function _recolorObstacle(obs, warna, tipeId) {
    obs.group.traverse(child => {
      if (child.isMesh && child.material) {
        if (child.userData && child.userData.isBody) {
          const mat = child.material.clone();
          mat.color = new THREE.Color(warna).convertSRGBToLinear();
          child.material = mat;
        }
      }
    });
  }

  function checkCollision(playerLaneX, playerZ) {
    const shrink = CONFIG.HITBOX_SHRINK;
    const pW = 1.55 * (1 - shrink);
    const pL = 2.60 * (1 - shrink);
    const pX1 = playerLaneX - pW / 2;
    const pX2 = playerLaneX + pW / 2;
    const pZ1 = playerZ - pL / 2;
    const pZ2 = playerZ + pL / 2;

    for (let i = 0; i < activeObstacles.length; i++) {
      const obs = activeObstacles[i];
      if (!obs.active) continue;

      const obsType = CONFIG.VEHICLE_TYPES.find(v => v.id === obs.type) || CONFIG.VEHICLE_TYPES[0];
      const oW = obsType.w * (1 - shrink);
      const oL = obsType.l * (1 - shrink);
      const oX = obs.group.position.x;
      const oZ = obs.group.position.z;
      const oX1 = oX - oW / 2;
      const oX2 = oX + oW / 2;
      const oPrevZ = obs.prevZ === undefined ? oZ : obs.prevZ;
      const oZ1 = Math.min(oZ, oPrevZ) - oL / 2;
      const oZ2 = Math.max(oZ, oPrevZ) + oL / 2;

      if (pX1 < oX2 && pX2 > oX1 && pZ1 < oZ2 && pZ2 > oZ1) {
        return true;
      }
    }
    return false;
  }

  function checkNearMiss() {
    const playerLaneX = getLaneX(playerLane);
    for (let i = 0; i < activeObstacles.length; i++) {
      const obs = activeObstacles[i];
      if (!obs.active) continue;
      const dz = Math.abs(obs.group.position.z - 0);
      const dx = Math.abs(obs.group.position.x - playerLaneX);
      if (dz < 3.0 && dz > 1.0 && dx < 2.5 && dx > 1.4) {
        return true;
      }
    }
    return false;
  }

  function triggerCrash() {
    crashed = true;
    crashTimer = 0;
    timeScale = CONFIG.CRASH_SLOW_FACTOR;
    crashVelY = CONFIG.CRASH_FLY_SPEED;
    crashRotSpd = CONFIG.CRASH_SPIN_SPEED;
    crashDone = false;

    shakeAmp = CONFIG.CRASH_SHAKE_AMP;
    shakeTimer = 0;

    Audio3D.playSFX('crash');
    isPlaying = false;
  }

  function spawnDust() {
    if (!scene) return;
    for (let i = 0; i < 2; i++) {
      let p = dustParticles.find(x => !x.active);
      if (!p) {
        const geo = new THREE.SphereGeometry(0.08, 6, 4);
        const mat = new THREE.MeshBasicMaterial({
          color: 0xBBBBBB, transparent: true, opacity: 0.5, depthWrite: false,
        });
        const mesh = new THREE.Mesh(geo, mat);
        p = { mesh, active: false, life: 0 };
        scene.add(mesh);
        dustParticles.push(p);
      }

      p.active = true;
      p.life = 0;
      p.maxLife = CONFIG.DUST_LIFETIME;
      const wx = getLaneX(playerLane) + (Math.random() - 0.5) * 1.0;
      p.mesh.position.set(wx, 0.08, 0.6 + (i * 0.5));
      p.mesh.scale.set(1, 1, 1);
      p.velX = (Math.random() - 0.5) * 1.5;
      p.velY = 0.6 + Math.random() * 0.4;
      p.velZ = 0.5 + Math.random() * 0.5;
      p.mesh.visible = true;
    }
  }

  function updateDust(dt) {
    dustParticles.forEach(p => {
      if (!p.active) return;
      p.life += dt;
      const t = p.life / p.maxLife;
      if (t >= 1) {
        p.active = false;
        p.mesh.visible = false;
        return;
      }
      p.mesh.position.x += p.velX * dt;
      p.mesh.position.y += p.velY * dt;
      p.mesh.position.z += p.velZ * dt;
      p.velY -= 2.0 * dt;
      p.mesh.material.opacity = 0.5 * (1 - t);
      const s = 1 + t * 1.5;
      p.mesh.scale.set(s, s, s);
    });
  }

  function initSpeedLines(sc) {
    speedLinesGroup = new THREE.Group();
    const mat = new THREE.LineBasicMaterial({
      color: 0xFFFFFF, transparent: true, opacity: 0.0,
    });
    for (let i = 0; i < 20; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = 1.5 + Math.random() * 2.5;
      const len = 0.8 + Math.random() * 1.2;
      const pts = [
        new THREE.Vector3(Math.cos(ang) * r, Math.sin(ang) * r * 0.5 + 1.0, 0),
        new THREE.Vector3(Math.cos(ang) * r, Math.sin(ang) * r * 0.5 + 1.0, len),
      ];
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, mat.clone());
      speedLinesGroup.add(line);
    }
    sc.add(speedLinesGroup);
  }

  function updateSpeedLines(spd, dt) {
    if (!speedLinesGroup) return;
    const t = Math.min(1, Math.max(0, (spd - CONFIG.SPEED_KNEE * 0.65) / (CONFIG.SPEED_KNEE * 0.35)));
    speedLinesGroup.children.forEach(line => {
      line.material.opacity = t * 0.4;
    });
    if (t > 0) {
      speedLinesGroup.position.z += spd * dt * 0.5;
      if (speedLinesGroup.position.z > 2) speedLinesGroup.position.z -= 4;
    }
  }

  function resetGame() {
    speed = CONFIG.SPEED_START;
    elapsed = 0;
    distance = 0;
    distKm = 0;
    timeScale = 1.0;
    debugRun = false;

    playerLane = 1;
    laneAnimProgress = 1;
    laneAnimDir = 0;
    laneAnimFrom = 1;
    laneAnimTo = 1;

    crashed = false;
    crashTimer = 0;
    crashDone = false;

    shakeAmp = 0;
    shakeTimer = 0;
    shakeOffset.set(0, 0, 0);

    if (camera) {
      camera.position.set(
        CONFIG.CAMERA_POS.x,
        CONFIG.CAMERA_POS.y,
        CONFIG.CAMERA_POS.z
      );
      camera.fov = CONFIG.FOV_BASE;
      camera.updateProjectionMatrix();
      camera.lookAt(CONFIG.CAMERA_TARGET.x, CONFIG.CAMERA_TARGET.y, CONFIG.CAMERA_TARGET.z);
      cameraBase.copy(camera.position);
    }

    if (playerCar) {
      playerCar.group.position.set(getLaneX(1), 0, 0);
      playerCar.group.rotation.set(0, 0, 0);
      playerCar.group.scale.set(1, 1, 1);
    }

    activeObstacles.slice().forEach(obs => recycleObstacle(obs));
    activeObstacles.length = 0;
    lastSpawnZ = -CONFIG.SPAWN_DISTANCE;
    lastSpawnLane = 1;
    nextRow = null;

    dustParticles.forEach(p => { p.active = false; if (p.mesh) p.mesh.visible = false; });

    lastCheckpointKm = -1;
    lastCityIndex = -1;
    UI.resetPopupQueue();
    hornCooldown = 0;

    World.reset();

    isPlaying = false;
  }

  function init(sc, cam, ren) {
    scene = sc;
    camera = cam;
    renderer = ren;

    cameraBase.set(CONFIG.CAMERA_POS.x, CONFIG.CAMERA_POS.y, CONFIG.CAMERA_POS.z);

    playerCar = buatMobil({ tipe: 'hatchback', warna: CONFIG.COLOR.PLAYER, isPlayer: true });
    playerCar.group.position.set(getLaneX(1), 0, 0);
    scene.add(playerCar.group);

    for (let i = 0; i < 20; i++) {
      obstaclePool.push(createObstacle(scene));
    }

    initSpeedLines(scene);

    try {
      bestKm = parseFloat(localStorage.getItem('mudik_best') || '0') || 0;
    } catch (e) { bestKm = 0; }
  }

  function requestLaneShift(dir) {
    if (crashed) return true;
    if (laneAnimProgress < 1) {
      return false;
    }
    const newLane = playerLane + dir;
    if (newLane < 0 || newLane > 2) return true;

    laneAnimFrom = playerLane;
    laneAnimTo = newLane;
    laneAnimProgress = 0;
    laneAnimDir = dir;
    playerLane = newLane;

    Audio3D.playSFX('shift');
    return true;
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function step(rawDt) {
    if (!scene) return;

    const dt = Math.min(rawDt, CONFIG.DELTA_MAX) * timeScale;

    if (!isPlaying && !crashed) return;

    if (isPlaying) {
      elapsed += dt;
      speed = speedAt(elapsed);

      distance += (speed * dt);
      distKm = distance / CONFIG.UNIT_PER_KM;

      if (!debugRun && distKm > bestKm) {
        bestKm = distKm;
        try { localStorage.setItem('mudik_best', String(bestKm)); } catch (e) { }
      }

      World.update(speed * dt, dt);

      if (laneAnimProgress < 1) {
        laneAnimProgress += dt / laneAnimTime;
        if (laneAnimProgress >= 1) {
          laneAnimProgress = 1;
          Input.flushBuffer();
        }
        const eased = easeOutBack(Math.min(1, laneAnimProgress));
        const targetX = getLaneX(laneAnimFrom) + (getLaneX(laneAnimTo) - getLaneX(laneAnimFrom)) * eased;
        playerCar.group.position.x = targetX;

        const rollPhase = Math.sin(laneAnimProgress * Math.PI);
        playerCar.group.rotation.z = -laneAnimDir * CONFIG.LANE_ROLL_MAX * rollPhase;
        playerCar.group.rotation.y = laneAnimDir * CONFIG.LANE_YAW_MAX * Math.max(0, 1 - laneAnimProgress * 2);
      } else {
        playerCar.group.rotation.z *= 0.80;
        playerCar.group.rotation.y *= 0.80;
      }

      const bobY = Math.sin(elapsed * CONFIG.SUSPENSION_FREQ * Math.PI * 2) * CONFIG.SUSPENSION_AMP;
      playerCar.group.position.y = bobY;

      const wheelRot = (speed / CONFIG.WHEEL_RADIUS) * dt;
      if (playerCar.wheels) {
        playerCar.wheels.forEach(w => { w.rotation.x -= wheelRot; });
      }
      activeObstacles.forEach(obs => {
        if (obs.wheels) obs.wheels.forEach(w => { w.rotation.x -= wheelRot * 0.5; });
      });

      lastSpawnZ += speed * dt;

      if (!nextRow) nextRow = chooseEmptyLane(lastSpawnLane, speed);
      const minGap = computeMinGap(speed, lastSpawnLane, nextRow.empty);
      if (lastSpawnZ > -CONFIG.SPAWN_DISTANCE + minGap) {
        const nextZ = -CONFIG.SPAWN_DISTANCE;
        spawnRow(nextZ, scene, nextRow);
        nextRow = null;
        lastSpawnZ = nextZ;
      }

      for (let i = activeObstacles.length - 1; i >= 0; i--) {
        const obs = activeObstacles[i];
        obs.prevZ = obs.group.position.z;
        obs.group.position.z += speed * dt;

        if (obs.group.scale.x < 1) {
          const newS = Math.min(1, obs.group.scale.x + dt * 4);
          obs.group.scale.set(newS, newS, newS);
        }

        if (obs.group.position.z > 8) {
          recycleObstacle(obs);
        }
      }

      const playerX = getLaneX(playerLane);
      if (checkCollision(playerX, 0)) {
        triggerCrash();
      }

      hornCooldown = Math.max(0, hornCooldown - dt);
      if (hornCooldown <= 0 && checkNearMiss()) {
        Audio3D.playSFX('horn');
        hornCooldown = 1.5;
      }

      const kotaState = CONFIG.getKotaState(distKm);
      UI.updateCityChip(kotaState);
      if (kotaState.index !== lastCityIndex) {
        lastCityIndex = kotaState.index;
        const cp = CONFIG.CHECKPOINTS[kotaState.index];
        World.setThemeByIndex(kotaState.index);
        UI.showCityPopup(cp.nama, cp.desc);
        Audio3D.playSFX('checkpoint');
      }

      if (elapsed % 0.08 < dt) spawnDust();
      updateDust(dt);

      updateSpeedLines(speed, dt);

      Audio3D.updateEngine(speed);

      const speedT = Math.min(1.5, Math.max(0, (speed - CONFIG.SPEED_KNEE * 0.70) / (CONFIG.SPEED_KNEE * 0.30)));
      if (speedT > 0) {
        const sAmp = CONFIG.SPEED_SHAKE_AMP * speedT;
        const sFreq = CONFIG.SPEED_SHAKE_FREQ;
        shakeOffset.x = Math.sin(elapsed * sFreq) * sAmp;
        shakeOffset.y = Math.cos(elapsed * sFreq * 1.3) * sAmp * 0.5;
      } else {
        shakeOffset.set(0, 0, 0);
      }

      const fovT = Math.min(1, (speed - CONFIG.SPEED_START) / (CONFIG.SPEED_MAX - CONFIG.SPEED_START));
      camera.fov = CONFIG.FOV_BASE + fovT * (CONFIG.FOV_MAX - CONFIG.FOV_BASE);
      camera.updateProjectionMatrix();
    }

    if (crashed && !crashDone) {
      crashTimer += rawDt;

      if (crashTimer < CONFIG.CRASH_SLOW_DURATION) {
        timeScale = CONFIG.CRASH_SLOW_FACTOR;
      } else {
        timeScale = 1.0;
      }

      playerCar.group.position.y += crashVelY * dt;
      crashVelY -= 8.0 * dt;
      playerCar.group.rotation.z += crashRotSpd * dt;
      playerCar.group.rotation.x += crashRotSpd * 0.4 * dt;

      if (shakeAmp > 0.001) {
        shakeAmp *= 0.88;
        shakeOffset.x = Math.sin(crashTimer * CONFIG.CRASH_SHAKE_FREQ) * shakeAmp;
        shakeOffset.y = Math.cos(crashTimer * CONFIG.CRASH_SHAKE_FREQ * 1.2) * shakeAmp * 0.6;
      }

      if (crashTimer > 1.2 && !crashDone) {
        crashDone = true;
        shakeOffset.set(0, 0, 0);
        shakeAmp = 0;
        if (window._onCrashComplete) window._onCrashComplete(distKm, bestKm);
      }
    }

    camera.position.set(
      cameraBase.x + shakeOffset.x,
      cameraBase.y + shakeOffset.y,
      cameraBase.z
    );
  }

  let menuTime = 0;

  function stepMenu(rawDt) {
    if (!scene || !playerCar || !camera) return;
    const dt = Math.min(rawDt, CONFIG.DELTA_MAX);
    menuTime += dt;

    World.update(CONFIG.MENU_SPEED * dt, dt);

    const wheelRot = (CONFIG.MENU_SPEED / CONFIG.WHEEL_RADIUS) * dt;
    if (playerCar.wheels) {
      playerCar.wheels.forEach(w => { w.rotation.x -= wheelRot; });
    }
    playerCar.group.position.y =
      Math.sin(menuTime * CONFIG.SUSPENSION_FREQ * Math.PI * 2) * CONFIG.SUSPENSION_AMP;

    const a = Math.sin(menuTime * CONFIG.MENU_CAM_RATE) * CONFIG.MENU_CAM_SWAY;
    camera.position.set(
      Math.sin(a) * CONFIG.MENU_CAM_RADIUS,
      CONFIG.MENU_CAM_HEIGHT,
      Math.cos(a) * CONFIG.MENU_CAM_RADIUS
    );
    camera.lookAt(CONFIG.MENU_CAM_TARGET.x, CONFIG.MENU_CAM_TARGET.y, CONFIG.MENU_CAM_TARGET.z);
    if (camera.fov !== CONFIG.MENU_CAM_FOV) {
      camera.fov = CONFIG.MENU_CAM_FOV;
      camera.updateProjectionMatrix();
    }
  }

  function simulateSpawn(count, testSpeed) {
    testSpeed = testSpeed || CONFIG.SPEED_START;
    let lane = 1;
    let impossible = 0;
    let totalGap = 0;
    let minGapSeen = Infinity;

    for (let i = 0; i < count; i++) {
      const gap = computeMinGap(testSpeed, lane, 1);
      const { empty: emptyLane } = chooseEmptyLane(lane, testSpeed);
      const laneChange = Math.abs(emptyLane - lane);

      const timeAvail = gap / Math.max(1, testSpeed - CONFIG.OBSTACLE_SPEED);
      const timeNeeded = CONFIG.LANE_CHANGE_TIME * laneChange + CONFIG.MIN_REACTION_T_MIN;

      if (timeAvail < timeNeeded - 0.001) {
        impossible++;
      }

      totalGap += gap;
      minGapSeen = Math.min(minGapSeen, gap);
      lane = emptyLane;
    }

    return {
      count,
      speed: testSpeed,
      impossible,
      avgGap: (totalGap / count).toFixed(2),
      minGap: minGapSeen.toFixed(2),
      ok: impossible === 0,
    };
  }

  function start() {
    isPlaying = true;
  }

  function pause() {
    isPlaying = false;
  }

  function resume() {
    isPlaying = true;
  }

  function getDistKm() { return distKm; }
  function getBestKm() { return bestKm; }
  function getSpeed() { return speed; }
  function isCrashed() { return crashed; }

  function timeForDistance(dist) {
    const kneeTime = (CONFIG.SPEED_KNEE - CONFIG.SPEED_START) / CONFIG.ACCEL;
    const kneeDist = (CONFIG.SPEED_START + CONFIG.SPEED_KNEE) / 2 * kneeTime;
    if (dist <= kneeDist) {
      const a = CONFIG.ACCEL / 2;
      return (-CONFIG.SPEED_START + Math.sqrt(CONFIG.SPEED_START * CONFIG.SPEED_START + 4 * a * dist)) / (2 * a);
    }
    const rest = dist - kneeDist;
    const maxTime = (CONFIG.SPEED_MAX - CONFIG.SPEED_KNEE) / CONFIG.ACCEL_LATE;
    const maxDist = (CONFIG.SPEED_KNEE + CONFIG.SPEED_MAX) / 2 * maxTime;
    if (rest >= maxDist) return kneeTime + maxTime + (rest - maxDist) / CONFIG.SPEED_MAX;
    const a = CONFIG.ACCEL_LATE / 2;
    return kneeTime + (-CONFIG.SPEED_KNEE + Math.sqrt(CONFIG.SPEED_KNEE * CONFIG.SPEED_KNEE + 4 * a * rest)) / (2 * a);
  }

  function setStartKm(km) {
    if (km <= 0) return;
    debugRun = true;
    distance = km * CONFIG.UNIT_PER_KM;
    distKm = km;
    elapsed = timeForDistance(distance);
    speed = speedAt(elapsed);
    const kotaState = CONFIG.getKotaState(km);
    lastCityIndex = kotaState.index;
    World.setThemeByIndex(kotaState.index);
    UI.updateCityChip(kotaState);
  }

  window.Game = {
    init,
    start,
    pause,
    resume,
    resetGame,
    step,
    stepMenu,
    requestLaneShift,
    simulateSpawn,
    getDistKm,
    getBestKm,
    getSpeed,
    isCrashed,
    getLaneX,
    setStartKm,
  };

})();