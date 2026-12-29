import * as K from '../kit.ts';
import { BENCH, HIP, add, arr, barbell, bench, bent, cable, cyl, box, dumbbell, dumbbells, ezbar, feet, foot, hang, handle, hinge, lat, lerp, lie, mix, neutral, onHip, onThigh, own, palmAt, palms, post, prone, proneBench, pulled, rope, sag, sh, sit, slab, stand, tower, type MoveDef, type V3 } from '../kit.ts';

const IN: V3 = [1, 0, 0], OUT: V3 = [-1, 0, 0]; // thumb of the right hand: pronated, supinated
const D: Record<string, MoveDef> = {};
export default D;

// ---------- biceps
D.bayesian = { name: 'Bayesian curl', cam: [-62, 8], use: '@r biceps_brachii_long* biceps_brachii_short* brachialis brachioradialis',
  at: (t) => ({ hips: [0, HIP - 0.02, 0.05], root: { flexion: 8 }, neck: -6, legR: feet(0.1, -0.2, 8), legL: { foot: [0.11, 0, 0.32], toe: [0.1, 0, 1], knee: [0.1, 0, 1] },
    armR: { upper: sag(lerp(207, 200, t), 6), fore: sag(lerp(194, 58, t), lerp(6, 0, t)), thumb: OUT }, armL: onHip }),
  props: (s) => [pulled(s, '_r', [-0.2, 0.32, -1.15]), tower([-0.2, 0.32, -1.15], [0, 0, -1])] };
const curl = (x: number, o: { up?: number; low?: number; thumb?: V3; top?: number; elbow?: number } = {}) => (t: number) => stand({
  root: { flexion: -1 }, arm: { upper: sag(lerp(182, o.elbow ?? 172, t), o.up ?? 8), fore: sag(lerp(172, o.top ?? 42, t), x), thumb: o.thumb ?? OUT } });
D.curl_incline = { name: 'Uginanie hantli na ławce skośnej', cam: [-68, 10], use: 'biceps_brachii_long* biceps_brachii_short brachialis brachioradialis',
  at: (t) => sit(52, { arm: { upper: sag(lerp(186, 180, t), 9), fore: sag(lerp(180, 48, t), 8), thumb: [-1, 0, 0.15] } }), props: (s) => [bench(52), dumbbells(s)] };
D.curl_narrow = { name: 'Uginanie sztangi wąskim chwytem', cam: [-35, 8], use: 'biceps_brachii_long* biceps_brachii_short brachialis brachioradialis', at: curl(0, { up: 9 }), props: (s) => [barbell(palms(s), 0.72, 0.15)] };
D.curl_wide = { name: 'Uginanie sztangi szerokim chwytem', cam: [-35, 8], use: 'biceps_brachii_short* biceps_brachii_long brachialis brachioradialis', at: curl(26, { up: 9 }), props: (s) => [barbell(palms(s), 0.72, 0.15)] };
D.hammer = { name: 'Uginanie młotkowe', cam: [-50, 8], use: 'brachialis* brachioradialis* biceps', at: curl(4, { thumb: [0, 0.4, 1], up: 8 }), props: (s) => [dumbbells(s)] };
D.hammer = { ...D.hammer, at: (t) => stand({ arm: { upper: sag(lerp(182, 174, t), 8), fore: sag(lerp(172, 45, t), 4), thumb: neutral(lerp(172, 45, t)) } }) };
D.hammer_cross = { name: 'Uginanie młotkowe w poprzek ciała', cam: [-22, 8], use: '@r brachialis* brachioradialis* biceps',
  at: (t) => stand({ armR: { upper: sag(lerp(182, 172, t), 10), fore: sag(lerp(172, 50, t), lerp(5, -48, t)), thumb: sag(lerp(90, -40, t), lerp(0, -20, t)) }, armL: { upper: [0.12, -1, 0], fore: [0.08, -1, 0.1], thumb: [0, 0, 1], fingers: 'bar' } }), props: (s) => [dumbbells(s)] };
