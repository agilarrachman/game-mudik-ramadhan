import * as THREE from 'three';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';

const OUTFIT_COLORS = [0x2E7D32, 0x1565C0, 0xEF6C00, 0x8E24AA, 0x00838F, 0xD84315];
const SKIN_TONES = [0xE8BE96, 0xD7A47B, 0xC68E64, 0xF0CBB0];
const HAIR_COLORS = [0x1B1210, 0x2A1B14, 0x3B2A1E];
const HIJAB_COLORS = [0xFFF8E1, 0xF8BBD0, 0xB2DFDB, 0xD1C4E9];
const GOLD = 0xFFD54F;

const HEAD_RADIUS = 0.25;
const HEAD_SCALE = [0.94, 1.08, 0.98];
const HIJAB_SCALE = [1, 1.06, 0.93];
const NECK_Y = 0.9;
const FACE_Y = 0.2;
const EYE_X = 0.088;
const EYE_Y = 0.02;
const BROW_Y = 0.105;
const MOUTH_Y = -0.105;
const MOUTH_RADIUS = 0.042;
const SHOULDER_X = 0.3;
const SHOULDER_Y = 0.76;
const ELBOW_Y = -0.3;
const FOREARM_BEND = -0.95;

const MOODS = {
    neutral: { brow: 0, lift: 0, smile: 0.35, eyes: 1, energy: 1, tilt: 0, lean: 0, fidget: 0 },
    happy: { brow: 0.12, lift: 0.012, smile: 1, eyes: 0.78, energy: 1.5, tilt: 0.06, lean: -0.03, fidget: 0 },
    impatient: { brow: -0.28, lift: -0.004, smile: -0.2, eyes: 0.92, energy: 2.4, tilt: -0.05, lean: 0.04, fidget: 0.8 },
    angry: { brow: -0.5, lift: -0.01, smile: -0.75, eyes: 0.8, energy: 2.8, tilt: -0.08, lean: 0.1, fidget: 1 },
};

const geometryCache = new Map();
const materialCache = new Map();

function cached(cache, key, create) {
    if (!cache.has(key)) cache.set(key, create());
    return cache.get(key);
}

const geo = (key, create) => cached(geometryCache, key, create);

const lit = (color, roughness = 0.7, extra = {}) =>
    cached(materialCache, `lit_${color}_${roughness}_${JSON.stringify(extra)}`,
        () => new THREE.MeshStandardMaterial({ color, roughness, ...extra }));

const flat = (color, extra = {}) =>
    cached(materialCache, `flat_${color}_${JSON.stringify(extra)}`,
        () => new THREE.MeshBasicMaterial({ color, ...extra }));

const tint = (hex, amount) => new THREE.Color(hex).lerp(new THREE.Color(0xFFFFFF), amount).getHex();

const sphere = (key, radius, w = 12, h = 10) => geo(key, () => new THREE.SphereGeometry(radius, w, h));

const limb = (key, topRadius, bottomRadius, length) => geo(key, () => {
    const steps = 6;
    const quarter = i => (i / steps) * (Math.PI / 2);
    const points = [];
    for (let i = 0; i <= steps; i++) {
        points.push(new THREE.Vector2(bottomRadius * Math.sin(quarter(i)), -length - bottomRadius * Math.cos(quarter(i))));
    }
    for (let i = 0; i <= steps; i++) {
        points.push(new THREE.Vector2(topRadius * Math.cos(quarter(i)), topRadius * Math.sin(quarter(i))));
    }
    return new THREE.LatheGeometry(points, 16);
});

function smoothProfile(points, samples) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
    return curve.getPoints(samples).map(p => new THREE.Vector2(p.x, p.y));
}

const bar = (key, radius, length) => geo(key, () => {
    const g = new THREE.CapsuleGeometry(radius, length, 3, 6);
    g.rotateZ(Math.PI / 2);
    return g;
});

function surface(x, y, lift = 0) {
    const nx = x / (HEAD_RADIUS * HEAD_SCALE[0]);
    const ny = y / (HEAD_RADIUS * HEAD_SCALE[1]);
    const z = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * HEAD_RADIUS * HEAD_SCALE[2];
    return [x, y, z + lift];
}

