/**
 * IF4EVER Procedural WebGL 3D Artifact & Rigid-Body Physics Engine
 * Powered by Three.js + cannon-es (100% procedural geometry & dynamic CanvasTexture bump engraving).
 *
 * Implements:
 *  - createEngravedTexture(symbol, options) -> 512x512 CanvasTexture for map & bumpMap (bumpScale: 0.04)
 *  - rollAstrodice(resultData, options)     -> 3 Dodecahedron dice (Planets, Signs, Houses)
 *  - rollAstragaloi(resultData, options)    -> 5 Asymmetric Greek Sheep Knucklebones (1.6 x 1.0 x 0.7)
 *  - castTokens(type, resultData, options)  -> Elder Futhark Runes 24+1 River Pebbles
 *  - splitYarrowStalks(resultData, options) -> 50 I Ching Yarrow Stalks Rapid 18-Change Sortilege + Live Tally HUD
 *  - rollLiuyaoCoins(resultData, options)   -> 3 Antique Brass Coins × 6 Sequential Throws (三錢起卦) + Live Tally HUD
 *  - spinMeihuaLuopan(resultData, options)  -> Pre-Heaven Bagua Luopan Dial + Song Counting-Rod Abacus (梅花易數)
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as CANNON from 'cannon-es';
import {
  LIUYAO_COIN_HEIGHT,
  LIUYAO_COIN_RADIUS,
  simulateLiuyaoSixThrows,
} from '../engines/liuyaoPhysics.js';

let stageInstance = null;

function resolveContainerAndArgs(arg1, arg2, arg3) {
  if (typeof HTMLElement !== 'undefined' && arg1 instanceof HTMLElement) {
    return { container: arg1, resultData: arg2 || {}, options: arg3 || {} };
  }
  const fallbackEl =
    typeof document !== 'undefined'
      ? document.getElementById('webgl-stage-mount') || document.getElementById('visual-stage')
      : null;
  return { container: fallbackEl, resultData: arg1 || {}, options: arg2 || {} };
}

function deterministicHash(str) {
  let h = 2166136261;
  const s = String(str ?? '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/* ==========================================================================
   DYNAMIC 512x512 INTAGLIO ENGRAVER (map + bumpMap @ bumpScale: 0.04)
   ========================================================================== */

const MATERIAL_PRESETS = {
  stone: { bg: '#DFDDD6', grain: '#C8C5BC', ink: '#161615', rough: 0.78, metal: 0.04 },
  obsidian: { bg: '#2C2D30', grain: '#3A3C40', ink: '#ECEAE2', groove: '#090909', rough: 0.42, metal: 0.14 },
  ivory: { bg: '#EFECE1', grain: '#DFD9C7', ink: '#1B1917', rough: 0.56, metal: 0.03 },
  bone: { bg: '#E7DFCE', grain: '#CFC3AA', ink: '#2A2118', rough: 0.66, metal: 0.02 },
  wood: { bg: '#C99E67', grain: '#A97C46', ink: '#23160B', rough: 0.72, metal: 0.02 },
  darkwood: { bg: '#6E4C2E', grain: '#53371F', ink: '#F3E5CE', groove: '#1E1107', rough: 0.68, metal: 0.04 },
  bamboo: { bg: '#D8C383', grain: '#BEA460', ink: '#7A1C14', rough: 0.62, metal: 0.03 },
  crimson: { bg: '#9E241B', grain: '#7A1811', ink: '#F5E7CE', groove: '#3A0805', rough: 0.48, metal: 0.06 },
  brass: { bg: '#C9A959', grain: '#AE8D3D', ink: '#1F1808', rough: 0.34, metal: 0.66 },
};

export function createEngravedTexture(symbol, options = {}) {
  const preset = MATERIAL_PRESETS[options.preset] || MATERIAL_PRESETS.stone;
  const bg = options.bg || preset.bg;
  const grainColor = options.grain || preset.grain;
  const ink = options.ink || preset.ink;
  const groove = options.groove || '#111111';
  const subLabel = options.subLabel || '';
  const fontSize = options.fontSize || (String(symbol ?? '').length > 3 ? 110 : 176);
  const borderShape = options.borderShape || 'square';
  const verticalText = Boolean(options.verticalText);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  let rngState = deterministicHash(`${symbol}-${options.preset || 'stone'}-${subLabel}`) || 1234567;
  const nextRand = () => {
    rngState ^= rngState << 13;
    rngState ^= rngState >>> 17;
    rngState ^= rngState << 5;
    return ((rngState >>> 0) % 10000) / 10000;
  };

  ctx.save();
  ctx.strokeStyle = grainColor;
  ctx.fillStyle = grainColor;

  if (options.preset === 'wood' || options.preset === 'darkwood' || options.preset === 'bamboo') {
    ctx.globalAlpha = 0.32;
    for (let i = 0; i < 42; i += 1) {
      const x = nextRand() * 512;
      ctx.lineWidth = 1 + nextRand() * 3.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + (nextRand() - 0.5) * 28, 170, x + (nextRand() - 0.5) * 28, 340, x, 512);
      ctx.stroke();
    }
  } else {
    ctx.globalAlpha = 0.25;
    for (let i = 0; i < 220; i += 1) {
      const x = nextRand() * 512;
      const y = nextRand() * 512;
      const r = 0.8 + nextRand() * 2.6;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  if (borderShape !== 'none' && symbol !== '') {
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    if (borderShape === 'circle') {
      ctx.beginPath();
      ctx.arc(256, 256, 214, 0, Math.PI * 2);
      ctx.stroke();
    } else if (borderShape === 'pentagon') {
      ctx.beginPath();
      for (let k = 0; k < 5; k += 1) {
        const ang = -Math.PI / 2 + (k * Math.PI * 2) / 5;
        const px = 256 + Math.cos(ang) * 196;
        const py = 256 + Math.sin(ang) * 196;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.strokeRect(28, 28, 456, 456);
    }
    ctx.restore();
  }

  if (symbol !== undefined && symbol !== null && String(symbol).length > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (verticalText) {
      const chars = Array.from(String(symbol));
      const vFont = Math.min(96, Math.floor(380 / Math.max(chars.length, 1)));
      ctx.font = `700 ${vFont}px "JetBrains Mono", "Pretendard Variable", serif`;
      const startY = 256 - ((chars.length - 1) * (vFont * 1.08)) / 2;
      chars.forEach((ch, idx) => {
        const cy = startY + idx * vFont * 1.08;
        ctx.lineWidth = 10;
        ctx.strokeStyle = groove;
        ctx.strokeText(ch, 256, cy);
        ctx.fillStyle = ink;
        ctx.fillText(ch, 256, cy);
      });
    } else {
      ctx.font = `700 ${fontSize}px "JetBrains Mono", "Pretendard Variable", sans-serif`;
      const mainY = subLabel ? 232 : 258;
      ctx.lineWidth = 12;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = groove;
      ctx.strokeText(String(symbol), 256, mainY);
      ctx.fillStyle = ink;
      ctx.fillText(String(symbol), 256, mainY);

      if (subLabel) {
        ctx.font = '600 40px "JetBrains Mono", "Pretendard Variable", monospace';
        ctx.lineWidth = 6;
        ctx.strokeText(String(subLabel), 256, 376);
        ctx.fillText(String(subLabel), 256, 376);
      }
    }
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createEngravedMaterial(symbol, options = {}) {
  const preset = MATERIAL_PRESETS[options.preset] || MATERIAL_PRESETS.stone;
  const tex = createEngravedTexture(symbol, options);
  return new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: tex,
    bumpScale: 0.04,
    roughness: options.roughness ?? preset.rough,
    metalness: options.metalness ?? preset.metal,
  });
}

/**
 * Builds an authentic antique Chinese square-holed brass coin material (方孔圓錢 · 乾隆通寶 / 背陰).
 */
function createChineseBrassCoinMaterial(isYangFace) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Patinated antique bronze field + bright raised brass outer rim & square hole rim
  ctx.fillStyle = isYangFace ? '#C7A552' : '#AE8D3E';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle patina speckles
  let rng = isYangFace ? 918273 : 546372;
  ctx.fillStyle = '#6E5620';
  ctx.globalAlpha = 0.24;
  for (let i = 0; i < 240; i += 1) {
    rng = Math.imul(rng ^ (rng >>> 15), 2246822519) >>> 0;
    const x = rng % 512;
    const y = (rng >>> 9) % 512;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Raised outer brass collar
  ctx.strokeStyle = '#DFC373';
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.arc(256, 256, 226, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#2B200B';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 206, 0, Math.PI * 2);
  ctx.stroke();

  // Central square hole (方孔) + raised square brass bezel
  const holeSize = 104;
  const half = holeSize / 2;
  ctx.strokeStyle = '#DFC373';
  ctx.lineWidth = 14;
  ctx.strokeRect(256 - half - 7, 256 - half - 7, holeSize + 14, holeSize + 14);

  ctx.fillStyle = '#191510';
  ctx.fillRect(256 - half, 256 - half, holeSize, holeSize);
  ctx.strokeStyle = '#090806';
  ctx.lineWidth = 4;
  ctx.strokeRect(256 - half, 256 - half, holeSize, holeSize);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (isYangFace) {
    // 4-character obverse (字 · 陽 = 3): 乾 (top), 隆 (bottom), 通 (right), 寶 (left)
    ctx.font = '700 66px "JetBrains Mono", "Pretendard Variable", serif';
    const glyphs = [
      ['乾', 256, 126],
      ['隆', 256, 386],
      ['寶', 124, 256],
      ['通', 388, 256],
    ];
    glyphs.forEach(([ch, gx, gy]) => {
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#241A08';
      ctx.strokeText(ch, gx, gy);
      ctx.fillStyle = '#F3DF9B';
      ctx.fillText(ch, gx, gy);
    });
  } else {
    // Reverse (背 · 陰 = 2): two symmetrical wave/Yin marks flanking the square hole
    ctx.strokeStyle = '#241A08';
    ctx.lineWidth = 10;
    [-118, 118].forEach((dx) => {
      ctx.beginPath();
      ctx.arc(256 + dx, 256, 34, -Math.PI * 0.42, Math.PI * 0.42, dx < 0);
      ctx.stroke();
    });
    ctx.font = '700 54px "JetBrains Mono", "Pretendard Variable", serif';
    ctx.fillStyle = '#241A08';
    ctx.fillText('陰', 256, 126);
    ctx.fillText('二', 256, 386);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  return new THREE.MeshStandardMaterial({
    map: texture,
    bumpMap: texture,
    bumpScale: 0.05,
    roughness: isYangFace ? 0.31 : 0.42,
    metalness: 0.68,
  });
}

/* ==========================================================================
   DODECAHEDRON GEOMETRY + CONVEX POLYHEDRON BUILDER
   ========================================================================== */

function createFacetedDodecahedron(radius = 0.78) {
  const geo = new THREE.DodecahedronGeometry(radius, 0);
  const posAttr = geo.attributes.position;
  const normAttr = geo.attributes.normal;
  const uvArray = new Float32Array(posAttr.count * 2);

  const faceNormals = [];
  const uniqueVerts = [];
  const vertKeyMap = new Map();

  const registerCannonVert = (v) => {
    const key = `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;
    if (vertKeyMap.has(key)) return vertKeyMap.get(key);
    const id = uniqueVerts.length;
    uniqueVerts.push(new CANNON.Vec3(v.x, v.y, v.z));
    vertKeyMap.set(key, id);
    return id;
  };

  const cannonFaces = [];

  for (let f = 0; f < 12; f += 1) {
    const base = f * 9;
    geo.addGroup(base, 9, f);

    const n = new THREE.Vector3().fromBufferAttribute(normAttr, base).normalize();
    faceNormals.push(n.clone());

    const center = new THREE.Vector3();
    const rawVerts = [];
    for (let i = 0; i < 9; i += 1) {
      const v = new THREE.Vector3().fromBufferAttribute(posAttr, base + i);
      rawVerts.push(v);
    }

    const cornerMap = new Map();
    rawVerts.forEach((v) => {
      const k = `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;
      if (!cornerMap.has(k)) cornerMap.set(k, v);
    });
    const corners = Array.from(cornerMap.values());
    corners.forEach((c) => center.add(c));
    center.divideScalar(corners.length);

    const refUp = Math.abs(n.y) < 0.92 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, -1);
    const tangentU = new THREE.Vector3().crossVectors(refUp, n).normalize();
    const tangentV = new THREE.Vector3().crossVectors(n, tangentU).normalize();

    let maxR = 0.001;
    corners.forEach((c) => {
      const rel = c.clone().sub(center);
      const dist = Math.hypot(rel.dot(tangentU), rel.dot(tangentV));
      if (dist > maxR) maxR = dist;
    });

    for (let i = 0; i < 9; i += 1) {
      const rel = rawVerts[i].clone().sub(center);
      const u = 0.5 + rel.dot(tangentU) / (maxR * 2.15);
      const v = 0.5 + rel.dot(tangentV) / (maxR * 2.15);
      uvArray[(base + i) * 2] = u;
      uvArray[(base + i) * 2 + 1] = v;
    }

    const anglePairs = corners.map((c) => {
      const rel = c.clone().sub(center);
      return {
        id: registerCannonVert(c),
        ang: Math.atan2(rel.dot(tangentV), rel.dot(tangentU)),
      };
    });
    anglePairs.sort((a, b) => a.ang - b.ang);
    cannonFaces.push(anglePairs.map((p) => p.id));
  }

  geo.setAttribute('uv', new THREE.BufferAttribute(uvArray, 2));

  const cannonShape = new CANNON.ConvexPolyhedron({
    vertices: uniqueVerts,
    faces: cannonFaces,
  });

  return { geo, faceNormals, cannonShape };
}

/* ==========================================================================
   PRE-SOLVED CANNON-ES RIGID-BODY TRAJECTORY RECORDER
   ========================================================================== */

const WORLD_UP = new THREE.Vector3(0, 1, 0);

function simulateRigidThrow(bodySpecs, steps = 175) {
  const world = new CANNON.World({
    gravity: new CANNON.Vec3(0, -22, 0),
  });
  world.defaultContactMaterial.friction = 0.42;
  world.defaultContactMaterial.restitution = 0.34;

  const ground = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(ground);

  const wallConfigs = [
    { pos: [0, 2, -4.6], rot: [0, 0, 0] },
    { pos: [0, 2, 4.6], rot: [0, Math.PI, 0] },
    { pos: [-5.4, 2, 0], rot: [0, Math.PI / 2, 0] },
    { pos: [5.4, 2, 0], rot: [0, -Math.PI / 2, 0] },
  ];
  wallConfigs.forEach((wc) => {
    const wall = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
    wall.position.set(wc.pos[0], wc.pos[1], wc.pos[2]);
    wall.quaternion.setFromEuler(wc.rot[0], wc.rot[1], wc.rot[2]);
    world.addBody(wall);
  });

  const bodies = bodySpecs.map((spec) => {
    const b = new CANNON.Body({
      mass: spec.mass ?? 1.2,
      shape: spec.shape,
      linearDamping: spec.linearDamping ?? 0.28,
      angularDamping: spec.angularDamping ?? 0.34,
    });
    b.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    if (spec.vel) b.velocity.set(spec.vel[0], spec.vel[1], spec.vel[2]);
    if (spec.angVel) b.angularVelocity.set(spec.angVel[0], spec.angVel[1], spec.angVel[2]);
    if (spec.quat) b.quaternion.set(spec.quat.x, spec.quat.y, spec.quat.z, spec.quat.w);
    world.addBody(b);
    return b;
  });

  const trajectories = bodies.map(() => []);

  for (let s = 0; s < steps; s += 1) {
    world.step(1 / 60);
    bodies.forEach((b, idx) => {
      trajectories[idx].push({
        pos: new THREE.Vector3(b.position.x, b.position.y, b.position.z),
        quat: new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w),
      });
    });
  }

  return trajectories;
}

