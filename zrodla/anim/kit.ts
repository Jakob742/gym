// Building blocks of the exercises: postures and simple gym equipment.
import * as THREE from 'three';
import { add, arr, handDirs, jointAt, lat, lerp, mix, onJoint, palmAt, sag, turnOf, unit, type ArmGoal, type LegGoal, type Solved, type Spec, type V3, type World } from './core.ts';
export { add, arr, handDirs, jointAt, lat, lerp, mix, onJoint, palmAt, sag, turnOf, unit };
export type { ArmGoal, LegGoal, Solved, Spec, V3, World };

export interface Prop { k: 'b' | 'c'; m: string; s?: V3; r?: number; a?: V3; b?: V3; c?: V3; q?: THREE.Quaternion; far?: boolean; }
export interface MoveDef {
  name: string;
  at: (t: number) => Spec;
  props?: (s: Solved, t: number) => (Prop | Prop[])[];
  cam: [number, number];
  use: string;
  n?: number;
  tempo?: [number, number, number, number];
  loop?: 1;
  look?: [string, number]; // close-up: joint and radius around it
  hide?: string; // muscles taken off to show what lies under them
}
export const S = (x: number) => x; // plain; easing is the player's

// ---- equipment
export const cyl = (m: string, r: number, a: V3, b: V3, far = false): Prop => ({ k: 'c', m, r, a, b, far });
/** A box from its centre, size (x,y,z) and the directions of its x and y edges. */
export const box = (m: string, c: V3, s: V3, x: V3 = [1, 0, 0], y: V3 = [0, 1, 0], far = false): Prop => {
  const X = unit(x), Y = unit(y); Y.addScaledVector(X, -Y.dot(X)).normalize();
  const Z = new THREE.Vector3().crossVectors(X, Y);
  return { k: 'b', m, c, s, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)), far };
};
/** A pad lying on the plane through `p` with normal `n`; `u` is its long direction, which it follows from `from` to `to`. */
export const slab = (p: V3, n: V3, u: V3, from: number, to: number, wide = 0.28, thick = 0.07, m = 'pad'): Prop => {
  const N = arr(unit(n)), U = arr(unit(u));
  const X = arr(new THREE.Vector3().crossVectors(unit(n), unit(u)));
  return box(m, add(add(p, U, (from + to) / 2), N, -thick / 2), [wide, thick, to - from], X, N);
};
export const palms = (s: Solved): V3 => mix(arr(palmAt(s.w, '_r')), arr(palmAt(s.w, '_l')), 0.5);
export const barbell = (c: V3, half = 0.82, plate = 0.2, dir: V3 = [1, 0, 0]): Prop[] => {
  const d = arr(unit(dir));
  const at = (x: number) => add(c, d, x);
  return [cyl('steel', 0.014, at(-half), at(half)),
    ...[-1, 1].flatMap((s) => [cyl('plate', plate, at(s * (half - 0.2)), at(s * (half - 0.15))), cyl('red', plate * 0.86, at(s * (half - 0.145)), at(s * (half - 0.115))), cyl('steel', 0.024, at(s * (half - 0.22)), at(s * half))])];
};
export const ezbar = (c: V3, half = 0.55): Prop[] => [cyl('steel', 0.014, add(c, [-half, 0, 0]), add(c, [half, 0, 0])), ...[-1, 1].map((s) => cyl('plate', 0.12, add(c, [s * (half - 0.12), 0, 0]), add(c, [s * (half - 0.05), 0, 0])))];
export const dumbbell = (s: Solved, side: '_r' | '_l', size = 1, slide = 0): Prop[] => {
  const p = arr(palmAt(s.w, side)), d = arr(handDirs(s.w, side).thumb);
  const at = (x: number) => add(p, d, x + slide);
  return [cyl('steel', 0.013, at(-0.12 * size), at(0.12 * size)), cyl('plate', 0.056 * size, at(-0.135 * size), at(-0.065)), cyl('plate', 0.056 * size, at(0.065), at(0.135 * size))];
};
export const dumbbells = (s: Solved, size = 1) => [...dumbbell(s, '_r', size), ...dumbbell(s, '_l', size)];
export const handle = (s: Solved, side: '_r' | '_l', len = 0.13): Prop => {
  const p = arr(palmAt(s.w, side)), d = arr(handDirs(s.w, side).thumb);
  return cyl('dark', 0.015, add(p, d, -len / 2), add(p, d, len / 2));
};
export const cable = (a: V3, b: V3): Prop => cyl('cable', 0.005, a, b);
/** Handle in a hand with a cable that comes from `from`. */
export const pulled = (s: Solved, side: '_r' | '_l', from: V3): Prop[] => {
  const p = arr(palmAt(s.w, side)), d = arr(unit(add(from, p, -1)));
  return [handle(s, side), cyl('steel', 0.006, p, add(p, d, 0.09)), cable(add(p, d, 0.09), from)];
};
/** Cable column with its pulley at `p`; the column stands behind it, away along `d`. */
export const tower = (p: V3, d: V3, h = 2.1): Prop[] => {
  const at = add(p, d, 0.12);
  return [box('frame', [at[0], h / 2, at[2]], [0.1, h, 0.1], [1, 0, 0], [0, 1, 0], true), { ...cyl('dark', 0.045, add(p, [-0.018 * Math.abs(d[2]), 0, -0.018 * Math.abs(d[0])]), add(p, [0.018 * Math.abs(d[2]), 0, 0.018 * Math.abs(d[0])])), far: true },
    box('frame', [at[0], 0.03, at[2]], [0.45, 0.06, 0.45], [1, 0, 0], [0, 1, 0], true)];
};
export const rope = (s: Solved, from: V3): Prop[] => {
  const r = arr(palmAt(s.w, '_r')), l = arr(palmAt(s.w, '_l')), m = mix(r, l, 0.5), d = arr(unit(add(from, m, -1)));
  const knot = add(m, d, 0.14);
  const end = (p: V3): Prop[] => { const t = arr(unit(add(p, knot, -1))); return [cyl('rope', 0.012, knot, add(p, t, 0.05)), cyl('dark', 0.02, add(p, t, 0.045), add(p, t, 0.075))]; };
  return [...end(r), ...end(l), cable(knot, from)];
};
export const post = (x: number, z: number, h: number, m = 'frame', w = 0.06): Prop => box(m, [x, h / 2, z], [w, h, w]);
export const foot = (z: number, w = 0.42, m = 'frame'): Prop => box(m, [0, 0.025, z], [w, 0.05, 0.06]);
/** Flat, inclined or upright bench: seat height, recline (0 flat, 90 upright). */
export const BENCH = 0.44;
export const bench = (a: number, seat = BENCH, long = 0.82): Prop[] => {
  const { U, F } = frameOf(a);
  if (a <= 0) { // flat or declined: one pad
    const p: V3 = [0, seat, 0];
    return [slab(p, F, U, -0.16, 0.92), post(0, 0.08, seat - 0.1), post(0, -0.68, seat - 0.1 + Math.sin(a * Math.PI / 180) * 0.68), foot(0.08), foot(-0.68)];
  }
  const p: V3 = [0, seat, -0.115];
  return [slab([0, seat, 0], [0, 1, 0], [0, 0, -1], -0.24, 0.13), slab(p, F, U, 0.03, long), post(0, 0.05, seat - 0.07), foot(0.12),
    post(0, -0.42, 0.06 + Math.max(0.2, seat - 0.12 + 0.3 * Math.sin(a * Math.PI / 180) * 0.6), 'frame'), foot(-0.42), box('frame', [0, 0.06, -0.15], [0.06, 0.05, 0.6])];
};

