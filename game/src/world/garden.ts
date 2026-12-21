// Potager : légumes plantés à partir de graines, trois stades, récolte à la main.
import * as THREE from 'three';
import { M, sph, cyl } from './props';
import { cultures25 } from '../core/data';
import { produceMesh } from './produits3d';

export const VEG = {
  chou: { name: 'Chou', c: 0x96ba66, leaf: 0x538943, shape: 'round' },
  canne: { name: 'Canne à sucre', c: 0xd0b660, leaf: 0x90ac41, shape: 'tall' },
  carotte: { name: 'Carotte', c: 15764026, leaf: 6073934, shape: 'root' },
  navet: { name: 'Navet', c: 16051956, leaf: 7126106, shape: 'root' },
  tomate: { name: 'Tomate', c: 15221818, leaf: 5216836, shape: 'tall' },
  citrouille: { name: 'Citrouille', c: 15765546, leaf: 5940300, shape: 'round' },
  mais: { name: 'Maïs', c: 16765002, leaf: 8176218, shape: 'tall' },
};
export const VEG_GROW_MS = 20 * 60 * 1000;   // un tiers de journée de jeu

export function vegMesh(kind, stage) {
  const g = new THREE.Group(),
    parts = [],
    colors = [],
    earth = M(0x814528, 0.98);
  if (!(vegMesh as any).soil24) {
    const pos = [],
      rgb = [],
      idx = [],
      N = 28;
    for (let j = 0; j <= N; j++)
      for (let soil = 0; soil <= N; soil++) {
        let x = soil / N - 0.5,
          z = j / N - 0.5,
          q = Math.max(Math.abs(x), Math.abs(z)),
          edge = THREE.MathUtils.smoothstep(q, 0.36, 0.5),
          noise = Math.sin(soil * 37 + j * 94 + Math.cos(soil * j) * 2),
          ridge = Math.cos(x * 20 + Math.sin(z * 12) * 0.15);
        let f = 0.036 + 0.003 * ridge + 0.002 * noise + 0.063 * Math.exp(-16 * (x * x + z * z));
        pos.push(x, f * (1 - edge) + 0.014 * edge, z);
        let color = new THREE.Color(0xad7957).multiplyScalar(
          0.99 + 0.034 * noise + 0.023 * ridge + 0.075 * edge - 0.13 * Math.exp(-60 * (Math.hypot(x, z) - 0.31) ** 2),
        );
        rgb.push(color.r, color.g, color.b);
        if (soil * j) {
          let k = j * (N + 1) + soil;
          idx.push(k - N - 2, k - 1, k, k - N - 2, k, k - N - 1);
        }
      }
    let geo = new THREE.BufferGeometry();
    geo.setIndex(idx);
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rgb), 3));
    geo.computeVertexNormals();
    (vegMesh as any).soil24 = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    (vegMesh as any).soil24.receiveShadow = true;
  }
  g.add((vegMesh as any).soil24.clone());
  function piece(l, x, y, z, w, h, d, az = 0, tilt = 0, lean = 0) {
    let q = new THREE.Group();
    q.position.set(x, y, z);
    q.rotation.order = 'YXZ';
    q.rotation.set(tilt, az, lean, 'YXZ');
    q.scale.set(w, h, d);
    q.updateMatrix();
    parts.push(q.matrix);
    colors.push(new THREE.Color(l));
  }
  let verts = [],
    normals27 = [],
    faces = [];
  function leaf(x, y, z, l, w, rise, angle, a) {
    let start = verts.length / 3,
      dx = Math.sin(angle),
      dz = Math.cos(angle),
      long = kind === 'mais' || kind === 'canne',
      lobes = ['tomate', 'carotte', 'navet', 'fraise'].includes(kind);
    for (let row = 0; row <= 10; row++) {
      let v = row / 10,
        u = l * v,
        arc = rise + (long ? 0.36 : 0.25) - v * (long ? 0.58 : 0.33);
      let width = w * Math.sin(Math.PI * v) ** 0.62 * (lobes ? 1 + 0.24 * Math.cos(8 * Math.PI * v) : 1);
      let forward = u * Math.cos(arc),
        elevation = u * Math.sin(arc);
      for (let k = -1; k <= 1; k++) {
        let side = k * width;
        verts.push(x + forward * dx + side * dz, y + elevation + (1 - Math.abs(k)) * width * 0.31, z + forward * dz - side * dx);
        let shade = new THREE.Color(a).multiplyScalar((0.76 + v * 0.41) * (k === 0 ? 1.28 : 1));
        normals27.push(shade.r, shade.g, shade.b);
        let h = start + row * 3 + k + 1;
        if (row && k > -1) faces.push(h - 4, h - 1, h, h - 4, h, h - 3);
      }
    }
  }
  const greens = [0x418440, 0x639f39, 0x8dbf43, 0x4b983c];
  if (stage === 0) {
    for (let q of [-1, 1]) leaf(0, 0.134, 0, 0.18, 0.066, 0.45, 1.3 * q, greens[q + 1]);
  } else if (kind === 'carotte' || kind === 'navet') {
    for (let [x, z] of [
      [-0.206, -0.16],
      [0.197, -0.166],
      [0.02, 0.216],
    ]) {
      let carrot = kind === 'carotte',
        y = stage === 2 ? 0.223 : 0.13;
      if (stage === 2) {
        piece(carrot ? 0xf37923 : 0xffe6be, x, 0.165, z, 0.136, 0.128, 0.136);
        piece(carrot ? 0xff972e : 0xe9a4bb, x, 0.226, z, 0.117, 0.059, 0.119);
      }
      for (let i = 0; i < 7; i++) {
        let t = i * 2.4 + x * 6;
        leaf(x, y + 0.04, z, (stage === 2 ? 0.31 : 0.21) + 0.026 * (i % 3), carrot ? 0.046 : 0.074, 0.6 + i * 0.127, t, greens[i % 4]);
      }
    }
  } else if (kind === 'chou' || kind === 'citrouille') {
    for (let i = 0; i < 11; i++) leaf(0, 0.12, 0, 0.39, 0.148, 0.22 + 0.18 * Math.cos(i), i * 2.4, greens[i % 4]);
    if (kind === 'chou' && stage === 2 && produceMesh('chou')) {
      const o = produceMesh('chou')!; o.scale.setScalar(2.1); o.position.y = 0.06; g.add(o);
    } else if (kind === 'chou') {
      for (let i = 0; i < 17; i++) {
        let t = i * 2.4,
          k = i * 0.012;
        piece([0xbee069, 0x88bf53, 0x67a950][Math.floor(i / 6)], Math.sin(t) * k, 0.34 - 0.005 * i, Math.cos(t) * k, 0.125, 0.164, 0.081, t, 0.1 - i * 0.045);
      }
    } else if (stage === 2) {
      for (let i = 0; i < 9; i++) {
        let t = i * 0.698;
        piece(i % 2 ? 0xf98b23 : 0xf59a25, Math.sin(t) * 0.143, 0.314, Math.cos(t) * 0.143, 0.117, 0.194, 0.153, t);
      }
      piece(0x65713d, 0.012, 0.51, 0, 0.042, 0.098, 0.04, 0, 0, -0.23);
    }
  } else if (['tomate', 'poivron', 'aubergine', 'myrtille'].includes(kind)) {
    let h = (kind === 'tomate' ? 1.14 : 1.04) * (stage === 2 ? 1 : 0.56),
      color = cultures25[kind]?.[1] ?? 0xe93620;
    if (kind === 'tomate') piece(0x976937, -0.054, h * 0.55, 0, 0.026, h * 0.57, 0.026);
    piece(0x477938, 0, h * 0.5 + 0.09, 0, 0.034, h * 0.52, 0.034);
    for (let i = 0; i < 10; i++) {
      let t = kind === 'tomate' && i === 2 ? -0.69 : kind === 'tomate' && i === 6 ? 0.73 : i * 2.4,
        y = 0.13 + h * (0.24 + i * 0.073),
        x = Math.sin(t),
        z = Math.cos(t);
      piece(0x548531, x * 0.148, y + 0.048, z * 0.148, 0.014, 0.017, 0.19, t, -0.31);
      for (let j of [-1, 1]) {
        leaf(x * 0.214, y + 0.066, z * 0.214, 0.21, 0.086, 0.25, t + j * 0.68, greens[i % 4]);
        leaf(x * 0.139, y + 0.059, z * 0.139, 0.195, 0.079, 0.35, t + j * 1.24, greens[(i + 1) % 4]);
      }
      if (stage === 2 && i % 2 === 0 && (kind !== 'tomate' || i === 2 || i === 6))
        for (let k = 0; k < (kind === 'tomate' ? 3 : kind === 'myrtille' ? 5 : 1); k++) {
          let u = x * 0.26 + (kind === 'tomate' ? 0.134 : 0.083) * Math.cos(k * 2.4),
            v = z * 0.26 + (kind === 'tomate' ? 0.134 : 0.083) * Math.sin(k * 2.4),
            k_ = kind === 'myrtille' ? 0.046 : kind === 'tomate' ? 0.127 : 0.093,
            b = y - 0.026 - k * k_ * 0.61;
          piece(0x548531, u * 0.5, y + 0.071, v * 0.5, 0.014, 0.014, Math.hypot(u, v) * 0.56, Math.atan2(u, v), -0.18);
          piece(0x4d8437, u, (b + y + 0.1) / 2, v, 0.009, (y + 0.11 - b) / 2, 0.009);
          piece(i === 8 && kind === 'tomate' ? 0xef9127 : color, u, b, v, k_, k_ * (kind === 'aubergine' ? 1.83 : 1), k_);
          for (let j = 0; j < 5; j++) leaf(u, b + k_, v, k_ * 0.91, k_ * 0.27, -0.28, j * 1.257, 0x437b36);
        }
    }
  } else if (kind === 'ble' || kind === 'mais' || kind === 'canne') {
    for (let k = 0; k < (kind === 'ble' ? 13 : 3); k++) {
      let x = 0.28 * Math.cos(k * 2.4),
        z = 0.26 * Math.sin(k * 2.4),
        h = (kind === 'ble' ? 1.03 : kind === 'mais' ? 2.19 : 2.55) * (1 - 0.065 * (k % 3)) * (stage === 2 ? 1 : 0.45);
      let w = kind === 'ble' ? 0.014 : kind === 'mais' ? 0.037 : 0.055;
      for (let j = 0; j < 8; j++) {
        let y = 0.08 + (h * (j + 0.5)) / 8;
        piece(kind === 'ble' ? 0xd4ac46 : 0x96b449, x, y, z, w, h * 0.091, w);
        if (kind === 'canne') piece(0x647b2d, x, y + h / 16, z, w * 1.15, 0.021, w * 1.15);
        if (kind !== 'ble' && (kind === 'mais' || j > 3)) leaf(x, y, z, 0.54, 0.064, 0.08 + j * 0.115, j * 2.46 + k, greens[j % 4]);
      }
      if (stage === 2 && kind !== 'canne')
        for (let j = 0; j < 6; j++) piece(0xe4bd67, x + 0.022 * Math.sin(j * 3), h + 0.06 + j * 0.031, z, 0.026, 0.057, 0.024, 0, 0, 0.35 * Math.cos(j * 3));
      if (stage === 2 && kind === 'mais') {
        piece(0xffbf22, x, h * 0.62, z + 0.083, 0.081, 0.21, 0.08, 0, 0.22);
        for (let i = 0; i < 8; i++) piece(0xffda49, x, h * 0.55 + 0.04 * i, z + 0.124 + 0.008 * i, 0.064, 0.023, 0.032);
        leaf(x, h * 0.52, z, 0.38, 0.081, 1.1, 0.42, 0x68a338);
      }
    }
  } else {
    let a = cultures25[kind]?.[1] ?? 0x83a745;
    for (let j = 0; j < 10; j++) leaf(0, 0.12, 0, 0.39, 0.11, 0.25 + 0.25 * (j % 3), j * 2.4, greens[j % 4]);
    // récoltes mûres en vraie 3D (produits3d.ts) au lieu de boules de couleur
    const mur3d: Record<string, [number, number, number][]> = {
      fraise: [[0.22, 0, 0.05], [-0.18, 0, 0.16], [0.02, 0, -0.24], [-0.12, 0, -0.1]],
      melon: [[0, 0, 0]], pasteque: [[0, 0, 0]],
      courgette: [[0.05, 0, 0.18], [-0.08, 0, -0.16]],
      radis: [[0.18, 0, 0.1], [-0.17, 0, 0.08], [0.0, 0, -0.2]],
      betterave: [[0.16, 0, 0.12], [-0.15, 0, 0.1], [0.0, 0, -0.18]],
    };
    if (stage === 2 && mur3d[kind] && produceMesh(kind)) {
      const sc: Record<string, number> = { fraise: 1.0, melon: 1.9, pasteque: 1.35, courgette: 1.35, radis: 1.0, betterave: 1.0 };
      mur3d[kind].forEach(([x, , z], i) => { const o = produceMesh(kind)!; o.scale.setScalar(sc[kind]); o.position.set(x, 0.06, z); o.rotation.y = i * 2.1 + 0.4; g.add(o); });
    } else if (stage === 2)
      for (let i = 0; i < (kind === 'fraise' ? 7 : kind === 'melon' || kind === 'pasteque' ? 1 : 3); i++) {
        let k = kind === 'fraise' ? 0.074 : kind === 'melon' || kind === 'pasteque' ? 0.253 : 0.112,
          x = k > 0.2 ? 0 : 0.26 * Math.cos(i * 2.4),
          z = k > 0.2 ? 0 : 0.26 * Math.sin(i * 2.4),
          y = k + 0.076;
        piece(a, x, y, z, k, k, k * (kind === 'courgette' ? 2 : 1), i);
        if (k > 0.2)
          for (let j = 0; j < 10; j++)
            piece(kind === 'melon' ? 0xcaca69 : 0x225635, 0.134 * Math.sin(j * 0.628), y, 0.134 * Math.cos(j * 0.628), 0.046, 0.246, 0.129, j * 0.628);
        else for (let j = 0; j < 3; j++) leaf(x, y + k * 0.76, z, 0.13, 0.042, 0.51, j * 2.1, greens[j]);
      }
  }
  if (verts.length) {
    let geo = new THREE.BufferGeometry();
    geo.setIndex(faces);
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(normals27), 3));
    geo.computeVertexNormals();
    let foliage = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.71 }));
    foliage.castShadow = foliage.receiveShadow = true;
    g.add(foliage);
  }
  if (!parts.length) return g;
  let crop = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 13, 9), new THREE.MeshStandardMaterial({ roughness: 0.82 }), parts.length);
  for (let i = 0; i < parts.length; i++) {
    crop.setMatrixAt(i, parts[i]);
    crop.setColorAt(i, colors[i]);
  }
  crop.castShadow = crop.receiveShadow = true;
  g.add(crop);
  return g;
}

