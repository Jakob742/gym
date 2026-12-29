// Samples the figure's surface (rest position, joints, weights) so that poses can be laid onto benches and pads.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import fs from 'fs';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read('model/human-muscle-rig.meshopt.glb');
const root = doc.getRoot();
const skin = root.listSkins()[0];
const names = skin.listJoints().map((j) => j.getName());
console.log('skins', root.listSkins().length, 'joints', names.length, 'anims', root.listAnimations().map((a) => a.getName()).join(','));
const pts = [];
for (const node of root.listNodes()) {
  const mesh = node.getMesh(); if (!mesh) continue;
  const m = node.getWorldMatrix();
  for (const p of mesh.listPrimitives()) {
    const pos = p.getAttribute('POSITION'), J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0');
    console.log(node.getName(), mesh.getName(), p.getMaterial()?.getName(), 'verts', pos.getCount(), 'tris', p.getIndices().getCount() / 3, 'scale', m[0], m[5], p.listSemantics().join(' '));
    const ibm = skin.getInverseBindMatrices();
    const a = [], j = [], w = [], b = [];
    for (let i = 0; i < pos.getCount(); i += 11) {
      pos.getElement(i, a); J.getElement(i, j); W.getElement(i, w);
      // bind space -> model: rest pose has identity rotations, so inverse bind is a pure (scaled) translation
      ibm.getElement(j[0], b);
      const jp = skin.listJoints()[j[0]].getWorldTranslation();
      const v = [0, 1, 2].map((k) => a[0] * b[k] + a[1] * b[4 + k] + a[2] * b[8 + k] + b[12 + k] + jp[k]);
      const keep = w.map((x, k) => [j[k], x]).filter((x) => x[1] > 0.02);
      const sum = keep.reduce((s, x) => s + x[1], 0);
      pts.push({ p: v.map((x) => +x.toFixed(4)), j: keep.map((x) => x[0]), w: keep.map((x) => +(x[1] / sum).toFixed(3)) });
    }
  }
}
const box = [0, 1, 2].map((k) => [Math.min(...pts.map((p) => p.p[k])), Math.max(...pts.map((p) => p.p[k]))]);
console.log('points', pts.length, 'box', JSON.stringify(box));
fs.writeFileSync('out/skin.json', JSON.stringify({ names, points: pts }));
