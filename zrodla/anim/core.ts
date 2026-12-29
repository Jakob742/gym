// Turns a description of an exercise (where the trunk, hands and feet are) into joint rotations of human-muscle-rig.
// World: metres, +Y up, the figure faces +Z, its right side is at -X. The floor is y = 0.
import * as THREE from 'three';
import { Rig, type Angles } from './vendor/rig.ts';
import meta from './model/human-muscle-rig.json';
import skinPoints from './out/skin.json';

export type V3 = [number, number, number];
export const rig = new Rig(meta as any);
export const M = meta as any;
const rad = Math.PI / 180;
const vec = (a: V3 | THREE.Vector3) => (Array.isArray(a) ? new THREE.Vector3(a[0], a[1], a[2]) : a.clone());
export const unit = (a: V3 | THREE.Vector3) => vec(a).normalize();
export const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
export const add = (a: V3, b: V3, t = 1): V3 => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
export const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Direction in the sagittal plane: 0 = up, 90 = front, 180 = down, -90 = back. `out` tilts it to the right (-X). */
export const sag = (deg: number, out = 0): V3 => {
  const c = Math.cos(out * rad);
  return [-Math.sin(out * rad), Math.cos(deg * rad) * c, Math.sin(deg * rad) * c];
};
/** Direction in the frontal plane: 0 = down, 90 = out to the right, 180 = up; `front` turns it forward. */
export const lat = (deg: number, front = 0): V3 => {
  const h = Math.sin(deg * rad);
  return [-h * Math.cos(front * rad), -Math.cos(deg * rad), h * Math.sin(front * rad)];
};
const flip = (a: V3): V3 => [-a[0], a[1], a[2]];

export interface ArmGoal {
  grip?: V3; // where the palm's grip centre is
  thumb?: V3; // direction of the thumb side (the axis of the bar held)
  palm?: V3; // direction the palm faces
  palmW?: number;
  upper?: V3; // direction shoulder -> elbow
  upperW?: number;
  fore?: V3; // direction elbow -> wrist
  pole?: V3; // direction the elbow points, seen from the line shoulder -> hand
  poleW?: number;
  wrist?: number; // wished wrist flexion
  wristW?: number;
  fingers?: 'bar' | 'flat' | 'soft' | 'fist';
  shrug?: number; // shoulder elevation in degrees
  protract?: number;
  bladeUp?: number;
  angles?: Record<string, Record<string, number>>; // fixed angles, joint names without side
}
export interface LegGoal {
  foot?: V3; // point of the sole midway between heel and ball
  toe?: V3; // direction of the toes
  sole?: V3; // normal of the sole, out of the foot's top
  rise?: number; // heel lifted about the ball, degrees; toes stay flat
  knee?: V3; // direction the knee points
  kneeW?: number;
  thigh?: V3; // direction hip -> knee
  shin?: V3; // direction knee -> ankle
  angles?: Record<string, Record<string, number>>;
}
export interface Spec {
  root?: { flexion?: number; side_bend?: number; rotation?: number };
  hips: V3; // middle of the hip joints
  rest?: { point: V3; normal: V3; region: keyof typeof REGIONS; press?: number }[];
  spine?: number | number[]; // flexion, whole or per joint (5)
  spineSide?: number;
  spineTurn?: number;
  pelvis?: { flexion?: number; side_bend?: number; rotation?: number };
  neck?: number;
  neckTurn?: number;
  neckSide?: number;
  arm?: Goal<ArmGoal>; // both arms, written for the right one
  armR?: Goal<ArmGoal>;
  armL?: Goal<ArmGoal>; // written in world space for the left arm itself
  leg?: Goal<LegGoal>;
  legR?: Goal<LegGoal>;
  legL?: Goal<LegGoal>;
}
/** A goal, or how to tell it once the trunk is in its place. */
export type Goal<T> = T | ((w: World) => T);

