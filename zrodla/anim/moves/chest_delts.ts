import * as K from '../kit.ts';
import { BENCH, HIP, TRUNK, add, arr, barbell, bench, bent, box, cable, cyl, dumbbell, dumbbells, feet, foot, frameOf, handle, hinge, lat, lerp, lie, mix, onHip, own, palmAt, palms, post, pulled, rope, sag, sh, sit, slab, stand, tower, type MoveDef, type Prop, type V3 } from '../kit.ts';
const IN: V3 = [1, 0, 0];
const D: Record<string, MoveDef> = {};
export default D;
const ARM = 0.585; // shoulder to grip, nearly straight

// ---------- presses
interface Press { a: number; x: number; low: [number, number]; topX?: number; topU?: number; straightUp?: boolean; thumb?: V3; elbow?: number; }
/** Goal of a pressing arm: from the chest (`low`: along the trunk, off the chest) out to a straight arm. */
const press = (p: Press, t: number) => (w: K.World): K.ArmGoal => {
  const c = sh(w), { U, F } = frameOf(p.a), tx = p.topX ?? p.x;
  const from = add(add([-p.x, c[1], c[2]], U, p.low[0]), F, p.low[1]);
  const reach = Math.sqrt(ARM * ARM - (tx - 0.161) ** 2);
  let to: V3;
  if (p.straightUp) { const dz = from[2] - c[2]; to = [-tx, c[1] + Math.sqrt(Math.max(0, reach * reach - dz * dz)) - 0.015, from[2]]; }
  else to = add(add([-tx, c[1], c[2]], U, p.topU ?? 0), F, reach - 0.015);
  const g = mix(from, to, t);
  return { grip: g, thumb: p.thumb ?? IN, pole: add(own(p.a, 180, 0), [-(p.elbow ?? 1.3), 0, 0]), poleW: 0.7 };
};
const seatPress = (p: Press, more = {}) => (t: number) => sit(p.a, { arm: press(p, t), ...more });
const CHEST = 'midchest* upchest lowchest front triceps', UP = 'upchest* midchest front triceps';
const smith = (z: number, y0 = 0): Prop[] => [-0.62, 0.62].flatMap((x) => [cyl('frame', 0.022, [x, y0, z], [x, 2.1, z], true), box('frame', [x, 0.03, z], [0.08, 0.06, 0.7], [1, 0, 0], [0, 1, 0], true)]);
const smithBar = (c: V3): Prop[] => [...barbell(c, 0.82, 0.2), ...[-0.62, 0.62].map((x) => box('dark', [x, c[1], c[2]], [0.06, 0.12, 0.07]))];