/** étal de marchand ambulant : charrette en bois, auvent rayé, caisses */
export function merchantStall(color: number) {
  const g = new THREE.Group(); const wood = M(0xb57a48, 0.8), dark = M(0x7a5232, 0.85);
  g.add(cyl(dark, 0, 0.55, 0, 0.9, 0.08, 0.9, 4).rotateY(Math.PI / 4));
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.9), wood); top.position.y = 0.75; g.add(top);
  for (const x of [-0.8, 0.8]) for (const z of [-0.38, 0.38]) g.add(cyl(dark, x, 0, z, 0.04, 2.0, 0.04, 6));
  for (const x of [-0.95, 0.95]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 16), dark); w.position.set(x, 0.3, 0.2); w.rotation.y = Math.PI / 2; g.add(w); }
  for (let k = 0; k < 8; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 1.1), M(k % 2 ? 0xfff4e0 : color, 0.7)); s.position.set(-0.91 + k * 0.26, 2.05, 0.05); s.rotation.x = 0.25; g.add(s); }
  for (let k = 0; k < 8; k++) { const sc = new THREE.Mesh(new THREE.CircleGeometry(0.13, 10, Math.PI, Math.PI), M(k % 2 ? 0xfff4e0 : color, 0.7, { side: THREE.DoubleSide })); sc.position.set(-0.91 + k * 0.26, 1.93, 0.6); g.add(sc); }
  for (const [x, c] of [[-0.55, 0xf07f72], [0, 0xffd25e], [0.55, 0x7cc25a]] as [number, number][]) { g.add(cyl(M(0xc89060), x, 0.8, 0, 0.2, 0.16, 0.18, 10)); for (let k = 0; k < 4; k++) g.add(sph(M(c, 0.5), x + Math.cos(k * 1.6) * 0.08, 0.98, Math.sin(k * 1.6) * 0.08, 0.06)); }
  g.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