function place(object, { pos, rot, scale }) {
    if (pos) object.position.set(...pos);
    if (rot) object.rotation.set(...rot);
    if (typeof scale === 'number') object.scale.setScalar(scale);
    else if (scale) object.scale.set(...scale);
    return object;
}

function part(container, geometry, material, transform = {}) {
    const mesh = place(new THREE.Mesh(geometry, material), transform);
    mesh.userData.static = true;
    container.add(mesh);
    return mesh;
}

function bake(container, castShadow = true) {
    const buckets = new Map();
    for (const mesh of container.children.filter(child => child.userData.static)) {
        mesh.updateMatrix();
        if (!buckets.has(mesh.material)) buckets.set(mesh.material, []);
        buckets.get(mesh.material).push(mesh.geometry.clone().applyMatrix4(mesh.matrix));
        container.remove(mesh);
    }
    for (const [material, geometries] of buckets) {
        const merged = new THREE.Mesh(mergeGeometries(geometries), material);
        merged.castShadow = castShadow && !material.transparent;
        merged.userData.ownsGeometry = true;
        container.add(merged);
        geometries.forEach(g => g.dispose());
    }
}

function resolveLook(archetypeId, seed) {
    const child = archetypeId === 'kid_boy' || archetypeId === 'kid_girl';
    const teen = archetypeId === 'teen';
    const elder = archetypeId === 'elder';
    const vip = archetypeId === 'vip';
    const female = archetypeId === 'kid_girl'
        || archetypeId === 'adult_f'
        || ((archetypeId === 'parent' || archetypeId === 'family') && seed % 2 === 1);

    return {
        child,
        teen,
        elder,
        vip,
        female,
        scale: child ? 0.86 : 1,
        skin: SKIN_TONES[seed % SKIN_TONES.length],
        outfit: vip ? GOLD : OUTFIT_COLORS[seed % OUTFIT_COLORS.length],
        hair: elder ? 0xECEFF1 : HAIR_COLORS[seed % HAIR_COLORS.length],
        hijab: vip ? GOLD : HIJAB_COLORS[seed % HIJAB_COLORS.length],
        mustache: !child && !teen && !female && (elder || seed % 3 !== 0),
        beard: elder,
        glasses: elder,
        headwear: female ? 'hijab' : teen ? 'hair' : 'peci',
    };
}

function createMaterials(look) {
    const gold = { metalness: 0.6 };
    return {
        skin: lit(look.skin, 0.62),
        cloth: lit(look.outfit, 0.72),
        trim: look.vip ? lit(GOLD, 0.3, gold) : lit(tint(look.outfit, 0.3), 0.7),
        button: lit(look.vip ? 0xFFF3C4 : 0xF5F5F5, 0.4),
        hair: lit(look.hair, 0.8),
        hijab: lit(look.hijab, 0.8, { side: THREE.DoubleSide }),
        peci: lit(look.elder ? 0xECEFF1 : 0x1A1A1A, 0.8),
        frame: lit(0x37474F, 0.4),
        lips: lit(0xA8453D, 0.5),
        sclera: lit(0xFAFAFA, 0.3),
        iris: lit(0x2B1B14, 0.4),
        glint: flat(0xFFFFFF),
        blush: flat(0xFF8A80, { transparent: true, opacity: 0.4, depthWrite: false }),
    };
}

const TORSO_PROFILE = smoothProfile(
    [[0.27, 0], [0.265, 0.2], [0.25, 0.42], [0.265, 0.6], [0.295, 0.74], [0.285, 0.84], [0.2, 0.915], [0.1, 0.95], [0.075, 0.97]],
    40
);
const TORSO_DEPTH = 0.72;

const createTorsoGeometry = () => new THREE.LatheGeometry(TORSO_PROFILE, 32);

const createPlacketGeometry = () => new THREE.LatheGeometry(
    TORSO_PROFILE.filter(p => p.y >= 0.34 && p.y <= 0.76).map(p => new THREE.Vector2(p.x + 0.004, p.y)),
    8,
    -0.07,
    0.14
);

const createDrapeGeometry = () => new THREE.LatheGeometry(
    smoothProfile([[0.15, 1.0], [0.185, 0.96], [0.245, 0.9], [0.31, 0.83], [0.335, 0.76], [0.33, 0.68], [0.3, 0.6], [0.285, 0.52]], 24),
    32
);