D.bench_bar = { name: 'Wyciskanie płaskie sztangą', cam: [-38, 36], use: CHEST, at: (t) => lie({ arm: press({ a: 0, x: 0.37, low: [-0.1, 0.13] }, t) }), props: (s) => [bench(0), barbell(palms(s))] };
D.bench_db = { name: 'Wyciskanie płaskie hantlami', cam: [-32, 38], use: CHEST, at: (t) => lie({ arm: press({ a: 0, x: 0.42, topX: 0.2, low: [-0.08, 0.07], thumb: [1, 0, -0.35] }, t) }), props: (s) => [bench(0), dumbbells(s)] };
/** Machine press: handles on levers that hang from a frame behind the seat. */
const pressMachine = (a: number, seat = BENCH, high = true) => (s: K.Solved): Prop[] => {
  const { U, F } = frameOf(a), base: V3 = [0, seat, -0.115];
  const side = (q: '_r' | '_l') => { const p = arr(palmAt(s.w, q)), sg = q === '_r' ? -1 : 1; const outer: V3 = add(p, [sg * 0.11, 0, 0]);
    const piv: V3 = high ? add(add([sg * 0.52, seat, -0.115], U, 1.12), F, -0.25) : add(add([sg * 0.52, seat, -0.115], U, -0.05), F, -0.3);
    const mid: V3 = [sg * 0.52, outer[1] + (high ? 0.16 : -0.14), outer[2] - 0.1];
    return [cyl('dark', 0.018, add(p, [-sg * 0.07, 0, 0]), outer), cyl('frame', 0.02, outer, mid), cyl('frame', 0.024, mid, piv)]; };
  const top = add(add(base, U, 1.12), F, -0.25);
  return [slab([0, seat, 0], [0, 1, 0], [0, 0, -1], -0.22, 0.12, 0.34), slab(base, F, U, 0.03, 0.72, 0.3), post(0, 0, seat - 0.07), foot(0.1), post(0, top[2] - 0.05, high ? Math.max(1.2, top[1]) : 0.9, 'frame', 0.09), foot(top[2] - 0.05, 0.9), box('frame', [0, 0.05, top[2] / 2], [0.07, 0.05, Math.abs(top[2]) + 0.2]),
    ...(high ? [cyl('frame', 0.03, [-0.52, top[1], top[2]], [0.52, top[1], top[2]])] : []), ...side('_r'), ...side('_l')];
};
D.press_machine = { name: 'Wyciskanie na maszynie siedząc', cam: [-50, 12], use: CHEST, at: seatPress({ a: 84, x: 0.34, low: [-0.13, 0.13], topU: -0.08 }), props: (s) => [pressMachine(84, BENCH, false)(s)] };
D.incline_smith = { name: 'Wyciskanie skośne na Smithie', cam: [-28, 34], use: UP, at: seatPress({ a: 32, x: 0.37, low: [-0.03, 0.14], straightUp: true }), props: (s) => [bench(32), smith(palms(s)[2]), smithBar(palms(s))] };
D.incline_db = { name: 'Wyciskanie skośne hantlami', cam: [-26, 32], use: UP, at: seatPress({ a: 32, x: 0.41, topX: 0.2, low: [-0.02, 0.08], straightUp: true, thumb: [1, 0, -0.3] }), props: (s) => [bench(32), dumbbells(s)] };
D.incline_bar = { name: 'Wyciskanie skośne sztangą', cam: [-28, 34], use: UP, at: seatPress({ a: 34, x: 0.37, low: [-0.03, 0.14], straightUp: true }), props: (s) => [bench(34), barbell(palms(s))] };
D.incline_machine = { name: 'Wyciskanie skośne na maszynie', cam: [-28, 24], use: UP, at: seatPress({ a: 60, x: 0.34, low: [-0.05, 0.13], topU: 0.22 }), props: (s) => [pressMachine(60, BENCH, false)(s)] };
D.decline = { name: 'Wyciskanie na ławce ze skosem ujemnym', cam: [-34, 36], use: 'lowchest* midchest* front triceps',
  at: (t) => lie({ arm: press({ a: -16, x: 0.37, low: [-0.14, 0.13], straightUp: true }, t), leg: { foot: [-0.12, 0.42, 0.72], toe: [-0.1, 0.25, 1], sole: [0, 1, -0.3], knee: [-0.1, 1, 0.3] } }, -16, 0.56),
  props: (s) => [bench(-16, 0.56), barbell(palms(s)), cyl('pad', 0.05, [-0.24, 0.63, 0.42], [0.24, 0.63, 0.42]), cyl('pad', 0.045, [-0.24, 0.56, 0.69], [0.24, 0.56, 0.69]), cyl('frame', 0.02, [0, 0.4, 0.1], [0, 0.6, 0.45]), cyl('frame', 0.02, [0, 0.6, 0.45], [0, 0.54, 0.69])] };