function findTopFaceIndex(finalQuat, localNormals) {
  let bestIdx = 0;
  let bestDot = -Infinity;
  const worldNorm = new THREE.Vector3();
  localNormals.forEach((ln, idx) => {
    worldNorm.copy(ln).applyQuaternion(finalQuat);
    const d = worldNorm.dot(WORLD_UP);
    if (d > bestDot) {
      bestDot = d;
      bestIdx = idx;
    }
  });
  return { bestIdx, bestDot };
}

function assignOrderedFaces(allSymbols, targetSymbol, landedTopIdx, buildMatFn) {
  const targetIdxInList = Math.max(
    0,
    allSymbols.findIndex((s) => s.key === targetSymbol || s.glyph === targetSymbol)
  );
  const chosen = allSymbols[targetIdxInList] || allSymbols[0];
  const others = allSymbols.filter((_, i) => i !== targetIdxInList);

  const materials = new Array(allSymbols.length);
  materials[landedTopIdx] = buildMatFn(chosen, true);
  let ptr = 0;
  for (let f = 0; f < allSymbols.length; f += 1) {
    if (f === landedTopIdx) continue;
    materials[f] = buildMatFn(others[ptr % others.length], false);
    ptr += 1;
  }
  return materials;
}

/* ==========================================================================
   SINGLETON WEBGL STAGE & ANIMATION LOOP
   ========================================================================== */

const STAGE_PALETTE = {
  sceneBg: 0xf7f7f5,
  plinth: 0xffffff,
  rim: 0xe6e6e1,
  gridLine: 0xd8d8d5,
};

function disposeObject3D(root) {
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        m.map?.dispose();
        m.bumpMap?.dispose();
        m.dispose();
      });
    }
  });
}

