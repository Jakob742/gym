// Contact sheets: node sheet.mjs out.png id id ... (rows of start / middle / end; add "id@az,el" for another view)
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire('/usr/lib/node_modules/'); let pw; try { pw = require('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const [out, ...ids] = process.argv.slice(2);
const W = +(process.env.W ?? 250), H = +(process.env.H ?? 300), PH = (process.env.PH ?? '0,0.5,1').split(',').map(Number), COLS = +(process.env.COLS ?? 2);
const srv = http.createServer((q, r) => { const f = path.join(import.meta.dirname, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('con', m.text()));
await p.goto(`http://127.0.0.1:${srv.address().port}/sheet.html`);
const url = await p.evaluate(async ({ ids, W, H, PH, COLS, FOCUS }) => {
  const data = await (await fetch('out/figure.json')).json();
  const f = await View3D.Figure.load(document.getElementById('c'), 'model/human-muscle-rig.meshopt.glb', data);
  f.resize(W, H, 1); f.focus = FOCUS;
  const cv = document.createElement('canvas'), n = PH.length; cv.width = W * n * COLS; cv.height = (H + 16) * Math.ceil(ids.length / COLS);
  const g = cv.getContext('2d'); g.fillStyle = '#23262d'; g.fillRect(0, 0, cv.width, cv.height);
  ids.forEach((raw, k) => {
    const [id, view] = raw.split('@'); if (!f.has(id)) return;
    f.show(id); if (view) [f.az, f.el] = view.split(',').map(Number);
    PH.forEach((t, i) => { f.pose(t); f.paint(t); f.frame(); f.render(); g.drawImage(f.renderer.domElement, (k % COLS) * n * W + i * W, Math.floor(k / COLS) * (H + 16) + 16); });
    g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText(raw, (k % COLS) * n * W + 4, Math.floor(k / COLS) * (H + 16) + 12);
  });
  return cv.toDataURL('image/png');
}, { ids, W, H, PH, COLS, FOCUS: +(process.env.FOCUS ?? 0) });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close(); srv.close();
