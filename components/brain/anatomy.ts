/** Brain volume shared with Sirius so both apps grow the same blue neuron brain. */
export type V3 = [number, number, number];

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function inEllipsoid(p: V3, c: V3, r: V3): number {
  const x = (p[0] - c[0]) / r[0];
  const y = (p[1] - c[1]) / r[1];
  const z = (p[2] - c[2]) / r[2];
  return x * x + y * y + z * z;
}

/** Below 1 inside. A few ellipsoids: two hemispheres, temporal lobes, cerebellum, stem. */
export function brainField(p: V3): number {
  const ax = Math.abs(p[0]);
  if (ax < 0.035 && p[1] > -0.25) return 2;
  const q: V3 = [ax, p[1], p[2]];
  const hemi = inEllipsoid(q, [0.5, 0.08, 0], [0.56, p[1] < -0.2 ? 0.62 : 0.8, 1.22]);
  const temporal = inEllipsoid(q, [0.6, -0.38, 0.2], [0.42, 0.34, 0.62]);
  const cerebellum = inEllipsoid(p, [0, -0.6, -0.86], [0.72, 0.32, 0.42]);
  const stemD = (p[0] * p[0] + (p[2] + 0.42) * (p[2] + 0.42)) / (0.14 * 0.14);
  const stem = p[1] < -0.45 && p[1] > -1.25 ? stemD : 9;
  return Math.min(hemi, temporal, cerebellum * 1.02, stem);
}

export function folds(p: V3): number {
  const [x, y, z] = p;
  return Math.sin(7.5 * z + 2.2 * Math.sin(5.1 * y + 1.3 * x)) * Math.sin(6.8 * y + 2.4 * Math.sin(4.3 * z - 2 * x)) + 0.35 * Math.sin(13 * x + 9 * z);
}

export function randomInside(r: () => number, anchor: V3, spread: number): V3 {
  for (let i = 0; i < 40; i++) {
    const p: V3 = [anchor[0] + (r() * 2 - 1) * spread, anchor[1] + (r() * 2 - 1) * spread, anchor[2] + (r() * 2 - 1) * spread];
    if (brainField(p) < 0.82) return p;
  }
  return anchor;
}

/** Where each life area lives. Front = business/build, back = body, top = mind. */
export type Lobe = 'build' | 'mind' | 'body' | 'food' | 'detox' | 'sleep';
export const LOBES: Record<Lobe, V3> = {
  build: [-0.5, 0.3, 0.72],
  mind: [0.5, 0.45, 0.45],
  body: [0.5, 0.1, -0.6],
  food: [-0.55, -0.3, 0.05],
  detox: [0.55, -0.32, 0.12],
  sleep: [-0.45, 0.38, -0.55],
};