D.hammer_cable = { name: 'Uginanie młotkowe na lince', cam: [-60, 8], use: 'brachialis* brachioradialis* biceps',
  at: (t) => stand({ arm: { upper: sag(lerp(178, 172, t), 7), fore: sag(lerp(158, 48, t), lerp(0, 0, t)), thumb: neutral(lerp(158, 48, t)) } }), props: (s) => [rope(s, [0, 0.16, 0.72]), tower([0, 0.16, 0.72], [0, 0, 1])] };
D.curl_reverse = { name: 'Uginanie nachwytem (odwrotne)', cam: [-35, 8], use: 'brachioradialis* brachialis* biceps wristext', at: curl(3, { thumb: IN, top: 50, up: 9 }), props: (s) => [ezbar(palms(s))] };
const preacher: K.Prop[] = [slab([0, 0.872, 0.205], sag(38), sag(128), 0.0, 0.3, 0.5, 0.06), post(0, 0.34, 0.7), foot(0.5), foot(-0.12), box('frame', [0, 0.05, 0.2], [0.06, 0.05, 0.7]), post(0, -0.05, 0.38), slab([0, 0.44, -0.03], [0, 1, 0], [0, 0, 1], -0.17, 0.17, 0.34)];
const pre = (t: number, more = {}) => ({ root: { flexion: 14 }, hips: [0, 0.54, 0] as V3, rest: [{ point: [0, 0.44, 0] as V3, normal: [0, 1, 0] as V3, region: 'pelvis' as const }], neck: 8, leg: feet(0.24, 0.42, 20), ...more });
D.preacher = { name: 'Uginanie na modlitewniku', cam: [-48, 20], use: 'biceps_brachii_short* biceps_brachii_long brachialis brachioradialis',
  at: (t) => pre(t, { arm: { upper: sag(128, 2), fore: sag(lerp(118, 20, t), 4), thumb: [-1, 0, 0.1] } }), props: (s) => [preacher, ezbar(palms(s))] };
D.preacher_one = { name: 'Uginanie na modlitewniku jednorącz', cam: [-38, 20], use: '@r biceps_brachii_short* biceps_brachii_long brachialis brachioradialis',
  at: (t) => pre(t, { armR: { upper: sag(128, 2), fore: sag(lerp(118, 20, t), 2), thumb: OUT }, armL: { grip: [0.13, 0.86, 0.3], pole: [1, -0.3, 0], palm: [0, -1, 0], fingers: 'flat' } }), props: (s) => [preacher, dumbbell(s, '_r')] };
D.spider = { name: 'Spider curl', cam: [-40, 4], use: 'biceps_brachii_short* biceps_brachii_long brachialis brachioradialis',
  at: (t) => prone(50, { arm: { upper: sag(174, 6), fore: sag(lerp(172, 42, t), 4), thumb: OUT }, leg: { ...feet(0.13, -0.42, 5), rise: 25 } }), props: (s) => [proneBench(50), ezbar(palms(s))] };
D.double_biceps = { name: 'Uginanie na wyciągu górnym (double biceps)', cam: [0, 6], use: 'biceps_brachii_short* biceps_brachii_long brachialis',
  at: (t) => stand({ arm: { upper: lat(92, 12), fore: lat(lerp(100, 222, t), 14), thumb: [0, 0, -1], palm: lat(lerp(190, 312, t)) } }),
  props: (s) => [pulled(s, '_r', [-1.05, 1.78, 0.1]), pulled(s, '_l', [1.05, 1.78, 0.1]), tower([-1.05, 1.78, 0.1], [-1, 0, 0]), tower([1.05, 1.78, 0.1], [1, 0, 0])] };

// ---------- triceps
D.oh_rope = { name: 'Prostowanie nad głową na lince', cam: [-30, 6], use: 'triceps_long* triceps_lateral triceps_medial',
  at: (t) => ({ hips: [0, HIP - 0.03, 0], root: { flexion: 24 }, neck: -8, legR: feet(0.1, -0.28, 8), legL: { foot: [0.11, 0, 0.3], toe: [0.1, 0, 1], knee: [0.1, 0, 1] },
    arm: hinge(sag(lerp(8, 24, t), 14), sag(-90, -6), lerp(136, 10, t)) }),
  props: (s) => [rope(s, [0, 1.35, -1.05]), tower([0, 1.35, -1.05], [0, 0, -1])] };