// ---- postures
/** The trunk's own directions when it reclines at `a` (0 lies on its back, 90 upright): towards the head, to the front. */
export const frameOf = (a: number) => { const r = (a * Math.PI) / 180; return { U: [0, Math.sin(r), -Math.cos(r)] as V3, F: [0, Math.cos(r), Math.sin(r)] as V3 }; };
/** Direction by its angle within the trunk: 0 to the head, 90 to the front, 180 to the feet. */
export const own = (a: number, deg: number, out = 0): V3 => sag(deg + a - 90, out);
export const sh = (w: World, s: '_r' | '_l' = '_r'): V3 => arr(jointAt(w, 'upper_arm' + s));
export const hip = (w: World, s: '_r' | '_l' = '_r'): V3 => arr(jointAt(w, 'thigh' + s));
export const chestAt = (w: World): V3 => mix(sh(w, '_r'), sh(w, '_l'), 0.5);
/** Feet on the floor, `x` apart from the middle, at `z`. */
export const feet = (x = 0.12, z = 0.035, out = 12, y = 0): LegGoal => ({ foot: [-x, y, z], toe: [-Math.sin((out * Math.PI) / 180), 0, Math.cos((out * Math.PI) / 180)], knee: [-Math.sin((out * Math.PI) / 180), 0, Math.cos((out * Math.PI) / 180)] });
export const other = (g: LegGoal): LegGoal => ({ ...g, foot: g.foot && [-g.foot[0], g.foot[1], g.foot[2]], toe: g.toe && [-g.toe[0], g.toe[1], g.toe[2]], knee: g.knee && [-g.knee[0], g.knee[1], g.knee[2]] });
export const HIP = 0.872; // height of the hips standing, knees soft
export const TRUNK = 0.504; // hips to shoulders
export const stand = (more: Partial<Spec> = {}): Spec => ({ hips: [0, HIP, 0], leg: feet(), ...more });
/** Standing with the trunk bent forward by `lean`, hips pushed back so that the weight stays over the feet. */
export const bent = (lean: number, more: Partial<Spec> = {}, hipY = HIP - lean * 0.0012, back = lean * 0.0028): Spec => ({
  root: { flexion: lean }, hips: [0, hipY, -back], neck: -lean * 0.35, leg: feet(), ...more });