export const REGIONS = {
  back: /^(spine|scapula|girdle|shoulder|acromion|pelvis)/,
  upperBack: /^(spine_0[345]|scapula|girdle|shoulder|acromion)/,
  seat: /^(pelvis|thigh)/,
  pelvis: /^pelvis/,
  front: /^(spine|pelvis|clavicle|shoulder)/,
  chest: /^(spine_0[45]|clavicle|shoulder)/,
  belly: /^(pelvis|spine_01|spine_02)/,
  trunk: /^(spine|pelvis|scapula|clavicle|girdle)/,
  side: /^(spine|pelvis|scapula|girdle|shoulder|upper_arm|thigh)/,
};

const FINGERS: Record<string, Angles> = (() => {
  const make = (rows: Record<string, number[]>, thumb: number[][]) => {
    const out: Angles = {};
    for (const s of ['_r', '_l']) {
      for (const [f, a] of Object.entries(rows)) a.forEach((v, i) => (out[`${f}_0${i + 1}${s}`] = { flexion: v }));
      out[`thumb_01${s}`] = { flexion: thumb[0][0], abduction: thumb[0][1], rotation: thumb[0][2] };
      out[`thumb_02${s}`] = { flexion: thumb[1][0] };
      out[`thumb_03${s}`] = { flexion: thumb[2][0] };
    }
    return out;
  };
  return {
    bar: make({ index: [69, 62, 36], middle: [70, 79, 39], ring: [68, 60, 48], little: [59, 36, 60] }, [[-3, 27, -5], [25], [47]]),
    fist: make({ index: [78, 85, 45], middle: [80, 90, 45], ring: [80, 85, 50], little: [75, 75, 55] }, [[8, 25, 5], [35], [50]]),
    flat: make({ index: [-8, 2, 0], middle: [-8, 2, 0], ring: [-8, 2, 0], little: [-8, 2, 0] }, [[0, 20, 0], [5], [5]]),
    soft: make({ index: [18, 22, 12], middle: [22, 26, 14], ring: [26, 28, 16], little: [30, 30, 18] }, [[4, 14, 6], [14], [12]]),
  };
})();

const P = (name: string) => vec(M.joints[rig.index.get(name)!].position);
const anchor = (name: string) => ({ joint: rig.index.get(M.anchors[name].joint)!, offset: vec(M.anchors[name].offset) });
const HAND = Object.fromEntries(
  ['_r', '_l'].map((s) => {
    const face = vec([0.161988 * (s === '_r' ? 1 : -1), 0.259981, 0.95193]).normalize();
    const finger = P('middle_01' + s).sub(P('hand' + s)).normalize();
    finger.addScaledVector(face, -finger.dot(face)).normalize();
    const thumb = new THREE.Vector3().crossVectors(finger, face).multiplyScalar(s === '_r' ? 1 : -1).normalize();
    return [s, { joint: rig.index.get('hand' + s)!, face, finger, thumb, palm: anchor('palm' + s), flat: anchor('flat_palm' + s) }];
  }),
);
const FOOT = Object.fromEntries(
  ['_r', '_l'].map((s) => {
    const heel = anchor('heel' + s), ball = anchor('ball' + s);
    const at = (a: any) => vec(M.joints[a.joint].position).add(a.offset);
    const h = at(heel), b = at(ball);
    const along = b.clone().sub(h); along.y = 0;
    return [s, { heel, ball, h, b, mid: h.clone().add(b).multiplyScalar(0.5).setY(Math.min(h.y, b.y)), dir: along.normalize() }];
  }),
);
export interface World { rotation: THREE.Quaternion[]; position: THREE.Vector3[]; }
export const pointOf = (w: World, a: { joint: number; offset: THREE.Vector3 }) =>
  a.offset.clone().applyQuaternion(w.rotation[a.joint]).add(w.position[a.joint]);
