// 3D Builds가 내보낸 면(면마다 색과 만든 단계 이름이 있음)을 작은 GLB로
//   position int16, normal int8, color uint8×4 (알파 0 = 레이저에 그을린 옆면)
import fs from 'node:fs';
import zlib from 'node:zlib';
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

export function writeGLB(nodes, file) {
  const bin = [], views = [], accessors = [], meshes = [], gnodes = [], by = {};
  let off = 0, tris = 0;
  const push = (buf, target) => { const pad = (4 - (buf.length % 4)) % 4; bin.push(buf, Buffer.alloc(pad)); views.push({ buffer: 0, byteOffset: off, byteLength: buf.length, target }); off += buf.length + pad; return views.length - 1; };
  for (const nd of nodes) {
    const V = new Map(), P = [], N = [], C = [], I = [];
    const base = nd.body.color ?? '#dfc59a';
    // 완만하게 꺾이는 옆면은 부드럽게: 자리마다 법선을 모아 둠
    const key = (i) => `${Math.round(nd.pos[i * 3] * 200)},${Math.round(nd.pos[i * 3 + 1] * 200)},${Math.round(nd.pos[i * 3 + 2] * 200)}`;
    const at = new Map();
    nd.body.faces.forEach((f, fi) => {
      const { first, count } = nd.shape.faces[fi];
      const seen = new Set();
      for (let k = first * 3; k < (first + count) * 3; k++) { const v = nd.idx[k]; if (seen.has(v)) continue; seen.add(v); const q = key(v); if (!at.has(q)) at.set(q, []); at.get(q).push([nd.nor[v * 3], nd.nor[v * 3 + 1], nd.nor[v * 3 + 2]]); }
    });
    nd.body.faces.forEach((f, fi) => {
      const { first, count, color, normal } = nd.shape.faces[fi];
      const isPlate = f.features.includes('plate');
      for (let k = first * 3; k < (first + count) * 3; k++) {
        const v = nd.idx[k];
        let n = [nd.nor[v * 3], nd.nor[v * 3 + 1], nd.nor[v * 3 + 2]];
        const edge = isPlate && !color && Math.abs(n[2]) < 0.5;
        if (Math.abs(n[2]) < 0.95) {
          const acc = [0, 0, 0];
          for (const m of at.get(key(v))) if (m[0] * n[0] + m[1] * n[1] + m[2] * n[2] > 0.8) for (let q = 0; q < 3; q++) acc[q] += m[q];
          const l = Math.hypot(...acc); if (l > 1e-6) n = acc.map((x) => x / l);
        }
        const c = [...hex(color ?? base), edge ? 0 : 255];
        const p = [nd.pos[v * 3] - nd.cx, nd.pos[v * 3 + 1] - nd.cy, nd.pos[v * 3 + 2] - nd.cz];
        const nq = n.map((x) => Math.round(Math.max(-1, Math.min(1, x)) * 127));
        const id = `${p.map((x) => Math.round(x * 100)).join()}|${nq}|${c}`;
        let j = V.get(id);
        if (j == null) { j = P.length / 3; V.set(id, j); P.push(...p); N.push(...nq); C.push(...c); }
        I.push(j);
      }
      void normal;
    });
    // 뭉개진 삼각형 버리기
    const J = [];
    for (let i = 0; i < I.length; i += 3) if (I[i] !== I[i + 1] && I[i + 1] !== I[i + 2] && I[i] !== I[i + 2]) J.push(I[i], I[i + 1], I[i + 2]);
    const count = P.length / 3; tris += J.length / 3; by[nd.name] = J.length / 3;
    const ext = Math.max(...P.map(Math.abs)) || 1;
    const pb = Buffer.alloc(count * 8), nb = Buffer.alloc(count * 4), cb = Buffer.from(C);
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < count; i++) for (let a = 0; a < 3; a++) { const q = Math.round((P[i * 3 + a] / ext) * 32767); pb.writeInt16LE(q, i * 8 + a * 2); nb.writeInt8(N[i * 3 + a], i * 4 + a); mn[a] = Math.min(mn[a], q); mx[a] = Math.max(mx[a], q); }
    const big = count > 65535, ib = Buffer.alloc(J.length * (big ? 4 : 2));
    J.forEach((v, i) => (big ? ib.writeUInt32LE(v, i * 4) : ib.writeUInt16LE(v, i * 2)));
    const vp = push(pb, 34962), vn = push(nb, 34962), vc = push(cb, 34962), vi = push(ib, 34963);
    views[vp].byteStride = 8; views[vn].byteStride = 4; views[vc].byteStride = 4;
    const a0 = accessors.length;
    accessors.push({ bufferView: vp, componentType: 5122, normalized: true, count, type: 'VEC3', min: mn.map((x) => Math.max(-1, x / 32767)), max: mx.map((x) => x / 32767) },
      { bufferView: vn, componentType: 5120, normalized: true, count, type: 'VEC3' }, { bufferView: vc, componentType: 5121, normalized: true, count, type: 'VEC4' },
      { bufferView: vi, componentType: big ? 5125 : 5123, count: J.length, type: 'SCALAR' });
    meshes.push({ name: nd.name, primitives: [{ attributes: { POSITION: a0, NORMAL: a0 + 1, COLOR_0: a0 + 2 }, indices: a0 + 3, material: 0 }] });
    const s = ext * nd.scale;
    gnodes.push({ name: nd.name, mesh: meshes.length - 1, scale: [s, s, s] });
  }
  const json = { asset: { version: '2.0', generator: 'paper-house cad/build.mjs, geometry from 3D Builds' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: gnodes.map((_, i) => i) }], nodes: gnodes, meshes, materials: [{ name: 'ply', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.8 } }], accessors, bufferViews: views, buffers: [{ byteLength: off }] };
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)]);
  const head = Buffer.alloc(12); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + off, 8);
  const h1 = Buffer.alloc(8); h1.writeUInt32LE(js.length, 0); h1.write('JSON', 4);
  const h2 = Buffer.alloc(8); h2.writeUInt32LE(off, 0); h2.write('BIN\0', 4);
  const out = Buffer.concat([head, h1, js, h2, ...bin]);
  const z = zlib.gzipSync(out, { level: 9 }); // GitHub Pages는 glb를 압축해 주지 않아서 미리 압축
  fs.writeFileSync(file, z);
  return { tris, by, bytes: z.length };
}
