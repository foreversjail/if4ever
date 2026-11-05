/**
 * IF4EVER Procedural WebGL 3D Artifact & Rigid-Body Physics Engine
 * Powered by Three.js + cannon-es (100% procedural geometry & dynamic CanvasTexture bump engraving).
 *
 * Implements:
 *  - createEngravedTexture(symbol, options) -> 512x512 CanvasTexture for map & bumpMap (bumpScale: 0.04)
 *  - rollAstrodice(resultData, options)     -> 3 Dodecahedron dice (Planets, Signs, Houses)
 *  - rollAstragaloi(resultData, options)    -> 5 Asymmetric Greek Sheep Knucklebones (1.6 x 1.0 x 0.7)
 *  - castTokens(type, resultData, options)  -> Elder Futhark Runes 24+1 River Pebbles
 *  - splitYarrowStalks(resultData, options) -> 50 I Ching Yarrow Stalks Division + 6 Hexagram Staves
 *  - rollLiuyaoCoins(resultData, options)   -> 3 Antique Brass Coins × 6 Sequential Throws (三錢起卦) + Live Tally HUD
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
   4. I CHING 50 YARROW STALKS DIVISION + 6 HEXAGRAM STAVES
   ========================================================================== */

export function splitYarrowStalks(arg1, arg2, arg3) {
  const { container, resultData } = resolveContainerAndArgs(arg1, arg2, arg3);
  const stage = ensure3DStage(container);
  if (!stage) return;

  const lineValues =
    Array.isArray(resultData.lines) && resultData.lines.length === 6
      ? resultData.lines.map((l) => (typeof l === 'object' ? Number(l.lineValue ?? l.value ?? 7) : Number(l)))
      : [7, 8, 9, 7, 6, 8];

  const leftHeapCount = Math.max(4, Math.min(43, Number(resultData.leftHeap ?? 23)));
  const rightHeapCount = 49 - leftHeapCount;

  const rootGroup = new THREE.Group();
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0xcab270, roughness: 0.62 });
  const stalkGeo = new THREE.CylinderGeometry(0.022, 0.022, 3.1, 8);
  stalkGeo.rotateX(Math.PI / 2);

  const taijiStalk = new THREE.Mesh(stalkGeo, stalkMat);
  taijiStalk.rotation.y = Math.PI / 2;
  taijiStalk.position.set(-2.1, 0.05, -2.6);
  taijiStalk.castShadow = true;
  rootGroup.add(taijiStalk);

  const leftGroup = new THREE.Group();
  const rightGroup = new THREE.Group();
  for (let i = 0; i < 49; i += 1) {
    const m = new THREE.Mesh(stalkGeo, stalkMat);
    m.castShadow = true;
    if (i < leftHeapCount) {
      const localIdx = i;
      m.position.set((localIdx - leftHeapCount / 2) * 0.042, 0.03 + (localIdx % 3) * 0.024, 0.35);
      m.rotation.y = ((localIdx % 5) - 2) * 0.018;
      leftGroup.add(m);
    } else {
      const localIdx = i - leftHeapCount;
      m.position.set((localIdx - rightHeapCount / 2) * 0.042, 0.03 + (localIdx % 3) * 0.024, 0.35);
      m.rotation.y = ((localIdx % 5) - 2) * 0.018;
      rightGroup.add(m);
    }
  }

  const targetLeftX = -3.25;
  const targetRightX = -1.05;
  leftGroup.position.x = -2.15;
  rightGroup.position.x = -2.15;
  rootGroup.add(leftGroup, rightGroup);

  const yangMat = createEngravedMaterial('', { preset: 'bamboo', borderShape: 'none' });
  const movingYangMat = createEngravedMaterial('○ 九', { preset: 'crimson', borderShape: 'none', fontSize: 120 });
  const movingYinMat = createEngravedMaterial('× 六', { preset: 'obsidian', borderShape: 'none', fontSize: 120 });

  lineValues.forEach((val, idx) => {
    const zPos = 2.0 - idx * 0.8;
    const isYang = val === 7 || val === 9;
    const isMoving = val === 6 || val === 9;
    const barMat = val === 9 ? movingYangMat : val === 6 ? movingYinMat : yangMat;

    if (isYang) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.16, 0.32), barMat);
      bar.position.set(2.15, 0.09, zPos);
      bar.castShadow = true;
      rootGroup.add(bar);
    } else {
      const segGeo = new THREE.BoxGeometry(1.12, 0.16, 0.32);
      const segL = new THREE.Mesh(segGeo, barMat);
      const segR = new THREE.Mesh(segGeo, barMat);
      segL.position.set(2.15 - 0.79, 0.09, zPos);
      segR.position.set(2.15 + 0.79, 0.09, zPos);
      segL.castShadow = true;
      segR.castShadow = true;
      rootGroup.add(segL, segR);
    }

    if (isMoving) {
      const marker = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.18, 16),
        val === 9 ? movingYangMat : movingYinMat
      );
      marker.position.set(3.82, 0.1, zPos);
      rootGroup.add(marker);
    }
  });

  const onTick = (frame) => {
    if (frame <= 50) {
      const t = 1 - Math.pow(1 - frame / 50, 3);
      leftGroup.position.x = -2.15 + (targetLeftX - -2.15) * t;
      rightGroup.position.x = -2.15 + (targetRightX - -2.15) * t;
    }
  };

  const hexSummary = resultData.benTitle
    ? `${resultData.benTitle}${resultData.zhiTitle ? ` → ${resultData.zhiTitle}` : ''} · `
    : '';
  stage.setSceneContent({
    staticObjects: [rootGroup],
    onTick,
    hudText: `I CHING 50 YARROW STALKS (L:${leftHeapCount}/R:${rightHeapCount}) · ${hexSummary}LINES [ ${lineValues.join(' · ')} ]`,
  });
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