export const jointAt = (w: World, name: string) => w.position[rig.index.get(name)!].clone();
export const anchorAt = (w: World, name: string) => pointOf(w, anchor(name));
export const palmAt = (w: World, s: '_r' | '_l') => pointOf(w, HAND[s].palm);
export const handDirs = (w: World, s: '_r' | '_l') => ({
  thumb: HAND[s].thumb.clone().applyQuaternion(w.rotation[HAND[s].joint]),
  face: HAND[s].face.clone().applyQuaternion(w.rotation[HAND[s].joint]),
  finger: HAND[s].finger.clone().applyQuaternion(w.rotation[HAND[s].joint]),
});
/** A place fixed to a joint, `offset` metres from it in the rest pose. */
export const onJoint = (w: World, joint: string, offset: V3): V3 => arr(pointOf(w, { joint: rig.index.get(joint)!, offset: vec(offset) }));
export const turnOf = (w: World, joint: string) => w.rotation[rig.index.get(joint)!].clone();

/** Skinned sample of the body's surface. */
type Skin = { p: number[]; j: number[]; w: number[] }[];
const SKIN = skinPoints as unknown as { names: string[]; points: Skin };
const skinIndex = SKIN.names.map((n) => rig.index.get(n)!);
const restPos = rig.joints.map((j) => j.position);
export function surface(w: World, region: RegExp): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  for (const pt of SKIN.points) {
    let own = 0;
    for (let k = 0; k < pt.j.length; k++) if (region.test(SKIN.names[pt.j[k]])) own += pt.w[k];
    if (own < 0.75) continue;
    out.push(skinned(w, pt));
  }
  return out;
}
function skinned(w: World, pt: Skin[number]) {
  const v = new THREE.Vector3(), t = new THREE.Vector3();
  for (let k = 0; k < pt.j.length; k++) {
    const i = skinIndex[pt.j[k]];
    t.set(pt.p[0], pt.p[1], pt.p[2]).sub(restPos[i]).applyQuaternion(w.rotation[i]).add(w.position[i]);
    v.addScaledVector(t, pt.w[k]);
  }
  return v;
}

type Var = [string, string, number, number]; // joint, dof, wished value, weight of the wish
/** Damped least squares over named angles, kept inside the joints' limits. */
function fit(angles: Angles, vars: Var[], residual: (w: World) => number[], rootT: V3, seed?: number[], near?: number[]): { x: number[]; cost: number } {
  const lim = vars.map(([j, d]) => rig.limit(rig.index.get(j)!, d));
  const easy = vars.map(([j, d]) => rig.easy(rig.index.get(j)!, d));
  let x = (seed ?? vars.map((v) => v[2])).map((v, i) => Math.min(lim[i][1], Math.max(lim[i][0], v)));
  const run = (t: number[]) => {
    const a: Angles = { ...angles };
    vars.forEach(([j, d], i) => (a[j] = { ...a[j], [d]: t[i] }));
    const w = rig.world(rig.solve(a), rootT);
    const r = residual(w);
    vars.forEach(([, , wish, k], i) => {
      r.push((t[i] - wish) * k);
      r.push(Math.max(0, easy[i][0] - t[i], t[i] - easy[i][1]) * 0.0015);
    });
    if (near) near.forEach((v, i) => r.push((t[i] - v) * 0.0018)); // no leaps from one frame to the next
    return r;
  };
  let r = run(x), c = r.reduce((s, v) => s + v * v, 0), mu = 1e-4;
  for (let it = 0; it < 60; it++) {
    const J = x.map((_, i) => {
      const y = [...x]; y[i] += 0.05;
      return run(y).map((v, k) => (v - r[k]) / 0.05);
    });
    const n = x.length;
    const A = J.map((a) => J.map((b) => a.reduce((s, v, k) => s + v * b[k], 0)));
    const g = J.map((a) => -a.reduce((s, v, k) => s + v * r[k], 0));
    let better = false;
    for (let tries = 0; tries < 8; tries++) {
      const B = A.map((row, i) => row.map((v, k) => (i === k ? v * (1 + mu) + 1e-10 : v)));
      const d = gauss(B, g);
      const y = x.map((v, i) => Math.min(lim[i][1], Math.max(lim[i][0], v + Math.max(-25, Math.min(25, d[i])))));
      const ry = run(y), cy = ry.reduce((s, v) => s + v * v, 0);
      if (cy < c - 1e-12) { const gain = c - cy; x = y; r = ry; c = cy; mu = Math.max(1e-7, mu / 5); better = gain > 1e-9; break; }
      mu *= 6;
    }
    if (!better) break;
  }
  return { x, cost: c };
}
function gauss(A: number[][], b: number[]) {
  const n = b.length, m = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(m[k][i]) > Math.abs(m[p][i])) p = k;
    [m[i], m[p]] = [m[p], m[i]];
    const d = m[i][i] || 1e-12;
    for (let k = i + 1; k < n; k++) { const f = m[k][i] / d; for (let c = i; c <= n; c++) m[k][c] -= f * m[i][c]; }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = m[i][n]; for (let k = i + 1; k < n; k++) s -= m[i][k] * x[k]; x[i] = s / (m[i][i] || 1e-12); }
  return x;
}

