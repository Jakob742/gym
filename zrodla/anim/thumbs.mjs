// One small picture of every movement, all on one sheet: out/thumbs.webp (12 across, 144 px each, in the order of out/index.json)
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const S = 144, ACROSS = 12, ids = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'out/index.json'))).map((x) => x[0]);
const srv = http.createServer((q, r) => { const f = path.join(import.meta.dirname, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const run = async (part) => {
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/sheet.html`);
  return p.evaluate(async ({ part, S }) => {
    const f = await View3D.Figure.load(document.getElementById('c'), 'model/human-muscle-rig.meshopt.glb', await (await fetch('out/figure.json')).json());
    const R = 520, cv = document.createElement('canvas'); cv.width = cv.height = R; const g = cv.getContext('2d', { willReadFrequently: true });
    const out = document.createElement('canvas'); out.width = out.height = S; const o = out.getContext('2d'); o.imageSmoothingQuality = 'high';
    f.scene.traverse((x) => { if (x.material?.type === 'ShadowMaterial') x.visible = false; });
    f.resize(R, R, 1);
    return part.map((id) => {
      f.show(id); f.pose(0.72); f.paint(1); f.frame(1.02); f.render(); g.clearRect(0, 0, R, R); g.drawImage(f.renderer.domElement, 0, 0);
      const d = g.getImageData(0, 0, R, R).data, box = () => [R, R, 0, 0], add = (q, x, y) => { q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x); q[3] = Math.max(q[3], y); };
      const all = box(), lit = box(); let n = 0;
      for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const i = (y * R + x) * 4; if (d[i + 3] < 40) continue; add(all, x, y); if (d[i] > 120 && d[i] > d[i + 1] * 2.4) { add(lit, x, y); n++; } }
      if (n < 40) { console.log('few red', id); lit.splice(0, 4, ...all); }
      const w = (q) => Math.max(q[2] - q[0], q[3] - q[1]), size = Math.min(w(all) * 1.04, Math.max(w(lit) * 1.7, w(all) * 0.62));
      // centred on the muscle, but without running out of the figure
      const at = (k) => { const c = (lit[k] + lit[k + 2]) / 2, a = all[k] + size / 2, z = all[k + 2] - size / 2; return a > z ? (all[k] + all[k + 2]) / 2 : Math.min(z, Math.max(a, c)); };
      const cx = at(0), cy = at(1), k = Math.min(3, R / size);
      f.camera.setViewOffset(R, R, cx - size / 2, cy - size / 2, size, size); f.render(); f.camera.clearViewOffset();
      o.clearRect(0, 0, S, S); o.drawImage(f.renderer.domElement, 0, 0, S, S);
      return out.toDataURL('image/png');
    });
  }, { part, S });
};
const N = 4, parts = Array.from({ length: N }, (_, i) => ids.filter((_, k) => k % N === i)), got = await Promise.all(parts.map(run)), png = {};
parts.forEach((q, i) => q.forEach((id, k) => (png[id] = got[i][k])));
const p = await b.newPage();
const url = await p.evaluate(async ({ list, S, ACROSS }) => {
  const c = document.createElement('canvas'); c.width = S * ACROSS; c.height = S * Math.ceil(list.length / ACROSS); const g = c.getContext('2d');
  await Promise.all(list.map(async (u, i) => { const m = new Image(); m.src = u; await m.decode(); g.drawImage(m, (i % ACROSS) * S, Math.floor(i / ACROSS) * S); }));
  return c.toDataURL('image/webp', 0.76);
}, { list: ids.map((id) => png[id]), S, ACROSS });
fs.writeFileSync(path.join(import.meta.dirname, 'out/thumbs.webp'), Buffer.from(url.split(',')[1], 'base64'));
// a look at them on both backgrounds
await p.setViewportSize({ width: S * ACROSS / 2, height: 800 });
await p.setContent(`<body style="margin:0"><img src="${url}" style="width:100%;display:block;background:#ebebe8"><img src="${url}" style="width:100%;display:block;background:#25272b">`);
await p.screenshot({ path: path.join(import.meta.dirname, 'shots/thumbs.png'), fullPage: true });
await b.close(); srv.close();
