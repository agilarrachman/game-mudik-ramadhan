import * as THREE from 'three';
import { INGREDIENTS } from './data.js';
import { buatMakanan, composePlate } from './food/dishes.js';
import { renderFoodThumbnails } from './food/thumbs.js';
import { disposeFoodTextures, getWoodTextures, getCeramicTextures, prewarmFoodTextures } from './food/textures.js';
import { disposeVesselCache } from './food/vessels.js';
import { disposePartsCache } from './food/parts.js';
import { disposeCustomerCache } from './customer3d.js';

export { createCustomer3D, disposeCustomer3D, setCustomerExpression } from './customer3d.js';

const _geoCache = new Map();
const _matCache = new Map();
const _texCache = new Map();
const _dishThumbnails = {};
let _decodedThumbImages = new Map();
let _preloadPromise = null;
let _thumbsReady = false;
let _thumbProgressCb = null;
export function setThumbProgress(cb) { _thumbProgressCb = cb; }
let _urgent = false;

export { prewarmFoodTextures };

function getTex(key, creator) {
  if (!_texCache.has(key)) {
    const t = creator();
    t.colorSpace = THREE.SRGBColorSpace;
    _texCache.set(key, t);
  }
  return _texCache.get(key);
}

function getMat(key, creator) {
  if (!_matCache.has(key)) _matCache.set(key, creator());
  return _matCache.get(key);
}

function getGeo(key, creator) {
  if (!_geoCache.has(key)) _geoCache.set(key, creator());
  return _geoCache.get(key);
}

export function createWoodTexture() {
  const { map } = getWoodTextures('warm');
  return map;
}

export function createBambooTexture() {
  return getTex('bamboo_wall', () => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#E8D5B5';
    ctx.fillRect(0, 0, 256, 256);
    const step = 32;
    for (let y = 0; y < 256; y += step) {
      for (let x = 0; x < 256; x += step) {
        ctx.fillStyle = ((x / step) + (y / step)) % 2 === 0 ? '#DFC498' : '#C9A875';
        ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
        ctx.strokeStyle = 'rgba(109,76,65,0.2)';
        ctx.strokeRect(x, y, step, step);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 3);
    return tex;
  });
}

export function getSteamTexture() {
  return getTex('steam_radial', () => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 250, 238, 0.55)');
    grad.addColorStop(0.5, 'rgba(255, 248, 225, 0.22)');
    grad.addColorStop(1, 'rgba(255, 248, 225, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  });
}

export function createFood3D(id, opts = {}) {
  return buatMakanan(id, opts);
}

export { composePlate };

// Clone materials on first mutation so the shared cache stays untouched
export function setFoodDimmed(group, dimmed) {
  if (!group) return;
  group.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    if (obj.name === 'contactShadow') {
      obj.visible = !dimmed;
      return;
    }
    if (!obj.userData._clonedMat) {
      obj.userData._origMat = obj.material;
      obj.material = obj.material.clone();
      obj.userData._clonedMat = true;
    }
    if (dimmed) {
      obj.material.transparent = true;
      obj.material.opacity = 0.42;
      obj.material.color?.setScalar(0.55);
    } else {
      obj.material.transparent = obj.userData._origMat.transparent;
      obj.material.opacity = obj.userData._origMat.opacity;
      if (obj.userData._origMat.color) obj.material.color?.copy(obj.userData._origMat.color);
    }
    obj.material.needsUpdate = true;
  });
}

export function setFoodGhost(group, opacity = 0.85) {
  if (!group) return;
  group.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    if (obj.name === 'contactShadow') {
      obj.visible = false;
      return;
    }
    if (!obj.userData._clonedMat) {
      obj.userData._origMat = obj.material;
      obj.material = obj.material.clone();
      obj.userData._clonedMat = true;
    }
    obj.material.transparent = true;
    obj.material.opacity = opacity;
    obj.material.depthWrite = opacity >= 0.99;
    obj.material.needsUpdate = true;
  });
}

export function disposeClonedMaterials(group) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj.isMesh && obj.userData._clonedMat && obj.material) {
      obj.material.dispose();
      obj.material = obj.userData._origMat || obj.material;
      obj.userData._clonedMat = false;
    }
  });
}