export interface Solved { angles: Angles; q: THREE.Quaternion[]; rootT: V3; w: World; seeds: Record<string, number[]>; miss: Record<string, number>; }

const diff = (out: number[], a: THREE.Vector3, b: THREE.Vector3, k: number) => out.push((a.x - b.x) * k, (a.y - b.y) * k, (a.z - b.z) * k);

export function solve(spec: Spec, prev?: Solved, lean?: { shift?: V3 }): Solved {
  const angles: Angles = {};
  const set = (j: string, d: Record<string, number>) => { for (const [k, v] of Object.entries(d)) if (v !== undefined) (angles[j] ??= {})[k] = (angles[j][k] ?? 0) + v; };
  set('root', { ...(spec.root ?? {}) } as any);
  if (spec.pelvis) set('pelvis', spec.pelvis as any);
  const sp = Array.isArray(spec.spine) ? spec.spine : [1, 1, 1, 0.8, 0.8].map((k) => ((spec.spine as number) ?? 0) * k / 4.6);
  for (let i = 0; i < 5; i++) set(`spine_0${i + 1}`, {
    flexion: sp[i],
    side_bend: ((spec.spineSide ?? 0) * [0.1, 0.2, 0.25, 0.25, 0.2][i]),
    rotation: ((spec.spineTurn ?? 0) * [0.06, 0.09, 0.15, 0.4, 0.3][i]),
  });
  for (const [n, k] of [['neck_01', 0.33], ['neck_02', 0.33], ['head', 0.34]] as const)
    set(n, { flexion: (spec.neck ?? 0) * k, rotation: (spec.neckTurn ?? 0) * (n === 'head' ? 0.6 : 0.2), side_bend: (spec.neckSide ?? 0) * k });
  // where the root is: hips at their place, then pushed out of (or onto) what the body rests on
  const w0 = rig.world(rig.solve(angles), [0, 0, 0]);
  const mid = jointAt(w0, 'thigh_r').add(jointAt(w0, 'thigh_l')).multiplyScalar(0.5);
  let rootT: V3 = add(spec.hips, arr(mid), -1);
  if (spec.rest?.length) {
    if (lean?.shift) rootT = add(rootT, lean.shift);
    else {
      const start = rootT;
      const pts = spec.rest.map((r) => surface(w0, REGIONS[r.region]));
      for (let it = 0; it < 12; it++) spec.rest.forEach((r, i) => {
        const n = unit(r.normal), p = vec(r.point);
        let low = Infinity;
        for (const v of pts[i]) low = Math.min(low, (v.x + rootT[0] - p.x) * n.x + (v.y + rootT[1] - p.y) * n.y + (v.z + rootT[2] - p.z) * n.z);
        rootT = add(rootT, arr(n), -(low + (r.press ?? 0.012)));
      });
      if (lean) lean.shift = add(rootT, start, -1);
    }
  }
  const placed = rig.world(rig.solve(angles), rootT) as World;
  const told = <T,>(g?: Goal<T>): T | undefined => (typeof g === 'function' ? (g as any)(placed) : g);
  const sArm = told(spec.arm), sArmR = told(spec.armR), sArmL = told(spec.armL), sLeg = told(spec.leg), sLegR = told(spec.legR), sLegL = told(spec.legL);
  const arms: Record<string, ArmGoal | undefined> = { _r: sArmR ?? sArm, _l: sArmL ?? sArm };
  const legs: Record<string, LegGoal | undefined> = { _r: sLegR ?? sLeg, _l: sLegL ?? sLeg };
  for (const s of ['_r', '_l']) {
    const g = arms[s];
    for (const [j, d] of Object.entries(FINGERS[g?.fingers ?? (g?.grip || g?.thumb ? 'bar' : 'soft')])) if (j.endsWith(s)) set(j, d);
    if (g?.shrug) set('shoulder' + s, { elevation: g.shrug });
    if (g?.protract || g?.bladeUp) set('scapula' + s, { protraction: g.protract ?? 0, upward: g.bladeUp ?? 0 });
    for (const [j, d] of Object.entries(g?.angles ?? {})) set(j + s, d);
    for (const [j, d] of Object.entries(legs[s]?.angles ?? {})) set(j + s, d);
  }
  const seeds: Record<string, number[]> = {}, miss: Record<string, number> = {};

  const doArm = (s: '_r' | '_l', g: ArmGoal) => {
    if (!(g.grip || g.upper || g.fore)) return;
    const H = HAND[s], up = 'upper_arm' + s;
    const thumb = g.thumb && unit(g.thumb), palm = g.palm && unit(g.palm), upper = g.upper && unit(g.upper), fore = g.fore && unit(g.fore), pole = g.pole && unit(g.pole);
    const grip = g.grip && vec(g.grip);
    const place = g.fingers === 'flat' ? H.flat : H.palm;
    const sh = rig.index.get(up)!, el = rig.index.get('forearm' + s)!, wr = H.joint;
    const vars: Var[] = [
      [up, 'horizontal', 0, 0.0009], [up, 'flexion', 0, 0.00012], [up, 'abduction', 0, 0.00012], [up, 'rotation', 0, 0.00025],
      ['forearm' + s, 'flexion', 20, 0.00005], ['radius' + s, 'supination', -75, 0.0003],
      ['hand' + s, 'flexion', g.wrist ?? 0, g.wristW ?? 0.004], ['hand' + s, 'deviation', 0, g.wristW ?? 0.004],
    ];
    const residual = (w: World) => {
      const r: number[] = [];
      const S = w.position[sh], E = w.position[el], W = w.position[wr];
      if (grip) diff(r, pointOf(w, place), grip, 12);
      if (thumb) diff(r, H.thumb.clone().applyQuaternion(w.rotation[H.joint]), thumb, 1);
      if (palm) diff(r, H.face.clone().applyQuaternion(w.rotation[H.joint]), palm, g.palmW ?? 0.6);
      if (upper) diff(r, E.clone().sub(S).normalize(), upper, g.upperW ?? 1.5);
      if (fore) diff(r, W.clone().sub(E).normalize(), fore, 1.5);
      if (pole) {
        const line = W.clone().sub(S).normalize(), e = E.clone().sub(S);
        e.addScaledVector(line, -e.dot(line));
        const p = pole.clone().addScaledVector(line, -pole.dot(line)).normalize();
        const bent = Math.min(1, e.length() / 0.06);
        diff(r, e.normalize(), p, (g.poleW ?? 0.35) * bent);
      }
      return r;
    };
    const starts = prev?.seeds['arm' + s] ? [prev.seeds['arm' + s]] : [
      [0, 20, 20, 0, 40, -75, 0, 0], [0, 90, 20, 0, 60, -100, 0, 0], [0, 150, 20, 0, 60, -80, 0, 0], [0, 0, 80, 0, 60, -100, 0, 0], [0, -30, 20, 0, 80, -80, 0, 0],
      [0, 60, 60, 60, 80, -120, 0, 0], [0, 60, 60, -60, 80, -40, 0, 0], [30, 30, 80, 0, 40, -100, 0, 0], [0, 0, 80, 80, 80, -140, 0, 0], [0, 150, 30, -60, 100, -80, 0, 0], [0, 40, 40, 40, 100, -10, 0, 0],
      [0, 0, 90, -80, 80, -130, 0, 0], [0, 90, 0, 80, 90, -140, 0, 0], [0, -40, 30, 0, 110, -120, 0, 0],
    ];
    const near = prev?.seeds['arm' + s];
    const tries = starts.map((x) => fit(angles, vars, residual, rootT, x, near)).sort((a, b) => a.cost - b.cost);
    let best = tries[0];
    if (prev?.seeds['arm' + s] && best.cost > 0.02) { // stuck: look again from afar, but only take what is clearly better
      const again = [[0, 20, 20, 0, 40, -75, 0, 0], [0, 90, 20, 0, 60, -100, 0, 0], [0, 150, 20, 0, 60, -80, 0, 0], [0, 0, 80, 0, 60, -100, 0, 0]].map((x) => fit(angles, vars, residual, rootT, x)).sort((a, b) => a.cost - b.cost)[0];
      if (again.cost < best.cost * 0.3) best = again;
    }
    vars.forEach(([j, d], i) => ((angles[j] ??= {})[d] = best.x[i]));
    seeds['arm' + s] = best.x;
    if (grip) miss['grip' + s] = pointOf(rig.world(rig.solve(angles), rootT) as World, place).distanceTo(grip);
    miss['armcost' + s] = best.cost;
  };
  const doLeg = (s: '_r' | '_l', g: LegGoal) => {
    if (!(g.foot || g.thigh || g.shin)) return;
    const F = FOOT[s], th = 'thigh' + s;
    const hp = rig.index.get(th)!, kn = rig.index.get('shin' + s)!, an = rig.index.get('foot' + s)!;
    let heelT: THREE.Vector3, ballT: THREE.Vector3, normal: THREE.Vector3;
    if (g.foot) {
      const up = unit(g.sole ?? [0, 1, 0]), toe = unit(g.toe ?? [0, 0, 1]);
      toe.addScaledVector(up, -toe.dot(up)).normalize();
      const side = new THREE.Vector3().crossVectors(up, toe);
      const side0 = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), F.dir);
      const to = new THREE.Matrix4().makeBasis(side, up, toe).multiply(new THREE.Matrix4().makeBasis(side0, new THREE.Vector3(0, 1, 0), F.dir).invert());
      const map = (p: THREE.Vector3) => p.clone().sub(F.mid).applyMatrix4(to).add(vec(g.foot!));
      heelT = map(F.h); ballT = map(F.b); normal = up.clone();
      if (g.rise) {
        const turn = new THREE.Quaternion().setFromAxisAngle(side, g.rise * rad);
        heelT = heelT.sub(ballT).applyQuaternion(turn).add(ballT); normal.applyQuaternion(turn);
        set('toes' + s, { extension: g.rise });
      }
    }
    const thigh = g.thigh && unit(g.thigh), shin = g.shin && unit(g.shin), knee = g.knee && unit(g.knee);
    const vars: Var[] = [
      [th, 'flexion', 0, 0.0001], [th, 'abduction', 5, 0.0004], [th, 'rotation', 0, 0.0006], ['shin' + s, 'flexion', 10, 0.0001], ['shin' + s, 'rotation', 0, 0.0025],
      ['foot' + s, 'dorsiflexion', 0, 0.0004], ['foot' + s, 'inversion', 0, 0.002],
    ];
    const residual = (w: World) => {
      const r: number[] = [];
      const H = w.position[hp], K = w.position[kn], A = w.position[an];
      if (g.foot) {
        diff(r, pointOf(w, F.heel), heelT, 12); diff(r, pointOf(w, F.ball), ballT, 12);
        diff(r, new THREE.Vector3(0, 1, 0).applyQuaternion(w.rotation[an]), normal, 0.7);
      }
      if (thigh) diff(r, K.clone().sub(H).normalize(), thigh, 1.5);
      if (shin) diff(r, A.clone().sub(K).normalize(), shin, 1.5);
      if (knee) {
        const line = A.clone().sub(H).normalize(), e = K.clone().sub(H);
        e.addScaledVector(line, -e.dot(line));
        const p = knee.clone().addScaledVector(line, -knee.dot(line)).normalize();
        diff(r, e.clone().normalize(), p, (g.kneeW ?? 0.5) * Math.min(1, e.length() / 0.06));
      }
      return r;
    };
    const starts = prev?.seeds['leg' + s] ? [prev.seeds['leg' + s]] : [[10, 5, 0, 20, 0, 0, 0], [90, 10, 0, 90, 0, 0, 0], [40, 20, 20, 60, 0, 0, 0], [-10, 5, 0, 60, 0, 0, 0], [90, 5, 0, 20, 0, 0, 0]];
    const best = starts.map((x) => fit(angles, vars, residual, rootT, x, prev?.seeds['leg' + s])).sort((a, b) => a.cost - b.cost)[0];
    vars.forEach(([j, d], i) => ((angles[j] ??= {})[d] = best.x[i]));
    seeds['leg' + s] = best.x;
    miss['legcost' + s] = best.cost;
  };
  // left limbs copy the right ones when the goal is the same and the trunk is straight; else they are solved mirrored
  const straight = !spec.spineTurn && !spec.spineSide && !spec.root?.rotation && !spec.root?.side_bend && !spec.pelvis?.rotation && !spec.pelvis?.side_bend && Math.abs(spec.hips[0]) < 1e-9;
  const mirrorArm = (g: ArmGoal): ArmGoal => ({ ...g, grip: g.grip && flip(g.grip), thumb: g.thumb && flip(g.thumb), palm: g.palm && flip(g.palm), upper: g.upper && flip(g.upper), fore: g.fore && flip(g.fore), pole: g.pole && flip(g.pole) });
  const mirrorLeg = (g: LegGoal): LegGoal => ({ ...g, foot: g.foot && flip(g.foot), toe: g.toe && flip(g.toe), sole: g.sole && flip(g.sole), knee: g.knee && flip(g.knee), thigh: g.thigh && flip(g.thigh), shin: g.shin && flip(g.shin) });
  const R = sArmR ?? sArm, L = sArmL;
  if (R) doArm('_r', R);
  if (L) doArm('_l', L);
  else if (sArm) {
    if (straight && !sArmR) { for (const j of ['upper_arm', 'forearm', 'radius', 'hand']) angles[j + '_l'] = { ...angles[j + '_r'] }; seeds['arm_l'] = seeds['arm_r']; }
    else doArm('_l', mirrorArm(sArm));
  }
  const RL = sLegR ?? sLeg, LL = sLegL;
  if (RL) doLeg('_r', RL);
  if (LL) doLeg('_l', LL);
  else if (sLeg) {
    if (straight && !sLegR) { for (const j of ['thigh', 'shin', 'foot', 'toes']) angles[j + '_l'] = { ...angles[j + '_r'] }; seeds['leg_l'] = seeds['leg_r']; }
    else doLeg('_l', mirrorLeg(sLeg));
  }
  const q = rig.solve(angles);
  return { angles, q, rootT, w: rig.world(q, rootT) as World, seeds, miss };
}
