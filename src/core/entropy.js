/**
 * IF4EVER Entropy & Reproducible CSPRNG Core
 * Combines Web Crypto API (crypto.getRandomValues) with live human physical entropy
 * (pointer coordinates, click/key timings, sub-millisecond performance.now jitter)
 * and provides a 100% deterministic seeded PRNG (cyrb128 + sfc32) for seed replay.
 */

const entropyPool = new Uint32Array(8);
let sampleCount = 0;
let collectorInitialized = false;
let rafPending = false;
const poolListeners = new Set();

function fillCryptoWords(targetArray) {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(targetArray);
    return true;
  }
  for (let i = 0; i < targetArray.length; i += 1) {
    targetArray[i] = ((Math.random() * 0x100000000) >>> 0) ^ ((Date.now() + i * 0x9e3779b9) >>> 0);
  }
  return false;
}

// Seed initial 256-bit pool from hardware CSPRNG immediately on module load
fillCryptoWords(entropyPool);

function avalanche32(x) {
  let h = x >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Mixes a physical user interaction sample into the rolling 256-bit entropy pool.
 */
export function feedPhysicalEntropy(a = 0, b = 0, eventTag = 1) {
  const nowPerf = typeof performance !== 'undefined' ? performance.now() : 0;
  const microJitter = Math.floor(nowPerf * 1000) >>> 0;
  const wallLow = Date.now() >>> 0;

  const idx = sampleCount & 7;
  const mixed = avalanche32(
    entropyPool[idx] ^
      Math.imul((a | 0) ^ 0x9e3779b9, 0x27d4eb2d) ^
      Math.imul((b | 0) ^ 0x165667b1, 0x85ebca6b) ^
      microJitter ^
      Math.imul(wallLow ^ eventTag, 0xc2b2ae35)
  );

  entropyPool[idx] = mixed;
  const nextIdx = (idx + 3) & 7;
  entropyPool[nextIdx] = avalanche32(entropyPool[nextIdx] ^ ((mixed << 13) | (mixed >>> 19)));
  sampleCount += 1;

  schedulePoolNotify();
}

function computePoolDigest32() {
  let acc = 0x811c9dc5;
  for (let i = 0; i < entropyPool.length; i += 1) {
    acc = avalanche32(acc ^ Math.imul(entropyPool[i], 0x01000193 + i * 2));
  }
  return acc >>> 0;
}

export function getEntropyStatus() {
  const digest = computePoolDigest32();
  return {
    csprngAvailable: Boolean(globalThis.crypto?.getRandomValues),
    poolHashHex: `0x${digest.toString(16).toUpperCase().padStart(8, '0')}`,
    sampleCount,
  };
}

function schedulePoolNotify() {
  if (rafPending || poolListeners.size === 0) return;
  rafPending = true;
  const notify = () => {
    rafPending = false;
    const snapshot = getEntropyStatus();
    for (const fn of poolListeners) {
      fn(snapshot);
    }
  };
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(notify);
  } else {
    setTimeout(notify, 16);
  }
}

/**
 * Attaches passive listeners to harvest pointer movement, click timing, and key timing jitter.
 */
export function initEntropyCollector(onUpdate) {
  if (typeof onUpdate === 'function') {
    poolListeners.add(onUpdate);
    onUpdate(getEntropyStatus());
  }

  if (collectorInitialized || typeof window === 'undefined') {
    return () => poolListeners.delete(onUpdate);
  }
  collectorInitialized = true;

  let lastX = 0;
  let lastY = 0;

  window.addEventListener(
    'pointermove',
    (e) => {
      const x = Math.round(e.clientX || 0);
      const y = Math.round(e.clientY || 0);
      if (x === lastX && y === lastY) return;
      const dx = x - lastX;
      const dy = y - lastY;
      lastX = x;
      lastY = y;
      feedPhysicalEntropy((x << 16) ^ y, (dx << 16) ^ dy, 0x11);
    },
    { passive: true }
  );

  window.addEventListener(
    'pointerdown',
    (e) => {
      const x = Math.round(e.clientX || 0);
      const y = Math.round(e.clientY || 0);
      feedPhysicalEntropy(x * 73856093, y * 19349663, 0x29);
    },
    { passive: true }
  );

  window.addEventListener(
    'keydown',
    (e) => {
      feedPhysicalEntropy(e.keyCode || e.key?.length || 1, sampleCount, 0x47);
    },
    { passive: true }
  );

  return () => poolListeners.delete(onUpdate);
}

