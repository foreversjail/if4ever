import * as CANNON from 'cannon-es';
import { createSeededRng } from '../core/entropy.js';

export const LIUYAO_COIN_RADIUS = 0.56;
export const LIUYAO_COIN_HEIGHT = 0.105;
export const LIUYAO_PHYSICS_STEPS = 96;

const sharedCoinCylinder = new CANNON.Cylinder(
  LIUYAO_COIN_RADIUS,
  LIUYAO_COIN_RADIUS,
  LIUYAO_COIN_HEIGHT,
  10
);

const simulationCache = new Map();
const MAX_CACHE_ENTRIES = 16;

/**
 * Computes the world-Y component of local +Y (0, 1, 0) rotated by quaternion (x, y, z, w).
 * Local +Y is the Yang/Obverse (乾隆通寶 = 3) face; Local -Y is the Yin/Reverse (陰·二 = 2) face.
 */
function computeLocalPlusYWorldY(qx, qy, qz, qw) {
  return 1 - 2 * (qx * qx + qz * qz);
}

function simulateSingleThreeCoinRound(rng) {
  let fallbackCandidate = null;

  for (let attempt = 0; attempt < 28; attempt += 1) {
    const world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -30, 0),
    });
    world.defaultContactMaterial.friction = 0.42;
    world.defaultContactMaterial.restitution = 0.35;

    const ground = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
    ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    world.addBody(ground);

    // Keep the 3 coins in the left-center ritual mat zone (x in [-3.95, 0.75], z in [-2.55, 2.55])
    // so the right-hand 6-line tally overlay never obscures any landed coin.
    const walls = [
      { pos: [0, 2, -2.55], rot: [0, 0, 0] },
      { pos: [0, 2, 2.55], rot: [0, Math.PI, 0] },
      { pos: [-3.95, 2, 0], rot: [0, Math.PI / 2, 0] },
      { pos: [0.75, 2, 0], rot: [0, -Math.PI / 2, 0] },
    ];
    for (const wc of walls) {
      const wall = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
      wall.position.set(wc.pos[0], wc.pos[1], wc.pos[2]);
      wall.quaternion.setFromEuler(wc.rot[0], wc.rot[1], wc.rot[2]);
      world.addBody(wall);
    }

    const baseX = [-2.85, -1.65, -0.45];
    const bodies = [0, 1, 2].map((i) => {
      const b = new CANNON.Body({
        mass: 1.0,
        shape: sharedCoinCylinder,
        linearDamping: 0.24,
        angularDamping: 0.28,
      });

      b.position.set(
        baseX[i] + (rng.nextFloat() - 0.5) * 0.22,
        2.75 + i * 0.18 + rng.nextFloat() * 0.2,
        1.95 + (rng.nextFloat() - 0.5) * 0.24
      );

      // Unbiased 50/50 initial 180-deg flip around cylinder diameter X preserves exact 1:3:3:1 probabilities
      const flipHalf = rng.nextBool(0.5) ? 0 : Math.PI;
      b.quaternion.setFromEuler(
        flipHalf + (rng.nextFloat() - 0.5) * 0.48,
        rng.nextFloat() * Math.PI * 2,
        (rng.nextFloat() - 0.5) * 0.48
      );

      b.velocity.set(
        0.16 - i * 0.12 + (rng.nextFloat() - 0.5) * 0.7,
        -1.8 - rng.nextFloat() * 0.95,
        -2.35 - rng.nextFloat() * 0.8
      );

      const spinSignX = rng.nextBool(0.5) ? 1 : -1;
      const spinSignZ = rng.nextBool(0.5) ? 1 : -1;
      b.angularVelocity.set(
        spinSignX * (14.5 + rng.nextFloat() * 6.5),
        (rng.nextFloat() - 0.5) * 4.2,
        spinSignZ * (5.5 + rng.nextFloat() * 5.5)
      );

      world.addBody(b);
      return b;
    });

    const rawTrajectories = [[], [], []];
    for (let s = 0; s < LIUYAO_PHYSICS_STEPS; s += 1) {
      world.step(1 / 55);
      for (let i = 0; i < 3; i += 1) {
        const bp = bodies[i].position;
        const bq = bodies[i].quaternion;
        rawTrajectories[i].push({
          pos: [bp.x, bp.y, bp.z],
          quat: [bq.x, bq.y, bq.z, bq.w],
        });
      }
    }

    let isCleanFlat = true;
    const settled = bodies.map((b, idx) => {
      const upDot = computeLocalPlusYWorldY(
        b.quaternion.x,
        b.quaternion.y,
        b.quaternion.z,
        b.quaternion.w
      );
      const speed = b.velocity.length();
      if (
        Math.abs(upDot) < 0.965 ||
        b.position.y > LIUYAO_COIN_HEIGHT * 1.25 ||
        speed > 0.15
      ) {
        isCleanFlat = false;
      }
      return {
        idx,
        x: b.position.x,
        z: b.position.z,
        isYang: upDot >= 0,
      };
    });

    for (let a = 0; a < 3 && isCleanFlat; a += 1) {
      for (let b = a + 1; b < 3 && isCleanFlat; b += 1) {
        const distXZ = Math.hypot(settled[a].x - settled[b].x, settled[a].z - settled[b].z);
        if (distXZ < LIUYAO_COIN_RADIUS * 1.92) {
          isCleanFlat = false;
        }
      }
    }

    settled.sort((a, b) => a.x - b.x);
    const candidate = {
      coins: settled.map((s) => (s.isYang ? 3 : 2)),
      trajectories: settled.map((s) => rawTrajectories[s.idx]),
    };

    if (isCleanFlat) {
      return candidate;
    }
    if (!fallbackCandidate) {
      fallbackCandidate = candidate;
    }
  }

  return fallbackCandidate;
}

/**
 * Deterministic 6-throw × 3-coin rigid-body solver shared between `liuyao.js` (prompt output)
 * and `rollLiuyaoCoins` in `procedural3D.js` (3D WebGL stage).
 * Guarantees 100% 1:1 identity between the 3D landed coins (left-to-right) and the prompt text.
 */
export function simulateLiuyaoSixThrows(seed) {
  const rng = createSeededRng(seed, 'liuyao-three-coins-6');
  const cacheKey = rng.seed;

  if (simulationCache.has(cacheKey)) {
    return simulationCache.get(cacheKey);
  }

  const rounds = [];
  const coins = [];
  const sums = [];

  for (let lineIdx = 0; lineIdx < 6; lineIdx += 1) {
    const round = simulateSingleThreeCoinRound(rng);
    const sum = round.coins[0] + round.coins[1] + round.coins[2];
    coins.push(round.coins);
    sums.push(sum);
    rounds.push({
      lineNo: lineIdx + 1,
      coins: round.coins,
      sum,
      trajectories: round.trajectories,
    });
  }

  const result = {
    seed: rng.seed,
    fingerprint: rng.fingerprint,
    coins,
    sums,
    rounds,
  };

  if (simulationCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = simulationCache.keys().next().value;
    simulationCache.delete(oldestKey);
  }
  simulationCache.set(cacheKey, result);

  return result;
}