function torsoRadiusAt(y) {
    for (let i = 1; i < TORSO_PROFILE.length; i++) {
        const a = TORSO_PROFILE[i - 1];
        const b = TORSO_PROFILE[i];
        if (y >= a.y && y <= b.y) return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
    }
    return TORSO_PROFILE[TORSO_PROFILE.length - 1].x;
}

function buildChest(look, m) {
    const chest = new THREE.Group();

    const width = look.female ? 0.92 : 1;
    part(chest, geo('torso', createTorsoGeometry), m.cloth, { scale: [width, 1, TORSO_DEPTH] });
    part(chest, geo('neck', () => new THREE.CylinderGeometry(0.072, 0.085, 0.18, 14)), m.skin, { pos: [0, 0.9, 0] });

    if (look.female) {
        part(chest, geo('drape', createDrapeGeometry), m.hijab, { scale: [width, 1, 0.76] });
    } else {
        part(chest, geo('collar', () => new THREE.TorusGeometry(0.082, 0.017, 8, 20)), m.trim, { pos: [0, 0.972, 0], rot: [Math.PI / 2, 0, 0] });
        part(chest, geo('placket', createPlacketGeometry), m.trim, { scale: [1, 1, TORSO_DEPTH] });
        for (let i = 0; i < 4; i++) {
            const y = 0.68 - i * 0.1;
            part(chest, sphere('button', 0.013, 8, 6), m.button, { pos: [0, y, torsoRadiusAt(y) * TORSO_DEPTH + 0.007] });
        }
    }

    bake(chest);
    return chest;
}

function buildHeadwear(face, look, m) {
    if (look.headwear === 'hijab') {
        part(face, geo('hijabShell', () => new THREE.SphereGeometry(0.29, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.8)), m.hijab, { pos: [0, 0.02, -0.058], scale: HIJAB_SCALE });
        return;
    }

    if (look.headwear !== 'peci') {
        part(face, geo('hairCap', () => new THREE.SphereGeometry(0.262, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)), m.hair, { pos: [0, 0.01, 0], rot: [look.headwear === 'hair' ? -0.62 : -0.3, 0, 0], scale: HEAD_SCALE });
    }

    if (look.headwear === 'hair') {
        part(face, sphere('fringe', 0.12, 12, 8), m.hair, { pos: [0, 0.232, 0.13], rot: [0.3, 0, 0], scale: [1.6, 0.45, 0.8] });
        return;
    }

    part(face, geo('peci', () => new THREE.CylinderGeometry(0.19, 0.215, 0.14, 24)), m.peci, { pos: [0, 0.238, -0.01], rot: [-0.1, 0, 0] });
    if (look.vip) {
        part(face, geo('peciBand', () => new THREE.TorusGeometry(0.205, 0.012, 6, 24)), m.trim, { pos: [0, 0.172, -0.01], rot: [Math.PI / 2 - 0.1, 0, 0] });
    }
}

function buildFacialHair(face, look, m) {
    if (look.mustache) {
        for (const side of [-1, 1]) {
            part(face, bar('mustache', 0.014, 0.05), m.hair, { pos: surface(side * 0.03, -0.062, 0.012), rot: [0, 0, -side * 0.25] });
        }
    }
    if (look.beard) {
        part(face, sphere('beard', 0.1, 12, 10), m.hair, { pos: [0, -0.17, surface(0, -0.17)[2] - 0.045], scale: [1, 0.85, 0.6] });
    }
    if (look.glasses) {
        for (const side of [-1, 1]) {
            part(face, geo('lens', () => new THREE.TorusGeometry(0.048, 0.005, 6, 18)), m.frame, { pos: surface(side * EYE_X, EYE_Y, 0.03) });
        }
        part(face, geo('bridge', () => new THREE.BoxGeometry(0.04, 0.006, 0.006)), m.frame, { pos: surface(0, EYE_Y + 0.01, 0.032) });
    }
}