export function ensure3DStage(container) {
  if (!container) return null;

  if (stageInstance && stageInstance.container === container) {
    stageInstance.resize();
    return stageInstance;
  }

  if (stageInstance) {
    stageInstance.dispose();
  }

  container.innerHTML = '';

  const palette = STAGE_PALETTE;
  const width = Math.max(container.clientWidth || 680, 280);
  const height = Math.max(container.clientHeight || 360, 240);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.sceneBg);

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
  const defaultCamPos = new THREE.Vector3(0, 7.6, 8.2);
  camera.position.copy(defaultCamPos);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const hud = document.createElement('div');
  hud.className = 'webgl-hud-overlay';
  hud.innerHTML = `
    <span class="webgl-hud-pill" data-hud-status>THREE.JS + CANNON-ES READY</span>
    <span class="webgl-hud-pill">DRAG: ORBIT · SCROLL: ZOOM · RIGHT-DRAG: PAN</span>
  `;
  container.appendChild(hud);
  const hudStatusEl = hud.querySelector('[data-hud-status]');

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minDistance = 3.2;
  controls.maxDistance = 18;
  controls.target.set(0, 0.35, 0);
  controls.update();

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x888880, 0.9);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
  keyLight.position.set(5, 11, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 26;
  keyLight.shadow.camera.left = -7;
  keyLight.shadow.camera.right = 7;
  keyLight.shadow.camera.top = 7;
  keyLight.shadow.camera.bottom = -7;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xfff6e5, 0.45);
  rimLight.position.set(-5, 6, -4);
  scene.add(rimLight);

  const floorGeo = new THREE.PlaneGeometry(14, 11);
  const floorMat = new THREE.MeshStandardMaterial({
    color: palette.plinth,
    roughness: 0.92,
    metalness: 0.02,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  const gridHelper = new THREE.GridHelper(11, 11, palette.gridLine, palette.gridLine);
  gridHelper.position.y = 0.004;
  scene.add(gridHelper);

  const artifactGroup = new THREE.Group();
  scene.add(artifactGroup);

  let animatedClips = [];
  let customTickFn = null;
  let playbackFrame = 0;
  let rafId = null;

  function clearSceneArtifacts() {
    animatedClips = [];
    customTickFn = null;
    playbackFrame = 0;
    container
      .querySelectorAll('[data-stage-custom-overlay]')
      .forEach((el) => el.remove());
    while (artifactGroup.children.length > 0) {
      const child = artifactGroup.children[0];
      artifactGroup.remove(child);
      disposeObject3D(child);
    }
  }

  function setHudText(text) {
    if (hudStatusEl && typeof text === 'string') {
      hudStatusEl.textContent = text;
    }
  }

  function setPlaybackFrame(nextFrame) {
    playbackFrame = Math.max(0, Math.floor(Number(nextFrame) || 0));
    if (typeof customTickFn === 'function') {
      customTickFn(playbackFrame);
    }
  }

  function setSceneContent({ meshesWithTrajectories = [], staticObjects = [], onTick = null, hudText = '' }) {
    clearSceneArtifacts();
    staticObjects.forEach((obj) => artifactGroup.add(obj));
    meshesWithTrajectories.forEach(({ mesh, trajectory }) => {
      artifactGroup.add(mesh);
      if (trajectory && trajectory.length > 0) {
        const frame = trajectory[0];
        mesh.position.copy(frame.pos);
        mesh.quaternion.copy(frame.quat);
        animatedClips.push({ mesh, trajectory });
      }
    });
    customTickFn = onTick;
    playbackFrame = 0;
    if (hudStatusEl && hudText) {
      hudStatusEl.textContent = hudText;
    }
  }

  function animate() {
    rafId = requestAnimationFrame(animate);

    if (animatedClips.length > 0) {
      let anyRunning = false;
      for (const clip of animatedClips) {
        const idx = Math.min(playbackFrame, clip.trajectory.length - 1);
        const f = clip.trajectory[idx];
        clip.mesh.position.copy(f.pos);
        clip.mesh.quaternion.copy(f.quat);
        if (playbackFrame < clip.trajectory.length - 1) {
          anyRunning = true;
        }
      }
      if (anyRunning) {
        playbackFrame += 1;
      } else {
        animatedClips = [];
      }
    }

    if (typeof customTickFn === 'function') {
      customTickFn(playbackFrame);
      if (animatedClips.length === 0) {
        playbackFrame += 1;
      }
    }

    controls.update();
    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(animate);

  const resizeObserver =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
  resizeObserver?.observe(container);

  function resize() {
    const w = Math.max(container.clientWidth || 680, 200);
    const h = Math.max(container.clientHeight || 360, 200);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function resetCamera(customPos = null, customTarget = null) {
    camera.position.copy(customPos || defaultCamPos);
    controls.target.copy(customTarget || new THREE.Vector3(0, 0.35, 0));
    controls.update();
  }

  function dispose() {
    if (rafId) cancelAnimationFrame(rafId);
    resizeObserver?.disconnect();
    clearSceneArtifacts();
    controls.dispose();
    floorGeo.dispose();
    floorMat.dispose();
    gridHelper.geometry.dispose();
    gridHelper.material.dispose();
    renderer.dispose();
    container.innerHTML = '';
    if (stageInstance?.container === container) {
      stageInstance = null;
    }
  }

  stageInstance = {
    container,
    setSceneContent,
    setHudText,
    setPlaybackFrame,
    resetCamera,
    resize,
    dispose,
  };

  return stageInstance;
}

export function reset3DCamera() {
  stageInstance?.resetCamera();
}

/* ==========================================================================
   1. ASTRODICE — 3 DODECAHEDRA (PLANET 12 / SIGN 12 / HOUSE 12)
   ========================================================================== */

const ASTRO_PLANET_FACES = [
  { key: 'Sun', glyph: '☉', label: 'SUN' },
  { key: 'Moon', glyph: '☽', label: 'MOON' },
  { key: 'Mercury', glyph: '☿', label: 'MERCURY' },
  { key: 'Venus', glyph: '♀', label: 'VENUS' },
  { key: 'Mars', glyph: '♂', label: 'MARS' },
  { key: 'Jupiter', glyph: '♃', label: 'JUPITER' },
  { key: 'Saturn', glyph: '♄', label: 'SATURN' },
  { key: 'Uranus', glyph: '♅', label: 'URANUS' },
  { key: 'Neptune', glyph: '♆', label: 'NEPTUNE' },
  { key: 'Pluto', glyph: '♇', label: 'PLUTO' },
  { key: 'N.Node', glyph: '☊', label: 'N.NODE' },
  { key: 'S.Node', glyph: '☋', label: 'S.NODE' },
];

const ASTRO_SIGN_FACES = [
  { key: 'Aries', glyph: '♈', label: 'ARIES' },
  { key: 'Taurus', glyph: '♉', label: 'TAURUS' },
  { key: 'Gemini', glyph: '♊', label: 'GEMINI' },
  { key: 'Cancer', glyph: '♋', label: 'CANCER' },
  { key: 'Leo', glyph: '♌', label: 'LEO' },
  { key: 'Virgo', glyph: '♍', label: 'VIRGO' },
  { key: 'Libra', glyph: '♎', label: 'LIBRA' },
  { key: 'Scorpio', glyph: '♏', label: 'SCORPIO' },
  { key: 'Sagittarius', glyph: '♐', label: 'SAGIT.' },
  { key: 'Capricorn', glyph: '♑', label: 'CAPRIC.' },
  { key: 'Aquarius', glyph: '♒', label: 'AQUAR.' },
  { key: 'Pisces', glyph: '♓', label: 'PISCES' },
];

const ASTRO_HOUSE_FACES = Array.from({ length: 12 }, (_, i) => ({
  key: `${i + 1}H`,
  glyph: String(i + 1),
  label: `HOUSE ${i + 1}`,
}));

export function rollAstrodice(arg1, arg2, arg3) {
  const { container, resultData } = resolveContainerAndArgs(arg1, arg2, arg3);
  const stage = ensure3DStage(container);
  if (!stage) return;

  const rollSet =
    Array.isArray(resultData.rolls) && resultData.rolls.length > 0
      ? resultData.rolls
      : [
          {
            planetGlyph: resultData.planetGlyph || resultData.planet || '☉',
            signGlyph: resultData.signGlyph || resultData.sign || '♈',
            house: resultData.house || '1H',
          },
        ];

  const isMulti = rollSet.length > 1;
  const dieRadius = isMulti ? 0.64 : 0.82;
  const diceDefs = [];
  const throwSpecs = [];

  rollSet.forEach((roll, rIdx) => {
    const pGlyph = roll.planetGlyph || '☉';
    const sGlyph = roll.signGlyph || '♈';
    const hCode = `${String(roll.house || '1H').replace(/H$/i, '')}H`;
    const zRow = isMulti ? (rIdx - (rollSet.length - 1) / 2) * 2.05 : 0;
    const seedNum = deterministicHash(`${pGlyph}-${sGlyph}-${hCode}-${rIdx}-${resultData.seed || ''}`);

    const d1 = createFacetedDodecahedron(dieRadius);
    const d2 = createFacetedDodecahedron(dieRadius);
    const d3 = createFacetedDodecahedron(dieRadius);

    diceDefs.push(
      { d: d1, faces: ASTRO_PLANET_FACES, target: pGlyph, preset: 'obsidian', fSize: 164 },
      { d: d2, faces: ASTRO_SIGN_FACES, target: sGlyph, preset: 'ivory', fSize: 164 },
      { d: d3, faces: ASTRO_HOUSE_FACES, target: hCode, preset: 'brass', fSize: 158 }
    );

    throwSpecs.push(
      {
        shape: d1.cannonShape,
        pos: [-2.35, 3.4 + rIdx * 0.35, zRow - 0.15],
        vel: [isMulti ? 0.15 : 0.55, -2.6, 0],
        angVel: [4.2 + (seedNum % 3), 3.1, -2.7],
      },
      {
        shape: d2.cannonShape,
        pos: [0.0, 3.8 + rIdx * 0.35, zRow + 0.15],
        vel: [0, -2.8, 0],
        angVel: [-3.6, 4.8, 2.9 + ((seedNum >> 3) % 3)],
      },
      {
        shape: d3.cannonShape,
        pos: [2.35, 3.6 + rIdx * 0.35, zRow - 0.1],
        vel: [isMulti ? -0.15 : -0.55, -2.5, 0],
        angVel: [3.3, -4.1, 3.8 + ((seedNum >> 6) % 3)],
      }
    );
  });

  const trajectories = simulateRigidThrow(throwSpecs, isMulti ? 175 : 160);

  const meshesWithTrajectories = diceDefs.map((def, idx) => {
    const traj = trajectories[idx];
    const topIdx = findTopFaceIndex(traj[traj.length - 1].quat, def.d.faceNormals).bestIdx;
    const mats = assignOrderedFaces(def.faces, def.target, topIdx, (f) =>
      createEngravedMaterial(f.glyph, { preset: def.preset, subLabel: f.label, borderShape: 'pentagon', fontSize: def.fSize })
    );
    const mesh = new THREE.Mesh(def.d.geo, mats);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { mesh, trajectory: traj };
  });

  const hudSummary = rollSet
    .map((r, i) => `${isMulti ? `#${i + 1}:` : ''}[ ${r.planetGlyph} · ${r.signGlyph} · ${String(r.house).replace(/H$/i, '')}H ]`)
    .join('  ');

  stage.setSceneContent({
    meshesWithTrajectories,
    hudText: `ASTRODICE ${isMulti ? `${rollSet.length}× MULTI-ROLL` : 'CAST'} · ${hudSummary}`,
  });
}

/* ==========================================================================
   2. GREEK ASTRAGALOI — 5 ASYMMETRIC SHEEP KNUCKLEBONES (1.6 x 1.0 x 0.7)
   ========================================================================== */

const ASTRAGALOI_VALID_FACES = [
  { key: '1', glyph: 'I · 1', label: 'CHIOS' },
  { key: '6', glyph: 'VI · 6', label: 'COOS' },
  { key: '3', glyph: 'III · 3', label: 'PLANUS' },
  { key: '4', glyph: 'IV · 4', label: 'KYLIKOS' },
];

export function rollAstragaloi(arg1, arg2, arg3) {
  const { container, resultData } = resolveContainerAndArgs(arg1, arg2, arg3);
  const stage = ensure3DStage(container);
  if (!stage) return;

  const rawBones =
    Array.isArray(resultData.bones) && resultData.bones.length === 5
      ? resultData.bones.map((b) => String(typeof b === 'object' ? b.v || b.value : b))
      : ['1', '3', '4', '6', '4'];

  const scale = 0.76;
  const lx = 1.6 * scale;
  const ly = 0.7 * scale;
  const lz = 1.0 * scale;
  const boneShape = new CANNON.Box(new CANNON.Vec3(lx / 2, ly / 2, lz / 2));

  let attempt = 0;
  let trajectories;
  const broadNormals = [
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, 0, -1),
  ];

  while (attempt < 8) {
    const specs = rawBones.map((_, i) => ({
      shape: boneShape,
      pos: [(i - 2) * 1.45, 3.3 + (i % 2) * 0.55, ((i % 3) - 1) * 0.55],
      vel: [(1 - (i % 3)) * 0.4, -2.5, ((i % 2) - 0.5) * 0.5],
      angVel: [1.1 + attempt * 0.4, 2.6 + i * 0.7, 5.8 + i * 1.3 + attempt * 0.9],
    }));
    trajectories = simulateRigidThrow(specs, 185);
    const allBroad = trajectories.every((traj) => {
      const fq = traj[traj.length - 1].quat;
      return findTopFaceIndex(fq, broadNormals).bestDot > 0.85;
    });
    if (allBroad) break;
    attempt += 1;
  }

  const endCapMat = createEngravedMaterial('', { preset: 'bone', borderShape: 'none' });

  const meshesWithTrajectories = rawBones.map((targetScore, i) => {
    const traj = trajectories[i];
    const finalQuat = traj[traj.length - 1].quat;
    const landedBroadIdx = findTopFaceIndex(finalQuat, broadNormals).bestIdx;

    const fourMats = assignOrderedFaces(ASTRAGALOI_VALID_FACES, targetScore, landedBroadIdx, (f) =>
      createEngravedMaterial(f.glyph, { preset: 'bone', subLabel: f.label, fontSize: 118 })
    );

    const boxMaterials = [
      endCapMat.clone(),
      endCapMat.clone(),
      fourMats[0],
      fourMats[1],
      fourMats[2],
      fourMats[3],
    ];

    const geo = new THREE.BoxGeometry(lx, ly, lz);
    const mesh = new THREE.Mesh(geo, boxMaterials);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { mesh, trajectory: traj };
  });

  stage.setSceneContent({
    meshesWithTrajectories,
    hudText: `ASTRAGALOI 5 KNUCKLEBONES (1.6×1.0×0.7) · [ ${rawBones.join(' - ')} ]`,
  });
}

/* ==========================================================================
   3. ELDER FUTHARK RUNES — 24+1 FLATTENED OVAL RIVER PEBBLES
   ========================================================================== */

export function castTokens(type, arg1, arg2, arg3) {
  const { container, resultData } = resolveContainerAndArgs(arg1, arg2, arg3);
  const stage = ensure3DStage(container);
  if (!stage) return;

  const runes =
    Array.isArray(resultData.runes) && resultData.runes.length > 0
      ? resultData.runes
      : resultData.tokens || [{ glyph: 'ᚠ', label: 'FEHU', isReversed: false }];

  const count = runes.length;
  const coords =
    count === 5
      ? [[0, 0], [-1.8, 0], [1.8, 0], [0, -1.6], [0, 1.6]]
      : count === 9
      ? Array.from({ length: 9 }, (_, i) => [((i % 3) - 1) * 1.9, (Math.floor(i / 3) - 1) * 1.65])
      : runes.map((_, i) => [(i - (count - 1) / 2) * Math.min(2.0, 7.6 / Math.max(count, 1)), 0]);

  const stoneShape = new CANNON.Cylinder(0.55, 0.55, 0.24, 16);
  const trajectories = simulateRigidThrow(
    runes.map((r, i) => {
      const q = new CANNON.Quaternion();
      if (r.isReversed) {
        q.setFromEuler(0, Math.PI, 0);
      }
      return {
        shape: stoneShape,
        pos: [coords[i][0], 2.2 + i * 0.28, coords[i][1]],
        quat: q,
        vel: [0, -3.0, 0],
        angVel: [0.15, 0, -0.15],
      };
    }),
    120
  );

  const meshesWithTrajectories = runes.map((r, i) => {
    const topMat = createEngravedMaterial(r.glyph || '□', {
      preset: 'stone',
      subLabel: r.label || '',
      borderShape: 'circle',
      fontSize: 185,
    });
    const sideMat = createEngravedMaterial('', { preset: 'stone', borderShape: 'none' });
    const geo = new THREE.CylinderGeometry(0.54, 0.58, 0.24, 28);
    geo.scale(0.86, 1, 1.14);
    const mesh = new THREE.Mesh(geo, [sideMat, topMat, sideMat.clone()]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { mesh, trajectory: trajectories[i] };
  });

  stage.setSceneContent({
    meshesWithTrajectories,
    hudText: `ELDER FUTHARK RUNE STONES · ${count} CAST`,
  });
}

/* ==========================================================================
   4. I CHING 50 YARROW STALKS — RAPID 18-CHANGE SORTILEGE (大衍五十 · 十八變)
   ========================================================================== */

function buildFallbackLineChanges(lineValue, lineNo = 1) {
  // Deterministic fallback 3-change trace whose remaining / 4 === lineValue
  // Change 1 extracts 5 or 9; Changes 2 & 3 extract 4 or 8.
  // Sum of 3 extractions = 49 - 4 * lineValue:
  //   9 -> 13 (5 + 4 + 4)
  //   8 -> 17 (9 + 4 + 4 or 5 + 8 + 4)
  //   7 -> 21 (9 + 8 + 4 or 5 + 8 + 8)
  //   6 -> 25 (9 + 8 + 8)
  const val = [6, 7, 8, 9].includes(lineValue) ? lineValue : 7;
  const extPlan =
    val === 9
      ? [5, 4, 4]
      : val === 8
      ? lineNo % 2 === 0
        ? [5, 8, 4]
        : [9, 4, 4]
      : val === 7
      ? lineNo % 2 === 0
        ? [5, 8, 8]
        : [9, 8, 4]
      : [9, 8, 8];

  let pool = 49;
  return extPlan.map((ext, idx) => {
    // Pick left so remL + remR + 1 === ext
    let left = Math.floor(pool * 0.46) + ((lineNo + idx) % 3);
    for (let probe = 6; probe <= pool - 6; probe += 1) {
      const rProbe = pool - probe - 1;
      const rl = probe % 4 === 0 ? 4 : probe % 4;
      const rr = rProbe % 4 === 0 ? 4 : rProbe % 4;
      if (1 + rl + rr === ext) {
        left = probe;
        break;
      }
    }
    const right = pool - left - 1;
    const remL = left % 4 === 0 ? 4 : left % 4;
    const remR = right % 4 === 0 ? 4 : right % 4;
    const extracted = 1 + remL + remR;
    const remaining = pool - extracted;
    const step = {
      changeIndex: idx + 1,
      poolBefore: pool,
      left,
      gwaeIl: 1,
      right,
      remL,
      remR,
      extracted,
      remaining,
    };
    pool = remaining;
    return step;
  });
}

export function splitYarrowStalks(arg1, arg2, arg3) {
  const { container, resultData } = resolveContainerAndArgs(arg1, arg2, arg3);
  const stage = ensure3DStage(container);
  if (!stage) return;

  const isEn = resultData.lang === 'en';
  const rawLines =
    Array.isArray(resultData.lines) && resultData.lines.length === 6
      ? resultData.lines
      : [7, 8, 9, 7, 6, 8];

  const linesData = rawLines.map((entry, idx) => {
    if (entry && typeof entry === 'object') {
      const lv = Number(entry.lineValue ?? entry.value ?? 7);
      const changes =
        Array.isArray(entry.changes) && entry.changes.length === 3
          ? entry.changes
          : buildFallbackLineChanges(lv, idx + 1);
      const finalStalks = Number(entry.finalStalks ?? changes[2].remaining ?? lv * 4);
      return { lineIndex: idx + 1, lineValue: lv, finalStalks, changes };
    }
    const lv = Number(entry) || 7;
    const changes = buildFallbackLineChanges(lv, idx + 1);
    return { lineIndex: idx + 1, lineValue: lv, finalStalks: lv * 4, changes };
  });

  const lineValues = linesData.map((d) => d.lineValue);

  // Center the yarrow mat on the left-center of the plinth so the right-side tally overlay never obscures stalks
  const centerX = -1.65;
  const activeZ = 0.72;
  const trayZ = -1.52;
  const taijiZ = -2.58;

  const rootGroup = new THREE.Group();

  // Subtle ritual mat border + 3 darkwood remainder trays (1변·2변·3변 귀기함) + Taiji stalk rest
  const borderMat = new THREE.MeshBasicMaterial({ color: 0xb9b2a4, side: THREE.DoubleSide });
  const matFrameOuter = new THREE.Mesh(new THREE.RingGeometry(2.68, 2.74, 4), borderMat);
  matFrameOuter.rotation.x = -Math.PI / 2;
  matFrameOuter.rotation.z = Math.PI / 4;
  matFrameOuter.position.set(centerX, 0.005, 0.45);
  rootGroup.add(matFrameOuter);

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x583b22,
    roughness: 0.72,
    metalness: 0.05,
  });
  const crimsonSilkMat = new THREE.MeshStandardMaterial({
    color: 0x8f2219,
    roughness: 0.55,
    metalness: 0.08,
  });

  // Taiji 1-stalk stand (태극 일책 거치대)
  const taijiRest = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.07, 0.24), darkWoodMat);
  taijiRest.position.set(centerX, 0.035, taijiZ);
  taijiRest.castShadow = true;
  taijiRest.receiveShadow = true;
  const taijiPillowL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.28), crimsonSilkMat);
  taijiPillowL.position.set(centerX - 1.1, 0.065, taijiZ);
  const taijiPillowR = taijiPillowL.clone();
  taijiPillowR.position.set(centerX + 1.1, 0.065, taijiZ);
  rootGroup.add(taijiRest, taijiPillowL, taijiPillowR);

  // 3 Remainder Trays for 1st, 2nd, 3rd Change (귀기 3변 트레이)
  const trayOffsetsX = [-1.52, 0, 1.52];
  trayOffsetsX.forEach((dx) => {
    const trayBase = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.04, 0.52), darkWoodMat);
    trayBase.position.set(centerX + dx, 0.02, trayZ);
    trayBase.receiveShadow = true;
    rootGroup.add(trayBase);
  });

  // 50 Bamboo Yarrow Stalks (1 Taiji + 49 Active Sortilege Stalks)
  const stalkGeo = new THREE.CylinderGeometry(0.021, 0.021, 2.48, 8);
  stalkGeo.rotateX(Math.PI / 2);

  const bambooShades = [
    new THREE.MeshStandardMaterial({ color: 0xd4be7a, roughness: 0.58, metalness: 0.03 }),
    new THREE.MeshStandardMaterial({ color: 0xc7af69, roughness: 0.62, metalness: 0.03 }),
    new THREE.MeshStandardMaterial({ color: 0xdec989, roughness: 0.55, metalness: 0.03 }),
  ];
  const gwaeIlMat = new THREE.MeshStandardMaterial({
    color: 0xb53727,
    roughness: 0.48,
    metalness: 0.06,
  });

  // Stalk #0: Taiji (태극 1책 — 불용, 거치대에 고정)
  const taijiStalk = new THREE.Mesh(stalkGeo, gwaeIlMat);
  taijiStalk.rotation.y = Math.PI / 2;
  taijiStalk.position.set(centerX, 0.145, taijiZ);
  taijiStalk.castShadow = true;
  rootGroup.add(taijiStalk);

  // Stalks #1..#49: Active 49 stalks
  const activeStalks = [];
  for (let i = 0; i < 49; i += 1) {
    const mesh = new THREE.Mesh(stalkGeo, bambooShades[i % bambooShades.length]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rootGroup.add(mesh);
    activeStalks.push(mesh);
  }

  // Precompute deterministic start/end poses for all 49 stalks across every phase of all 6 lines!
  // Each line = 3 changes × 22 frames (split+gwaeIl 7f, mod4-extract 8f, tray-sweep+regather 7f) + 11f ÷4 bundle hold = 77 frames/line
  // Total playback = 77 * 6 = 462 frames (~7.6s at 60fps — brisk, legible, ritualistic)
  const CHANGE_FRAMES = 22;
  const BUNDLE_HOLD_FRAMES = 11;
  const LINE_STRIDE = CHANGE_FRAMES * 3 + BUNDLE_HOLD_FRAMES; // 77 frames
  const TOTAL_PLAYBACK_FRAMES = LINE_STRIDE * 6; // 462 frames

  function makeCenterGatherTargets(poolCount, extractedSlots) {
    const poses = new Array(49);
    for (let i = 0; i < 49; i += 1) {
      const traySlot = extractedSlots[i];
      if (traySlot) {
        poses[i] = traySlot;
      } else {
        const spread = (i - (poolCount - 1) / 2) * 0.036;
        const layer = (i % 3) * 0.026;
        poses[i] = {
          x: centerX + spread,
          y: 0.032 + layer,
          z: activeZ,
          ry: ((i % 5) - 2) * 0.012,
        };
      }
    }
    return poses;
  }

  function makeTrayPose(changeIdx, localExtractedIdx, totalExtracted) {
    const trayX = centerX + trayOffsetsX[changeIdx];
    const zOffset = (localExtractedIdx - (totalExtracted - 1) / 2) * 0.044;
    const yLayer = Math.floor(localExtractedIdx / 5) * 0.034;
    return {
      x: trayX,
      y: 0.068 + yLayer,
      z: trayZ + zOffset,
      ry: Math.PI / 2 + ((localExtractedIdx % 3) - 1) * 0.02,
    };
  }

  // Build per-line keyframe snapshots for the 49 stalks:
  // Snapshots per line:
  //   s0: initial 49 gathered at center
  //   For c = 0, 1, 2:
  //     splitPose: Left heap + Gwae-Il(1) lifted at center + Right heap
  //     remPose:   Left groups-of-4 + (Gwae-Il + remL + remR pulled forward) + Right groups-of-4
  //     gatherPose: Extracted laid into tray[c], remaining gathered at center
  //   bundlePose: Final 24/28/32/36 stalks arranged into 6/7/8/9 distinct 4-stalk packets!
  const lineKeyframes = linesData.map((lineObj) => {
    const extractedSlots = new Array(49).fill(null);
    const initialGather = makeCenterGatherTargets(49, extractedSlots);
    const changeSnaps = [];

    let activePool = 49;
    for (let c = 0; c < 3; c += 1) {
      const ch = lineObj.changes[c];
      const leftN = ch.left;
      const rightN = ch.right;
      const remL = ch.remL;
      const remR = ch.remR;

      // Index layout inside [0 .. activePool - 1]:
      //   [0 .. leftN - remL - 1]         -> surviving Left stalks (multiple of 4)
      //   [leftN - remL .. leftN - 1]     -> remL extracted from Left
      //   [leftN]                         -> Gwae-Il (掛一 = 1)
      //   [leftN + 1 .. activePool - 1 - remR] -> surviving Right stalks (multiple of 4)
      //   [activePool - remR .. activePool - 1] -> remR extracted from Right
      // Notice wait: to keep surviving stalks contiguous [0 .. ch.remaining - 1] for the next change,
      // we assign surviving Left to [0 .. leftN - remL - 1], surviving Right to [leftN - remL .. ch.remaining - 1],
      // and extracted stalks to [ch.remaining .. activePool - 1]!
      const survLeftCount = leftN - remL;
      const survRightCount = rightN - remR;
      const gwaeIdx = ch.remaining; // 1 stalk
      const remLStart = ch.remaining + 1; // remL stalks
      const remRStart = ch.remaining + 1 + remL; // remR stalks

      const splitPose = new Array(49);
      const remPose = new Array(49);

      const leftCenterX = centerX - 1.28;
      const rightCenterX = centerX + 1.28;

      for (let i = 0; i < 49; i += 1) {
        if (extractedSlots[i]) {
          splitPose[i] = extractedSlots[i];
          remPose[i] = extractedSlots[i];
          continue;
        }

        if (i < survLeftCount) {
          // Surviving Left heap
          const lx = leftCenterX + (i - (leftN - 1) / 2) * 0.036;
          splitPose[i] = { x: lx, y: 0.032 + (i % 3) * 0.022, z: activeZ, ry: -0.025 };
          const grp4 = Math.floor(i / 4);
          const inGrp = i % 4;
          const totalGrpL = Math.max(1, survLeftCount / 4);
          remPose[i] = {
            x: leftCenterX + (grp4 - (totalGrpL - 1) / 2) * 0.22 + (inGrp - 1.5) * 0.034,
            y: 0.032 + (inGrp % 2) * 0.022,
            z: activeZ + 0.08,
            ry: -0.012,
          };
        } else if (i < survLeftCount + survRightCount) {
          // Surviving Right heap
          const rLocal = i - survLeftCount;
          const rx = rightCenterX + (rLocal - (rightN - 1) / 2) * 0.036;
          splitPose[i] = { x: rx, y: 0.032 + (rLocal % 3) * 0.022, z: activeZ, ry: 0.025 };
          const grp4 = Math.floor(rLocal / 4);
          const inGrp = rLocal % 4;
          const totalGrpR = Math.max(1, survRightCount / 4);
          remPose[i] = {
            x: rightCenterX + (grp4 - (totalGrpR - 1) / 2) * 0.22 + (inGrp - 1.5) * 0.034,
            y: 0.032 + (inGrp % 2) * 0.022,
            z: activeZ + 0.08,
            ry: 0.012,
          };
        } else if (i === gwaeIdx) {
          // Gwae-Il (掛一 = 1): placed distinctly between the two heaps
          splitPose[i] = { x: centerX, y: 0.09, z: activeZ - 0.28, ry: 0.08 };
          remPose[i] = { x: centerX - 0.24, y: 0.095, z: activeZ - 0.62, ry: Math.PI / 2 * 0.35 };
        } else if (i >= remLStart && i < remRStart) {
          // Left remainder (remL = 1..4)
          const k = i - remLStart;
          const heapIdx = survLeftCount + k;
          splitPose[i] = {
            x: leftCenterX + (heapIdx - (leftN - 1) / 2) * 0.036,
            y: 0.04 + (k % 2) * 0.024,
            z: activeZ,
            ry: -0.03,
          };
          remPose[i] = {
            x: centerX - 0.06 + k * 0.055,
            y: 0.085,
            z: activeZ - 0.62,
            ry: -0.14,
          };
        } else {
          // Right remainder (remR = 1..4)
          const k = i - remRStart;
          const heapIdx = survRightCount + k;
          splitPose[i] = {
            x: rightCenterX + (heapIdx - (rightN - 1) / 2) * 0.036,
            y: 0.04 + (k % 2) * 0.024,
            z: activeZ,
            ry: 0.03,
          };
          remPose[i] = {
            x: centerX + 0.2 + k * 0.055,
            y: 0.085,
            z: activeZ - 0.62,
            ry: 0.14,
          };
        }
      }

      // Commit extracted stalks [ch.remaining .. activePool - 1] into tray[c]
      const extCount = activePool - ch.remaining;
      for (let e = 0; e < extCount; e += 1) {
        const stalkIdx = ch.remaining + e;
        extractedSlots[stalkIdx] = makeTrayPose(c, e, extCount);
      }

      const gatherPose = makeCenterGatherTargets(ch.remaining, extractedSlots);
      changeSnaps.push({ splitPose, remPose, gatherPose });
      activePool = ch.remaining;
    }

    // Final ÷4 packet pose: group the surviving (24, 28, 32, or 36) stalks into 6, 7, 8, or 9 neat bundles of 4!
    const packetCount = Math.max(6, Math.min(9, Math.round(activePool / 4)));
    const bundlePose = new Array(49);
    const packetSpacing = packetCount >= 9 ? 0.44 : packetCount === 8 ? 0.48 : 0.54;
    for (let i = 0; i < 49; i += 1) {
      if (extractedSlots[i]) {
        bundlePose[i] = extractedSlots[i];
      } else {
        const pIdx = Math.floor(i / 4);
        const inP = i % 4;
        const px = centerX + (pIdx - (packetCount - 1) / 2) * packetSpacing + (inP - 1.5) * 0.034;
        bundlePose[i] = {
          x: px,
          y: 0.036 + (inP === 1 || inP === 2 ? 0.028 : 0),
          z: activeZ + 0.05,
          ry: 0,
        };
      }
    }

    return { initialGather, changeSnaps, bundlePose };
  });

  function formatYaoBarGlyph(val) {
    if (val === 9) return '━━━ ○ ━━━';
    if (val === 6) return '━━━ × ━━━';
    if (val === 7) return '━━━━━━━━━';
    return '━━━   ━━━';
  }

  function formatYaoLabel(val) {
    if (isEn) {
      if (val === 9) return '÷4=9 Old Yang ○';
      if (val === 6) return '÷4=6 Old Yin ×';
      if (val === 7) return '÷4=7 Young Yang';
      return '÷4=8 Young Yin';
    }
    if (val === 9) return '÷4=9 노양○';
    if (val === 6) return '÷4=6 노음×';
    if (val === 7) return '÷4=7 소양';
    return '÷4=8 소음';
  }

  const hexSummaryText = resultData.benTitle
    ? `${resultData.benTitle}${
        resultData.hasMoving && resultData.zhiTitle ? ` → ${resultData.zhiTitle}` : ''
      }`
    : lineValues.join(' · ');

  // Build right-side Live 18-Change Tally Overlay (6효 top -> 1효 bottom)
  const tallyEl = document.createElement('div');
  tallyEl.className = 'liuyao-tally-overlay iching-tally-overlay';
  tallyEl.setAttribute('data-stage-custom-overlay', 'iching-tally');

  const rowsHtml = [5, 4, 3, 2, 1, 0]
    .map((idx) => {
      const d = linesData[idx];
      const val = d.lineValue;
      const isMoving = val === 6 || val === 9;
      const lineLabel = isEn ? `L${idx + 1}` : `${idx + 1}효`;
      const chainStr = d.changes.map((c) => c.remaining).join('→');
      return `
        <div class="liuyao-tally-row iching-tally-row${isMoving ? ' is-moving-line' : ''}" data-tally-line="${idx}">
          <span class="tally-col-line">${lineLabel}</span>
          <span class="tally-col-yao" data-tally-yao>${formatYaoBarGlyph(val)}</span>
          <span class="tally-col-coins" data-tally-coins>${chainStr}</span>
          <span class="tally-col-najia" data-tally-najia>${formatYaoLabel(val)}</span>
        </div>
      `;
    })
    .join('');

  tallyEl.innerHTML = `
    <div class="liuyao-tally-head">
      <span class="liuyao-tally-title">${
        isEn ? '50 STALKS · 18-CHANGE TALLY' : '대연 50책 · 18변 설시 기록'
      }</span>
      <div class="liuyao-tally-actions">
        <button type="button" class="liuyao-tally-btn" data-tally-skip>${
          isEn ? '⏭ Skip' : '⏭ 완료'
        }</button>
        <button type="button" class="liuyao-tally-btn" data-tally-replay>${
          isEn ? '↻ Replay' : '↻ 재설시'
        }</button>
      </div>
    </div>
    <div class="liuyao-tally-body">${rowsHtml}</div>
    <div class="liuyao-tally-foot" data-tally-foot></div>
  `;

  const rowEls = [0, 1, 2, 3, 4, 5].map((i) =>
    tallyEl.querySelector(`[data-tally-line="${i}"]`)
  );
  const footEl = tallyEl.querySelector('[data-tally-foot]');
  const skipBtn = tallyEl.querySelector('[data-tally-skip]');
  const replayBtn = tallyEl.querySelector('[data-tally-replay]');

  skipBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    stage.setPlaybackFrame(TOTAL_PLAYBACK_FRAMES);
  });
  replayBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    stage.setPlaybackFrame(0);
  });

  let lastHudSig = '';

  function lerpPoses(poseA, poseB, rawT, arcLift = 0) {
    const t = rawT * rawT * (3 - 2 * rawT);
    const lift = arcLift > 0 ? Math.sin(t * Math.PI) * arcLift : 0;
    for (let i = 0; i < 49; i += 1) {
      const a = poseA[i];
      const b = poseB[i];
      const movedDist = Math.abs(a.z - b.z) + Math.abs(a.x - b.x);
      const stalkLift = movedDist > 0.4 ? lift : 0;
      const m = activeStalks[i];
      m.position.set(
        a.x + (b.x - a.x) * t,
        a.y + (b.y - a.y) * t + stalkLift,
        a.z + (b.z - a.z) * t
      );
      m.rotation.y = a.ry + (b.ry - a.ry) * t;
    }
  }

  function applyFrame(frame) {
    const clamped = Math.min(frame, TOTAL_PLAYBACK_FRAMES);
    const isAllComplete = clamped >= TOTAL_PLAYBACK_FRAMES;
    const lineIdx = isAllComplete ? 5 : Math.min(5, Math.floor(clamped / LINE_STRIDE));
    const localLineFrame = isAllComplete ? LINE_STRIDE : clamped - lineIdx * LINE_STRIDE;

    const kf = lineKeyframes[lineIdx];
    const d = linesData[lineIdx];

    let activeChangeIdx = 2;
    let isBundlePhase = false;

    if (localLineFrame >= CHANGE_FRAMES * 3) {
      isBundlePhase = true;
      const bT = Math.min(1, (localLineFrame - CHANGE_FRAMES * 3) / Math.max(1, BUNDLE_HOLD_FRAMES * 0.55));
      lerpPoses(kf.changeSnaps[2].gatherPose, kf.bundlePose, bT, 0.05);
    } else {
      activeChangeIdx = Math.floor(localLineFrame / CHANGE_FRAMES);
      const cFrame = localLineFrame - activeChangeIdx * CHANGE_FRAMES;
      const prevPose =
        activeChangeIdx === 0
          ? kf.initialGather
          : kf.changeSnaps[activeChangeIdx - 1].gatherPose;
      const snap = kf.changeSnaps[activeChangeIdx];

      if (cFrame < 7) {
        lerpPoses(prevPose, snap.splitPose, cFrame / 7, 0.07);
      } else if (cFrame < 15) {
        lerpPoses(snap.splitPose, snap.remPose, (cFrame - 7) / 8, 0.05);
      } else {
        lerpPoses(snap.remPose, snap.gatherPose, (cFrame - 15) / 7, 0.14);
      }
    }

    const settledCount = isAllComplete ? 6 : isBundlePhase ? lineIdx + 1 : lineIdx;
    const hudSig = `${lineIdx}:${activeChangeIdx}:${isBundlePhase ? 1 : 0}:${isAllComplete ? 1 : 0}`;
    if (hudSig !== lastHudSig) {
      lastHudSig = hudSig;

      rowEls.forEach((rowEl, idx) => {
        if (!rowEl) return;
        const landed = idx < settledCount;
        const castingNow = !landed && idx === lineIdx;
        const justLanded = landed && idx === lineIdx && !isAllComplete;
        rowEl.classList.toggle('is-landed', landed);
        rowEl.classList.toggle('is-casting', castingNow);
        rowEl.classList.toggle('is-just-landed', justLanded);
        if (castingNow) {
          const ch = d.changes[activeChangeIdx];
          rowEl.setAttribute(
            'data-casting-progress',
            isEn
              ? `Ch.${activeChangeIdx + 1}/3: L${ch.left}·1·R${ch.right} → ${ch.remaining}`
              : `제${activeChangeIdx + 1}변: 좌${ch.left}·괘1·우${ch.right} → ${ch.remaining}책`
          );
        } else {
          rowEl.removeAttribute('data-casting-progress');
        }
      });

      if (skipBtn) {
        skipBtn.hidden = isAllComplete;
      }

      if (footEl) {
        if (isAllComplete) {
          footEl.textContent = resultData.ruleShortKo && !isEn
            ? `${hexSummaryText} · ${resultData.ruleShortKo}`
            : hexSummaryText;
          footEl.classList.add('is-complete');
        } else {
          footEl.classList.remove('is-complete');
          const stepGlobal = lineIdx * 3 + activeChangeIdx + 1;
          footEl.textContent = isEn
            ? `Change ${stepGlobal}/18 · Line ${lineIdx + 1}/6 (${settledCount}/6 lines)...`
            : `18변 중 제 ${stepGlobal}변 · ${lineIdx + 1}효 설시 중 (${settledCount}/6효 확정)...`;
        }
      }

      const ch = d.changes[activeChangeIdx];
      if (isAllComplete) {
        stage.setHudText(
          isEn
            ? `50 YARROW STALKS · 18 CHANGES COMPLETE · ${hexSummaryText} · [ ${lineValues.join(' · ')} ]`
            : `대연 50책 18변 설시 완료 · ${hexSummaryText} · 육효 [ ${lineValues.join(' · ')} ]`
        );
      } else if (isBundlePhase) {
        stage.setHudText(
          isEn
            ? `LINE ${lineIdx + 1}/6 LOCKED: ${d.finalStalks} STALKS ÷ 4 = ${d.lineValue} (${formatYaoLabel(d.lineValue)})`
            : `${lineIdx + 1}효 사영 확정: 잔여 ${d.finalStalks}책 ÷ 4 = ${d.lineValue} (${formatYaoLabel(d.lineValue)})`
        );
      } else {
        const globalChange = lineIdx * 3 + activeChangeIdx + 1;
        const poolStart = ch.before ?? ch.poolBefore ?? 49;
        const extractedCount = ch.removed ?? ch.extracted ?? 1 + (ch.remL || 0) + (ch.remR || 0);
        stage.setHudText(
          isEn
            ? `CHANGE ${globalChange}/18 (L${lineIdx + 1}·C${activeChangeIdx + 1}): ${poolStart} → L${ch.left} + 1 + R${ch.right} · Extract ${extractedCount} → ${ch.remaining} Left`
            : `제 ${globalChange}/18변 (${lineIdx + 1}효 ${activeChangeIdx + 1}변): ${poolStart}책 → 좌${ch.left}·괘1·우${ch.right} · 귀기 -${extractedCount} = ${ch.remaining}책`
        );
      }
    }
  }

  stage.setSceneContent({
    staticObjects: [rootGroup],
    meshesWithTrajectories: [],
    onTick: applyFrame,
    hudText: '',
  });
  container.appendChild(tallyEl);
  applyFrame(0);
}