// ---------- flyes
const horiz = (turn: number, lift = 0): V3 => { const a = (turn * Math.PI) / 180, e = (lift * Math.PI) / 180; return [-Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]; };
const fly = (t: number, h0: number, h1: number, l0: number, l1: number, bend = 24): K.ArmGoal => {
  const u = horiz(lerp(h0, h1, t), lerp(l0, l1, t)), f = horiz(lerp(h0, h1, t) + bend, lerp(l0, l1, t) + (l1 - l0) * 0.05);
  return { upper: u, fore: f, thumb: [0, 1, 0] };
};
D.pec_deck = { name: 'Pec deck', cam: [-14, 8], use: 'midchest* upchest front', at: (t) => sit(88, { arm: fly(t, -4, 74, -2, -2, 26) }),
  props: (s) => { const lever = (q: '_r' | '_l') => { const p = arr(palmAt(s.w, q)), sg = q === '_r' ? -1 : 1, top: V3 = [sg * 0.16, 1.62, -0.05], el = arr(K.jointAt(s.w, 'forearm' + q)), c = sh(s.w, q), d = arr(K.unit([p[0] - c[0], 0, p[2] - c[2]])), o: V3 = [el[0] + sg * Math.abs(d[2]) * 0.13 + d[0] * 0.05, p[1] - 0.1, el[2] - Math.abs(d[0]) * 0.13 + d[2] * 0.05]; return [cyl('dark', 0.018, add(p, [0, -0.1, 0]), add(p, [0, 0.09, 0])), cyl('frame', 0.02, add(p, [0, -0.1, 0]), o), cyl('frame', 0.022, o, [o[0], 1.62, o[2]]), cyl('frame', 0.024, [o[0], 1.62, o[2]], top)]; };
    return [slab([0, BENCH, 0], [0, 1, 0], [0, 0, -1], -0.22, 0.12, 0.34), slab([0, BENCH, -0.115], frameOf(88).F, frameOf(88).U, 0.03, 0.78, 0.3), post(0, 0, BENCH - 0.07), post(0, -0.3, 1.68, 'frame', 0.09), foot(0.1), foot(-0.3, 0.7), cyl('frame', 0.035, [-0.2, 1.64, -0.3], [0.2, 1.64, -0.3]), cyl('frame', 0.03, [0, 1.64, -0.3], [0, 1.64, -0.02]), cyl('frame', 0.03, [-0.17, 1.62, -0.05], [0.17, 1.62, -0.05]), ...lever('_r'), ...lever('_l')]; } };
const pair = (s: K.Solved, y: number, z = -0.12, x = 1.0): Prop[] => [...pulled(s, '_r', [-x, y, z]), ...pulled(s, '_l', [x, y, z]), ...tower([-x, y, z], [-1, 0, 0]), ...tower([x, y, z], [1, 0, 0])];
D.fly_seated = { name: 'Rozpiętki na linkach siedząc', cam: [-22, 14], use: 'midchest* upchest front', at: (t) => sit(80, { arm: fly(t, -6, 76, -8, 2) }), props: (s) => [bench(80), pair(s, 0.95, -0.15)] };
D.fly_mid = { name: 'Rozpiętki na linkach', cam: [-22, 8], use: 'midchest* upchest front', at: (t) => ({ hips: [0, HIP - 0.02, 0], root: { flexion: 8 }, neck: -6, legR: feet(0.1, -0.2, 8), legL: { foot: [0.1, 0, 0.26], toe: [0.1, 0, 1], knee: [0.1, 0, 1] }, arm: fly(t, -6, 76, 0, -8) }), props: (s) => [pair(s, 1.42, -0.15)] };
D.fly_low = { name: 'Rozpiętki na linkach z dołu do góry', cam: [-22, 8], use: 'upchest* midchest front', at: (t) => stand({ root: { flexion: 4 }, arm: fly(t, 2, 78, -52, 14, 18) }), props: (s) => [pair(s, 0.18, -0.15)] };
D.fly_high = { name: 'Rozpiętki na linkach z góry do dołu', cam: [-22, 8], use: 'lowchest* midchest* front', at: (t) => ({ hips: [0, HIP - 0.02, 0], root: { flexion: 14 }, neck: -8, legR: feet(0.1, -0.2, 8), legL: { foot: [0.1, 0, 0.26], toe: [0.1, 0, 1], knee: [0.1, 0, 1] }, arm: fly(t, 2, 74, 26, -48, 20) }), props: (s) => [pair(s, 2.0, -0.15)] };