export function getFallbackThumb(id) {
  const ing = INGREDIENTS.find(i => i.id === id);
  const label = (ing?.name || id || '?').slice(0, 2).toUpperCase();
  const bg = ing?.color || '#F9A825';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="${bg}" stroke="#6D4C41" stroke-width="4"/><text x="32" y="39" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="22" fill="#3E2723">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// When background=true (menu), render slowly in idle slices; otherwise finish ASAP for gameplay
export function preloadFoods(renderer, force = false, { background = false } = {}) {
  if (_thumbsReady && !force) return Promise.resolve(_dishThumbnails);
  if (!background) _urgent = true;
  if (_preloadPromise && !force) return _preloadPromise;
  if (force) { _preloadPromise = null; _thumbsReady = false; }

  _preloadPromise = renderFoodThumbnails(renderer, getFallbackThumb, { urgent: () => _urgent, onProgress: (i, n) => _thumbProgressCb?.(i, n) })
    .then(({ thumbnails, decodedImages }) => {
      Object.assign(_dishThumbnails, thumbnails);
      _decodedThumbImages = decodedImages;
      _thumbsReady = true;
      _urgent = false;
      return _dishThumbnails;
    })
    .catch((err) => {
      _urgent = false;
      console.warn('preloadFoods fallback:', err);
      for (const ing of INGREDIENTS) {
        if (!_dishThumbnails[ing.id]) _dishThumbnails[ing.id] = getFallbackThumb(ing.id);
      }
      return _dishThumbnails;
    });

  return _preloadPromise;
}

export function getDishThumbnails() {
  return _dishThumbnails;
}

export function getDecodedThumbnailImage(id) {
  return _decodedThumbImages.get(id) || null;
}

export function createPlate3D(radius = 0.56) {
  const g = new THREE.Group();
  const plateGeo = getGeo(`plate_warm_${radius}`, () => {
    const pts = [
      new THREE.Vector2(0, 0.004),
      new THREE.Vector2(radius * 0.54, 0.004),
      new THREE.Vector2(radius * 0.58, 0),
      new THREE.Vector2(radius * 0.62, 0),
      new THREE.Vector2(radius * 0.66, 0.015),
      new THREE.Vector2(radius * 0.92, 0.044),
      new THREE.Vector2(radius, 0.068),
      new THREE.Vector2(radius * 0.985, 0.078),
      new THREE.Vector2(radius * 0.94, 0.074),
      new THREE.Vector2(radius * 0.86, 0.052),
      new THREE.Vector2(radius * 0.60, 0.024),
      new THREE.Vector2(0, 0.024),
    ];
    const geo = new THREE.LatheGeometry(pts, 32);
    geo.computeVertexNormals();
    return geo;
  });

  const { map: ceramicMap } = getCeramicTextures();
  const plateMat = getMat('plate_warm_ceramic', () => new THREE.MeshPhysicalMaterial({
    map: ceramicMap,
    color: new THREE.Color('#F4E7C8'),
    roughness: 0.22,
    clearcoat: 0.68,
    clearcoatRoughness: 0.14,
  }));
  const plateMesh = new THREE.Mesh(plateGeo, plateMat);
  plateMesh.castShadow = true;
  plateMesh.receiveShadow = true;
  g.add(plateMesh);

  const rimGeo = getGeo(`plate_rim_${radius}`, () => new THREE.TorusGeometry(radius * 0.96, 0.012, 8, 36));
  const rimMat = getMat('plate_wood_gold_rim', () => new THREE.MeshStandardMaterial({
    color: new THREE.Color('#C88A32'),
    roughness: 0.30,
    metalness: 0.42,
  }));
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.074;
  g.add(rim);

  const innerRingGeo = getGeo(`plate_inner_ring_${radius}`, () => new THREE.RingGeometry(radius * 0.72, radius * 0.745, 32));
  const innerRing = new THREE.Mesh(innerRingGeo, rimMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.0255;
  g.add(innerRing);

  const hlGeo = getGeo(`plate_hl_${radius}`, () => new THREE.RingGeometry(radius * 1.02, radius * 1.13, 32));
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xF9A825, side: THREE.DoubleSide, transparent: true, opacity: 0.0 });
  const hl = new THREE.Mesh(hlGeo, hlMat);
  hl.rotation.x = -Math.PI / 2;
  hl.position.y = 0.012;
  hl.name = 'highlightRing';
  g.add(hl);

  return g;
}

export function disposeFoodCache() {
  _geoCache.forEach(g => g.dispose());
  _matCache.forEach(m => m.dispose());
  _texCache.forEach(t => t.dispose());
  _geoCache.clear();
  _matCache.clear();
  _texCache.clear();
  disposeVesselCache();
  disposeCustomerCache();
  disposePartsCache();
  disposeFoodTextures();
  _preloadPromise = null;
}