D.oh_one_db = { name: 'Prostowanie jednorącz nad głową z hantlem', cam: [20, 6], use: '@r triceps_long* triceps_lateral triceps_medial',
  at: (t) => sit(86, { armR: hinge(sag(4, lerp(16, 9, t)), [0.55, 0, -0.85], lerp(136, 9, t), 0.25), armL: onHip }), props: (s) => [bench(86, BENCH, 0.42), dumbbell(s, '_r')] };
D.oh_one_cable = { name: 'Prostowanie jednorącz nad głową na wyciągu', cam: [25, 6], use: '@r triceps_long* triceps_lateral triceps_medial',
  at: (t) => ({ hips: [0, HIP - 0.03, 0], root: { flexion: 14 }, neck: -6, legR: feet(0.1, -0.24, 8), legL: { foot: [0.11, 0, 0.3], toe: [0.1, 0, 1], knee: [0.1, 0, 1] },
    armR: hinge(sag(lerp(6, 18, t), 13), sag(-90, -4), lerp(134, 9, t)), armL: onHip }),
  props: (s) => [pulled(s, '_r', [-0.2, 0.7, -1.05]), tower([-0.2, 0.7, -1.05], [0, 0, -1])] };
D.katana = { name: 'Katana extension', cam: [-12, 6], use: '@r triceps_long* triceps_lateral triceps_medial',
  at: (t) => stand({ armR: hinge(lat(lerp(138, 134, t), 16), [0.7, 0.35, -0.75], lerp(132, 10, t), 0.3), armL: onHip }),
  props: (s) => [pulled(s, '_r', [0.75, 0.2, -0.25]), tower([0.75, 0.2, -0.25], [1, 0, 0])] };
D.oh_two_db = { name: 'Prostowanie nad głową z hantlem', cam: [-25, 6], use: 'triceps_long* triceps_lateral triceps_medial',
  at: (t) => sit(86, { arm: { upper: sag(lerp(4, 6, t), 13), fore: sag(lerp(-140, 2, t), lerp(-12, -14, t)), thumb: [0.35, 0, 0], palm: sag(lerp(-50, 88, t)), palmW: 0 } }),
  props: (s) => { const c = palms(s), f = K.handDirs(s.w, '_r').finger, d = arr(f.setX(0).normalize()); return [bench(86, BENCH, 0.42), cyl('plate', 0.075, add(c, d, 0.02), add(c, d, 0.09)), cyl('steel', 0.015, add(c, d, -0.13), add(c, d, 0.05)), cyl('plate', 0.075, add(c, d, -0.2), add(c, d, -0.12))]; } };
D.skull = { name: 'Wyciskanie francuskie sztangą łamaną', cam: [-72, 14], use: 'triceps_long* triceps_lateral* triceps_medial*',
  at: (t) => lie({ arm: { upper: own(0, lerp(66, 74, t), 7), fore: own(0, lerp(-58, 64, t), lerp(0, 4, t)), thumb: IN } }), props: (s) => [bench(0), ezbar(palms(s))] };
D.pjr = { name: 'PJR pullover', cam: [-72, 14], use: 'triceps_long* triceps_lateral triceps_medial lats',
  at: (t) => lie({ arm: { upper: own(0, lerp(14, 82, t), 9), fore: own(0, lerp(-62, 72, t), 6), thumb: neutral(lerp(-62, 72, t) - 90) } }), props: (s) => [bench(0), dumbbells(s)] };
D.pushdown = { name: 'Prostowanie na wyciągu', cam: [-60, 8], use: 'triceps_lateral* triceps_medial* triceps_long',
  at: (t) => ({ ...bent(10), arm: { upper: sag(lerp(172, 182, t), 8), fore: sag(lerp(48, 172, t), 0), thumb: IN } }),
  props: (s) => { const c = palms(s), top: V3 = [0, 1.95, 0.48]; return [cyl('steel', 0.014, add(c, [-0.24, 0, 0]), add(c, [0.24, 0, 0])), cable(c, top), tower(top, [0, 0, 1])]; } };