// ---------- push-ups and dips
const pushup = (t: number, deficit: number): K.Spec => {
  const y = lerp(deficit ? 0.255 : 0.215, 0.565 + deficit, t), r = Math.asin((y - 0.075) / 1.375), b = (r * 180) / Math.PI, ball: V3 = [0, 0.075, -0.9];
  const h = add(ball, [0, Math.sin(r), Math.cos(r)], 0.873), sz = ball[2] + 1.375 * Math.cos(r);
  return { root: { flexion: 90 - b }, hips: h, neck: -14, leg: { foot: [-0.09, 0, -0.97], toe: [-0.03, 0, 1], rise: 74, knee: [0, -1, 0.1], kneeW: 0.1 },
    arm: { grip: [-0.31, 0.022 + deficit, 0.395], palm: [0, -1, 0], palmW: 1.4, thumb: [0.98, 0, 0.18], fingers: 'flat', wristW: 0.0006, pole: [-0.9, 0.2, -1], poleW: 0.8, protract: lerp(-6, 8, t) } };
};
D.pushup = { name: 'Pompki', cam: [-48, 10], use: CHEST + ' serratus', at: (t) => pushup(t, 0) };
D.pushup_deficit = { name: 'Pompki z deficytem', cam: [-48, 10], use: CHEST + ' serratus', at: (t) => pushup(t, 0.11), props: () => [-1, 1].flatMap((x) => [0.02, 0.055, 0.09].map((y, i) => cyl(i === 1 ? 'red' : 'plate', 0.17, [x * 0.31, y - 0.02, 0.41], [x * 0.31, y + 0.022, 0.41]))) };
const dipBars: Prop[] = [-1, 1].flatMap((x) => [cyl('steel', 0.018, [x * 0.27, 1.12, -0.3], [x * 0.27, 1.12, 0.42]), post(x * 0.31, -0.28, 1.12, 'frame', 0.05), box('frame', [x * 0.31, 0.03, -0.1], [0.06, 0.06, 0.8])]);
const dip = (t: number, lean: number, out: number): K.Spec => {
  const L = lean * lerp(1.15, 0.8, t), s: V3 = [0, lerp(1.36, 1.68, t), lerp(0.1 + lean * 0.004, 0.02 + lean * 0.004, t)], h = add(s, sag(L), -TRUNK);
  return { root: { flexion: L }, hips: h, neck: -L * 0.3, leg: { thigh: sag(180 - 6 + L * 0.3, 3), shin: sag(180 + 74, 0), angles: { foot: { dorsiflexion: -25 } } },
    arm: { grip: [-0.27, 1.12, 0.05], thumb: [0, 0, 1], pole: [-out, 0, -1], poleW: 0.8, shrug: lerp(6, -4, t) } };
};
D.dips_chest = { name: 'Dipy z pochyleniem tułowia', cam: [-42, 6], use: 'lowchest* midchest* front triceps', at: (t) => dip(t, 34, 0.8), props: () => [dipBars] };
D.dips = { name: 'Dipy (pompki na poręczach)', cam: [-105, 6], use: 'triceps_lateral* triceps_medial* triceps_long front lowchest', at: (t) => dip(t, 8, 0.15), props: () => [dipBars] };