function buildEyes(m) {
    const eyes = new THREE.Group();
    eyes.position.y = EYE_Y;
    for (const side of [-1, 1]) {
        const [x, , z] = surface(side * EYE_X, EYE_Y, -0.008);
        part(eyes, sphere('sclera', 0.037, 14, 10), m.sclera, { pos: [x, 0, z], scale: [1.05, 1.05, 0.5] });
        part(eyes, sphere('iris', 0.023, 12, 8), m.iris, { pos: [x, 0, z + 0.012], scale: [1, 1, 0.5] });
        part(eyes, sphere('glint', 0.007, 6, 4), m.glint, { pos: [x + 0.007, 0.007, z + 0.024] });
    }
    bake(eyes, false);
    return eyes;
}

function buildBrow(side, m) {
    const brow = new THREE.Mesh(bar('brow', 0.011, 0.06), m.hair);
    place(brow, { pos: surface(side * 0.09, BROW_Y, 0.006), rot: [-0.15, side * 0.3, 0] });
    return brow;
}

function buildMouth(m) {
    const mouth = new THREE.Mesh(geo('mouth', () => {
        const g = new THREE.TorusGeometry(MOUTH_RADIUS, 0.0085, 6, 16, Math.PI);
        g.rotateZ(Math.PI);
        return g;
    }), m.lips);
    place(mouth, { pos: surface(0, MOUTH_Y, 0.004), rot: [0.2, 0, 0] });
    return mouth;
}

function buildHead(look, m) {
    const group = new THREE.Group();
    group.position.y = NECK_Y;
    if (look.child) group.scale.setScalar(1.12);

    const face = new THREE.Group();
    face.position.y = FACE_Y;
    group.add(face);

    part(face, geo('skull', () => new THREE.SphereGeometry(HEAD_RADIUS, 28, 20)), m.skin, { scale: HEAD_SCALE });
    part(face, sphere('chin', 0.07), m.skin, { pos: surface(0, -0.205, -0.045), scale: [1.1, 0.8, 0.9] });
    part(face, sphere('nose', 0.033, 10, 8), m.skin, { pos: surface(0, -0.03, 0.002), scale: [0.85, 1, 1] });
    for (const side of [-1, 1]) {
        part(face, sphere('ear', 0.045, 10, 8), m.skin, { pos: [side * 0.232, 0, -0.01], scale: [0.5, 1, 0.8] });
        part(face, sphere('blush', 0.04, 8, 6), m.blush, { pos: surface(side * 0.145, -0.04, -0.002), scale: [1.3, 0.75, 0.35] });
    }
    buildHeadwear(face, look, m);
    buildFacialHair(face, look, m);
    bake(face);

    const eyes = buildEyes(m);
    const browL = buildBrow(-1, m);
    const browR = buildBrow(1, m);
    const mouth = buildMouth(m);
    face.add(eyes, browL, browR, mouth);

    return { group, eyes, browL, browR, mouth };
}

function buildArm(side, look, m) {
    const arm = new THREE.Group();
    arm.position.set(side * SHOULDER_X * (look.female ? 0.93 : 1), SHOULDER_Y, 0);
    arm.rotation.z = side * 0.12;
    part(arm, limb('upperArm', 0.072, 0.058, -ELBOW_Y), m.cloth);
    bake(arm);

    const forearm = new THREE.Group();
    forearm.position.y = ELBOW_Y;
    forearm.rotation.set(FOREARM_BEND, 0, -side * 0.25);
    part(forearm, limb('forearm', 0.058, 0.046, 0.22), m.cloth);
    part(forearm, sphere('hand', 0.054), m.skin, { pos: [0, -0.3, 0], scale: [1, 1.25, 0.75] });
    bake(forearm);
    arm.add(forearm);

    return { arm, forearm, side };
}

function createRig(parts, seed) {
    const rig = {
        ...parts,
        phase: seed * 1.7,
        clock: 0,
        lastTime: 0,
        blinkAt: 1 + (seed % 5) * 0.7,
        blinkStart: -1,
        mood: { ...MOODS.neutral },
        target: MOODS.neutral,
    };
    updateRig(rig, 0.1);
    return rig;
}