/**
 * Generates a fresh reproducible hex seed combining Web Crypto API CSPRNG (128-bit)
 * with the live 256-bit human physical interaction pool and sub-ms clock jitter.
 */
export function generateCryptoSeed(prefix = 'IF4E') {
  const hw = new Uint32Array(4);
  fillCryptoWords(hw);
  feedPhysicalEntropy(hw[0], hw[1], 0x7f);

  const w0 = avalanche32(hw[0] ^ entropyPool[0] ^ entropyPool[4]);
  const w1 = avalanche32(hw[1] ^ entropyPool[1] ^ entropyPool[5]);
  const w2 = avalanche32(hw[2] ^ entropyPool[2] ^ entropyPool[6] ^ hw[3] ^ entropyPool[3] ^ entropyPool[7]);

  const hexA = w0.toString(16).toUpperCase().padStart(8, '0');
  const hexB = w1.toString(16).toUpperCase().padStart(8, '0');
  const hexC = (w2 >>> 16).toString(16).toUpperCase().padStart(4, '0');

  return `${prefix}-${hexA}-${hexB}-${hexC}`;
}

/**
 * Hashes an arbitrary seed string into four 32-bit state words (cyrb128).
 */
export function hashSeed128(str) {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;

  for (let i = 0; i < str.length; i += 1) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }

  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);

  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;

  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

/**
 * Creates a deterministic, unbiased seeded PRNG (sfc32) from any seed string + optional namespace.
 * Identical seed + namespace guarantees 100% identical oracle outcomes across devices/sessions.
 */
export function createSeededRng(seedInput, namespace = '') {
  const normalizedSeed = String(seedInput ?? '').trim() || 'IF4E-DEFAULT-SEED';
  const domainKey = namespace ? `${normalizedSeed}::${namespace}` : normalizedSeed;
  let [a, b, c, d] = hashSeed128(domainKey);

  const fingerprint = `${a.toString(16).toUpperCase().padStart(8, '0')}${b
    .toString(16)
    .toUpperCase()
    .padStart(8, '0')}`;

  function nextUint32() {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return t >>> 0;
  }

  // Warm up 16 rounds to diffuse initial state thoroughly
  for (let i = 0; i < 16; i += 1) {
    nextUint32();
  }

  function nextFloat() {
    const high = nextUint32() >>> 5;
    const low = nextUint32() >>> 6;
    return (high * 67108864 + low) / 9007199254740992;
  }

  function nextInt(min, maxInclusive) {
    const lo = Math.ceil(Math.min(min, maxInclusive));
    const hi = Math.floor(Math.max(min, maxInclusive));
    const span = hi - lo + 1;
    if (span <= 1) return lo;

    const maxUnbiased = Math.floor(0x100000000 / span) * span - 1;
    let raw = nextUint32();
    while (raw > maxUnbiased) {
      raw = nextUint32();
    }
    return lo + (raw % span);
  }

  function nextBool(probability = 0.5) {
    if (probability <= 0) return false;
    if (probability >= 1) return true;
    if (probability === 0.5) return (nextUint32() & 1) === 1;
    return nextFloat() < probability;
  }

  function pick(items) {
    if (!Array.isArray(items) || items.length === 0) return undefined;
    return items[nextInt(0, items.length - 1)];
  }

  function shuffle(items) {
    const copy = Array.from(items);
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = nextInt(0, i);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function drawUnique(items, count) {
    const copy = Array.from(items);
    const n = Math.max(0, Math.min(count, copy.length));
    const drawn = [];
    for (let i = 0; i < n; i += 1) {
      const j = nextInt(i, copy.length - 1);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
      drawn.push(copy[i]);
    }
    return drawn;
  }

  return {
    seed: normalizedSeed,
    namespace,
    fingerprint,
    nextUint32,
    nextFloat,
    nextInt,
    nextBool,
    pick,
    shuffle,
    drawUnique,
  };
}