// ---------- front delts
D.ohp = { name: 'OHP (wyciskanie żołnierskie)', cam: [-28, 12], use: 'front* side triceps upchest uptrap', at: (t) => stand({ root: { flexion: lerp(-6, 0, t) }, neck: lerp(-8, 0, t), arm: (w) => { const c = sh(w); return { grip: [-0.26, lerp(c[1] + 0.02, c[1] + 0.565, t), c[2] + lerp(0.155, 0.02, t) + 0.05 * Math.sin(Math.PI * t)], thumb: IN, pole: [-0.7, -1, 0.3], poleW: 0.6, shrug: lerp(0, 6, t) }; } }), props: (s) => [barbell(palms(s))] };
D.press_db_seated = { name: 'Wyciskanie hantli nad głowę siedząc', cam: [-32, 8], use: 'front* side triceps uptrap', at: (t) => sit(80, { arm: (w) => { const c = sh(w); return { grip: [-lerp(0.4, 0.2, t), c[1] + lerp(0.1, 0.575, t), c[2] + lerp(0.05, 0.02, t)], thumb: [1, 0, lerp(-0.25, -0.1, t)], pole: [-1, -0.8, 0.2], poleW: 0.5, shrug: lerp(0, 6, t) }; } }), props: (s) => [bench(80), dumbbells(s)] };
D.shoulder_machine = { name: 'Wyciskanie na maszynie barkowej', cam: [-38, 8], use: 'front* side triceps uptrap', at: (t) => sit(82, { arm: (w) => { const c = sh(w); return { grip: [-0.31, c[1] + lerp(0.09, 0.54, t), c[2] + lerp(0.09, 0.05, t)], thumb: IN, pole: [-0.8, -1, 0.2], poleW: 0.5, shrug: lerp(0, 6, t) }; } }),
  props: (s) => { const side = (q: '_r' | '_l') => { const p = arr(palmAt(s.w, q)), sg = q === '_r' ? -1 : 1, o = add(p, [sg * 0.13, 0, 0]), piv: V3 = [sg * 0.44, 0.92, -0.52]; return [cyl('dark', 0.018, add(p, [-sg * 0.07, 0, 0]), o), cyl('frame', 0.024, o, piv)]; };
    return [slab([0, BENCH, 0], [0, 1, 0], [0, 0, -1], -0.22, 0.12, 0.34), slab([0, BENCH, -0.115], frameOf(82).F, frameOf(82).U, 0.03, 0.78, 0.3), post(0, 0, BENCH - 0.07), foot(0.1), post(0, -0.52, 1.05, 'frame', 0.09), foot(-0.52, 0.95), cyl('frame', 0.03, [-0.46, 0.92, -0.52], [0.46, 0.92, -0.52]), box('frame', [0, 0.05, -0.2], [0.07, 0.05, 0.7]), ...side('_r'), ...side('_l')]; } };
D.front_raise = { name: 'Unoszenie hantli przodem', cam: [-52, 8], use: 'front* side upchest', at: (t) => stand({ arm: { upper: sag(lerp(176, 92, t), lerp(7, 2, t)), fore: sag(lerp(166, 84, t), lerp(3, 0, t)), thumb: IN } }), props: (s) => [dumbbells(s)] };