/* ==========================================================================
   5. LIUYAO WEN WANG GUA — 3 ANTIQUE BRASS COINS × 6 SEQUENTIAL THROWS (三錢起卦)
   ========================================================================== */

export function rollLiuyaoCoins(arg1, arg2, arg3) {
  const { container, resultData } = resolveContainerAndArgs(arg1, arg2, arg3);
  const stage = ensure3DStage(container);
  if (!stage) return;

  const isEn = resultData.lang === 'en';
  const sim = simulateLiuyaoSixThrows(resultData.seed);
  const rounds = sim.rounds;
  const sums = sim.sums;

  // Subtle traditional casting mat ring centered on left-middle of plinth (x = -1.65, z = 0)
  const matGroup = new THREE.Group();
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(2.42, 2.5, 64),
    new THREE.MeshBasicMaterial({ color: 0xb8b2a6, side: THREE.DoubleSide })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.set(-1.65, 0.006, 0);
  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(1.75, 1.79, 64),
    new THREE.MeshBasicMaterial({ color: 0xcfcac0, side: THREE.DoubleSide })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.set(-1.65, 0.006, 0);
  matGroup.add(outerRing, innerRing);

  // Exactly 3 persistent Qianlong brass coins (+Y = 乾隆通寶 = 3, -Y = 陰·二 = 2)
  const sideMat = new THREE.MeshStandardMaterial({
    color: 0x9b7c34,
    roughness: 0.38,
    metalness: 0.72,
  });
  const yangFaceMat = createChineseBrassCoinMaterial(true);
  const yinFaceMat = createChineseBrassCoinMaterial(false);

  const coinMeshes = [0, 1, 2].map(() => {
    const geo = new THREE.CylinderGeometry(
      LIUYAO_COIN_RADIUS,
      LIUYAO_COIN_RADIUS,
      LIUYAO_COIN_HEIGHT,
      40
    );
    const mesh = new THREE.Mesh(geo, [
      sideMat.clone(),
      yangFaceMat.clone(),
      yinFaceMat.clone(),
    ]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  });

  const THROW_FRAMES = 62;
  const HOLD_FRAMES = 26;
  const GATHER_FRAMES = 10;
  const ROUND_STRIDE = THROW_FRAMES + HOLD_FRAMES + GATHER_FRAMES; // 98 frames for rounds 0..4
  const LAST_ROUND_FRAMES = THROW_FRAMES + HOLD_FRAMES; // 88 frames for round 5 (no pickup)
  const TOTAL_PLAYBACK_FRAMES = ROUND_STRIDE * 5 + LAST_ROUND_FRAMES;

  function formatYaoBarGlyph(sum) {
    if (sum === 9) return '━━━ ○ ━━━';
    if (sum === 6) return '━━━ × ━━━';
    if (sum === 7) return '━━━━━━━━━';
    return '━━━   ━━━';
  }

  function formatYaoTypeShort(sum) {
    if (isEn) {
      if (sum === 9) return '9 Old Yang ○';
      if (sum === 6) return '6 Old Yin ×';
      if (sum === 7) return '7 Young Yang';
      return '8 Young Yin';
    }
    if (sum === 9) return '9 노양○';
    if (sum === 6) return '6 노음×';
    if (sum === 7) return '7 소양';
    return '8 소음';
  }

  const linesMeta = Array.isArray(resultData.linesMeta) ? resultData.linesMeta : [];
  const hexSummaryText = resultData.origTitle
    ? `${resultData.origTitle}${
        resultData.hasMoving && resultData.changedTitle ? ` → ${resultData.changedTitle}` : ''
      }`
    : sums.join(' · ');

  // Mount Scene first (clears previous scene artifacts & custom overlays)
  stage.setSceneContent({
    staticObjects: [matGroup, ...coinMeshes],
    meshesWithTrajectories: [],
    hudText: isEn
      ? 'LIUYAO 3-COIN TOSS · THROW 1/6 IN FLIGHT...'
      : '삼전기괘(三錢起卦) · 제 1/6회 투척 중...',
  });

  // Build right-side Live 6-Throw Tally Sheet Overlay (6효 top -> 1효 bottom)
  const tallyEl = document.createElement('div');
  tallyEl.className = 'liuyao-tally-overlay';
  tallyEl.setAttribute('data-stage-custom-overlay', 'liuyao-tally');

  const rowsHtml = [5, 4, 3, 2, 1, 0]
    .map((idx) => {
      const lineNo = idx + 1;
      const meta = linesMeta[idx] || {};
      const rCoins = rounds[idx].coins;
      const sum = rounds[idx].sum;
      const isMoving = sum === 6 || sum === 9;
      const najiaText = meta.ganZhi
        ? `${meta.relativeHanja || meta.relativeKo || ''} ${meta.ganZhi}${meta.branchElement || ''}${
            meta.shiYing ? ` · ${meta.shiYing}` : ''
          }`
        : formatYaoTypeShort(sum);
      const lineLabel = isEn ? `L${lineNo}` : `${lineNo}효`;
      const coinsStr = `${rCoins[0]}-${rCoins[1]}-${rCoins[2]}=${sum}`;
      return `
        <div class="liuyao-tally-row${isMoving ? ' is-moving-line' : ''}" data-tally-line="${idx}">
          <span class="tally-col-line">${lineLabel}</span>
          <span class="tally-col-yao" data-tally-yao>${formatYaoBarGlyph(sum)}</span>
          <span class="tally-col-coins" data-tally-coins>${coinsStr}</span>
          <span class="tally-col-najia" data-tally-najia>${najiaText}</span>
        </div>
      `;
    })
    .join('');

  tallyEl.innerHTML = `
    <div class="liuyao-tally-head">
      <span class="liuyao-tally-title">${
        isEn ? '3-COIN × 6 THROWS' : '삼전 6회 투척 기록'
      }</span>
      <div class="liuyao-tally-actions">
        <button type="button" class="liuyao-tally-btn" data-tally-skip>${
          isEn ? '⏭ Skip' : '⏭ 완료'
        }</button>
        <button type="button" class="liuyao-tally-btn" data-tally-replay>${
          isEn ? '↻ Replay' : '↻ 재투척'
        }</button>
      </div>
    </div>
    <div class="liuyao-tally-body">${rowsHtml}</div>
    <div class="liuyao-tally-foot" data-tally-foot></div>
  `;
  container.appendChild(tallyEl);

  const rowEls = [0, 1, 2, 3, 4, 5].map((i) =>
    tallyEl.querySelector(`[data-tally-line="${i}"]`)
  );
  const footEl = tallyEl.querySelector('[data-tally-foot]');
  const skipBtn = tallyEl.querySelector('[data-tally-skip]');
  const replayBtn = tallyEl.querySelector('[data-tally-replay]');

  skipBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    stage.setPlaybackFrame(TOTAL_PLAYBACK_FRAMES);
  });
  replayBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    stage.setPlaybackFrame(0);
  });

  const tmpPosA = new THREE.Vector3();
  const tmpPosB = new THREE.Vector3();
  const tmpQuatA = new THREE.Quaternion();
  const tmpQuatB = new THREE.Quaternion();
  const gatherTargets = [
    new THREE.Vector3(-2.75, 2.85, 1.95),
    new THREE.Vector3(-1.65, 3.05, 1.95),
    new THREE.Vector3(-0.55, 2.85, 1.95),
  ];

  let lastHudSignature = '';

  function sampleTrajectoryPose(traj, normT, outPos, outQuat) {
    const maxIdx = traj.length - 1;
    const exact = Math.max(0, Math.min(maxIdx, normT * maxIdx));
    const i0 = Math.floor(exact);
    const i1 = Math.min(maxIdx, i0 + 1);
    const alpha = exact - i0;
    const f0 = traj[i0];
    const f1 = traj[i1];
    tmpPosA.set(f0.pos[0], f0.pos[1], f0.pos[2]);
    tmpPosB.set(f1.pos[0], f1.pos[1], f1.pos[2]);
    outPos.lerpVectors(tmpPosA, tmpPosB, alpha);

    tmpQuatA.set(f0.quat[0], f0.quat[1], f0.quat[2], f0.quat[3]);
    tmpQuatB.set(f1.quat[0], f1.quat[1], f1.quat[2], f1.quat[3]);
    outQuat.slerpQuaternions(tmpQuatA, tmpQuatB, alpha);
  }

  function applyFrame(frame) {
    const clamped = Math.min(frame, TOTAL_PLAYBACK_FRAMES);
    let roundIdx = Math.min(5, Math.floor(clamped / ROUND_STRIDE));
    let localFrame = clamped - roundIdx * ROUND_STRIDE;
    if (roundIdx === 5 && localFrame > LAST_ROUND_FRAMES) {
      localFrame = LAST_ROUND_FRAMES;
    }

    const activeRound = rounds[roundIdx];
    const isSettledInRound = localFrame >= THROW_FRAMES;
    const isAllComplete = roundIdx === 5 && localFrame >= THROW_FRAMES;

    // Position & orient the 3 Qianlong brass coins
    for (let c = 0; c < 3; c += 1) {
      const traj = activeRound.trajectories[c];
      const mesh = coinMeshes[c];

      if (localFrame < THROW_FRAMES) {
        const normT = localFrame / (THROW_FRAMES - 1);
        sampleTrajectoryPose(traj, normT, mesh.position, mesh.quaternion);
      } else if (localFrame < THROW_FRAMES + HOLD_FRAMES || roundIdx === 5) {
        const lastStep = traj[traj.length - 1];
        mesh.position.set(lastStep.pos[0], lastStep.pos[1], lastStep.pos[2]);
        mesh.quaternion.set(
          lastStep.quat[0],
          lastStep.quat[1],
          lastStep.quat[2],
          lastStep.quat[3]
        );
      } else {
        // Smoothly gather the 3 coins back up into cupped hands for the next throw
        const gatherT = (localFrame - (THROW_FRAMES + HOLD_FRAMES)) / GATHER_FRAMES;
        const eased = gatherT * gatherT * (3 - 2 * gatherT);
        const lastStep = traj[traj.length - 1];
        tmpPosA.set(lastStep.pos[0], lastStep.pos[1], lastStep.pos[2]);
        mesh.position.lerpVectors(tmpPosA, gatherTargets[c], eased);
        tmpQuatA.set(
          lastStep.quat[0],
          lastStep.quat[1],
          lastStep.quat[2],
          lastStep.quat[3]
        );
        tmpQuatB.setFromEuler(eased * 1.4, c * 0.8, (c - 1) * 0.35);
        mesh.quaternion.slerpQuaternions(tmpQuatA, tmpQuatB, eased);
      }
    }

    // Synchronize the 6-row Tally Sheet & bottom HUD only when round/phase changes
    const settledCount = isSettledInRound ? roundIdx + 1 : roundIdx;
    const hudSig = `${roundIdx}:${isSettledInRound ? 1 : 0}:${isAllComplete ? 1 : 0}`;
    if (hudSig !== lastHudSignature) {
      lastHudSignature = hudSig;

      rowEls.forEach((rowEl, idx) => {
        if (!rowEl) return;
        const landed = idx < settledCount;
        const castingNow = !landed && idx === roundIdx;
        const justLanded = landed && idx === roundIdx && isSettledInRound;
        rowEl.classList.toggle('is-landed', landed);
        rowEl.classList.toggle('is-casting', castingNow);
        rowEl.classList.toggle('is-just-landed', justLanded);
      });

      if (skipBtn) {
        skipBtn.hidden = isAllComplete;
      }

      if (footEl) {
        if (isAllComplete) {
          footEl.textContent = hexSummaryText;
          footEl.classList.add('is-complete');
        } else {
          footEl.classList.remove('is-complete');
          footEl.textContent = isEn
            ? `Casting Line ${roundIdx + 1}/6 (${settledCount}/6 recorded)...`
            : `제 ${roundIdx + 1}/6회 투척 진행 중 (${settledCount}/6효 기록)...`;
        }
      }

      const cVals = activeRound.coins;
      const faceTagsKo = cVals.map((v) => (v === 3 ? '앞3' : '뒤2')).join('·');
      const faceTagsEn = cVals.map((v) => (v === 3 ? 'Yang3' : 'Yin2')).join('·');

      if (isAllComplete) {
        stage.setHudText(
          isEn
            ? `3-COIN × 6 THROWS COMPLETE · ${hexSummaryText} · [ ${sums.join(' · ')} ]`
            : `삼전 6회 투척 완료 · ${hexSummaryText} · 동전합 [ ${sums.join(' · ')} ]`
        );
      } else if (isSettledInRound) {
        stage.setHudText(
          isEn
            ? `THROW ${roundIdx + 1}/6 LANDED (Line ${roundIdx + 1}): [ ${faceTagsEn} = ${activeRound.sum} · ${formatYaoTypeShort(activeRound.sum)} ]`
            : `제 ${roundIdx + 1}/6회 정착 (${roundIdx + 1}효): [ ${faceTagsKo} = ${activeRound.sum} (${formatYaoTypeShort(activeRound.sum)}) ]`
        );
      } else {
        stage.setHudText(
          isEn
            ? `THROW ${roundIdx + 1}/6 IN FLIGHT · CASTING LINE ${roundIdx + 1}...`
            : `제 ${roundIdx + 1}/6회 건륭통보 3매 투척 중 (${roundIdx + 1}효 산출)...`
        );
      }
    }
  }

  stage.setSceneContent({
    staticObjects: [matGroup, ...coinMeshes],
    meshesWithTrajectories: [],
    onTick: applyFrame,
    hudText: '',
  });
  // Re-append tallyEl since setSceneContent clears custom overlays
  container.appendChild(tallyEl);
  applyFrame(0);
}