function updateRig(rig, time) {
    const dt = Math.min(time - rig.lastTime, 0.1);
    if (dt < 0.004) return;
    rig.lastTime = time;

    const { mood, target } = rig;
    const blend = 1 - Math.exp(-dt * 8);
    for (const key in target) mood[key] += (target[key] - mood[key]) * blend;

    rig.clock += dt * mood.energy;
    const c = rig.clock + rig.phase;
    const breath = Math.sin(c * 1.5);

    rig.chest.scale.set(1 + breath * 0.006, 1 + breath * 0.012, 1 + breath * 0.006);
    rig.head.position.y = NECK_Y + breath * 0.004;
    rig.head.rotation.set(
        Math.sin(c * 0.8) * 0.03 + mood.lean,
        Math.sin(c * 0.45) * 0.16,
        Math.sin(c * 0.6) * 0.03 + mood.tilt
    );

    for (const { arm, forearm, side } of rig.arms) {
        arm.rotation.x = Math.sin(c * 0.8 + side) * 0.025;
        forearm.rotation.x = FOREARM_BEND + Math.sin(c * 5 + side * 1.5) * 0.08 * mood.fidget;
    }

    if (time >= rig.blinkAt) {
        rig.blinkStart = time;
        rig.blinkAt = time + 2.2 + Math.random() * 3;
    }
    const blinkProgress = (time - rig.blinkStart) / 0.16;
    const blink = blinkProgress >= 0 && blinkProgress <= 1 ? Math.sin(blinkProgress * Math.PI) : 0;
    rig.eyes.scale.y = Math.max(0.08, mood.eyes * (1 - blink * 0.92));

    rig.browL.rotation.z = mood.brow;
    rig.browR.rotation.z = -mood.brow;
    rig.browL.position.y = BROW_Y + mood.lift;
    rig.browR.position.y = BROW_Y + mood.lift;

    const curve = (Math.abs(mood.smile) < 0.08 ? 0.08 * (mood.smile < 0 ? -1 : 1) : mood.smile) * 0.6;
    rig.mouth.scale.set(1 + Math.max(mood.smile, 0) * 0.15, curve, 1);
    rig.mouth.position.y = MOUTH_Y + curve * MOUTH_RADIUS * 0.5;
}

function buildPerson(look, seed) {
    const m = createMaterials(look);
    const root = new THREE.Group();
    root.scale.setScalar(look.scale);

    const chest = buildChest(look, m);
    const head = buildHead(look, m);
    const arms = [buildArm(-1, look, m), buildArm(1, look, m)];
    root.add(chest, head.group, ...arms.map(({ arm }) => arm));

    const rig = createRig({ chest, head: head.group, eyes: head.eyes, browL: head.browL, browR: head.browR, mouth: head.mouth, arms }, seed);
    chest.children.find(child => child.isMesh).onBeforeRender = () => updateRig(rig, performance.now() / 1000);

    return { root, rig };
}

export function createCustomer3D(archetypeId, seed = 0) {
    const group = new THREE.Group();
    const main = buildPerson(resolveLook(archetypeId, seed), seed);
    group.add(main.root);
    const rigs = [main.rig];

    if (archetypeId === 'family') {
        const mini = buildPerson(resolveLook('kid_boy', seed + 1), seed + 1);
        mini.root.scale.multiplyScalar(0.72);
        mini.root.position.set(0.5, 0, 0.2);
        group.add(mini.root);
        rigs.push(mini.rig);
    }

    const glow = new THREE.Mesh(
        geo('glow', () => new THREE.RingGeometry(0.38, 0.48, 24)),
        new THREE.MeshBasicMaterial({ color: 0x66BB6A, side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.35;
    glow.name = 'customerGlow';
    group.add(glow);

    group.userData.glow = glow;
    group.userData.rigs = rigs;
    return group;
}

export function disposeCustomer3D(group) {
    group?.traverse(object => {
        if (object.userData.ownsGeometry) object.geometry.dispose();
    });
    group?.userData?.glow?.material?.dispose();
}

export function setCustomerExpression(group, mood) {
    const target = MOODS[mood] ?? MOODS.neutral;
    group?.userData?.rigs?.forEach(rig => { rig.target = target; });
}

export function disposeCustomerCache() {
    geometryCache.forEach(g => g.dispose());
    materialCache.forEach(m => m.dispose());
    geometryCache.clear();
    materialCache.clear();
}