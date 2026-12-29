// The 3D figure: loads the model and the baked movements, plays one of them and paints the muscles at work.
// Model: human-muscle-rig (c) 2026 Robin Neubauer, CC BY 4.0, adapted from BodyParts3D (c) DBCLS, CC BY 4.0.
import {
  Color, CylinderGeometry, DataTexture, DirectionalLight, Group, HemisphereLight, LinearFilter,
  Mesh, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Quaternion, RGBAFormat, Scene,
  ShadowMaterial, SkinnedMesh, SRGBColorSpace, Vector3, WebGLRenderer, NoToneMapping, type Bone,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

type Num3 = [number, number, number];
export interface Move {
  n: number; // frames from the start of the movement to its end
  c: Record<string, number[]>; // joints that stay: quaternion * 1e4
  j: Record<string, number[]>; // joints that move: n quaternions * 1e4
  r: number[]; // root translation, n * 3, in 1e-4 m
  p: { k: string; m: string; s?: number[]; r?: number; v: number[] }[]; // props: values per frame (or once), 1e-4
  cam: [number, number]; // azimuth, elevation
  pts: number[]; // outermost points of the movement, mm: what to keep in view
  use: [string, number][]; // structure id, 1 (leads) .. 0.4 (helps)
  tempo?: [number, number, number, number]; // seconds: up, hold, down, hold
  hide?: string[]; // structures taken off to show what lies under them
  loop?: 1; // plays round instead of there and back
}
export interface Data {
  joints: { n: string; p: number; ease?: [number, number]; keep?: number }[];
  cells: Record<string, number>; // structure -> palette cell
  base: [number, Num3][]; // default colour of each cell
  patches: [number, string, string[]][]; // cell, covering structure, deep structures
  surface: Record<string, string[]>; // fascia that covers a structure
  pal: { cells: number; px: number; rows: number; min: number };
  moves: Record<string, Move>;
}

const MAIN = new Color(0xf0281c), HELP = new Color(0xff9a3d);
const MATS: Record<string, { color: number; metalness: number; roughness: number }> = {
  steel: { color: 0xc9ced6, metalness: 0.55, roughness: 0.35 },
  frame: { color: 0x59606b, metalness: 0.3, roughness: 0.6 },
  dark: { color: 0x30343b, metalness: 0.2, roughness: 0.7 },
  pad: { color: 0x3f4752, metalness: 0, roughness: 0.85 },
  plate: { color: 0x3a3f47, metalness: 0.15, roughness: 0.55 },
  red: { color: 0x2b5fb4, metalness: 0.1, roughness: 0.5 }, // plates: blue, because red means the working muscle
  cable: { color: 0xdfe3e8, metalness: 0.2, roughness: 0.5 },
  rope: { color: 0xd8c39a, metalness: 0, roughness: 0.95 },
  wood: { color: 0x9a7650, metalness: 0, roughness: 0.8 },
};
const ID = new Quaternion();

export class Figure {
  scene = new Scene();
  camera = new PerspectiveCamera(30, 1, 0.05, 40);
  renderer: WebGLRenderer;
  az = 0; el = 0; zoom = 1;
  focus = 0; // 0: the whole movement in view, 1: close to the muscles that lead
  xray = false;
  move: Move | null = null;
  #bones: Bone[] = [];
  #root0 = new Vector3();
  #data: Data;
  #tex: DataTexture;
  #pix: Uint8Array<ArrayBuffer>;
  #props = new Group();
  #parts: { mesh: Mesh; p: Move['p'][number] }[] = [];
  #q: Quaternion[] = [];
  #sun = new DirectionalLight(0xffffff, 2.6);
  #floor: Mesh;
  #meshes: SkinnedMesh[] = [];
  #geo = new Map<string, any>();
  #mat = new Map<string, MeshStandardMaterial>();
  #spots = new Map<number, [SkinnedMesh, number][]>(); // palette cell -> some of its vertices
  #lead: number[] = []; // where the leading muscles go during the movement
  #glow = -1;
  #last = -1;

  static async load(canvas: HTMLCanvasElement, model: string | ArrayBuffer, data: Data) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as any);
    const g = typeof model === 'string' ? await loader.loadAsync(model) : await loader.parseAsync(model, '');
    return new Figure(canvas, g.scene as unknown as Group, data);
  }

  constructor(canvas: HTMLCanvasElement, figure: Group, data: Data) {
    this.#data = data;
    const r = (this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }));
    r.shadowMap.enabled = true; r.shadowMap.type = PCFSoftShadowMap;
    r.toneMapping = NoToneMapping;
    r.setClearColor(0, 0);
    const { cells, px, rows } = data.pal;
    this.#pix = new Uint8Array(cells * px * rows * 4);
    const t = (this.#tex = new DataTexture(this.#pix, cells * px, rows, RGBAFormat));
    t.colorSpace = SRGBColorSpace; t.flipY = false; t.minFilter = t.magFilter = LinearFilter; t.generateMipmaps = false;
    const byName = new Map<string, Bone>();
    figure.traverse((o: any) => {
      if (o.isBone) byName.set(o.name, o);
      if (!o.isSkinnedMesh) return;
      o.frustumCulled = false; o.castShadow = o.receiveShadow = true;
      const soft = !/bone/i.test(o.material.name);
      o.material = new MeshStandardMaterial({ map: t, roughness: soft ? 0.5 : 0.65, metalness: 0, alphaTest: 0.5 });
      this.#meshes.push(o);
    });
    for (const o of this.#meshes) {
      const uv = o.geometry.getAttribute('uv');
      for (let i = 0; i < uv.count; i += 5) { const c = Math.floor(uv.getX(i) * cells); let l = this.#spots.get(c); if (!l) this.#spots.set(c, (l = [])); l.push([o, i]); }
    }
    this.#bones = data.joints.map((j) => byName.get(j.n)!);
    this.#q = data.joints.map(() => new Quaternion());
    this.#root0.copy(this.#bones[0].position);
    this.scene.add(figure, this.#props);
    const sun = this.#sun;
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012;
    Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.7, bottom: -1.5, near: 0.5, far: 9 });
    const rim = new DirectionalLight(0xbcd0ff, 1.5), fill = new DirectionalLight(0xffe9dc, 0.7);
    this.scene.add(new HemisphereLight(0xffffff, 0x5a5552, 1.25), sun, sun.target, rim, rim.target, fill, fill.target);
    this.scene.userData = { rim, fill };
    const floor = (this.#floor = new Mesh(new PlaneGeometry(14, 14), new ShadowMaterial({ opacity: 0.38 })));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    this.scene.add(floor);
  }

  has(id: string) { return id in this.#data.moves; }

  show(id: string) {
    const m = (this.move = this.#data.moves[id]);
    [this.az, this.el] = m.cam; this.zoom = 1; this.#glow = this.#last = -1;
    for (const { mesh } of this.#parts) this.#props.remove(mesh);
    this.#parts = m.p.map((p) => { const mesh = this.#make(p); this.#props.add(mesh); return { mesh, p }; });
    for (const q of this.#q) q.identity();
    for (const [k, v] of Object.entries(m.c)) this.#q[+k].set(v[0] / 1e4, v[1] / 1e4, v[2] / 1e4, v[3] / 1e4).normalize();
    const lead = m.use.filter(([, k]) => k >= 0.75).flatMap(([s]) => this.#spots.get(this.#data.cells[s]) ?? []), step = Math.ceil(lead.length / 160);
    this.#lead = [];
    for (const f of [0, 0.5, 1]) {
      this.pose(f); this.scene.updateMatrixWorld(true);
      for (let i = 0; i < lead.length; i += step) { const [o, k] = lead[i]; o.getVertexPosition(k, _va).applyMatrix4(o.matrixWorld); this.#lead.push(_va.x, _va.y, _va.z); }
    }
    this.pose(0);
  }

  #material(name: string) {
    let m = this.#mat.get(name);
    if (!m) this.#mat.set(name, (m = new MeshStandardMaterial(MATS[name] ?? MATS.frame)));
    return m;
  }
  #make(p: Move['p'][number]) {
    let geo: any;
    if (p.k === 'b') {
      const [x, y, z] = p.s!; const key = 'b' + p.s!.join();
      geo = this.#geo.get(key) ?? new RoundedBoxGeometry(x, y, z, p.m === 'pad' ? 3 : 2, Math.min(x, y, z) * (p.m === 'pad' ? 0.35 : 0.18));
      this.#geo.set(key, geo);
    } else {
      const key = 'c' + p.r;
      geo = this.#geo.get(key) ?? new CylinderGeometry(p.r, p.r, 1, p.r! > 0.05 ? 40 : 14);
      this.#geo.set(key, geo);
    }
    const mesh = new Mesh(geo, this.#material(p.m));
    mesh.castShadow = p.m !== 'cable'; mesh.receiveShadow = true;
    return mesh;
  }

  /** Puts the figure at phase `f` of the movement: 0 its start, 1 its end. */
  pose(f: number) {
    const m = this.move; if (!m) return;
    const D = this.#data.joints, x = Math.min(m.n - 1, Math.max(0, f * (m.n - 1))), i = Math.min(m.n - 2, Math.floor(x)), u = x - i;
    const a = _qa, b = _qb;
    for (const [k, v] of Object.entries(m.j)) {
      a.set(v[i * 4], v[i * 4 + 1], v[i * 4 + 2], v[i * 4 + 3]).normalize(); b.set(v[i * 4 + 4], v[i * 4 + 5], v[i * 4 + 6], v[i * 4 + 7]).normalize();
      this.#q[+k].slerpQuaternions(a, b, u);
    }
    const q = this.#q;
    D.forEach((j, n) => { if (j.ease) q[n].slerpQuaternions(ID, q[j.ease[0]], j.ease[1]); });
    D.forEach((j, n) => { if (j.keep !== undefined) this.#between(n, j.p, j.keep); });
    D.forEach((_, n) => this.#bones[n].quaternion.copy(q[n]));
    const at = (k: number) => (m.r[i * 3 + k] + (m.r[i * 3 + 3 + k] - m.r[i * 3 + k]) * u) / 1e4;
    this.#bones[0].position.set(this.#root0.x + at(0), this.#root0.y + at(1), this.#root0.z + at(2));
    for (const { mesh, p } of this.#parts) {
      const w = p.k === 'b' ? 7 : 6, one = p.v.length === w, o = one ? 0 : i * w;
      const val = (k: number) => (one ? p.v[k] : p.v[o + k] + (p.v[o + w + k] - p.v[o + k]) * u) / 1e4;
      if (p.k === 'b') {
        mesh.position.set(val(0), val(1), val(2));
        if (one) mesh.quaternion.set(p.v[3], p.v[4], p.v[5], p.v[6]).normalize();
        else { a.set(p.v[o + 3], p.v[o + 4], p.v[o + 5], p.v[o + 6]).normalize(); b.set(p.v[o + 10], p.v[o + 11], p.v[o + 12], p.v[o + 13]).normalize(); mesh.quaternion.slerpQuaternions(a, b, u); }
      } else {
        _va.set(val(0), val(1), val(2)); _vb.set(val(3), val(4), val(5));
        mesh.position.copy(_va).add(_vb).multiplyScalar(0.5);
        _vb.sub(_va); const len = _vb.length() || 1e-4;
        mesh.scale.set(1, len, 1); mesh.quaternion.setFromUnitVectors(_up, _vb.divideScalar(len));
      }
    }
  }

  #between(n: number, a: number, b: number) {
    const D = this.#data.joints, out = this.#q[n].identity(), down: number[] = [];
    while (a !== b) {
      if (a > b) { out.multiply(_qa.copy(this.#q[a]).invert()); a = D[a].p; } else { down.push(b); b = D[b].p; }
    }
    for (let k = down.length - 1; k >= 0; k--) out.multiply(this.#q[down[k]]);
  }

  /** Paints the muscles; `work` from 0 (resting) to 1 (at their hardest). */
  paint(work: number) {
    const m = this.move; if (!m) return;
    const w = Math.round(work * 24) / 24;
    if (w === this.#glow) return; this.#glow = w;
    const { cells, px, rows, min } = this.#data.pal, D = this.#data, lit = new Map<string, Color>();
    for (const [id, k] of m.use) {
      const full = k >= 0.75 ? MAIN : HELP;
      lit.set(id, _c.clone().setRGB(...REST).lerp(full.clone().convertLinearToSRGB(), k >= 0.75 ? 0.62 + 0.38 * w : 0.5 + 0.35 * w));
    }
    const write = (cell: number, c: ArrayLike<number>, alpha = 255, lo = min) => { // lo: how dark the baked shade between muscles gets
      for (let y = 0; y < rows; y++) {
        const f = lo + (1 - lo) * (y / (rows - 1));
        for (let x = 0; x < px; x++) { const i = (y * cells * px + cell * px + x) * 4; this.#pix[i] = c[0] * f; this.#pix[i + 1] = c[1] * f; this.#pix[i + 2] = c[2] * f; this.#pix[i + 3] = alpha; }
      }
    };
    const rgb = (c: Color) => [c.r * 255, c.g * 255, c.b * 255];
    if (this.#last < 0) { for (const [cell, c] of D.base) write(cell, c); for (const id of m.hide ?? []) { write(D.cells[id], [0, 0, 0], 0); for (const [cell, cover] of D.patches) if (cover === id) write(cell, [0, 0, 0], 0); } this.#last = 1; }
    const over = new Map<string, Color>();
    for (const [id, c] of lit) { write(D.cells[id], rgb(c), 255, m.hide ? 0.8 : min); // laid bare: no longer in the shade of the muscles above
      for (const s of D.surface[id] ?? []) over.set(s, c); }
    for (const [s, c] of over) write(D.cells[s], rgb(c));
    for (const [cell, cover, deep] of D.patches) {
      const c = deep.map((d) => lit.get(d)).find(Boolean) ?? lit.get(cover);
      if (c) write(cell, rgb(c));
    }
    this.#tex.needsUpdate = true;
  }

  resize(w: number, h: number, ratio = 1) {
    this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  /** Camera on its orbit, just far enough to show the whole movement, or (`focus`) close to the working muscles. */
  frame(margin = 1.05) {
    const az = (this.az * Math.PI) / 180, el = (this.el * Math.PI) / 180;
    const dir = _vd.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const right = _va.set(Math.cos(az), 0, -Math.sin(az)), up = _vb.crossVectors(dir, right);
    const tv = Math.tan((this.camera.fov * Math.PI) / 360) / margin, th = tv * this.camera.aspect;
    const mid = (b: number[], k: number) => { const c = new Vector3(); for (let i = 0; i < b.length; i += 3) c.add(_ve.set(b[i], b[i + 1], b[i + 2])); return c.multiplyScalar((3 * k) / b.length); };
    // every point p must lie within the view: |p.x - cx| <= th (D - p.w); two such pairs give the nearest D and the middle
    const fit = (b: number[], k: number, c: Vector3, grow: number) => {
      const hi = [-1e9, -1e9], lo = [1e9, 1e9], t = [th, tv];
      for (let i = 0; i < b.length; i += 3) {
        const p = _ve.set(b[i] * k, b[i + 1] * k, b[i + 2] * k).sub(c).multiplyScalar(grow).add(c), w = p.dot(dir), q = [p.dot(right), p.dot(up)];
        for (const n of [0, 1]) { hi[n] = Math.max(hi[n], q[n] + t[n] * w); lo[n] = Math.min(lo[n], q[n] - t[n] * w); }
      }
      const D = Math.max((hi[0] - lo[0]) / (2 * th), (hi[1] - lo[1]) / (2 * tv));
      return new Vector3().copy(right).multiplyScalar((hi[0] + lo[0]) / 2).addScaledVector(up, (hi[1] + lo[1]) / 2).addScaledVector(dir, D);
    };
    const pts = this.move!.pts, c = _vc.copy(mid(pts, 1e-3)), full = fit(pts, 1e-3, c, 1), pos = this.camera.position.copy(full), at = c.clone();
    if (this.focus > 0 && this.#lead.length) {
      const m = mid(this.#lead, 1), near = fit(this.#lead, 1, m, 1.7), far = full.dot(dir) - m.dot(dir), d = near.dot(dir) - m.dot(dir);
      near.addScaledVector(dir, Math.min(far, Math.max(d, far * 0.5)) - d); // some of the body always stays in view
      pos.lerp(near, this.focus); at.lerp(m, this.focus);
    }
    if (this.zoom !== 1) pos.addScaledVector(dir, (pos.dot(dir) - at.dot(dir)) * (1 / this.zoom - 1));
    this.camera.lookAt(_ve.copy(pos).sub(dir));
    // light travels with the camera so that the side one looks at is always lit
    const put = (l: DirectionalLight, a: number, e: number) => {
      const x = az + (a * Math.PI) / 180, y = (e * Math.PI) / 180;
      l.position.set(Math.sin(x) * Math.cos(y) * 4, Math.sin(y) * 4 + 0.6, Math.cos(x) * Math.cos(y) * 4).add(_ve.set(c.x, 0, c.z)); l.target.position.set(c.x, 0.7, c.z);
    };
    put(this.#sun, -38, this.el < -6 ? -25 : 52); /* seen from below: lit from below */ put(this.scene.userData.rim, 155, 35); put(this.scene.userData.fill, 60, 10);
  }

  render() { this.renderer.render(this.scene, this.camera); }
  dispose() { this.renderer.dispose(); }
}
export const REST: Num3 = [172 / 255, 158 / 255, 154 / 255];
const _qa = new Quaternion(), _qb = new Quaternion(), _va = new Vector3(), _vb = new Vector3(), _vc = new Vector3(), _vd = new Vector3(), _ve = new Vector3(), _up = new Vector3(0, 1, 0), _c = new Color();