/* ==========================================================================
   6. MEI HUA YI SHU — PRE-HEAVEN BAGUA LUOPAN + SONG COUNTING-ROD ABACUS
      (梅花易數 · 伏羲先天八卦 羅經 圓盤 + 宋代 算木 籌算盤)
   ========================================================================== */

// Authentic Fuxi Pre-Heaven Bagua (先天八卦) clockwise circular order starting at South (-Z top gate):
// South 乾(1) -> SW 巽(5) -> West 坎(6) -> NW 艮(7) -> North 坤(8) -> NE 震(4) -> East 離(3) -> SE 兌(2)
const XIANTIAN_COMPASS_RING = [
  { num: 1, hanja: '乾', ko: '건', en: 'Qian', numeralHanja: '一', bits: [1, 1, 1], dir: '南' },
  { num: 5, hanja: '巽', ko: '손', en: 'Xun', numeralHanja: '五', bits: [0, 1, 1], dir: '西南' },
  { num: 6, hanja: '坎', ko: '감', en: 'Kan', numeralHanja: '六', bits: [0, 1, 0], dir: '西' },
  { num: 7, hanja: '艮', ko: '간', en: 'Gen', numeralHanja: '七', bits: [0, 0, 1], dir: '西北' },
  { num: 8, hanja: '坤', ko: '곤', en: 'Kun', numeralHanja: '八', bits: [0, 0, 0], dir: '北' },
  { num: 4, hanja: '震', ko: '진', en: 'Zhen', numeralHanja: '四', bits: [1, 0, 0], dir: '東北' },
  { num: 3, hanja: '離', ko: '리', en: 'Li', numeralHanja: '三', bits: [1, 0, 1], dir: '東' },
  { num: 2, hanja: '兌', ko: '태', en: 'Dui', numeralHanja: '二', bits: [1, 1, 0], dir: '東南' },
];