// ---------- side delts
const raise = (t: number, from: number, to: number, front = 18, bend = 12): K.ArmGoal => { const a = lerp(from, to, t); return { upper: lat(a, front), fore: lat(a - bend * 0.3, front + bend * 1.6), thumb: [0.18 * -1, lerp(0, 0.05, t), 1], wristW: 0.003 }; };
D.lateral_db = { name: 'Wznosy bokiem z hantlami', cam: [-16, 8], use: 'side* front supraspinatus uptrap', at: (t) => stand({ root: { flexion: 5 }, neck: -4, arm: raise(t, 10, 86) }), props: (s) => [dumbbells(s)] };
D.lateral_cable = { name: 'Wznosy bokiem na lince', cam: [-16, 8], use: '@r side* front supraspinatus uptrap', at: (t) => stand({ armR: raise(t, 6, 86, 20), armL: onHip }), props: (s) => [pulled(s, '_r', [0.62, 0.18, 0.2]), tower([0.62, 0.18, 0.2], [1, 0, 0])] };
D.lateral_lean = { name: 'Wznosy bokiem z odchyleniem (egipskie)', cam: [-16, 8], use: '@r side* front supraspinatus uptrap',
  at: (t) => { const L = 20, r = (L * Math.PI) / 180, base: V3 = [0.34, 0, 0]; return { root: { side_bend: -L }, hips: add(base, [-Math.sin(r), Math.cos(r), 0], 0.9), neckSide: 12, legR: { foot: [0.24, 0, 0.035], toe: [-0.12, 0, 1], knee: [-0.1, 0, 1] }, legL: { foot: [0.45, 0, 0.035], toe: [0.12, 0, 1], knee: [0.1, 0, 1] }, armR: raise(t, 2, 92, 20), armL: { grip: [0.6, 1.36, 0.06], thumb: [0, 1, 0], pole: [0, -1, -0.3] } }; },
  props: (s) => [pulled(s, '_r', [0.55, 0.16, 0.2]), tower([0.55, 0.16, 0.2], [1, 0, 0]), cyl('steel', 0.016, [0.62, 0.9, 0.05], [0.62, 1.7, 0.05])] };
D.y_raise = { name: 'Y-raise na wyciągu', cam: [-150, 10], use: 'side* lowtrap front rear', at: (t) => stand({ root: { flexion: 8 }, neck: -6, arm: { upper: [lerp(0.12, -0.55, t), lerp(-0.86, 0.72, t), lerp(0.5, 0.42, t) + 0.55 * Math.sin(Math.PI * t)], fore: [lerp(0.2, -0.52, t), lerp(-0.8, 0.76, t), lerp(0.58, 0.45, t) + 0.6 * Math.sin(Math.PI * t)], thumb: [lerp(0, 0.1, t), lerp(0.7, 0.55, t), lerp(0.7, -0.7, t)] } }),
  props: (s) => [pulled(s, '_r', [0.2, 0.18, 0.85]), pulled(s, '_l', [-0.2, 0.18, 0.85]), tower([0.2, 0.18, 0.85], [0, 0, 1]), tower([-0.2, 0.18, 0.85], [0, 0, 1])] };
D.lateral_machine = { name: 'Wznosy bokiem na maszynie', cam: [-24, 10], use: 'side* supraspinatus uptrap', at: (t) => sit(86, { arm: { upper: lat(lerp(12, 86, t), 14), fore: sag(94, 8), thumb: [0, 1, 0] } }),
  props: (s) => { const side = (q: '_r' | '_l') => { const sg = q === '_r' ? -1 : 1, e = arr(K.jointAt(s.w, 'forearm' + q)), c = sh(s.w, q), d = arr(K.unit(add(e, c, -1))), n: V3 = arr(K.unit([d[1] * -1 * -1, 0, 0])); void n; const out: V3 = [sg * Math.abs(d[1]), Math.abs(d[0]), 0]; const p = add(add(e, d, -0.03), out, 0.075); return [cyl('pad', 0.045, add(p, [0, 0, -0.09]), add(p, [0, 0, 0.13])), cyl('frame', 0.02, add(p, [0, 0, -0.09]), [sg * 0.2, 1.1, -0.34])]; };
    return [slab([0, BENCH, 0], [0, 1, 0], [0, 0, -1], -0.22, 0.12, 0.34), slab([0, BENCH, -0.115], frameOf(86).F, frameOf(86).U, 0.03, 0.72, 0.28), post(0, 0, BENCH - 0.07), foot(0.1), post(0, -0.36, 1.2, 'frame', 0.09), foot(-0.36, 0.7), cyl('frame', 0.03, [-0.22, 1.1, -0.34], [0.22, 1.1, -0.34]), ...side('_r'), ...side('_l')]; } };
