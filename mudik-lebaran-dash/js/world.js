(function () {
  'use strict';

  let scene;
  let roadSegments = [];
  let decorPool = [];
  let activeDeco = [];
  let clouds = [];
  let colorKey = 'jakarta';
  let propKey = 'jakarta';
  let landmarkSide = 1;
  let decoDist = 0;
  let landmarkDist = 0;
  let skydomeMesh = null;
  let sunMesh = null;
  let gate = null;
  let gateTexture = null;
  let gateBanner = null;

  let matRoad, matMarking, matGrass, matShoulder;

  const CITIES = {
    jakarta: {
      nama: 'Jakarta',
      skyTop: '#66B2FF', skyBtm: '#CCE5FF',
      grass: '#8ED04E', shoulder: '#6E7484', fog: '#C2DCF8',
      landmark: 'monas',
      props: ['ondel', 'bajaj', 'reklame_jkt', 'gedung_kota', 'lampu_kota', 'guardrail'],
    },
    cikampek: {
      nama: 'Cikampek',
      skyTop: '#78C2F5', skyBtm: '#D4EBF8',
      grass: '#7EC644', shoulder: '#6A707E', fog: '#D0E6D8',
      landmark: 'pabrik_cikampek',
      props: ['truk_parkir', 'sawah_luas', 'lumbung_padi', 'tiang_listrik', 'guardrail', 'pohon_rindang'],
    },
    cirebon: {
      nama: 'Cirebon',
      skyTop: '#70CAEC', skyBtm: '#CEEEF8',
      grass: '#88CE5E', shoulder: '#687280', fog: '#D4E8F0',
      landmark: 'gapura_keraton',
      props: ['patung_udang', 'mega_mendung', 'becak', 'tugu_pesisir', 'kelapa', 'guardrail'],
    },
    brebes: {
      nama: 'Brebes',
      skyTop: '#84C4E8', skyBtm: '#E4F0D8',
      grass: '#96D448', shoulder: '#6D7480', fog: '#E0E8D0',
      landmark: 'tugu_telur_asin',
      props: ['petak_bawang', 'karung_bawang', 'warung_telur', 'drum_jalan', 'pohon_rindang', 'guardrail'],
    },
    semarang: {
      nama: 'Semarang',
      skyTop: '#FFA464', skyBtm: '#FFD29A',
      grass: '#60A862', shoulder: '#6E6E78', fog: '#F6DEC2',
      landmark: 'lawang_sewu',
      props: ['kios_lumpia', 'lampu_kolonial', 'tugu_muda', 'lampion_sam', 'bukit_jauh', 'kelapa'],
    },
    surabaya: {
      nama: 'Surabaya',
      skyTop: '#FF7E4E', skyBtm: '#FFBE72',
      grass: '#72B648', shoulder: '#6A6C78', fog: '#FCE0C2',
      landmark: 'patung_suroboyo',
      props: ['bambu_runcing', 'gapura_kampung', 'rumah_joglo', 'pohon_beringin', 'lampion_ketupat', 'guardrail'],
    },
    kampung: {
      nama: 'Kampung Halaman',
      skyTop: '#FF9A6B', skyBtm: '#FFD0A0',
      grass: '#6FBE46', shoulder: '#7A7068', fog: '#FFD8B4',
      landmark: 'rumah_joglo',
      props: ['rumah_kampung', 'kelapa', 'bendera', 'sawah_luas', 'pohon_rindang', 'warung_telur', 'rumah_kampung', 'bambu_runcing'],
    },
  };

  const CITY_KEYS = ['jakarta', 'cikampek', 'cirebon', 'brebes', 'semarang', 'surabaya', 'kampung'];

  const DECO_SPACING = 8;
  const LANDMARK_SPACING = 160;
  const DECO_POOL_SIZE = 170;
  const GATE_RECYCLE_Z = 14;

  function hitungPosisiLateralAman(side, height, radius, layer) {
    const h = height || 1.0;
    const r = radius || 0.5;
    const minRequiredX = 8.0 + 0.8 * h + r;

    let xMin, xMax;
    if (layer === 'shoulder') {
      xMin = Math.max(8.0 + r, minRequiredX);
      xMax = Math.max(xMin + 1.2, 14.0);
    } else if (layer === 'middle') {
      xMin = Math.max(14.0 + r, minRequiredX);
      xMax = Math.max(xMin + 4.0, 40.0);
    } else {
      xMin = Math.max(45.0 + r, minRequiredX);
      xMax = 80.0;
    }

    const xDist = xMin + Math.random() * (xMax - xMin);
    return side * xDist;
  }

  function makeMat(hex, roughness, metalness) {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex).convertSRGBToLinear(),
      roughness: roughness !== undefined ? roughness : 0.8,
      metalness: metalness !== undefined ? metalness : 0.05,
    });
  }

  function initSky(sc) {
    const skyGeo = new THREE.SphereGeometry(180, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(CITIES.jakarta.skyTop).convertSRGBToLinear(),
      side: THREE.BackSide,
    });
    skydomeMesh = new THREE.Mesh(skyGeo, skyMat);
    sc.add(skydomeMesh);

    const sunGeo = new THREE.SphereGeometry(6, 16, 14);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xFFF9D2 });
    sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunMesh.position.set(-35, 45, -130);
    sc.add(sunMesh);

    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xFFFFFF, roughness: 0.9, flatShading: true,
    });
    for (let i = 0; i < 14; i++) {
      const cloud = new THREE.Group();
      const numPuffs = 3 + Math.floor(Math.random() * 3);
      for (let p = 0; p < numPuffs; p++) {
        const r = 2.0 + Math.random() * 2.2;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), cloudMat);
        puff.position.set((p - numPuffs / 2) * 2.2, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.5);
        cloud.add(puff);
      }
      cloud.position.set(
        (Math.random() - 0.5) * 120,
        25 + Math.random() * 20,
        -Math.random() * CONFIG.ROAD_LENGTH
      );
      cloud.userData.speedX = 0.4 + Math.random() * 0.6;
      sc.add(cloud);
      clouds.push(cloud);
    }
  }

  function updateSky(dt, speedZ) {
    if (!clouds) return;
    clouds.forEach(c => {
      c.position.x += c.userData.speedX * dt;
      c.position.z += speedZ * 0.15;
      if (c.position.x > 80) c.position.x = -80;
      if (c.position.z > 20) c.position.z -= CONFIG.ROAD_LENGTH + 20;
    });
  }

  function buatMonas() {
    const g = new THREE.Group();
    const whiteMat = makeMat('#F4F6F8', 0.5);
    const goldMat = makeMat('#FFD34D', 0.2, 0.4);
    const baseMat = makeMat('#8E98A8', 0.8);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.0, 1.2, 8), baseMat);
    base.position.y = 0.6;
    g.add(base);

    const cawan = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 2.2, 1.8, 8), whiteMat);
    cawan.position.y = 2.1;
    g.add(cawan);

    const tugu = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.2, 11.0, 8), whiteMat);
    tugu.position.y = 8.5;
    g.add(tugu);

    const topPlat = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.2, 0.6, 8), whiteMat);
    topPlat.position.y = 14.3;
    g.add(topPlat);

    const api = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 10), goldMat);
    api.scale.set(0.9, 2.0, 0.9);
    api.position.y = 16.0;
    g.add(api);

    g.userData.h = 17.5;
    g.userData.r = 5.0;
    return g;
  }

  function buatPabrikCikampek() {
    const g = new THREE.Group();
    const wallMat = makeMat('#5A90C8', 0.7);
    const roofMat = makeMat('#E06850', 0.6);
    const pipeMat = makeMat('#CCD4DC', 0.5);

    const bld = new THREE.Mesh(new THREE.SphereGeometry(3.5, 12, 8), wallMat);
    bld.scale.set(1.4, 0.8, 1.0);
    bld.position.y = 2.5;
    g.add(bld);

    for (let i = -1; i <= 1; i++) {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.2, 6), roofMat);
      roof.position.set(i * 2.2, 5.8, 0);
      g.add(roof);
    }

    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 10.0, 12), pipeMat);
    pipe.position.set(3.8, 5.0, 0);
    g.add(pipe);

    const ringMat = makeMat('#F0525C', 0.5);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.60, 1.2, 12), ringMat);
    ring.position.set(3.8, 8.5, 0);
    g.add(ring);

    g.userData.h = 10.5;
    g.userData.r = 5.5;
    return g;
  }

  function buatGapuraKeraton() {
    const g = new THREE.Group();
    const brickMat = makeMat('#C4483C', 0.85);
    const darkMat = makeMat('#7A2820', 0.9);

    [-2.2, 2.2].forEach(x => {
      for (let lvl = 0; lvl < 5; lvl++) {
        const w = 1.8 - lvl * 0.25;
        const tier = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), brickMat);
        tier.scale.set(w, 0.8, w * 0.8);
        tier.position.set(x, 0.8 + lvl * 1.5, 0);
        g.add(tier);
      }
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 6), darkMat);
      top.position.set(x, 8.6, 0);
      g.add(top);
    });

    g.userData.h = 9.5;
    g.userData.r = 3.8;
    return g;
  }

  function buatTuguTelurAsin() {
    const g = new THREE.Group();
    const baseMat = makeMat('#8DA0B0', 0.8);
    const eggMat = makeMat('#6EC4BC', 0.35);
    const yolkMat = makeMat('#FF9428', 0.25);

    const pilar = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 5.0, 10), baseMat);
    pilar.position.y = 2.5;
    g.add(pilar);

    const cawan = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 1.4, 1.0, 12), baseMat);
    cawan.position.y = 5.4;
    g.add(cawan);

    const telur = new THREE.Mesh(new THREE.SphereGeometry(2.0, 18, 14), eggMat);
    telur.scale.set(1.0, 1.4, 1.0);
    telur.position.set(0, 8.4, 0);
    g.add(telur);

    const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 10), yolkMat);
    yolk.position.set(0.6, 8.4, 1.2);
    g.add(yolk);

    g.userData.h = 11.5;
    g.userData.r = 2.8;
    return g;
  }

  function buatLawangSewu() {
    const g = new THREE.Group();
    const wallMat = makeMat('#EDEBE4', 0.6);
    const archMat = makeMat('#2A3A4A', 0.8);
    const roofMat = makeMat('#BA4A38', 0.7);

    const bld = new THREE.Mesh(new THREE.SphereGeometry(4.0, 14, 8), wallMat);
    bld.scale.set(1.6, 0.8, 0.7);
    bld.position.y = 3.2;
    g.add(bld);

    for (let r = 0; r < 2; r++) {
      for (let c = -3; c <= 3; c++) {
        const arch = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), archMat);
        arch.scale.set(0.5, 1.4, 0.1);
        arch.position.set(c * 1.4, 1.4 + r * 2.4, 2.7);
        g.add(arch);
      }
    }

    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.5, 3.0, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 7.5;
    roof.scale.set(1.2, 1.0, 0.7);
    g.add(roof);

    g.userData.h = 9.5;
    g.userData.r = 6.8;
    return g;
  }

  function buatPatungSuroboyo() {
    const g = new THREE.Group();
    const rockMat = makeMat('#707A84', 0.9);
    const suraMat = makeMat('#8EC0E4', 0.35);
    const boyoMat = makeMat('#4FA258', 0.65);
    const goldMat = makeMat('#FFD34D', 0.3);

    const karang = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 3.2, 4.0, 10), rockMat);
    karang.position.y = 2.0;
    g.add(karang);

    const hiu = new THREE.Mesh(new THREE.SphereGeometry(1.8, 14, 10), suraMat);
    hiu.scale.set(0.6, 1.8, 0.8);
    hiu.position.set(-0.4, 6.2, 0);
    hiu.rotation.z = -0.3;
    g.add(hiu);

    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.2, 4), suraMat);
    fin.position.set(-1.2, 6.6, 0);
    fin.rotation.z = Math.PI / 3;
    g.add(fin);

    const buaya = new THREE.Mesh(new THREE.SphereGeometry(1.8, 14, 10), boyoMat);
    buaya.scale.set(0.8, 0.6, 1.8);
    buaya.position.set(0.6, 4.2, 0);
    buaya.rotation.y = 0.5;
    g.add(buaya);

    g.userData.h = 8.8;
    g.userData.r = 3.5;
    return g;
  }

  function buatTiangLampu() {
    const g = new THREE.Group();
    const metalMat = makeMat('#5A6474', 0.5, 0.4);
    const lightMat = new THREE.MeshStandardMaterial({
      color: 0xFFF8D0, emissive: 0xFFF090, emissiveIntensity: 0.6,
    });
    const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 8), metalMat);
    tiang.position.y = 2.1;
    g.add(tiang);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 8), metalMat);
    arm.rotation.z = Math.PI / 3;
    arm.position.set(0.5, 4.1, 0);
    g.add(arm);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lightMat);
    bulb.position.set(1.0, 3.8, 0);
    g.add(bulb);

    g.userData.h = 4.3; g.userData.r = 1.0;
    return g;
  }

  function buatGuardrail() {
    const g = new THREE.Group();
    const railMat = makeMat('#D0D8E0', 0.4, 0.5);
    const postMat = makeMat('#7C8490', 0.6);

    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.8, 8), railMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = 0.55;
    g.add(rail);

    [-2.2, 0, 2.2].forEach(z => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8), postMat);
      post.position.set(0, 0.35, z);
      g.add(post);
    });

    g.userData.h = 0.8; g.userData.r = 0.5;
    return g;
  }

  function buatDrumJalan() {
    const g = new THREE.Group();
    const drumMat = makeMat('#F0525C', 0.6);
    const whiteMat = makeMat('#FFFFFF', 0.6);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.85, 12), drumMat);
    drum.position.y = 0.42;
    g.add(drum);

    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.25, 12), whiteMat);
    stripe.position.y = 0.42;
    g.add(stripe);

    g.userData.h = 0.9; g.userData.r = 0.4;
    return g;
  }

  function buatBajaj() {
    const g = new THREE.Group();
    const bodyMat = makeMat('#FF8A24', 0.35);
    const blackMat = makeMat('#1C1E24', 0.8);
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x94D2EE, roughness: 0.1, transparent: true, opacity: 0.8 });

    const cabin = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), bodyMat);
    cabin.scale.set(0.65, 0.65, 0.85);
    cabin.position.y = 0.65;
    g.add(cabin);

    const roof = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), blackMat);
    roof.scale.set(0.62, 0.22, 0.82);
    roof.position.y = 1.15;
    g.add(roof);

    const win = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), glassMat);
    win.scale.set(0.55, 0.28, 0.1);
    win.position.set(0, 0.85, -0.65);
    g.add(win);

    g.userData.h = 1.4; g.userData.r = 0.9;
    return g;
  }

  function buatBecak() {
    const g = new THREE.Group();
    const woodMat = makeMat('#3E8ED0', 0.7);
    const hoodMat = makeMat('#F0525C', 0.8);
    const frame = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), woodMat);
    frame.scale.set(0.9, 0.5, 1.2);
    frame.position.y = 0.45;
    g.add(frame);

    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), hoodMat);
    hood.scale.set(0.85, 0.7, 0.7);
    hood.position.set(0, 0.8, -0.2);
    g.add(hood);

    g.userData.h = 1.2; g.userData.r = 0.9;
    return g;
  }

  function buatOndelOndel() {
    const g = new THREE.Group();
    const redMat = makeMat('#E83845', 0.6);
    const robeMat = makeMat('#FFC83B', 0.8);
    const headDressMat = makeMat('#2E9E6B', 0.7);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 2.2, 12), robeMat);
    body.position.y = 1.1;
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), redMat);
    head.position.y = 2.4;
    g.add(head);

    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.8, 8), headDressMat);
    crown.position.y = 2.9;
    g.add(crown);

    g.userData.h = 3.3; g.userData.r = 0.8;
    return g;
  }

  function buatWarung(namaWarung, hexTenda) {
    const g = new THREE.Group();
    const tentMat = makeMat(hexTenda || '#2E9E6B', 0.75);
    const woodMat = makeMat('#8A5A30', 0.9);

    for (let x = -1; x <= 1; x += 2) {
      for (let z = -1; z <= 1; z += 2) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 6), woodMat);
        post.position.set(x * 1.4, 0.9, z * 1.1);
        g.add(post);
      }
    }

    const tent = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.2, 4), tentMat);
    tent.rotation.y = Math.PI / 4;
    tent.position.y = 2.4;
    tent.scale.set(1.1, 1.0, 0.9);
    g.add(tent);

    g.userData.h = 3.0; g.userData.r = 2.2;
    return g;
  }

  function buatReklame(pesan) {
    const g = new THREE.Group();
    const poleMat = makeMat('#667080', 0.5);
    const boardMat = makeMat('#FFFDF5', 0.4);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.5, 8), poleMat);
    pole.position.y = 2.25;
    g.add(pole);

    const board = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), boardMat);
    board.scale.set(2.4, 1.2, 0.12);
    board.position.set(0, 4.2, 0);
    g.add(board);

    g.userData.h = 4.8; g.userData.r = 2.5;
    return g;
  }

  function buatPohonRindang() {
    const g = new THREE.Group();
    const trunkMat = makeMat('#6E4A28', 0.9);
    const leafMat = makeMat('#4FA36B', 0.85);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 2.2, 10), trunkMat);
    trunk.position.y = 1.1;
    g.add(trunk);

    const leafMain = new THREE.Mesh(new THREE.SphereGeometry(1.8, 14, 10), leafMat);
    leafMain.position.y = 2.9;
    leafMain.scale.set(1.3, 0.85, 1.3);
    g.add(leafMain);

    g.userData.h = 4.5; g.userData.r = 2.5;
    return g;
  }

  function buatKelapa() {
    const g = new THREE.Group();
    const trunkMat = makeMat('#926838', 0.9);
    const leafMat = makeMat('#3CA058', 0.85);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.16, 4.2, 10), trunkMat);
    trunk.position.set(0.3, 2.1, 0);
    trunk.rotation.z = -0.14;
    g.add(trunk);

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), leafMat);
      leaf.scale.set(0.12, 0.10, 1.1);
      leaf.position.set(0.6 + Math.cos(ang) * 0.9, 4.3, Math.sin(ang) * 0.9);
      leaf.rotation.y = ang;
      leaf.rotation.z = 0.55;
      g.add(leaf);
    }

    g.userData.h = 4.8; g.userData.r = 1.8;
    return g;
  }

  function buatSawahBertingkat() {
    const g = new THREE.Group();
    const paddyMat = makeMat(CONFIG.COLOR.PADDY, 0.9);
    const dikeMat = makeMat('#8A6420', 0.9);

    for (let i = 0; i < 3; i++) {
      const terrace = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 3.5), paddyMat);
      terrace.rotation.x = -Math.PI / 2;
      terrace.position.set(i * 3.5, 0.05 + i * 0.15, 0);
      g.add(terrace);

      const dike = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), dikeMat);
      dike.scale.set(0.12, 0.08, 1.8);
      dike.position.set(i * 3.5 + 2.5, 0.1 + i * 0.15, 0);
      g.add(dike);
    }

    g.userData.h = 0.6; g.userData.r = 6.0;
    return g;
  }

  function buatPetakBawang() {
    const g = new THREE.Group();
    const soilMat = makeMat('#5C3D20', 0.95);
    const onionMat = makeMat('#8ED250', 0.85);

    const soil = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 4.0), soilMat);
    soil.rotation.x = -Math.PI / 2;
    soil.position.y = 0.02;
    g.add(soil);

    for (let r = -2; r <= 2; r++) {
      const row = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 4), onionMat);
      row.scale.set(0.2, 0.15, 1.8);
      row.position.set(r * 1.1, 0.12, 0);
      g.add(row);
    }

    g.userData.h = 0.3; g.userData.r = 3.5;
    return g;
  }

  function buatPatungUdang() {
    const g = new THREE.Group();
    const baseMat = makeMat('#707E8E', 0.8);
    const shrimpMat = makeMat('#FF6E52', 0.35);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 2.0, 8), baseMat);
    base.position.y = 1.0;
    g.add(base);

    const shrimp = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.32, 12, 16, Math.PI * 0.85), shrimpMat);
    shrimp.position.set(0, 2.8, 0);
    shrimp.rotation.z = Math.PI / 4;
    g.add(shrimp);

    g.userData.h = 4.2; g.userData.r = 1.8;
    return g;
  }

  function buatBambuRuncing() {
    const g = new THREE.Group();
    const bambooMat = makeMat('#86C444', 0.5);
    const goldMat = makeMat('#F0D048', 0.4);

    const heights = [4.8, 5.8, 6.8, 5.4, 4.4];
    [-1.2, -0.6, 0, 0.6, 1.2].forEach((x, idx) => {
      const h = heights[idx];
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, h, 8), bambooMat);
      stalk.position.set(x, h / 2, (idx % 2) * 0.3);
      g.add(stalk);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 8), goldMat);
      tip.position.set(x, h + 0.45, (idx % 2) * 0.3);
      g.add(tip);
    });

    g.userData.h = 7.8; g.userData.r = 2.0;
    return g;
  }

  function buatBukitJauh(warnaHex) {
    const g = new THREE.Group();
    const hillMat = makeMat(warnaHex || '#6FBF73', 0.9);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), hillMat);
    mesh.scale.set(12.0, 5.5, 12.0);
    mesh.position.y = 1.5;
    g.add(mesh);

    g.userData.h = 6.0; g.userData.r = 12.0;
    return g;
  }

  function buatRumahKampung() {
    const g = new THREE.Group();
    const wallMat = makeMat('#F2E2C0', 0.85);
    const roofMat = makeMat('#C4483C', 0.75);
    const woodMat = makeMat('#7A4E2A', 0.9);
    const glassMat = makeMat('#8EC8E8', 0.3);

    const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 2.6), wallMat);
    body.position.y = 0.9;
    g.add(body);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.5, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.15, 1.0, 0.95);
    roof.position.y = 2.55;
    g.add(roof);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, 0.08), woodMat);
    door.position.set(0, 0.6, 1.32);
    g.add(door);

    [-1, 1].forEach(side => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.08), glassMat);
      win.position.set(side * 1.0, 1.05, 1.32);
      g.add(win);
    });

    g.userData.h = 3.4; g.userData.r = 2.6;
    return g;
  }

  function buatRumahJoglo() {
    const g = new THREE.Group();
    const floorMat = makeMat('#9AA0A8', 0.85);
    const woodMat = makeMat('#7A4E2A', 0.85);
    const roofMat = makeMat('#B8503C', 0.7);
    const goldMat = makeMat('#FFD34D', 0.3, 0.4);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.4, 5.4), floorMat);
    floor.position.y = 0.2;
    g.add(floor);

    [-1, 1].forEach(x => {
      [-1, 1].forEach(z => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.6, 8), woodMat);
        pillar.position.set(x * 2.5, 1.7, z * 2.0);
        g.add(pillar);
      });
    });

    const lowRoof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 1.7, 4), roofMat);
    lowRoof.rotation.y = Math.PI / 4;
    lowRoof.scale.set(1.0, 1.0, 0.85);
    lowRoof.position.y = 3.5;
    g.add(lowRoof);

    const highRoof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.9, 4), roofMat);
    highRoof.rotation.y = Math.PI / 4;
    highRoof.scale.set(1.0, 1.0, 0.85);
    highRoof.position.y = 4.9;
    g.add(highRoof);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), goldMat);
    finial.position.y = 6.0;
    g.add(finial);

    g.userData.h = 6.3; g.userData.r = 4.4;
    return g;
  }

  function buatBendera() {
    const g = new THREE.Group();
    const poleMat = makeMat('#C8CDD4', 0.4, 0.5);
    const redMat = makeMat('#E8283C', 0.7);
    const whiteMat = makeMat('#FFFFFF', 0.7);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 5.2, 8), poleMat);
    pole.position.y = 2.6;
    g.add(pole);

    const red = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 0.04), redMat);
    red.position.set(0.75, 4.85, 0);
    g.add(red);

    const white = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 0.04), whiteMat);
    white.position.set(0.75, 4.43, 0);
    g.add(white);

    g.userData.h = 5.3; g.userData.r = 1.0;
    return g;
  }

  function buatPilarGapura(x) {
    const g = new THREE.Group();
    const stoneMat = makeMat('#F4EAD0', 0.8);
    const accentMat = makeMat('#C4483C', 0.75);
    const darkMat = makeMat('#7A2820', 0.85);
    const goldMat = makeMat('#FFD34D', 0.3, 0.4);
    const poleMat = makeMat('#C8CDD4', 0.4, 0.5);
    const redMat = makeMat('#E8283C', 0.7);
    const whiteMat = makeMat('#FFFFFF', 0.7);
    const dir = x < 0 ? -1 : 1;

    const parts = [
      [new THREE.BoxGeometry(2.0, 0.7, 2.0), accentMat, 0.35],
      [new THREE.BoxGeometry(1.3, 5.2, 1.3), stoneMat, 3.3],
      [new THREE.BoxGeometry(1.5, 0.3, 1.5), accentMat, 2.2],
      [new THREE.BoxGeometry(1.5, 0.3, 1.5), accentMat, 4.4],
      [new THREE.BoxGeometry(1.8, 0.4, 1.8), accentMat, 6.1],
    ];
    parts.forEach(([geo, mat, y]) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, 0);
      g.add(mesh);
    });

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.3, 4), darkMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(x, 6.95, 0);
    g.add(roof);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), goldMat);
    finial.position.set(x, 7.75, 0);
    g.add(finial);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 8), poleMat);
    pole.position.set(x, 8.9, 0);
    g.add(pole);

    const red = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.34, 0.04), redMat);
    red.position.set(x + dir * 0.65, 9.85, 0);
    g.add(red);

    const white = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.34, 0.04), whiteMat);
    white.position.set(x + dir * 0.65, 9.51, 0);
    g.add(white);

    return g;
  }

  function buatGapuraSelamatDatang() {
    const g = new THREE.Group();
    const accentMat = makeMat('#C4483C', 0.75);
    const darkMat = makeMat('#7A2820', 0.85);
    const goldMat = makeMat('#FFD34D', 0.3, 0.4);
    const pillarX = 5.7;

    g.add(buatPilarGapura(-pillarX));
    g.add(buatPilarGapura(pillarX));

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(pillarX * 2 - 1.2, 0.7, 1.0), accentMat);
    lintel.position.set(0, 5.35, 0);
    g.add(lintel);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.9, 0.3), darkMat);
    frame.position.set(0, 6.75, 0);
    g.add(frame);

    gateTexture = new THREE.CanvasTexture(document.createElement('canvas'));
    gateTexture.encoding = THREE.sRGBEncoding;
    gateTexture.anisotropy = 4;
    gateBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(9.4, 1.6),
      new THREE.MeshBasicMaterial({ map: gateTexture })
    );
    gateBanner.position.set(0, 6.75, 0.17);
    g.add(gateBanner);

    for (let i = -4; i <= 4; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 6), goldMat);
      spike.position.set(i * 1.1, 7.98, 0);
      g.add(spike);
    }

    const crown = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.3, 4), darkMat);
    crown.rotation.y = Math.PI / 4;
    crown.position.set(0, 8.6, 0);
    g.add(crown);

    const crownTip = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), goldMat);
    crownTip.position.set(0, 9.4, 0);
    g.add(crownTip);

    g.visible = false;
    return g;
  }

  function drawGateBanner() {
    const canvas = gateTexture.image;
    canvas.width = 1024;
    canvas.height = 176;
    const c = canvas.getContext('2d');
    c.fillStyle = '#2E9E6B';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.strokeStyle = '#FFF4DA';
    c.lineWidth = 8;
    c.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
    c.strokeStyle = '#FF9A3C';
    c.lineWidth = 3;
    c.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#FFF4DA';
    c.font = '700 84px Fredoka, Nunito, sans-serif';
    c.fillText(CONFIG.ARRIVAL.GATE_TITLE, canvas.width / 2, 74);
    c.fillStyle = '#FFD34D';
    c.font = '700 42px Fredoka, Nunito, sans-serif';
    c.fillText(CONFIG.ARRIVAL.GATE_SUBTITLE, canvas.width / 2, 130);
    gateTexture.needsUpdate = true;
  }

  function buatDekorasiObject(type) {
    let obj;
    switch (type) {
      case 'monas': obj = buatMonas(); break;
      case 'pabrik_cikampek': obj = buatPabrikCikampek(); break;
      case 'gapura_keraton': obj = buatGapuraKeraton(); break;
      case 'tugu_telur_asin': obj = buatTuguTelurAsin(); break;
      case 'lawang_sewu': obj = buatLawangSewu(); break;
      case 'patung_suroboyo': obj = buatPatungSuroboyo(); break;

      case 'lampu_kota':
      case 'lampu_kolonial': obj = buatTiangLampu(); break;
      case 'guardrail': obj = buatGuardrail(); break;
      case 'drum_jalan': obj = buatDrumJalan(); break;

      case 'bajaj': obj = buatBajaj(); break;
      case 'becak': obj = buatBecak(); break;
      case 'ondel': obj = buatOndelOndel(); break;
      case 'pohon_rindang':
      case 'pohon_beringin': obj = buatPohonRindang(); break;
      case 'kelapa': obj = buatKelapa(); break;
      case 'rumah_kampung': obj = buatRumahKampung(); break;
      case 'rumah_joglo': obj = buatRumahJoglo(); break;
      case 'bendera': obj = buatBendera(); break;
      case 'sawah_luas': obj = buatSawahBertingkat(); break;
      case 'petak_bawang': obj = buatPetakBawang(); break;
      case 'patung_udang': obj = buatPatungUdang(); break;
      case 'bambu_runcing': obj = buatBambuRuncing(); break;
      case 'warung_telur':
      case 'kios_lumpia':
      case 'lumbung_padi': obj = buatWarung('Warung Mudik', '#2E9E6B'); break;
      case 'reklame_jkt':
      case 'mega_mendung': obj = buatReklame('Mudik Lebaran'); break;

      case 'bukit_jauh':
      default: obj = buatBukitJauh(); break;
    }

    obj.userData.decoType = type;
    obj.visible = false;
    return obj;
  }

  const ALL_DECO_TYPES = [
    'monas', 'pabrik_cikampek', 'gapura_keraton', 'tugu_telur_asin', 'lawang_sewu', 'patung_suroboyo', 'rumah_joglo',
    'lampu_kota', 'guardrail', 'drum_jalan',
    'bajaj', 'becak', 'ondel', 'pohon_rindang', 'kelapa', 'sawah_luas', 'petak_bawang', 'patung_udang', 'bambu_runcing',
    'warung_telur', 'reklame_jkt', 'bukit_jauh', 'rumah_kampung', 'bendera'
  ];

  function initDecoPool(sc) {
    scene = sc;
    for (let i = 0; i < DECO_POOL_SIZE; i++) {
      const type = ALL_DECO_TYPES[i % ALL_DECO_TYPES.length];
      const obj = buatDekorasiObject(type);
      scene.add(obj);
      decorPool.push(obj);
    }
  }

  function getDecoFromPool(type) {
    for (let i = 0; i < decorPool.length; i++) {
      if (!decorPool[i].visible && decorPool[i].userData.decoType === type) {
        return decorPool[i];
      }
    }
    for (let i = 0; i < decorPool.length; i++) {
      if (!decorPool[i].visible) return decorPool[i];
    }
    return null;
  }

  function spawnLandmark(zPos, cityData) {
    const lmk = getDecoFromPool(cityData.landmark);
    if (!lmk) return;
    landmarkSide = -landmarkSide;
    const h = lmk.userData.h || 10.0;
    const r = lmk.userData.r || 4.0;
    const posX = hitungPosisiLateralAman(landmarkSide, h, r, 'middle');
    lmk.position.set(posX, 0, zPos);
    lmk.rotation.y = landmarkSide > 0 ? -0.3 : 0.3;
    lmk.visible = true;
    activeDeco.push(lmk);
  }

  function spawnDekorasi(zPos, cityData) {
    [-1, 1].forEach(side => {
      const shoulderType = Math.random() < 0.6 ? 'guardrail' : (Math.random() < 0.5 ? 'lampu_kota' : 'drum_jalan');
      const obj = getDecoFromPool(shoulderType);
      if (obj) {
        const h = obj.userData.h || 1.0;
        const r = obj.userData.r || 0.4;
        const posX = hitungPosisiLateralAman(side, h, r, 'shoulder');
        obj.position.set(posX, 0, zPos + (Math.random() - 0.5) * 4);
        obj.rotation.y = side > 0 ? Math.PI : 0;
        obj.visible = true;
        activeDeco.push(obj);
      }
    });

    [-1, 1].forEach(side => {
      const propTypes = cityData.props;
      const propType = propTypes[Math.floor(Math.random() * propTypes.length)];
      const obj = getDecoFromPool(propType);
      if (obj) {
        const h = obj.userData.h || 2.5;
        const r = obj.userData.r || 1.5;
        const posX = hitungPosisiLateralAman(side, h, r, 'middle');
        obj.position.set(posX, 0, zPos + (Math.random() - 0.5) * 8);
        obj.rotation.y = Math.random() * Math.PI * 2;
        obj.visible = true;
        activeDeco.push(obj);
      }
    });

    if (Math.random() < 0.45) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const hill = getDecoFromPool('bukit_jauh');
      if (hill) {
        const h = hill.userData.h || 6.0;
        const r = hill.userData.r || 12.0;
        const posX = hitungPosisiLateralAman(side, h, r, 'far');
        hill.position.set(posX, 0, zPos - 15 - Math.random() * 20);
        hill.rotation.y = Math.random() * Math.PI * 2;
        hill.visible = true;
        activeDeco.push(hill);
      }
    }
  }

  function recycleDekorasi(behindZ) {
    for (let i = activeDeco.length - 1; i >= 0; i--) {
      if (activeDeco[i].position.z > behindZ) {
        activeDeco[i].visible = false;
        activeDeco.splice(i, 1);
      }
    }
  }

  function initRoad(sc) {
    scene = sc;

    matRoad = new THREE.MeshStandardMaterial({
      color: new THREE.Color(CONFIG.COLOR.ROAD).convertSRGBToLinear(),
      roughness: 0.90, metalness: 0.05,
    });
    matMarking = new THREE.MeshStandardMaterial({
      color: new THREE.Color(CONFIG.COLOR.MARKING).convertSRGBToLinear(),
      roughness: 0.6,
    });
    matGrass = new THREE.MeshStandardMaterial({
      color: new THREE.Color(CITIES.jakarta.grass).convertSRGBToLinear(),
      roughness: 0.95,
    });
    matShoulder = new THREE.MeshStandardMaterial({
      color: new THREE.Color(CITIES.jakarta.shoulder).convertSRGBToLinear(),
      roughness: 0.90,
    });

    initSky(sc);

    const segLen = CONFIG.ROAD_LENGTH / CONFIG.ROAD_SEGMENTS;
    for (let i = 0; i < CONFIG.ROAD_SEGMENTS; i++) {
      const seg = _buatSegmenJalan(segLen);
      seg.position.z = -i * segLen;
      scene.add(seg);
      roadSegments.push({ group: seg, len: segLen });
    }

    initDecoPool(sc);

    gate = buatGapuraSelamatDatang();
    sc.add(gate);

    populateScenery('jakarta');
  }

  function populateScenery(key) {
    const city = CITIES[key] || CITIES.jakarta;
    for (let z = -15; z > -CONFIG.ROAD_LENGTH; z -= DECO_SPACING) {
      spawnDekorasi(z, city);
    }
    spawnLandmark(-120, city);
  }

  function _buatSegmenJalan(segLen) {
    const g = new THREE.Group();

    const road = new THREE.Mesh(new THREE.PlaneGeometry(CONFIG.ROAD_WIDTH, segLen), matRoad);
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    g.add(road);

    const shoulderW = 2.0;
    [-1, 1].forEach(side => {
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(shoulderW, segLen), matShoulder);
      sh.rotation.x = -Math.PI / 2;
      sh.position.x = side * (CONFIG.ROAD_WIDTH / 2 + shoulderW / 2);
      sh.position.y = -0.003;
      sh.receiveShadow = true;
      g.add(sh);
    });

    const grassW = 75;
    [-1, 1].forEach(side => {
      const gr = new THREE.Mesh(new THREE.PlaneGeometry(grassW, segLen), matGrass);
      gr.rotation.x = -Math.PI / 2;
      gr.position.x = side * (CONFIG.ROAD_WIDTH / 2 + shoulderW + grassW / 2);
      gr.position.y = -0.008;
      gr.receiveShadow = true;
      g.add(gr);
    });

    const stripCount = Math.floor(segLen / 6);
    for (let i = 0; i < stripCount; i++) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 3.5), matMarking);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(0, 0.005, -i * 6 - 1.0);
      g.add(strip);
    }

    const laneW = CONFIG.LANE_WIDTH;
    [-1, 1].forEach(side => {
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.12, segLen), matMarking);
      edge.rotation.x = -Math.PI / 2;
      edge.position.set(side * laneW * 1.5, 0.005, -segLen / 2 + 0.1);
      g.add(edge);
    });

    return g;
  }

  function updateRoad(deltaSpeed, dt) {
    dt = dt || 0.016;
    const segLen = CONFIG.ROAD_LENGTH / CONFIG.ROAD_SEGMENTS;
    const totalLen = segLen * CONFIG.ROAD_SEGMENTS;

    roadSegments.forEach(seg => {
      seg.group.position.z += deltaSpeed;
      if (seg.group.position.z > segLen * 1.5) {
        seg.group.position.z -= totalLen;
      }
    });

    recycleDekorasi(8.0);

    activeDeco.forEach(obj => {
      obj.position.z += deltaSpeed;
    });

    if (gate.visible) {
      gate.position.z += deltaSpeed;
      if (gate.position.z > GATE_RECYCLE_Z) gate.visible = false;
    }

    const frontZ = -CONFIG.SPAWN_DISTANCE;
    const city = CITIES[propKey] || CITIES.jakarta;

    decoDist += deltaSpeed;
    while (decoDist >= DECO_SPACING) {
      decoDist -= DECO_SPACING;
      spawnDekorasi(frontZ + decoDist - Math.random() * 6, city);
    }

    landmarkDist += deltaSpeed;
    if (landmarkDist >= LANDMARK_SPACING) {
      landmarkDist -= LANDMARK_SPACING;
      spawnLandmark(frontZ + landmarkDist, city);
    }

    updateSky(dt, deltaSpeed);
  }

  function spawnGate(zPos) {
    drawGateBanner();
    gate.position.set(0, 0, zPos);
    gate.visible = true;
    propKey = 'kampung';
    landmarkDist = LANDMARK_SPACING * 0.5;
  }

  function applyColors(key) {
    const city = CITIES[key];
    colorKey = key;
    if (scene && scene.fog) scene.fog.color.set(city.fog);
    if (skydomeMesh) skydomeMesh.material.color.set(city.skyTop);
    if (matGrass) matGrass.color.set(new THREE.Color(city.grass).convertSRGBToLinear());
    if (matShoulder) matShoulder.color.set(new THREE.Color(city.shoulder).convertSRGBToLinear());
  }

  function setThemeByIndex(idx, refill) {
    const key = CITY_KEYS[idx] || CITY_KEYS[0];
    propKey = key;
    if (refill) {
      activeDeco.forEach(obj => { obj.visible = false; });
      activeDeco.length = 0;
      populateScenery(key);
    }
    if (key === colorKey) return;
    applyColors(key);
  }

  function resetRoad() {
    const segLen = CONFIG.ROAD_LENGTH / CONFIG.ROAD_SEGMENTS;
    roadSegments.forEach((seg, i) => {
      seg.group.position.z = -i * segLen;
    });
    activeDeco.forEach(obj => { obj.visible = false; });
    activeDeco.length = 0;
    gate.visible = false;
    propKey = 'jakarta';
    landmarkSide = 1;
    decoDist = 0;
    landmarkDist = 0;
    applyColors('jakarta');
    populateScenery('jakarta');
  }

  window.World = {
    init: initRoad,
    update: updateRoad,
    spawnGate: spawnGate,
    setThemeByIndex: setThemeByIndex,
    reset: resetRoad,
    getCurrentCity: () => CITIES[colorKey] || CITIES.jakarta,
    hitungPosisiLateralAman: hitungPosisiLateralAman,
  };

})();