function createLuopanBaguaDialMaterial({ isInner = false, activeXiantian = 1 } = {}) {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  // Base lacquer / aged brass background
  const bgColor = isInner ? '#231F1D' : '#CDB06A';
  const inkColor = isInner ? '#EFE3C2' : '#1E160B';
  const accentCrimson = isInner ? '#E05A47' : '#8F1D14';
  const ringStroke = isInner ? '#B89B58' : '#4E3A18';

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Concentric compass degree rings
  const outerR = 492;
  const bandOuterR = 468;
  const bandInnerR = isInner ? 250 : 308;

  [outerR, bandOuterR, (bandOuterR + bandInnerR) * 0.52, bandInnerR].forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = idx === 0 ? 8 : 3.5;
    ctx.strokeStyle = ringStroke;
    ctx.stroke();

    bctx.beginPath();
    bctx.arc(cx, cy, r, 0, Math.PI * 2);
    bctx.lineWidth = idx === 0 ? 9 : 4;
    bctx.strokeStyle = idx === 0 ? '#D8D8D8' : '#404040';
    bctx.stroke();
  });

  // 24-Mountain degree ticks around outer rim
  for (let t = 0; t < 72; t += 1) {
    const ang = -Math.PI / 2 + (t * Math.PI * 2) / 72;
    const r0 = t % 3 === 0 ? bandOuterR : outerR - 14;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
    ctx.lineWidth = t % 9 === 0 ? 4 : 2;
    ctx.strokeStyle = ringStroke;
    ctx.stroke();
  }

  // 8 Pre-Heaven Bagua sectors
  XIANTIAN_COMPASS_RING.forEach((trig, idx) => {
    const centerAng = -Math.PI / 2 + idx * (Math.PI / 4);
    const sepAng = centerAng - Math.PI / 8;
    const isSelected = trig.num === activeXiantian;

    // Highlight active sector subtly so when the wheel locks under the meridian needle it gleams
    if (isSelected) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, bandOuterR - 2, centerAng - Math.PI / 8 + 0.015, centerAng + Math.PI / 8 - 0.015);
      ctx.arc(cx, cy, bandInnerR + 2, centerAng + Math.PI / 8 - 0.015, centerAng - Math.PI / 8 + 0.015, true);
      ctx.closePath();
      ctx.fillStyle = isInner ? 'rgba(185, 52, 38, 0.34)' : 'rgba(158, 36, 27, 0.18)';
      ctx.fill();
      ctx.restore();
    }

    // Radial divider line
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(sepAng) * bandInnerR, cy + Math.sin(sepAng) * bandInnerR);
    ctx.lineTo(cx + Math.cos(sepAng) * bandOuterR, cy + Math.sin(sepAng) * bandOuterR);
    ctx.lineWidth = 3;
    ctx.strokeStyle = ringStroke;
    ctx.stroke();

    // Draw Hanja + Xiantian Number + 3-bar Trigram glyph oriented radially outward
    [
      { target: ctx, color: isSelected ? accentCrimson : inkColor, subColor: ringStroke },
      { target: bctx, color: '#EFEFEF', subColor: '#C8C8C8' },
    ].forEach(({ target, color, subColor }) => {
      target.save();
      target.translate(cx, cy);
      target.rotate(centerAng + Math.PI / 2);

      // Hanja & Pre-Heaven Numeral near outer band
      target.fillStyle = color;
      target.textAlign = 'center';
      target.textBaseline = 'middle';
      target.font = isInner
        ? '700 54px "Noto Serif KR", "Batang", serif'
        : '700 58px "Noto Serif KR", "Batang", serif';
      target.fillText(`${trig.hanja}${trig.num}`, 0, -(bandOuterR - 46));

      // 3-bar Trigram lines (bits[2] top/outer -> bits[0] bottom/inner, traditional Bagua inward base)
      const barWidth = isInner ? 76 : 92;
      const barThick = isInner ? 10 : 11;
      const barBaseR = isInner ? bandInnerR + 36 : bandInnerR + 40;
      const barStep = isInner ? 20 : 22;

      for (let b = 0; b < 3; b += 1) {
        const y = -(barBaseR + b * barStep);
        const isYang = trig.bits[b] === 1;
        target.fillStyle = b === 0 ? subColor : color;
        target.fillStyle = color;
        if (isYang) {
          target.fillRect(-barWidth / 2, y - barThick / 2, barWidth, barThick);
        } else {
          const seg = barWidth * 0.41;
          target.fillRect(-barWidth / 2, y - barThick / 2, seg, barThick);
          target.fillRect(barWidth / 2 - seg, y - barThick / 2, seg, barThick);
        }
      }

      target.restore();
    });
  });

  const mapTex = new THREE.CanvasTexture(colorCanvas);
  mapTex.anisotropy = 4;
  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.anisotropy = 4;

  return new THREE.MeshStandardMaterial({
    map: mapTex,
    bumpMap: bumpTex,
    bumpScale: 0.035,
    roughness: isInner ? 0.44 : 0.36,
    metalness: isInner ? 0.22 : 0.58,
  });
}

