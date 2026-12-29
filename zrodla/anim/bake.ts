// Solves every exercise and writes the compact data the app plays.
import fs from 'node:fs';
import * as THREE from 'three';
import { M, REGIONS, rig, solve, surface, type Solved, type V3 } from './core.ts';
import type { MoveDef, Prop } from './kit.ts';
import { MOVES } from './moves/index.ts';

const only = (process.env.ONLY ?? '').split(',').filter(Boolean);
const [shard, shards] = (process.env.SHARD ?? '0/1').split('/').map(Number); // several processes bake a part each; MERGE puts them together
const LEAD = 1, HELP = 0.5;
const SETS: Record<string, string> = {
  chest: 'pectoralis_major_sternocostal pectoralis_major_clavicular pectoralis_major_abdominal', upchest: 'pectoralis_major_clavicular', midchest: 'pectoralis_major_sternocostal', lowchest: 'pectoralis_major_abdominal',
  triceps: 'triceps_long triceps_lateral triceps_medial', biceps: 'biceps_brachii_long biceps_brachii_short', front: 'deltoid_anterior', side: 'deltoid_lateral', rear: 'deltoid_posterior', lats: 'latissimus_dorsi', teres: 'teres_major', rhom: 'rhomboids', midtrap: 'trapezius_middle', lowtrap: 'trapezius_lower', uptrap: 'trapezius_upper',
  cuff: 'infraspinatus teres_minor', erector: 'erector_spinae', glutes: 'gluteus_maximus', glutemed: 'gluteus_medius gluteus_minimus', quads: 'rectus_femoris vastus_lateralis vastus_medialis vastus_intermedius', vasti: 'vastus_lateralis vastus_medialis vastus_intermedius', hams: 'biceps_femoris_long semitendinosus semimembranosus', shortham: 'biceps_femoris_short',
  adductors: 'adductor_magnus adductor_longus adductor_brevis gracilis pectineus', gastro: 'gastrocnemius_medial gastrocnemius_lateral', wristflex: 'flexor_carpi_radialis flexor_carpi_ulnaris palmaris_longus flexor_digitorum_superficialis', wristext: 'extensor_carpi_radialis_longus extensor_carpi_radialis_brevis extensor_carpi_ulnaris extensor_digitorum',
  abs: 'rectus_abdominis', obliques: 'external_oblique internal_oblique', deepabs: 'transversus_abdominis', hipflex: 'iliacus psoas_major rectus_femoris', serratus: 'serratus_anterior',
};
const ids = new Map<string, any>(M.structures.map((s: any) => [s.id, s]));
/** "lats* teres biceps" — a star leads, the rest helps; "@r" and "@l" hold for the names after them. */
function parse(use: string): [string, number][] {
  const out = new Map<string, number>(); let sides = ['_r', '_l'];
  for (const w of use.split(/\s+/).filter(Boolean)) {
    if (w[0] === '@') { sides = w === '@r' ? ['_r'] : w === '@l' ? ['_l'] : ['_r', '_l']; continue; }
    const lead = w.endsWith('*'), n = lead ? w.slice(0, -1) : w;
    for (const base of (SETS[n] ?? n).split(' ')) for (const s of sides) {
      if (!ids.has(base + s)) throw new Error('no muscle ' + base + s);
      out.set(base + s, Math.max(out.get(base + s) ?? 0, lead ? LEAD : HELP));
    }
  }
  return [...out];
}
const r4 = (x: number) => Math.round(x * 1e4);
const skip = new Set(rig.joints.filter((j) => j.ease || j.keeps !== undefined).map((j) => j.index));
const ALL = /./;
const DIRS: THREE.Vector3[] = []; // evenly round the sphere
for (let i = 0; i < 40; i++) { const y = 1 - (2 * i + 1) / 40, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5)); DIRS.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); }
export function bake(d: MoveDef) {
  const n = d.n ?? 9, sols: Solved[] = [], props: Prop[][] = [];
  let prev: Solved | undefined;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), s = solve(d.at(t), prev);
    sols.push(s); prev = s;
    props.push((d.props?.(s, t) ?? []).flat());
  }
  const warn: string[] = [];
  const worst = (k: string) => Math.max(...sols.map((s) => s.miss[k] ?? 0));
  for (const k of ['grip_r', 'grip_l']) if (worst(k) > 0.02) warn.push(`${k} misses by ${(worst(k) * 100).toFixed(1)}cm`);
  for (const k of ['armcost_r', 'armcost_l', 'legcost_r', 'legcost_l']) if (worst(k) > 0.12) warn.push(`${k} ${sols.map((s) => (s.miss[k] ?? 0).toFixed(2)).join(' ')}`);
  for (let i = 1; i < n; i++) for (const j of rig.joints) {
    const a = sols[i].q[j.index].angleTo(sols[i - 1].q[j.index]) * 180 / Math.PI;
    if (a > 38 && !j.keeps) { warn.push(`${j.name} jumps ${a.toFixed(0)}° at ${i}`); break; }
  }
  const c: Record<string, number[]> = {}, j: Record<string, number[]> = {};
  for (const J of rig.joints) {
    if (skip.has(J.index)) continue;
    const vals: number[] = []; let last: THREE.Quaternion | null = null, moves = false;
    for (const s of sols) {
      const q = s.q[J.index].clone().normalize(); if (last ? q.dot(last) < 0 : q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      if (last && q.angleTo(sols[0].q[J.index]) > 0.004) moves = true;
      vals.push(r4(q.x), r4(q.y), r4(q.z), r4(q.w)); last = q;
    }
    if (moves) j[J.index] = vals; else if (Math.abs(sols[0].q[J.index].w) < 0.99999) c[J.index] = vals.slice(0, 4);
  }
  const cloud: number[][] = [];
  let low = 0;
  for (const i of [0, n >> 1, n - 1]) for (const v of surface(sols[i].w, ALL)) { cloud.push([v.x, v.y, v.z]); low = Math.min(low, v.y); }
  if (low < -0.035) warn.push(`body ${(low * 100).toFixed(1)}cm below the floor`);
  for (const f of props) for (const p of f) {
    if (p.far || p.m === 'cable') continue;
    if (p.k === 'c') { const d = new THREE.Vector3(...p.b!).sub(new THREE.Vector3(...p.a!)).normalize(), e = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize(), g = new THREE.Vector3().crossVectors(d, e);
      for (const x of [p.a!, p.b!]) { cloud.push(x); if (p.r! > 0.03) for (const [u, k] of [[e, 1], [e, -1], [g, 1], [g, -1]] as const) cloud.push([x[0] + u.x * p.r! * k, x[1] + u.y * p.r! * k, x[2] + u.z * p.r! * k]); } }
    else for (const k of [0, 1, 2, 3, 4, 5, 6, 7]) cloud.push(new THREE.Vector3((k & 1 ? 0.5 : -0.5) * p.s![0], (k & 2 ? 0.5 : -0.5) * p.s![1], (k & 4 ? 0.5 : -0.5) * p.s![2]).applyQuaternion(p.q!).add(new THREE.Vector3(...p.c!)).toArray());
  }
  let hull: number[][] = [];
  if (d.look) { const r = d.look[1], at = sols.map((s) => s.w.position[rig.index.get(d.look![0])!]), c = at.reduce((a, v) => a.add(v), new THREE.Vector3()).divideScalar(at.length); for (const u of DIRS) hull.push([c.x + u.x * r, c.y + u.y * r, c.z + u.z * r]); }
  else for (const u of DIRS) { let best = -1e9, w = cloud[0]; for (const p of cloud) { const k = p[0] * u.x + p[1] * u.y + p[2] * u.z; if (k > best) { best = k; w = p; } } if (!hull.includes(w)) hull.push(w); }
  const P = (props[0] ?? []).map((p, i) => {
    const rows = props.map((f) => { const x = f[i]; if (!x || x.k !== p.k) throw new Error(`${d.name}: props change`); return x.k === 'b' ? [...x.c!, ...x.q!.toArray()].map((v) => r4(v as number)) : [...x.a!, ...x.b!].map(r4); });
    const still = rows.every((r) => r.every((v, k) => Math.abs(v - rows[0][k]) < 6));
    const base = p.k === 'b' ? { k: 'b', m: p.m, s: p.s!.map((v) => +v.toFixed(3)) } : { k: 'c', m: p.m, r: +p.r!.toFixed(4) };
    return { ...base, v: still ? rows[0] : rows.flat() };
  });
  return { out: { n, c, j, r: sols.flatMap((s) => s.rootT.map(r4)), p: P, cam: d.cam, pts: hull.flat().map((v) => Math.round(v * 1e3)), use: parse(d.use), ...(d.tempo && { tempo: d.tempo }), ...(d.loop && { loop: 1 }), ...(d.hide && { hide: d.hide.split(' ') }) }, warn, sols };
}
const t0 = Date.now(), names = Object.keys(MOVES);
const wanted = (id: string) => !only.length || only.some((o) => id === o || (o.endsWith('*') && id.startsWith(o.slice(0, -1))));
if (!process.env.MERGE) {
  const part: Record<string, any> = {};
  names.filter(wanted).forEach((id, i) => {
    if (i % shards !== shard) return;
    try { const { out, warn } = bake(MOVES[id]); part[id] = out; if (warn.length) console.log('!', id, warn.join(' | ')); }
    catch (e) { console.log('!!', id, (e as Error).stack?.split('\n').slice(0, 4).join(' ')); }
  });
  fs.writeFileSync(`out/part${shard}.json`, JSON.stringify(part));
  process.exit(0);
}
const moves: Record<string, any> = {}, old = fs.existsSync('out/moves.json') ? JSON.parse(fs.readFileSync('out/moves.json', 'utf8')) : {};
for (let i = 0; i < shards; i++) Object.assign(old, JSON.parse(fs.readFileSync(`out/part${i}.json`, 'utf8')));
for (const id of names) if (old[id]) moves[id] = old[id];
fs.writeFileSync('out/moves.json', JSON.stringify(moves));
const cells: Record<string, number> = {}, base: any[] = [], surf: Record<string, string[]> = {};
const REST = [172, 158, 154];
for (const s of M.structures) {
  const layer = M.layers.find((l: any) => l.id === s.layer);
  base.push([s.cell, s.defaultColor ?? (s.layer === 'muscles' || s.layer === 'shell' ? REST : layer.defaultColor)]);
  if (s.layer !== 'bones') cells[s.id] = s.cell;
  if (s.surface) surf[s.id] = s.surface;
}
for (const p of M.patches) base.push([p.cell, REST]);
fs.writeFileSync('out/figure.json', JSON.stringify({
  joints: rig.joints.map((j) => ({ n: j.name, p: j.parent, ...(j.ease && { ease: [j.ease.of, +j.ease.share.toFixed(4)] }), ...(j.keeps !== undefined && { keep: j.keeps }) })),
  cells, base, patches: M.patches.map((p: any) => [p.cell, p.covering, p.deep]), surface: surf,
  pal: { cells: M.palette.cells, px: M.palette.cellPixels, rows: M.palette.rows, min: M.palette.shadeMin }, moves,
}));
// what the app itself lists: names, muscles in Polish
const LABELS: [string, string][] = [
  ['triceps (wszystkie głowy)', 'triceps_long triceps_lateral triceps_medial'], ['triceps – głowa boczna i przyśrodkowa', 'triceps_lateral triceps_medial'], ['triceps – głowa długa', 'triceps_long'], ['triceps – głowa boczna', 'triceps_lateral'], ['triceps – głowa przyśrodkowa', 'triceps_medial'],
  ['biceps (obie głowy)', 'biceps_brachii_long biceps_brachii_short'], ['biceps – głowa długa', 'biceps_brachii_long'], ['biceps – głowa krótka', 'biceps_brachii_short'],
  ['klatka (cała)', 'pectoralis_major_sternocostal pectoralis_major_clavicular pectoralis_major_abdominal'], ['środek i dół klatki', 'pectoralis_major_sternocostal pectoralis_major_abdominal'], ['góra i dół klatki', 'pectoralis_major_clavicular pectoralis_major_abdominal'], ['górna klatka', 'pectoralis_major_clavicular'], ['środek klatki', 'pectoralis_major_sternocostal'], ['dolna klatka', 'pectoralis_major_abdominal'],
  ['przedni akton barku', 'deltoid_anterior'], ['boczny akton barku', 'deltoid_lateral'], ['tylny akton barku', 'deltoid_posterior'],
  ['najszerszy grzbietu', 'latissimus_dorsi'], ['obły większy', 'teres_major'], ['równoległoboczne', 'rhomboids'], ['środkowy czworoboczny', 'trapezius_middle'], ['dolny czworoboczny', 'trapezius_lower'], ['kaptury (górny czworoboczny)', 'trapezius_upper'], ['dźwigacz łopatki', 'levator_scapulae'],
  ['rotatory barku', 'infraspinatus teres_minor'], ['nadgrzebieniowy', 'supraspinatus'], ['zębaty przedni', 'serratus_anterior'], ['prostownik grzbietu', 'erector_spinae'], ['czworoboczny lędźwi', 'quadratus_lumborum'],
  ['czworogłowy uda', 'rectus_femoris vastus_lateralis vastus_medialis vastus_intermedius'], ['tył uda (dwugłowy)', 'biceps_femoris_long semitendinosus semimembranosus biceps_femoris_short'], ['tył uda (dwugłowy)', 'biceps_femoris_long semitendinosus semimembranosus'],
  ['zginacze biodra', 'iliacus psoas_major rectus_femoris'], ['zginacze biodra', 'iliacus psoas_major'], ['prosty uda', 'rectus_femoris'], ['przywodziciele', 'adductor_magnus adductor_longus adductor_brevis gracilis pectineus'], ['przywodziciel wielki', 'adductor_magnus'],
  ['pośladek wielki', 'gluteus_maximus'], ['pośladek średni i mały', 'gluteus_medius gluteus_minimus'], ['napinacz powięzi szerokiej', 'tensor_fasciae_latae'], ['brzuchaty łydki', 'gastrocnemius_medial gastrocnemius_lateral'], ['płaszczkowaty', 'soleus'], ['piszczelowy przedni', 'tibialis_anterior'], ['prostowniki palców stopy', 'extensor_digitorum_longus extensor_hallucis_longus'],
  ['zginacze nadgarstka', 'flexor_carpi_radialis flexor_carpi_ulnaris palmaris_longus flexor_digitorum_superficialis'], ['prostowniki nadgarstka', 'extensor_carpi_radialis_longus extensor_carpi_radialis_brevis extensor_carpi_ulnaris extensor_digitorum'], ['ramienny', 'brachialis'], ['ramienno-promieniowy', 'brachioradialis'], ['odwracacz', 'supinator'],
  ['prosty brzucha', 'rectus_abdominis'], ['skośne brzucha', 'external_oblique internal_oblique'], ['poprzeczny brzucha', 'transversus_abdominis'],
];
const say = (id: string, lead: boolean) => {
  const order = [...new Set((moves[id].use as [string, number][]).filter(([, k]) => (k > 0.75) === lead).map(([m]) => m.replace(/_[rl]$/, '')))], left = new Set(order), out: [string, number][] = [];
  for (const [label, set] of LABELS) { const m = set.split(' '); if (m.every((x) => left.has(x))) { out.push([label, Math.min(...m.map((x) => order.indexOf(x)))]); m.forEach((x) => left.delete(x)); } }
  if (left.size) console.log('no Polish name:', id, [...left].join(' '));
  return out.sort((a, b) => a[1] - b[1]).map((x) => x[0]);
};
fs.writeFileSync('out/index.json', JSON.stringify(Object.keys(moves).map((id) => [id, MOVES[id].name, say(id, true), say(id, false)])));
console.log(Object.keys(moves).length, 'moves', (fs.statSync('out/figure.json').size / 1024).toFixed(0) + ' KB', ((Date.now() - t0) / 1000).toFixed(1) + 's');
