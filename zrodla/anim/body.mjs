// The figure standing, from the front and the back, and every muscle group on it as a separate layer:
// out/body.webp + out/body.json, for the map of worked muscles on the start page
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const D = import.meta.dirname, H = 700, W = 340, WIDE = 1100;
export const PARTS = {
  cu: 'pectoralis_major_clavicular', cm: 'pectoralis_major_sternocostal', cl: 'pectoralis_major_abdominal', df: 'deltoid_anterior', ds: 'deltoid_lateral', dr: 'deltoid_posterior',
  bi: 'biceps_brachii_long biceps_brachii_short', br: 'brachialis brachioradialis', tl: 'triceps_long', tm: 'triceps_lateral triceps_medial',
  ff: 'flexor_carpi_radialis flexor_carpi_ulnaris palmaris_longus flexor_digitorum_superficialis', fe: 'extensor_carpi_radialis_longus extensor_carpi_radialis_brevis extensor_carpi_ulnaris extensor_digitorum supinator',
  la: 'latissimus_dorsi teres_major', mt: 'trapezius_middle trapezius_lower rhomboids', ut: 'trapezius_upper levator_scapulae', cf: 'infraspinatus teres_minor supraspinatus', er: 'erector_spinae quadratus_lumborum',
  gx: 'gluteus_maximus', gd: 'gluteus_medius gluteus_minimus tensor_fasciae_latae', qu: 'rectus_femoris vastus_lateralis vastus_medialis vastus_intermedius', ha: 'biceps_femoris_long biceps_femoris_short semitendinosus semimembranosus',
  ad: 'adductor_magnus adductor_longus adductor_brevis gracilis pectineus', ga: 'gastrocnemius_medial gastrocnemius_lateral', so: 'soleus', ti: 'tibialis_anterior extensor_digitorum_longus extensor_hallucis_longus',
  ab: 'rectus_abdominis', ob: 'external_oblique internal_oblique transversus_abdominis serratus_anterior',
};
const srv = http.createServer((q, r) => { const f = path.join(D, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/sheet.html`);
const got = await p.evaluate(async ({ PARTS, W, H, WIDE }) => {
  const data = await (await fetch('out/figure.json')).json(), joint = (n) => data.joints.findIndex((j) => j.n === n);
  const pts = []; for (const y of [-200, 1800]) for (const x of [-460, 460]) pts.push(x, y, 0);
  data.moves.body = { n: 2, c: {}, j: {}, r: [0, 0, 0, 0, 0, 0], p: [], cam: [0, 0], pts, use: [] };
  const f = await View3D.Figure.load(document.getElementById('c'), 'model/human-muscle-rig.meshopt.glb', data);
  f.scene.traverse((x) => { if (x.material?.type === 'ShadowMaterial') x.visible = false; });
  f.camera.fov = 12; f.resize(W, H, 2);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
  const shot = (use, az) => { data.moves.body.use = use; f.show('body'); f.az = az; f.paint(1); f.frame(1.01); f.render(); g.clearRect(0, 0, W, H); g.drawImage(f.renderer.domElement, 0, 0, W, H); return g.getImageData(0, 0, W, H); };
  const layers = [], trim = [W, H, 0, 0];
  for (const az of [0, 180]) { const d = shot([], az).data; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 20) { trim[0] = Math.min(trim[0], x); trim[1] = Math.min(trim[1], y); trim[2] = Math.max(trim[2], x + 1); trim[3] = Math.max(trim[3], y + 1); } }
  [0, 180].forEach((az, v) => {
    const base = shot([], az); layers.push({ k: 'base', v, x: trim[0], y: trim[1], w: trim[2] - trim[0], h: trim[3] - trim[1], img: base });
    for (const [k, list] of Object.entries(PARTS)) {
      const im = shot(list.split(' ').flatMap((s) => [[s + '_r', 1], [s + '_l', 1]]).filter(([s]) => s in data.cells), az), q = [W, H, -1, -1]; let n = 0;
      for (let i = 0, y = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
        const d = Math.abs(im.data[i] - base.data[i]) + Math.abs(im.data[i + 1] - base.data[i + 1]) + Math.abs(im.data[i + 2] - base.data[i + 2]);
        // the back extensors lie under the other back muscles: only the lower back shows them
        if (d < 14 || im.data[i + 3] < 8 || (k === 'er' && y < trim[1] + (trim[3] - trim[1]) * 0.36)) im.data[i + 3] = 0; else { n++; q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x); q[3] = Math.max(q[3], y); }
      }
      if (n < 60) continue;
      layers.push({ k, v, x: q[0], y: q[1], w: q[2] - q[0] + 1, h: q[3] - q[1] + 1, img: im, n });
    }
  });
  layers.sort((a, z) => z.h - a.h); let x = 0, y = 0, row = 0;
  for (const l of layers) { if (x + l.w > WIDE) { x = 0; y += row + 2; row = 0; } l.sx = x; l.sy = y; x += l.w + 2; row = Math.max(row, l.h); }
  const out = document.createElement('canvas'); out.width = WIDE; out.height = y + row; const o = out.getContext('2d');
  for (const l of layers) o.putImageData(l.img, l.sx - l.x, l.sy - l.y, l.x, l.y, l.w, l.h);
  const parts = {}; for (const l of layers) (parts[l.k] ??= []).push([l.v, l.sx, l.sy, l.w, l.h, l.x - trim[0], l.y - trim[1]]);
  return { w: trim[2] - trim[0], h: trim[3] - trim[1], url: out.toDataURL('image/webp', 0.82), png: out.toDataURL('image/png'), parts, size: [out.width, out.height], n: layers.map((l) => l.k + l.v + ':' + (l.n ?? '')).join(' ') };
}, { PARTS, W, H, WIDE });
fs.writeFileSync(path.join(D, 'out/body.webp'), Buffer.from(got.url.split(',')[1], 'base64'));
fs.writeFileSync(path.join(D, 'shots/body.png'), Buffer.from(got.png.split(',')[1], 'base64'));
const where = {}; for (const [k, l] of Object.entries(PARTS)) for (const s of l.split(' ')) where[s] = k;
fs.writeFileSync(path.join(D, 'out/body.json'), JSON.stringify({ w: got.w, h: got.h, parts: got.parts, where }));
console.log(got.w, got.h, got.size, fs.statSync(path.join(D, 'out/body.webp')).size, got.n); await b.close(); srv.close();