function createCentralSixYaoDialMaterial(activeMovingLine = 1) {
  const size = 512;
  const cx = 256;
  const cy = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#F3EEE2';
  ctx.fillRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#7A5D29';
  ctx.stroke();

  const labels = ['初1', '二2', '三3', '四4', '五5', '上6'];
  labels.forEach((lbl, idx) => {
    const ang = -Math.PI / 2 + idx * (Math.PI / 3);
    const sep = ang - Math.PI / 6;
    const isHit = idx + 1 === activeMovingLine;

    if (isHit) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 234, ang - Math.PI / 6, ang + Math.PI / 6);
      ctx.closePath();
      ctx.fillStyle = 'rgba(158, 36, 27, 0.18)';
      ctx.fill();
    }

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(sep) * 68, cy + Math.sin(sep) * 68);
    ctx.lineTo(cx + Math.cos(sep) * 236, cy + Math.sin(sep) * 236);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#9C834F';
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = isHit ? '#9E241B' : '#1F1912';
    ctx.font = '700 40px "Noto Serif KR", "JetBrains Mono", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lbl, 0, -168);
    ctx.restore();
  });

  // Center Taiji medallion ring
  ctx.beginPath();
  ctx.arc(cx, cy, 66, 0, Math.PI * 2);
  ctx.fillStyle = '#231D18';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#C9A959';
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.42,
    metalness: 0.18,
  });
}

/**
 * Builds authentic Song-dynasty Counting Rods (算木 / 籌算: alternating 縱式 vertical & 橫式 horizontal digits)
 * for a positive integer inside a compartment of width ~2.1 and depth ~0.62.
 */
function buildSongCountingRodDigits(value, rodGeometry, yangRodMat, fiveRodMat, zeroRingMat) {
  const group = new THREE.Group();
  const safeInt = Math.max(0, Math.floor(Math.abs(Number(value) || 0)));
  // Cap visual digits to last 4 places if user typed an astronomical number so rods stay crisp
  const displayNum = safeInt > 9999 ? safeInt % 10000 : safeInt;
  const digits = String(displayNum).split('').map(Number);
  const numCols = digits.length;
  const colSpacing = numCols >= 4 ? 0.46 : numCols === 3 ? 0.56 : 0.66;

  digits.forEach((digit, dIdx) => {
    // placeIndex from right: 0 = units (縱 vertical), 1 = tens (橫 horizontal), 2 = hundreds (縱), 3 = thousands (橫)
    const placeFromRight = numCols - 1 - dIdx;
    const isVerticalForm = placeFromRight % 2 === 0;
    const colX = (dIdx - (numCols - 1) / 2) * colSpacing;

    if (digit === 0) {
      const zeroRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.018, 10, 24),
        zeroRingMat
      );
      zeroRing.rotation.x = Math.PI / 2;
      zeroRing.position.set(colX, 0.025, 0);
      group.add(zeroRing);
      return;
    }

    const hasFiveBar = digit >= 6;
    const unitBars = digit >= 6 ? digit - 5 : digit;

    if (isVerticalForm) {
      // 縱式: 1..5 vertical rods along Z; if 6..9, 1 horizontal five-rod at back (-Z) + 1..4 vertical rods in front
      const zOffset = hasFiveBar ? 0.07 : 0;
      const vLenScale = hasFiveBar ? 0.72 : 0.92;
      if (hasFiveBar) {
        const topRod = new THREE.Mesh(rodGeometry, fiveRodMat);
        topRod.scale.set(1, 1, 0.78);
        topRod.rotation.y = Math.PI / 2;
        topRod.position.set(colX, 0.032, -0.17);
        topRod.castShadow = true;
        group.add(topRod);
      }
      for (let k = 0; k < unitBars; k += 1) {
        const r = new THREE.Mesh(rodGeometry, yangRodMat);
        r.scale.set(1, 1, vLenScale);
        r.position.set(colX + (k - (unitBars - 1) / 2) * 0.056, 0.03, zOffset);
        r.castShadow = true;
        group.add(r);
      }
    } else {
      // 橫式: 1..5 horizontal rods stacked along Z; if 6..9, 1 vertical five-rod at back + 1..4 horizontal rods in front
      if (hasFiveBar) {
        const topRod = new THREE.Mesh(rodGeometry, fiveRodMat);
        topRod.scale.set(1, 1, 0.46);
        topRod.position.set(colX, 0.034, -0.14);
        topRod.castShadow = true;
        group.add(topRod);
      }
      const zBase = hasFiveBar ? 0.03 : -0.09;
      for (let k = 0; k < unitBars; k += 1) {
        const r = new THREE.Mesh(rodGeometry, yangRodMat);
        r.scale.set(1, 1, 0.78);
        r.rotation.y = Math.PI / 2;
        r.position.set(
          colX,
          0.03,
          zBase + (k - (unitBars - 1) / 2) * 0.056 + (hasFiveBar ? 0.07 : 0.09)
        );
        r.castShadow = true;
        group.add(r);
      }
    }
  });

  return group;
}