D.lateral_incline = { name: 'Wznosy bokiem w leżeniu na ławce skośnej', cam: [-14, 10], use: '@r side* supraspinatus uptrap',
  at: (t) => { const L = 42, r = (L * Math.PI) / 180; return { root: { side_bend: L }, hips: [0, 0.56, 0], rest: [{ point: [0.1, 0.44, 0], normal: [-Math.cos(r), Math.sin(r), 0], region: 'side' }], neckSide: -14, legR: { foot: [-0.36, 0, 0.12], toe: [-0.5, 0, 1], knee: [-0.7, 0.2, 1] }, legL: { foot: [0.02, 0, 0.42], toe: [0.1, 0, 1], knee: [0.2, 0.3, 1] },
    armR: { upper: add([Math.sin(r) * -1, -Math.cos(r), 0].map((v) => v * Math.cos((lerp(6, 84, t) * Math.PI) / 180)) as V3, [-Math.cos(r), Math.sin(r), 0.12], Math.sin((lerp(6, 84, t) * Math.PI) / 180)), fore: add([Math.sin(r) * -1, -Math.cos(r), 0.12].map((v) => v * Math.cos((lerp(0, 80, t) * Math.PI) / 180)) as V3, [-Math.cos(r), Math.sin(r), 0.35], Math.sin((lerp(4, 80, t) * Math.PI) / 180)), thumb: [0, 0, 1] },
    armL: { upper: [0.55, -0.35, 0.7], fore: [-0.2, -0.2, 1], fingers: 'soft' } }; },
  props: (s) => { const r = (42 * Math.PI) / 180, n: V3 = [-Math.cos(r), Math.sin(r), 0], u: V3 = [Math.sin(r), Math.cos(r), 0], p: V3 = [0.1, 0.44, 0]; return [slab(p, n, u, 0.05, 0.86, 0.3), slab([-0.05, 0.44, 0], [0, 1, 0], [1, 0, 0], -0.16, 0.16, 0.3), post(-0.02, 0, 0.38), cyl('frame', 0.03, add(add(p, u, 0.55), n, -0.07), [0.62, 0.04, 0]), box('frame', [0.28, 0.04, 0], [0.75, 0.05, 0.06]), box('frame', [0.62, 0.025, 0], [0.06, 0.05, 0.42]), box('frame', [-0.05, 0.025, 0], [0.06, 0.05, 0.42]), dumbbell(s, '_r')]; } };
D.upright_row = { name: 'Wiosłowanie wzdłuż tułowia szerokim chwytem', cam: [-50, 8], use: 'side* uptrap front biceps', at: (t) => stand({ arm: (w) => { const c = sh(w); return { grip: [-lerp(0.28, 0.34, t), lerp(c[1] - 0.565, c[1] - 0.12, t), c[2] + lerp(0.12, 0.17, t)], thumb: IN, pole: [-1, lerp(0, 0.5, t), 0], poleW: 0.8, shrug: lerp(0, 6, t) }; } }),
  props: (s) => { const c = palms(s), low: V3 = [0, 0.14, 0.7]; return [cyl('steel', 0.014, add(c, [-0.48, 0, 0]), add(c, [0.48, 0, 0])), cable(c, low), tower(low, [0, 0, 1])]; } };

// ---------- rear delts
D.rear_cable = { name: 'Odwrotne rozpiętki na linkach', cam: [-155, 12], use: 'rear* midtrap rhom cuff side', at: (t) => stand({ arm: { upper: horiz(lerp(112, -8, t), lerp(6, 2, t)), fore: horiz(lerp(120, 2, t), lerp(8, 2, t)), thumb: [0, 1, 0] } }),
  props: (s) => { const a = (q: '_r' | '_l', x: number): Prop[] => { const p = arr(palmAt(s.w, q)); return [handle(s, q, 0.08), cable(p, [x, 1.5, 1.0])]; }; return [...a('_r', 0.55), ...a('_l', -0.55), ...tower([0.55, 1.5, 1.0], [0, 0, 1]), ...tower([-0.55, 1.5, 1.0], [0, 0, 1])]; } };