D.pushdown_one = { name: 'Prostowanie jednorącz na wyciągu', cam: [-60, 8], use: '@r triceps_lateral* triceps_medial* triceps_long',
  at: (t) => ({ ...bent(8), armR: { upper: sag(lerp(174, 183, t), 8), fore: sag(lerp(48, 174, t), 2), thumb: neutral(lerp(48, 174, t), 0.4) }, armL: onHip }), props: (s) => [pulled(s, '_r', [-0.2, 1.95, 0.5]), tower([-0.2, 1.95, 0.5], [0, 0, 1])] };
D.cross_ext = { name: 'Prostowanie w poprzek ciała na wyciągu', cam: [-15, 8], use: '@r triceps_lateral* triceps_medial* triceps_long',
  at: (t) => stand({ armR: { upper: [-0.55, -0.72, 0.42], fore: [lerp(0.95, -0.5, t), lerp(0.35, -0.82, t), lerp(0.45, 0.22, t)], thumb: [lerp(0.2, 0.75, t), 0.75, lerp(0.9, 0.5, t)] }, armL: onHip }), props: (s) => [pulled(s, '_r', [0.85, 1.62, 0.32]), tower([0.85, 1.62, 0.32], [1, 0, 0])] };
D.jm_press = { name: 'JM press', cam: [-72, 14], use: 'triceps_lateral* triceps_medial* triceps_long* front midchest',
  at: (t) => lie({ arm: (w) => { const c = sh(w); return { grip: add(add([-0.2, c[1], c[2]], [0, 1, 0], lerp(0.17, 0.545, t)), [0, 0, 1], lerp(-0.09, 0.03, t)), thumb: IN, pole: own(0, 178, 12), poleW: 0.8 }; } }), props: (s) => [bench(0), barbell(palms(s))] };
D.tate = { name: 'Tate press', cam: [-28, 46], use: 'triceps_lateral* triceps_medial* triceps_long',
  at: (t) => lie({ arm: { upper: [lerp(-0.72, -0.4, t), lerp(0.5, 0.9, t), 0.22], fore: [Math.sin(lerp(1.72, 0.12, t)), Math.cos(lerp(1.72, 0.12, t)), 0], thumb: [Math.cos(lerp(1.72, 0.12, t)), -Math.sin(lerp(1.72, 0.12, t)), 0], palm: [0, 0, 1] } }), props: (s) => [bench(0), dumbbells(s, 0.9)] };
D.close_bench = { name: 'Wyciskanie wąskim chwytem', cam: [-65, 16], use: 'triceps_lateral* triceps_medial* triceps_long midchest front',
  at: (t) => lie({ arm: (w) => { const c = sh(w); return { grip: [-0.17, c[1] + lerp(0.135, 0.56, t), c[2] + lerp(0.15, 0.02, t)], thumb: IN, pole: own(0, 200, 25), poleW: 0.6 }; } }), props: (s) => [bench(0), barbell(palms(s))] };
D.kickback = { name: 'Kickback tricepsa na wyciągu', cam: [-75, 8], use: '@r triceps_long* triceps_lateral* triceps_medial*',
  at: (t) => ({ hips: [0, HIP - 0.06, -0.14], root: { flexion: 62 }, neck: -22, legR: feet(0.1, -0.12, 8), legL: { foot: [0.11, 0, 0.22], toe: [0.1, 0, 1], knee: [0.1, 0, 1] },
    armR: { upper: sag(lerp(-104, -98, t), 6), fore: sag(lerp(168, 262, t), 4), thumb: sag(lerp(90, 172, t)) }, armL: onThigh }),
  props: (s) => [pulled(s, '_r', [-0.2, 0.62, 0.95]), tower([-0.2, 0.62, 0.95], [0, 0, 1])] };

