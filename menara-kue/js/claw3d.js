(function (global) {
  'use strict';

  let clawScene = null;
  let railGroup = null;
  let carriageGroup = null;
  let cableMesh = null;
  let clawHeadGroup = null;
  let shadowMesh = null;
  let carriageLamp = null;
  let hubMesh = null;

  const clawArms = [];

  // Reusable vectors untuk menghindari alokasi memori di render loop
  const _unitY = new THREE.Vector3(0, 1, 0);
  const _vA = new THREE.Vector3();
  const _vB = new THREE.Vector3();
  const _vDir = new THREE.Vector3();
  const _quat = new THREE.Quaternion();

  const MATS = {};
  function getMat(key, createFn) {
    if (!MATS[key]) MATS[key] = createFn();
    return MATS[key];
  }

  function initMaterials() {
    getMat('brass_rail', () => new THREE.MeshStandardMaterial({
      color: 0xD9A62E, roughness: 0.35, metalness: 0.65
    }));
    getMat('gold_trim', () => new THREE.MeshStandardMaterial({
      color: 0xFFD34D, roughness: 0.28, metalness: 0.75
    }));
    getMat('carriage_green', () => new THREE.MeshStandardMaterial({
      color: 0x2E9E6B, roughness: 0.50, metalness: 0.15
    }));
    getMat('steel_cable', () => new THREE.MeshStandardMaterial({
      color: 0xB8BCC2, roughness: 0.25, metalness: 0.85
    }));
    getMat('metal_arm', () => new THREE.MeshStandardMaterial({
      color: 0xC9CDD3, roughness: 0.35, metalness: 0.60
    }));
    getMat('rubber_tip', () => new THREE.MeshStandardMaterial({
      color: 0x3A3A3A, roughness: 0.85, metalness: 0.05
    }));
    getMat('lamp_yellow', () => new THREE.MeshStandardMaterial({
      color: 0xFFE066, emissive: 0xFFD033, emissiveIntensity: 0.9, roughness: 0.2
    }));
    getMat('wheel_dark', () => new THREE.MeshStandardMaterial({
      color: 0x22252A, roughness: 0.45, metalness: 0.70
    }));
  }

  const clawState = {
    visible: false,
    // 0 = mencengkeram erat, 1 = terbuka lebar
    openRatio: 0,
    enterOffset: 0,
    swingAngle: 0,
    prevCarriageX: 0,
    currentScale: 1.0,
    heldCakeTilt: 0,
    // Jarak cengkeram dari sumbu kue ke permukaan via raycast (null = fallback)
    grip: { front: null, back: null, left: null, right: null }
  };

  // Celah kecil agar ujung karet menempel di luar kue, bukan di dalam
  const GRIP_GAP = 0.02;
  const _raycaster = new THREE.Raycaster();
  const _rayOrigin = new THREE.Vector3();
  const _rayDir = new THREE.Vector3();

  // Ukur permukaan kue sebenarnya via raycast agar cengkeraman pas meski ada bevel/tier
  function fitToCake(cakeMesh, cakeHeight) {
    const g = clawState.grip;
    g.front = g.back = g.left = g.right = null;
    if (!cakeMesh) return;

    // Reset sementara transform agar raycast tidak terpengaruh posisi, skala, atau rotasi
    const savePos = cakeMesh.position.clone();
    const saveScale = cakeMesh.scale.clone();
    const saveRot = cakeMesh.rotation.clone();
    cakeMesh.position.set(0, 0, 0);
    cakeMesh.scale.set(1, 1, 1);
    cakeMesh.rotation.set(0, 0, 0);
    cakeMesh.updateMatrixWorld(true);

    // Ambil jarak terluar dari setengah tinggi hingga puncak untuk kue berlapis
    const FAR = 60;
    const heightFractions = [0.5, 0.6, 0.7, 0.8, 0.9, 0.97];
    const dirs = [
      ['front', 0, 1], ['back', 0, -1], ['left', -1, 0], ['right', 1, 0]
    ];
    dirs.forEach(([name, dx, dz]) => {
      let maxReach = null;
      heightFractions.forEach(f => {
        _rayOrigin.set(dx * FAR, cakeHeight * f, dz * FAR);
        _rayDir.set(-dx, 0, -dz);
        _raycaster.set(_rayOrigin, _rayDir);
        _raycaster.far = FAR * 2;
        const hits = _raycaster.intersectObject(cakeMesh, true);
        if (hits.length > 0) {
          const reach = FAR - hits[0].distance;
          if (maxReach === null || reach > maxReach) maxReach = reach;
        }
      });
      g[name] = maxReach;
    });

    cakeMesh.position.copy(savePos);
    cakeMesh.scale.copy(saveScale);
    cakeMesh.rotation.copy(saveRot);
    cakeMesh.updateMatrixWorld(true);
  }

  function initClaw(scene) {
    if (clawScene) return;
    clawScene = scene;
    initMaterials();

    railGroup = new THREE.Group();
    railGroup.name = 'clawRailGroup';

    const railGeo = new THREE.CylinderGeometry(0.14, 0.14, 60, 16);
    railGeo.rotateZ(Math.PI / 2);
    const railMesh = new THREE.Mesh(railGeo, MATS.brass_rail);
    railMesh.castShadow = true;
    railGroup.add(railMesh);

    const bracketGeo = new THREE.BoxGeometry(0.8, 1.2, 0.8);
    [-29.5, 29.5].forEach(bx => {
      const bMesh = new THREE.Mesh(bracketGeo, MATS.brass_rail);
      bMesh.position.set(bx, 0, 0);
      railGroup.add(bMesh);
    });

    scene.add(railGroup);

    carriageGroup = new THREE.Group();
    carriageGroup.name = 'clawCarriage';

    const carGeo = new THREE.BoxGeometry(1.4, 0.7, 0.7);
    const carBody = new THREE.Mesh(carGeo, MATS.carriage_green);
    carBody.castShadow = true;
    carriageGroup.add(carBody);

    const trimTopGeo = new THREE.BoxGeometry(1.44, 0.08, 0.74);
    const trimTop = new THREE.Mesh(trimTopGeo, MATS.gold_trim);
    trimTop.position.y = 0.32;
    carriageGroup.add(trimTop);

    const trimBottomGeo = new THREE.BoxGeometry(1.44, 0.08, 0.74);
    const trimBottom = new THREE.Mesh(trimBottomGeo, MATS.gold_trim);
    trimBottom.position.y = -0.32;
    carriageGroup.add(trimBottom);

    const wheelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    [-0.45, 0.45].forEach(wx => {
      const w = new THREE.Mesh(wheelGeo, MATS.wheel_dark);
      w.position.set(wx, 0.42, 0);
      carriageGroup.add(w);
    });

    const lampGeo = new THREE.SphereGeometry(0.11, 10, 8);
    carriageLamp = new THREE.Mesh(lampGeo, MATS.lamp_yellow);
    carriageLamp.position.set(0, 0, 0.38);
    carriageGroup.add(carriageLamp);

    scene.add(carriageGroup);

    const cableGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.0, 8);
    // Origin di pangkal bawah
    cableGeo.translate(0, 0.5, 0);
    cableMesh = new THREE.Mesh(cableGeo, MATS.steel_cable);
    cableMesh.castShadow = true;
    scene.add(cableMesh);

    clawHeadGroup = new THREE.Group();
    clawHeadGroup.name = 'clawHeadGroup';

    const hubGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.45, 20);
    hubMesh = new THREE.Mesh(hubGeo, MATS.brass_rail);
    hubMesh.castShadow = true;
    clawHeadGroup.add(hubMesh);

    const hubCapGeo = new THREE.CylinderGeometry(0.40, 0.52, 0.10, 16);
    const hubCap = new THREE.Mesh(hubCapGeo, MATS.gold_trim);
    hubCap.position.y = 0.25;
    clawHeadGroup.add(hubCap);

    buildClawArmSegments(clawHeadGroup);

    scene.add(clawHeadGroup);

    buildContactShadow(scene);

    setVisible(false);
  }

  function buildClawArmSegments(parentGroup) {
    clawArms.length = 0;

    const armDirections = [
      { name: 'front', dirX: 0, dirZ: 1, rotY: 0 },
      { name: 'back', dirX: 0, dirZ: -1, rotY: Math.PI },
      { name: 'left', dirX: -1, dirZ: 0, rotY: Math.PI / 2 },
      { name: 'right', dirX: 1, dirZ: 0, rotY: -Math.PI / 2 }
    ];

    armDirections.forEach(def => {
      const armGroup = new THREE.Group();
      armGroup.name = `clawArm_${def.name}`;

      const baseBallGeo = new THREE.SphereGeometry(0.15, 10, 8);
      const baseBall = new THREE.Mesh(baseBallGeo, MATS.gold_trim);
      armGroup.add(baseBall);

      const upperGeo = new THREE.CylinderGeometry(0.08, 0.075, 1.0, 10);
      // Origin di pangkal bawah
      upperGeo.translate(0, 0.5, 0);
      const upperMesh = new THREE.Mesh(upperGeo, MATS.metal_arm);
      upperMesh.castShadow = true;
      armGroup.add(upperMesh);

      const elbowBallGeo = new THREE.SphereGeometry(0.12, 10, 8);
      const elbowBall = new THREE.Mesh(elbowBallGeo, MATS.gold_trim);
      armGroup.add(elbowBall);

      const lowerGeo = new THREE.CylinderGeometry(0.075, 0.07, 1.0, 10);
      lowerGeo.translate(0, 0.5, 0);
      const lowerMesh = new THREE.Mesh(lowerGeo, MATS.metal_arm);
      lowerMesh.castShadow = true;
      armGroup.add(lowerMesh);

      const tipGeo = new THREE.BoxGeometry(0.18, 0.30, 0.12);
      const tipMesh = new THREE.Mesh(tipGeo, MATS.rubber_tip);
      tipMesh.castShadow = true;
      armGroup.add(tipMesh);

      parentGroup.add(armGroup);

      clawArms.push({
        def,
        group: armGroup,
        baseBall,
        upperMesh,
        elbowBall,
        lowerMesh,
        tipMesh
      });
    });
  }

  function orientSegment(mesh, pA, pB) {
    _vDir.subVectors(pB, pA);
    const len = _vDir.length();
    if (len < 1e-4) return;
    mesh.position.copy(pA);
    _vDir.normalize();
    _quat.setFromUnitVectors(_unitY, _vDir);
    mesh.quaternion.copy(_quat);
    mesh.scale.set(1, len, 1);
  }

  function updateClawPose(cakeWorldX, cakeWorldY, cakeHeight, cakeWidthNorm, elapsedSec, isMoving) {
    if (!clawHeadGroup || !clawState.visible) return;

    const scale = THREE.MathUtils.clamp(cakeWidthNorm / CONFIG.BASE_WIDTH, 0.65, 1.25);
    clawState.currentScale = scale;
    clawHeadGroup.scale.set(scale, scale, scale);

    const cakeWidthWorld = cakeWidthNorm * CONFIG.FIELD_UNITS;
    const cakeDepthWorld = cakeWidthWorld * 0.85;

    const railY = cakeWorldY + cakeHeight + 4.5;
    if (railGroup) {
      railGroup.position.set(0, railY, 0);
    }

    if (carriageGroup) {
      carriageGroup.position.set(cakeWorldX, railY, 0);
    }

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let swing = 0;
    if (isMoving && !reducedMotion) {
      const dx = cakeWorldX - clawState.prevCarriageX;
      const targetSwing = THREE.MathUtils.clamp(-dx * 0.40, -0.068, 0.068);
      clawState.swingAngle += (targetSwing - clawState.swingAngle) * 0.16;
      swing = clawState.swingAngle;
    } else {
      clawState.swingAngle *= 0.86;
      swing = clawState.swingAngle;
    }
    clawState.prevCarriageX = cakeWorldX;
    clawState.heldCakeTilt = swing;

    // Kepala capit dipasang kaku pada kerangka lokal kue agar tidak meleset saat miring
    const hubLocalY = cakeHeight + 0.35 + clawState.enterOffset;
    const sinT = Math.sin(swing);
    const cosT = Math.cos(swing);
    const hubX = cakeWorldX - hubLocalY * sinT;
    const hubY = cakeWorldY + hubLocalY * cosT;
    clawHeadGroup.position.set(hubX, hubY, 0);
    clawHeadGroup.rotation.z = swing;

    if (cableMesh) {
      const cableTopY = railY - 0.35;
      const cableBottomY = hubY + 0.25 * scale * cosT;
      _vA.set(hubX - 0.25 * scale * sinT, cableBottomY, 0);
      _vB.set(cakeWorldX, cableTopY, 0);
      orientSegment(cableMesh, _vA, _vB);
    }

    const halfH = cakeHeight * 0.5;
    const targetYLocal = -(0.35 + halfH) / scale;
    const shoulderYLocal = 0.35 / scale;

    const openDist = clawState.openRatio * 1.4;
    const openRise = clawState.openRatio * 0.7;
    const hubRimRadius = 0.52;
    const elbowOut = 0.30;

    clawArms.forEach(arm => {
      const isLR = (arm.def.name === 'left' || arm.def.name === 'right');
      let reachWorld = clawState.grip[arm.def.name];
      if (reachWorld == null) {
        // Fallback ke perkiraan bounding box + bevel maks 0.24
        reachWorld = (isLR ? cakeWidthWorld : cakeDepthWorld) * 0.5 + 0.24;
      }
      const reach = (reachWorld + GRIP_GAP) / scale;

      const pBaseX = arm.def.dirX * hubRimRadius;
      const pBaseY = -0.15;
      const pBaseZ = arm.def.dirZ * hubRimRadius;
      arm.baseBall.position.set(pBaseX, pBaseY, pBaseZ);

      // Siku di luar tepi dan di atas puncak agar lengan atas tidak menembus bevel
      const elbowR = Math.max(reach + elbowOut / scale, hubRimRadius + 0.1) + openDist * 0.7;
      const pElbowX = arm.def.dirX * elbowR;
      const pElbowY = shoulderYLocal + openRise * 0.5;
      const pElbowZ = arm.def.dirZ * elbowR;
      arm.elbowBall.position.set(pElbowX, pElbowY, pElbowZ);

      const pTargetX = arm.def.dirX * (reach + openDist);
      const pTargetY = targetYLocal + openRise;
      const pTargetZ = arm.def.dirZ * (reach + openDist);

      _vA.set(pBaseX, pBaseY, pBaseZ);
      _vB.set(pElbowX, pElbowY, pElbowZ);
      orientSegment(arm.upperMesh, _vA, _vB);

      _vA.set(pElbowX, pElbowY, pElbowZ);
      _vB.set(pTargetX, pTargetY, pTargetZ);
      orientSegment(arm.lowerMesh, _vA, _vB);

      // Geser keluar setengah ketebalan agar sisi dalam bantalan menempel di dinding
      const tipHalf = 0.06 / scale;
      arm.tipMesh.position.set(
        pTargetX + arm.def.dirX * tipHalf,
        pTargetY,
        pTargetZ + arm.def.dirZ * tipHalf
      );
      arm.tipMesh.rotation.y = arm.def.rotY;
      arm.tipMesh.rotation.x = -0.25;
    });
  }

  function buildContactShadow(scene) {
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d');
    const grad = sCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 128, 128);

    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(1, 1);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.visible = false;
    scene.add(shadowMesh);
  }

  function updateContactShadow(cakeWorldX, currentCakeY, targetY, cakeWidthWorld) {
    if (!shadowMesh) return;

    const distToTarget = Math.max(0, currentCakeY - targetY);
    const progress = THREE.MathUtils.clamp(1.0 - (distToTarget / 4.0), 0.0, 1.0);

    if (progress > 0.05) {
      shadowMesh.visible = true;
      shadowMesh.position.set(cakeWorldX, targetY + 0.02, 0);
      const shadowW = cakeWidthWorld * (0.85 + progress * 0.25);
      shadowMesh.scale.set(shadowW, 1, shadowW * 0.7);
      shadowMesh.material.opacity = progress * 0.48;
    } else {
      shadowMesh.visible = false;
    }
  }

  function hideContactShadow() {
    if (shadowMesh) shadowMesh.visible = false;
  }

  function setVisible(val) {
    clawState.visible = val;
    if (railGroup) railGroup.visible = val;
    if (carriageGroup) carriageGroup.visible = val;
    if (cableMesh) cableMesh.visible = val;
    if (clawHeadGroup) clawHeadGroup.visible = val;
  }

  function setOpenRatio(val) {
    clawState.openRatio = THREE.MathUtils.clamp(val, 0, 1);
  }

  function setEnterOffset(val) {
    clawState.enterOffset = val;
  }

  function getHeldCakeTilt() {
    return clawState.heldCakeTilt;
  }

  global.Claw3D = {
    initClaw,
    fitToCake,
    updateClawPose,
    updateContactShadow,
    hideContactShadow,
    setVisible,
    setOpenRatio,
    setEnterOffset,
    getHeldCakeTilt,
    getState: () => clawState
  };

  // Alias kompatibilitas
  global.Hand3D = {
    initHand: initClaw,
    fitToCake,
    updateHandPose: updateClawPose,
    updateContactShadow,
    hideContactShadow,
    setVisible,
    setOpenRatio,
    setEnterOffset,
    getHeldCookieTilt: getHeldCakeTilt,
    getState: () => clawState
  };

})(window);