export function spinMeihuaLuopan(arg1, arg2, arg3) {
  const { container, resultData } = resolveContainerAndArgs(arg1, arg2, arg3);
  const stage = ensure3DStage(container);
  if (!stage) return;

  const isEn = resultData.lang === 'en';
  const upperSum = Number(resultData.upperSum ?? 18);
  const lowerSum = Number(resultData.lowerSum ?? 25);
  const movingSum = Number(resultData.movingSum ?? 25);
  const upperXiantian = Number(resultData.upperXiantian ?? (upperSum % 8 || 8));
  const lowerXiantian = Number(resultData.lowerXiantian ?? (lowerSum % 8 || 8));
  const movingLine = Number(resultData.movingLine ?? (movingSum % 6 || 6));

  const rootGroup = new THREE.Group();

  /* ------------------------------------------------------------------------
     A. LEFT-CENTER: ROTATING PRE-HEAVEN BAGUA LUOPAN (先天八卦 羅經 圓盤)
     ------------------------------------------------------------------------ */
  const luopanGroup = new THREE.Group();
  luopanGroup.position.set(-2.32, 0, -0.08);
  rootGroup.add(luopanGroup);

  const lacquerDarkMat = new THREE.MeshStandardMaterial({
    color: 0x221b17,
    roughness: 0.46,
    metalness: 0.14,
  });
  const brassRimMat = new THREE.MeshStandardMaterial({
    color: 0xb69344,
    roughness: 0.34,
    metalness: 0.72,
  });
  const crimsonPointerMat = new THREE.MeshStandardMaterial({
    color: 0xa62319,
    roughness: 0.38,
    metalness: 0.18,
  });

  // Square Earth Plate (地盤 方盤 — 天圓地方)
  const earthPlate = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.12, 3.96), lacquerDarkMat);
  earthPlate.position.y = 0.06;
  earthPlate.castShadow = true;
  earthPlate.receiveShadow = true;
  luopanGroup.add(earthPlate);

  // Brass outer bezel ring on Earth Plate
  const bezelTorus = new THREE.Mesh(new THREE.TorusGeometry(1.83, 0.038, 12, 64), brassRimMat);
  bezelTorus.rotation.x = Math.PI / 2;
  bezelTorus.position.y = 0.13;
  luopanGroup.add(bezelTorus);

  // Crimson Meridian Index Gate at South/Top (-Z) so the locked Upper & Lower Trigrams align vertically!
  const meridianGate = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 4), crimsonPointerMat);
  meridianGate.rotation.x = Math.PI / 2;
  meridianGate.rotation.z = Math.PI / 4;
  meridianGate.position.set(0, 0.24, -1.92);
  meridianGate.castShadow = true;
  const meridianLine = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.02, 0.72), crimsonPointerMat);
  meridianLine.position.set(0, 0.285, -1.48);
  luopanGroup.add(meridianGate, meridianLine);

  // Outer Rotating Ring (외반 · 상괘 8제): radius 1.79
  const outerDialMat = createLuopanBaguaDialMaterial({
    isInner: false,
    activeXiantian: upperXiantian,
  });
  const outerWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(1.79, 1.81, 0.14, 64),
    [brassRimMat, outerDialMat, lacquerDarkMat]
  );
  outerWheel.position.y = 0.15;
  outerWheel.castShadow = true;
  outerWheel.receiveShadow = true;
  luopanGroup.add(outerWheel);

  // Inner Counter-Rotating Ring (내반 · 하괘 8제): radius 1.18
  const innerDialMat = createLuopanBaguaDialMaterial({
    isInner: true,
    activeXiantian: lowerXiantian,
  });
  const innerWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.21, 0.18, 64),
    [brassRimMat, innerDialMat, lacquerDarkMat]
  );
  innerWheel.position.y = 0.21;
  innerWheel.castShadow = true;
  innerWheel.receiveShadow = true;
  luopanGroup.add(innerWheel);

  // Central Heaven Pool (천지 · 6효 동효반 + 지남침): fixed dial + spinning needle
  const centerPoolMat = createCentralSixYaoDialMaterial(movingLine);
  const centerPool = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.6, 0.22, 48),
    [brassRimMat, centerPoolMat, lacquerDarkMat]
  );
  centerPool.position.y = 0.24;
  // Rotate +PI/2 so canvas top (-PI/2 = 初1) sits at local -Z (0, -r)
  centerPool.rotation.y = Math.PI / 2;
  luopanGroup.add(centerPool);

  // Magnetic Divination Needle (천지 동효 지남침 — vermilion tip points to movingLine 1..6)
  const needleGroup = new THREE.Group();
  needleGroup.position.y = 0.37;
  const needleTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.46, 12), crimsonPointerMat);
  needleTip.rotation.x = -Math.PI / 2;
  needleTip.position.z = -0.22;
  needleTip.castShadow = true;
  const needleTail = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.34, 12), brassRimMat);
  needleTail.rotation.x = Math.PI / 2;
  needleTail.position.z = 0.16;
  const needleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 20), brassRimMat);
  needleGroup.add(needleTip, needleTail, needleCap);
  luopanGroup.add(needleGroup);

  // Exact target Y-rotations verified against Three.js CylinderGeometry top-cap UV:
  // Sector idx k (drawn clockwise at -PI/2 + k*PI/4) lands at (x=0, z=-R) when rotation.y = PI/2 + k*(PI/4).
  const upperSectorIdx = Math.max(
    0,
    XIANTIAN_COMPASS_RING.findIndex((t) => t.num === upperXiantian)
  );
  const lowerSectorIdx = Math.max(
    0,
    XIANTIAN_COMPASS_RING.findIndex((t) => t.num === lowerXiantian)
  );
  const outerTargetY = Math.PI / 2 + upperSectorIdx * (Math.PI / 4);
  const innerTargetY = Math.PI / 2 + lowerSectorIdx * (Math.PI / 4);
  const outerStartY = outerTargetY - Math.PI * 3.5; // +1.75 clockwise revolutions into lock
  const innerStartY = innerTargetY + Math.PI * 4.0; // -2.0 counter-revolutions into lock

  const needleSectorIdx = Math.max(0, Math.min(5, movingLine - 1));
  const needleTargetY = -needleSectorIdx * (Math.PI / 3);
  const needleStartY = needleTargetY + Math.PI * 6.0;

  /* ------------------------------------------------------------------------
     B. FRONT-RIGHT: SONG-DYNASTY COUNTING-ROD ABACUS (算木 籌算盤)
     ------------------------------------------------------------------------ */
  const abacusGroup = new THREE.Group();
  abacusGroup.position.set(1.02, 0, 1.08);
  rootGroup.add(abacusGroup);

  const boardWoodMat = new THREE.MeshStandardMaterial({
    color: 0xd7c190,
    roughness: 0.66,
    metalness: 0.03,
  });
  const boardBase = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.1, 2.34), boardWoodMat);
  boardBase.position.y = 0.05;
  boardBase.castShadow = true;
  boardBase.receiveShadow = true;
  abacusGroup.add(boardBase);

  // Frame rails + 2 horizontal compartment dividers (3 rows: 상괘수 / 하괘수 / 동효수)
  const frameBars = [
    { size: [2.62, 0.15, 0.07], pos: [0, 0.075, -1.16] },
    { size: [2.62, 0.15, 0.07], pos: [0, 0.075, 1.16] },
    { size: [0.07, 0.15, 2.38], pos: [-1.28, 0.075, 0] },
    { size: [0.07, 0.15, 2.38], pos: [1.28, 0.075, 0] },
    { size: [2.52, 0.125, 0.035], pos: [0, 0.064, -0.38] },
    { size: [2.52, 0.125, 0.035], pos: [0, 0.064, 0.38] },
  ];
  frameBars.forEach(({ size, pos }) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(...size), lacquerDarkMat);
    bar.position.set(...pos);
    bar.castShadow = true;
    abacusGroup.add(bar);
  });

  // Engraved left-margin seal plaques for the 3 rows (上 · 下 · 動)
  ['上', '下', '動'].forEach((kanji, rIdx) => {
    const tagMat = createEngravedMaterial(kanji, {
      preset: rIdx === 2 ? 'crimson' : 'darkwood',
      fontSize: 250,
      borderShape: 'square',
    });
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.52), tagMat);
    plaque.position.set(-1.02, 0.112, -0.76 + rIdx * 0.76);
    abacusGroup.add(plaque);
  });

  const rodGeo = new THREE.BoxGeometry(0.034, 0.032, 0.48);
  const bambooRodMat = new THREE.MeshStandardMaterial({
    color: 0x8f2219,
    roughness: 0.45,
    metalness: 0.06,
  });
  const fiveRodMat = new THREE.MeshStandardMaterial({
    color: 0x221b17,
    roughness: 0.42,
    metalness: 0.12,
  });

  const rodRowValues = [upperSum, lowerSum, movingSum];
  const rodRowGroups = rodRowValues.map((val, rIdx) => {
    const g = buildSongCountingRodDigits(val, rodGeo, bambooRodMat, fiveRodMat, brassRimMat);
    g.position.set(0.14, 0.1, -0.76 + rIdx * 0.76);
    abacusGroup.add(g);
    return g;
  });

  /* ------------------------------------------------------------------------
     C. RIGHT-SIDE LIVE MEIHUA TALLY SHEET OVERLAY (선천기괘 · 본/호/변괘 기록)
     ------------------------------------------------------------------------ */
  const uTrig = resultData.upperTrigram || { ko: '건', hanja: '乾', en: 'Qian', symbol: '☰' };
  const lTrig = resultData.lowerTrigram || { ko: '곤', hanja: '坤', en: 'Kun', symbol: '☷' };
  const origHex = resultData.origHex || {};
  const mutualHex = resultData.mutualHex || {};
  const changedHex = resultData.changedHex || {};

  const modeLabel = isEn
    ? resultData.mode === 'numbers'
      ? 'NUMBERS'
      : resultData.mode === 'seed'
      ? 'SEED'
      : 'SOLAR TIME'
    : resultData.mode === 'numbers'
    ? '수리 지정'
    : resultData.mode === 'seed'
    ? '시드 난수'
    : '년월일시';

  const meihuaRows = [
    {
      key: isEn ? 'UPR' : '상괘',
      formula: `${upperSum} ÷ 8 → ${upperXiantian}`,
      detail: isEn
        ? `${uTrig.symbol || ''} ${uTrig.en || uTrig.hanja}(${uTrig.hanja})`
        : `${uTrig.symbol || ''} ${uTrig.ko}(${uTrig.hanja}·${uTrig.element || ''})`,
      highlight: false,
    },
    {
      key: isEn ? 'LWR' : '하괘',
      formula: `${lowerSum} ÷ 8 → ${lowerXiantian}`,
      detail: isEn
        ? `${lTrig.symbol || ''} ${lTrig.en || lTrig.hanja}(${lTrig.hanja})`
        : `${lTrig.symbol || ''} ${lTrig.ko}(${lTrig.hanja}·${lTrig.element || ''})`,
      highlight: false,
    },
    {
      key: isEn ? 'MOV' : '동효',
      formula: `${movingSum} ÷ 6 → ${movingLine}`,
      detail: isEn ? `Line ${movingLine} Moving` : `제 ${movingLine}효 동(動)`,
      highlight: true,
    },
    {
      key: isEn ? 'BEN' : '본괘',
      formula: origHex.num ? `#${origHex.num} ${origHex.symbol || ''}` : `${uTrig.symbol || ''}${lTrig.symbol || ''}`,
      detail: origHex.name ? `${origHex.name}(${origHex.hanja || ''})` : '-',
      highlight: false,
    },
    {
      key: isEn ? 'HU' : '호괘',
      formula: mutualHex.num ? `#${mutualHex.num} ${mutualHex.symbol || ''}` : '2-3-4/3-4-5',
      detail: mutualHex.name ? `${mutualHex.name}(${mutualHex.hanja || ''})` : '-',
      highlight: false,
    },
    {
      key: isEn ? 'BIAN' : '변괘',
      formula: changedHex.num ? `#${changedHex.num} ${changedHex.symbol || ''}` : `L${movingLine}→`,
      detail: changedHex.name ? `${changedHex.name}(${changedHex.hanja || ''})` : '-',
      highlight: true,
    },
  ];

  const tallyEl = document.createElement('div');
  tallyEl.className = 'liuyao-tally-overlay meihua-tally-overlay';
  tallyEl.setAttribute('data-stage-custom-overlay', 'meihua-tally');

  const rowsHtml = meihuaRows
    .map(
      (r, idx) => `
        <div class="liuyao-tally-row meihua-tally-row${r.highlight ? ' is-moving-line' : ''}" data-tally-line="${idx}">
          <span class="tally-col-line">${r.key}</span>
          <span class="tally-col-coins">${r.formula}</span>
          <span class="tally-col-najia">${r.detail}</span>
        </div>
      `
    )
    .join('');

  tallyEl.innerHTML = `
    <div class="liuyao-tally-head">
      <span class="liuyao-tally-title">${
        isEn ? `LUOPAN · ${modeLabel}` : `선천팔괘 나경 · ${modeLabel}`
      }</span>
      <div class="liuyao-tally-actions">
        <button type="button" class="liuyao-tally-btn" data-tally-skip>${
          isEn ? '⏭ Skip' : '⏭ 완료'
        }</button>
        <button type="button" class="liuyao-tally-btn" data-tally-replay>${
          isEn ? '↻ Replay' : '↻ 재회전'
        }</button>
      </div>
    </div>
    <div class="liuyao-tally-body">${rowsHtml}</div>
    <div class="liuyao-tally-foot" data-tally-foot></div>
  `;

  const rowEls = meihuaRows.map((_, i) =>
    tallyEl.querySelector(`[data-tally-line="${i}"]`)
  );
  const footEl = tallyEl.querySelector('[data-tally-foot]');
  const skipBtn = tallyEl.querySelector('[data-tally-skip]');
  const replayBtn = tallyEl.querySelector('[data-tally-replay]');

  const TOTAL_PLAYBACK_FRAMES = 156; // ~2.6s crisp compass dial & counting-rod sequence

  skipBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    stage.setPlaybackFrame(TOTAL_PLAYBACK_FRAMES);
  });
  replayBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    stage.setPlaybackFrame(0);
  });

  const tiYongSummary = isEn
    ? `${resultData.tiSummaryEn || ''} · ${resultData.yongSummaryEn || ''}`
    : `${resultData.tiSummaryKo || ''} · ${resultData.yongSummaryKo || ''}${
        resultData.relOrigTag ? ` [${resultData.relOrigTag}]` : ''
      }`;

  function easeOutBackCubic(x) {
    const clamped = Math.max(0, Math.min(1, x));
    return 1 - Math.pow(1 - clamped, 3.2);
  }

  let lastHudSig = '';

  function applyFrame(frame) {
    const f = Math.min(frame, TOTAL_PLAYBACK_FRAMES);
    const isAllComplete = f >= TOTAL_PLAYBACK_FRAMES;

    // 1. Outer Ring (Upper Trigram: frames 0..64) + Row 0 Counting Rods drop (0..32)
    const tOuter = easeOutBackCubic(f / 64);
    outerWheel.rotation.y = outerStartY + (outerTargetY - outerStartY) * tOuter;

    // 2. Inner Ring (Lower Trigram: frames 30..102) + Row 1 Counting Rods drop (30..62)
    const tInner = easeOutBackCubic((f - 30) / 72);
    innerWheel.rotation.y = innerStartY + (innerTargetY - innerStartY) * tInner;

    // 3. Central Magnetic Needle (Moving Line: frames 68..146 with subtle damped compass wobble)
    const rawNeedle = Math.max(0, Math.min(1, (f - 68) / 78));
    const baseNeedle = easeOutBackCubic(rawNeedle);
    const wobble =
      rawNeedle > 0 && rawNeedle < 1
        ? Math.sin(rawNeedle * Math.PI * 5) * Math.pow(1 - rawNeedle, 2.4) * 0.14
        : 0;
    needleGroup.rotation.y = needleStartY + (needleTargetY - needleStartY) * baseNeedle + wobble;

    // Counting-rod rows drop smoothly onto the Song counting board
    const rodStartFrames = [0, 32, 68];
    rodRowGroups.forEach((grp, idx) => {
      const rt = easeOutBackCubic((f - rodStartFrames[idx]) / 26);
      grp.visible = f >= rodStartFrames[idx];
      grp.position.y = 0.1 + (1 - rt) * 0.55;
    });

    // Reveal the 6 tally rows sequentially at frames [58, 98, 134, 142, 149, 155]
    const revealThresholds = [58, 98, 134, 142, 149, 155];
    let settledCount = 0;
    revealThresholds.forEach((th) => {
      if (f >= th) settledCount += 1;
    });

    const hudSig = `${settledCount}:${isAllComplete ? 1 : 0}`;
    if (hudSig !== lastHudSig) {
      lastHudSig = hudSig;

      rowEls.forEach((rowEl, idx) => {
        if (!rowEl) return;
        const landed = idx < settledCount;
        const castingNow = !landed && idx === settledCount;
        const justLanded = landed && idx === settledCount - 1 && !isAllComplete;
        rowEl.classList.toggle('is-landed', landed);
        rowEl.classList.toggle('is-casting', castingNow);
        rowEl.classList.toggle('is-just-landed', justLanded);
      });

      if (skipBtn) {
        skipBtn.hidden = isAllComplete;
      }

      if (footEl) {
        if (isAllComplete) {
          footEl.textContent = tiYongSummary;
          footEl.classList.add('is-complete');
        } else {
          footEl.classList.remove('is-complete');
          footEl.textContent = isEn
            ? `Aligning Pre-Heaven Rings (${settledCount}/6 steps)...`
            : `선천팔괘 원반 및 산목 정렬 중 (${settledCount}/6단계)...`;
        }
      }

      if (isAllComplete) {
        stage.setHudText(
          isEn
            ? `MEIHUA LUOPAN LOCKED · ${origHex.name || ''} → ${changedHex.name || ''} (Moving L${movingLine}) · ${tiYongSummary}`
            : `선천기괘 완료 · 본괘 ${origHex.name || ''} → 호괘 ${mutualHex.name || ''} → 변괘 ${changedHex.name || ''} (${movingLine}효동)`
        );
      } else if (settledCount === 0) {
        stage.setHudText(
          isEn
            ? `UPPER RING SPINNING · RODS ${upperSum} ÷ 8 → XIANTIAN ${upperXiantian} (${uTrig.hanja})...`
            : `외반(상괘) 회전 및 산목 포설 중 · 상괘수 ${upperSum} ÷ 8 → 선천 ${upperXiantian}수 ${uTrig.ko}(${uTrig.hanja})...`
        );
      } else if (settledCount === 1) {
        stage.setHudText(
          isEn
            ? `INNER RING SPINNING · RODS ${lowerSum} ÷ 8 → XIANTIAN ${lowerXiantian} (${lTrig.hanja})...`
            : `내반(하괘) 역회전 및 산목 포설 중 · 하괘수 ${lowerSum} ÷ 8 → 선천 ${lowerXiantian}수 ${lTrig.ko}(${lTrig.hanja})...`
        );
      } else {
        stage.setHudText(
          isEn
            ? `CENTRAL NEEDLE CALIBRATING · RODS ${movingSum} ÷ 6 → LINE ${movingLine} MOVING...`
            : `천지 지남침 동효 조준 중 · 동효수 ${movingSum} ÷ 6 → 제 ${movingLine}효 발동...`
        );
      }
    }
  }

  stage.setSceneContent({
    staticObjects: [rootGroup],
    meshesWithTrajectories: [],
    onTick: applyFrame,
    hudText: '',
  });
  container.appendChild(tallyEl);
  applyFrame(0);
}