/** Seated on a bench of height `seat`, back reclined at `a` against its pad. */
export const sit = (a = 90, more: Partial<Spec> = {}, seat = BENCH, pad = true): Spec => {
  const { F } = frameOf(a);
  return { root: { flexion: a - 90 }, hips: [0, seat + 0.09, 0], rest: [{ point: [0, seat, 0], normal: [0, 1, 0], region: 'pelvis' as const }, ...(pad ? [{ point: [0, seat, -0.115] as V3, normal: F, region: 'back' as const }] : [])],
    neck: a < 80 ? (90 - a) * 0.12 : 0, leg: feet(0.16, 0.44, 14), ...more };
};
export const lie = (more: Partial<Spec> = {}, a = 0, seat = BENCH): Spec => ({ root: { flexion: a - 90 }, hips: [0, seat + 0.1, 0], rest: [{ point: [0, seat, 0], normal: frameOf(a).F, region: 'back' }], leg: feet(0.23, 0.34, 18), ...more });
/** Lying face down on an inclined pad whose surface rises at `a`; the chest rests on it. */
export const prone = (a: number, more: Partial<Spec> = {}, at: V3 = [0, 0.72, 0]): Spec => {
  const r = (a * Math.PI) / 180, n: V3 = [0, Math.cos(r), -Math.sin(r)];
  return { root: { flexion: 90 - a }, hips: add(at, n, 0.12), rest: [{ point: at, normal: n, region: 'trunk' }], neck: -(90 - a) * 0.3, ...more };
};
export const proneBench = (a: number, at: V3 = [0, 0.72, 0]): Prop[] => {
  const r = (a * Math.PI) / 180, n: V3 = [0, Math.cos(r), -Math.sin(r)], u: V3 = [0, Math.sin(r), Math.cos(r)];
  const top = add(at, u, 0.42);
  return [slab(at, n, u, -0.2, 0.56), cyl('frame', 0.03, add(top, n, -0.07), [0, 0.04, top[2] + 0.12]), cyl('frame', 0.03, add(at, n, -0.07), [0, 0.04, at[2] + 0.02]), foot(top[2] + 0.12), foot(at[2] + 0.02), box('frame', [0, 0.05, (at[2] + top[2]) / 2 + 0.07], [0.06, 0.05, top[2] - at[2] + 0.1])];
};
export const restHand = (x: V3): ArmGoal => ({ grip: x, fingers: 'soft', wristW: 0.002 });
/** Left hand on the left hip. */
export const onHip = (w: World): ArmGoal => ({ grip: add(hip(w, '_l'), [0.1, 0.1, 0.02]), pole: [1, 0, -0.4], palm: [-1, 0, 0.1], palmW: 0.3, fingers: 'soft', wristW: 0.002 });
/** Left hand on the left thigh. */
export const onThigh = (w: World): ArmGoal => ({ grip: add(hip(w, '_l'), [0.03, 0.1, 0.25]), pole: [1, 0, -0.5], palm: [0, -1, 0], palmW: 0.4, fingers: 'flat', wristW: 0.002 });
export const hang = (out = 7): ArmGoal => ({ upper: sag(178, out), fore: sag(172, out - 3), thumb: [0.35, 0, 1], fingers: 'soft' });
/** Arms folded over the chest. */
export const folded = (lean: number) => (w: World): ArmGoal => { const c = chestAt(w); return { grip: add(add(add(c, [0.1, 0, 0]), sag(lean + 180), 0.09), sag(lean + 90), 0.125), pole: add([-0.8, 0, 0], sag(lean + 180)), palm: sag(lean - 90), palmW: 0.5, fingers: 'flat', wristW: 0.002 }; };
/** Thumb side of a neutral grip on a forearm at `fore` degrees of the sagittal plane; `turn` 0..1 pronates it. */
export const neutral = (fore: number, turn = 0): V3 => { const d = sag(fore - 90); return [turn, d[1] * (1 - turn), d[2] * (1 - turn)]; };
/** An arm as a hinge: upper arm along `upper`, forearm folded by `bend` degrees towards `side`; `turn` -1 supinated, 0 neutral, 1 pronated. */
export const hinge = (upper: V3, side: V3, bend: number, turn = 0): ArmGoal => {
  const u = unit(upper), d = unit(side); d.addScaledVector(u, -d.dot(u)).normalize();
  const c = Math.cos((bend * Math.PI) / 180), s = Math.sin((bend * Math.PI) / 180);
  const fore = u.clone().multiplyScalar(c).addScaledVector(d, s), n = d.clone().multiplyScalar(c).addScaledVector(u, -s);
  const out = new THREE.Vector3().crossVectors(u, d); // where the thumb of a supinated right hand points
  return { upper: arr(u), fore: arr(fore), thumb: arr(n.multiplyScalar(1 - Math.abs(turn)).addScaledVector(out, -turn).normalize()) };
};