// ---------- forearms
const onBench = (t: number, palmUp: boolean, one = false) => sit(90, { root: { flexion: 30 }, neck: 10, leg: feet(0.17, 0.42, 6), arm: (w: K.World) => ({ upper: sag(150, 4), fore: sag(97, 0), thumb: palmUp ? OUT : IN, wrist: palmUp ? lerp(-55, 55, t) : lerp(60, -50, t), wristW: 0.03 }) }, BENCH, false);
D.wrist_curl = { look: ['hand_r', 0.42],  name: 'Uginanie nadgarstków', cam: [-60, 14], use: 'wristflex*', at: (t) => onBench(t, true), props: (s) => [bench(0).slice(0, 5), dumbbells(s, 0.9)] };
D.wrist_ext = { look: ['hand_r', 0.42],  name: 'Odwrotne uginanie nadgarstków', cam: [-60, 14], use: 'wristext* brachioradialis', at: (t) => onBench(t, false), props: (s) => [bench(0).slice(0, 5), dumbbells(s, 0.9)] };
D.wrist_behind = { look: ['forearm_r', 0.5],  name: 'Uginanie nadgarstków za plecami', cam: [-140, 6], use: 'wristflex*', at: (t) => stand({ arm: { upper: sag(192, 9), fore: sag(186, 2), thumb: IN, wrist: lerp(-25, 60, t), wristW: 0.03 } }), props: (s) => [barbell(palms(s), 0.72, 0.15)] };
D.wrist_roller = { look: ['forearm_r', 0.62],  name: 'Wrist roller (zwijanie linki)', cam: [-50, 6], use: 'wristext* wristflex brachioradialis front', tempo: [2.4, 0.3, 2.4, 0.3], n: 13,
  at: (t) => stand({ armR: { upper: sag(96, 8), fore: sag(92, -4), thumb: IN, wrist: 32 * Math.sin(t * Math.PI * 4), wristW: 0.03 }, armL: { upper: [0.14, -0.1, 1], fore: [-0.07, -0.04, 1], thumb: OUT, wrist: -32 * Math.sin(t * Math.PI * 4), wristW: 0.03 } }),
  props: (s, t) => { const c = palms(s), y = lerp(0.12, 0.85, t); return [cyl('wood', 0.02, add(c, [-0.28, 0, 0]), add(c, [0.28, 0, 0])), cyl('rope', 0.006, c, [c[0], y, c[2]]), cyl('plate', 0.1, [c[0] - 0.03, y - 0.06, c[2]], [c[0] + 0.03, y - 0.06, c[2]])]; } };
const supi = (t: number) => sit(90, { root: { flexion: 8 }, leg: feet(0.16, 0.44, 8), armR: { upper: sag(174, 5), fore: sag(92, 0), thumb: [Math.cos((lerp(-10, 172, t) * Math.PI) / 180), Math.sin((lerp(-10, 172, t) * Math.PI) / 180), 0] }, armL: onThigh }, BENCH, false);
D.supination = { name: 'Supinacja z hantlem', cam: [-112, 16], use: '@r supinator* biceps', hide: 'brachioradialis_r extensor_carpi_radialis_longus_r extensor_carpi_radialis_brevis_r extensor_digitorum_r', look: ['radius_r', 0.36], at: supi, props: (s) => [bench(0).slice(0, 5), (() => { const p = arr(palmAt(s.w, '_r')), d = arr(K.handDirs(s.w, '_r').thumb); return [cyl('steel', 0.013, add(p, d, -0.06), add(p, d, 0.18)), cyl('plate', 0.06, add(p, d, 0.11), add(p, d, 0.18))]; })()] };
D.supination_cable = { name: 'Supinacja na wyciągu', cam: [-112, 14], use: '@r supinator* biceps', hide: 'brachioradialis_r extensor_carpi_radialis_longus_r extensor_carpi_radialis_brevis_r extensor_digitorum_r', look: ['radius_r', 0.36], at: (t) => stand({ armR: { upper: sag(176, 6), fore: sag(92, 0), thumb: [Math.cos((lerp(-10, 172, t) * Math.PI) / 180), Math.sin((lerp(-10, 172, t) * Math.PI) / 180), 0] }, armL: onHip }),
  props: (s) => { const p = arr(palmAt(s.w, '_r')), d = arr(K.handDirs(s.w, '_r').thumb), e = add(p, d, 0.12), top: V3 = [0.75, 0.9, 0.42]; return [cyl('dark', 0.015, add(p, d, -0.06), e), cable(e, top), tower(top, [1, 0, 0])]; } };