D.rear_deck = { name: 'Reverse pec deck', cam: [-152, 14], use: 'rear* midtrap rhom cuff', at: (t) => sit(90, { root: { flexion: 3 }, hips: [0, BENCH + 0.1, 0], rest: [{ point: [0, BENCH, 0], normal: [0, 1, 0], region: 'pelvis' }], leg: { foot: [-0.27, 0, 0.3], toe: [-0.35, 0, 1], knee: [-0.6, 0, 1] }, arm: { upper: horiz(lerp(84, -6, t), 0), fore: horiz(lerp(92, 6, t), 0), thumb: [0, 1, 0] } }, BENCH, false),
  props: (s) => { const lever = (q: '_r' | '_l') => { const p = arr(palmAt(s.w, q)), sg = q === '_r' ? -1 : 1, e: V3 = [p[0], 1.62, p[2]]; return [cyl('dark', 0.018, add(p, [0, -0.09, 0]), add(p, [0, 0.1, 0])), cyl('frame', 0.02, add(p, [0, 0.1, 0]), e), cyl('frame', 0.024, e, [sg * 0.12, 1.62, 0.1])]; };
    return [slab([0, BENCH, 0], [0, 1, 0], [0, 0, 1], -0.16, 0.2, 0.34), slab([0, 0.74, 0.17], [0, 0.05, -1], [0, 1, 0.05], -0.02, 0.42, 0.24), post(0, 0, BENCH - 0.07), post(0, 0.42, 1.68, 'frame', 0.09), cyl('frame', 0.03, [0, 0.95, 0.24], [0, 0.95, 0.42]), foot(-0.05), foot(0.42, 0.7), box('frame', [0, 0.05, 0.2], [0.07, 0.05, 0.6]), cyl('frame', 0.03, [0, 1.62, 0.42], [0, 1.62, 0.1]), cyl('frame', 0.03, [-0.14, 1.62, 0.1], [0.14, 1.62, 0.1]), ...lever('_r'), ...lever('_l')]; } };
D.rear_db = { name: 'Odwrotne rozpiętki z hantlami w opadzie', cam: [-140, 30], use: 'rear* midtrap rhom cuff', at: (t) => { const L = 72; const g = (a: number, b = 0): V3 => { const r = (a * Math.PI) / 180; const n = sag(L + 90); return [-Math.sin(r), n[1] * Math.cos(r) + 0.0, n[2] * Math.cos(r) + b]; }; return { ...bent(L, { arm: { upper: g(lerp(6, 90, t)), fore: g(lerp(2, 80, t), 0.06), thumb: [0, 0.1, 1] } }) }; }, props: (s) => [dumbbells(s, 0.9)] };
D.face_pull = { name: 'Face pull', cam: [-145, 12], use: 'rear* cuff* midtrap lowtrap rhom', at: (t) => ({ hips: [0, HIP - 0.02, -0.05], root: { flexion: -5 }, legR: feet(0.1, -0.22, 8), legL: { foot: [0.1, 0, 0.18], toe: [0.1, 0, 1], knee: [0.1, 0, 1] }, arm: (w) => { const c = sh(w); return { grip: [-lerp(0.06, 0.27, t), c[1] + lerp(0.12, 0.2, t), c[2] + lerp(0.56, 0.13, t)], thumb: [0.05, lerp(1, 0.75, t), lerp(0, -0.6, t)], pole: [-1, 0.05, 0], poleW: 0.9, protract: lerp(10, -8, t) }; } }), props: (s) => [rope(s, [0, 1.68, 1.15]), tower([0, 1.68, 1.15], [0, 0, 1])] };
