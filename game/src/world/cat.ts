// Le chat : modèle soigné d'une seule pièce (pas de boules qui dépassent), couleurs peintes sur le modèle,
// et une vraie petite vie : marcher, s'asseoir, faire sa toilette, cligner des yeux, remuer la queue,
// ronronner quand on le caresse, manger sa friandise, dormir en boule.
import * as THREE from 'three';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const GINGER = new THREE.Color(0xe8945a), STRIPE = new THREE.Color(0xc8703a), CREAM = new THREE.Color(0xfff1e2), PINK = new THREE.Color(0xf6a8b0);
const furMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, emissive: 0x24160c, emissiveIntensity: 0.6 });
const mat = (c: number, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });

/** peint chaque sommet : ventre crème, rayures tigrées sur le dessus */
function paint(geo: THREE.BufferGeometry, f: (p: THREE.Vector3, n: THREE.Vector3) => THREE.Color) {
  geo.computeVertexNormals(); const pos = geo.attributes.position, nor = geo.attributes.normal; const col = new Float32Array(pos.count * 3); const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i); n.fromBufferAttribute(nor, i); const c = f(p, n); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo;
}
const mesh = (geo: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; return o; };
/** os en capsule entre deux points, peint */
function limb(a: THREE.Vector3, b: THREE.Vector3, r: number, colorAt: (t: number, n: THREE.Vector3) => THREE.Color) {
  const d = b.clone().sub(a), L = d.length(); const g = new THREE.CapsuleGeometry(r, L, 6, 12);
  paint(g, (p, n) => colorAt((p.y + L / 2) / L, n)); const o = mesh(g, furMat); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o;
}

export function buildCat(): THREE.Group {
  const g = new THREE.Group(); g.name = 'quad'; g.userData.animal = true;
  const LEG = 0.085, Y = LEG + 0.085;   // hauteur du dos ~0,3
  // ---- corps : une seule forme lisse (tour) orientée le long de z ----
  const pivot = new THREE.Group(); pivot.name = 'qbody'; pivot.position.set(0, Y, -0.1); g.add(pivot);   // pivot = hanches (pour s'asseoir)
  const prof = [[0, -0.105], [0.04, -0.1], [0.07, -0.085], [0.09, -0.055], [0.098, -0.015], [0.096, 0.03], [0.094, 0.075], [0.088, 0.11], [0.072, 0.145], [0.045, 0.168], [0, 0.176]].map(([r, z]) => new THREE.Vector2(r, z));
  const bodyG = new THREE.LatheGeometry(prof.map((v) => v), 40); bodyG.rotateX(Math.PI / 2); bodyG.scale(1, 0.92, 1);
  paint(bodyG, (p, n) => { const belly = THREE.MathUtils.smoothstep(-n.y, 0.05, 0.6); const chest = THREE.MathUtils.smoothstep(p.z, 0.08, 0.15) * THREE.MathUtils.smoothstep(-n.y + 0.4, 0.2, 0.9); const st = THREE.MathUtils.smoothstep(Math.sin(p.z * 62 + Math.abs(p.x) * 26), 0.35, 0.95) * THREE.MathUtils.smoothstep(n.y, 0.2, 0.7) * 0.7; return GINGER.clone().lerp(STRIPE, st).lerp(CREAM, Math.max(belly, chest)); });
  const body = mesh(bodyG, furMat); body.position.set(0, 0, 0.1); pivot.add(body);
  // ---- tête ----
  const neck = new THREE.Group(); neck.position.set(0, 0.065, 0.26); pivot.add(neck);
  const head = new THREE.Group(); head.name = 'head'; head.position.set(0, 0.05, 0.02); neck.add(head);
  const hg = new THREE.SphereGeometry(0.082, 36, 26); hg.scale(1.12, 0.96, 1);
  paint(hg, (p, n) => { const muz = THREE.MathUtils.smoothstep(n.z, 0.45, 0.75) * THREE.MathUtils.smoothstep(-p.y, -0.012, 0.012); const chin = THREE.MathUtils.smoothstep(-n.y, 0.35, 0.7); const st = THREE.MathUtils.smoothstep(n.y, 0.5, 0.8) * THREE.MathUtils.smoothstep(Math.sin(p.x * 150), 0.2, 0.9) * (Math.abs(p.x) < 0.04 ? 0.75 : 0); return GINGER.clone().lerp(STRIPE, st).lerp(CREAM, Math.max(muz, chin)); });
  head.add(mesh(hg, furMat));
  // joues (dans la tête, à peine visibles) + museau
  const cheek = new THREE.SphereGeometry(0.03, 16, 12); paint(cheek, () => CREAM.clone()); for (const s of [-1, 1]) { const c = mesh(cheek, furMat); c.position.set(s * 0.028, -0.025, 0.064); c.scale.set(1, 0.8, 0.75); head.add(c); }
  const nose = mesh(new THREE.ConeGeometry(0.009, 0.01, 3), mat(0xe88a98, 0.5)); nose.rotation.set(Math.PI / 2 + 0.2, 0, Math.PI); nose.position.set(0, -0.006, 0.088); head.add(nose);
  const mouth = mesh(new THREE.TorusGeometry(0.008, 0.0016, 4, 10, Math.PI), mat(0x6a3a30)); mouth.rotation.z = Math.PI; for (const s of [-1, 1]) { const m = mouth.clone(); m.position.set(s * 0.009, -0.025, 0.084); head.add(m); }
  // yeux en amande (iris vert, pupille fendue, reflet) + paupières pour cligner
  const lids: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.034, 0.014, 0.07); e.rotation.set(0, s * 0.35, s * -0.12); head.add(e);
    e.add(mesh(new THREE.SphereGeometry(0.016, 16, 12).scale(1.15, 1, 0.5), mat(0x8ad050, 0.2)));
    const pu = mesh(new THREE.SphereGeometry(0.016, 12, 10).scale(0.3, 0.9, 0.5), mat(0x101010, 0.15)); pu.position.z = 0.002; e.add(pu); pu.name = 'pupil';
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.position.set(0.005, 0.006, 0.008); e.add(hl);
    const lid = mesh(new THREE.SphereGeometry(0.018, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.15, 1, 0.62), mat(0xe8945a, 0.9)); lid.rotation.x = 0; lid.scale.y = 0.001; lid.position.z = 0.0005; e.add(lid); lids.push(lid);
  }
  // oreilles (triangle arrondi + intérieur rose)
  const ears: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const ea = new THREE.Group(); ea.position.set(s * 0.048, 0.06, -0.006); ea.rotation.set(-0.15, 0, -s * 0.28); head.add(ea); ears.push(ea);
    const outer = new THREE.ConeGeometry(0.03, 0.055, 16); outer.scale(1, 1, 0.45); paint(outer, () => GINGER.clone()); const o = mesh(outer, furMat); o.position.y = 0.024; ea.add(o);
    const inner = new THREE.ConeGeometry(0.02, 0.04, 16); inner.scale(1, 1, 0.25); const i = mesh(inner, mat(0xf6b8c0, 0.7)); i.position.set(0, 0.02, 0.008); ea.add(i);
  }
  // moustaches fines
  const wm = new THREE.MeshBasicMaterial({ color: 0xfffaf0 });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 0.075, 4), wm); w.position.set(s * 0.056, -0.016 + k * 0.006, 0.07); w.rotation.set(0, 0, s * (Math.PI / 2 - 0.15 + k * 0.15)); w.rotation.y = s * 0.3; head.add(w); }
  // ---- pattes : fines, avec des chaussettes blanches ----
  const legs: THREE.Group[] = [];
  const legGeo = (len: number, r: number) => { const pr: THREE.Vector2[] = []; const N = 14;
    for (let k = 0; k <= N; k++) { const t = k / N; const y = -t * len; const rr = t < 0.82 ? r * (1.15 - 0.3 * t) : r * (0.9 + 0.35 * Math.sin(((t - 0.82) / 0.18) * Math.PI * 0.5)); pr.push(new THREE.Vector2(rr, y)); }
    for (let k = 1; k <= 6; k++) { const a2 = (k / 6) * Math.PI / 2; pr.push(new THREE.Vector2(r * 1.25 * Math.cos(a2), -len - r * 0.5 * Math.sin(a2))); }
    const g0 = new THREE.LatheGeometry(pr, 20); g0.scale(1, 1, 1.15);
    return paint(g0, (p) => GINGER.clone().lerp(CREAM, THREE.MathUtils.smoothstep(-p.y, len * 0.62, len * 0.85))); };
  const mkLeg = (x: number, z: number, back: boolean, n: number) => {
    const p = new THREE.Group(); p.name = 'leg' + n; p.position.set(x, Y - 0.02, z); g.add(p); legs.push(p);
    const lg = mesh(legGeo(Y - 0.02 - 0.012, back ? 0.026 : 0.023), furMat); p.add(lg);
  };
  mkLeg(-0.048, 0.13, false, 0); mkLeg(0.048, 0.13, false, 1); mkLeg(-0.055, -0.06, true, 2); mkLeg(0.055, -0.06, true, 3);
  // les pattes avant suivent le corps quand il s'assoit
  // ---- queue articulée (8 segments qui ondulent) ----
  const tail: THREE.Group[] = []; let parent: THREE.Object3D = pivot; const tz = -0.02 - 0.0;
  for (let k = 0; k < 7; k++) {
    const sg = new THREE.Group(); sg.position.set(0, k === 0 ? 0.035 : 0, k === 0 ? tz : -0.038); parent.add(sg);
    const r = 0.019 - k * 0.0013; const cg = new THREE.CapsuleGeometry(r, 0.034, 6, 14); cg.rotateX(Math.PI / 2); cg.translate(0, 0, -0.019);
    paint(cg, (p) => GINGER.clone().lerp(STRIPE, k >= 5 ? THREE.MathUtils.smoothstep(-p.z, 0, 0.035) * (k === 6 ? 1 : 0.5) : 0)); sg.add(mesh(cg, furMat)); tail.push(sg); parent = sg;
  }
  // petite gamelle (montrée quand il mange) et cœurs (quand on le caresse)
  const bowl = new THREE.Group(); bowl.add(mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.035, 20), mat(0x6ab0e0, 0.4))); const fish = mesh(new THREE.SphereGeometry(0.035, 10, 8).scale(1.6, 0.5, 0.7), mat(0xb8c8d8, 0.3)); fish.position.y = 0.02; bowl.add(fish); bowl.position.set(0, 0.018, 0.36); bowl.visible = false; g.add(bowl);
  const hearts: THREE.Mesh[] = []; const hs = new THREE.Shape(); hs.moveTo(0, -0.025); hs.bezierCurveTo(-0.05, 0.005, -0.025, 0.04, 0, 0.018); hs.bezierCurveTo(0.025, 0.04, 0.05, 0.005, 0, -0.025); const hgeo = new THREE.ExtrudeGeometry(hs, { depth: 0.008, bevelEnabled: false }); const hm = new THREE.MeshBasicMaterial({ color: 0xff6a96, transparent: true }); for (let k = 0; k < 3; k++) { const h = new THREE.Mesh(hgeo, hm.clone()); h.visible = false; g.add(h); hearts.push(h); }

  // ---------- animation ----------
  type St = 'stand' | 'walk' | 'sit' | 'groom' | 'pet' | 'eat' | 'sleep' | 'stretch';
  const R = { st: 'stand' as St, t: 0, idle: 0, blink: 2, cmdT: 0, ph: 0, ear: 3, look: 0, lookT: 2, sit: 0, lie: 0 };
  const setLids = (k: number) => { for (const l of lids) l.scale.y = Math.max(0.001, k); };
  g.userData.ph = 0; g.userData.last = null; g.userData.stride = 0.16;
  g.userData.cmd = (st: St, dur: number) => { R.st = st; R.cmdT = dur; R.t = 0; };
  g.userData.isCat = true;
  g.userData.update = (dt: number, moving: boolean, dist: number, night: boolean) => {
    R.t += dt; if (R.cmdT > 0) { R.cmdT -= dt; if (R.cmdT <= 0) { R.st = 'sit'; R.idle = 0; bowl.visible = false; hearts.forEach((h) => (h.visible = false)); } }
    if (R.cmdT <= 0) { if (moving) { R.st = 'walk'; R.idle = 0; } else { R.idle += dt; if (R.st === 'walk') R.st = 'stand';
      if (R.st === 'stand' && R.idle > 3) R.st = Math.random() < 0.25 ? 'stretch' : 'sit';
      if (R.st === 'stretch' && R.idle > 5) R.st = 'sit';
      if (R.st === 'sit' && R.idle > 9 && Math.random() < dt * 0.2) { R.st = 'groom'; R.t = 0; }
      if (R.st === 'groom' && R.t > 4) { R.st = 'sit'; R.t = 0; }
      if (night && R.idle > 14 && R.st !== 'sleep') R.st = 'sleep'; } }
    // poses cibles (lissées)
    const want = { sit: 0, lie: 0 }; if (R.st === 'sit' || R.st === 'groom' || R.st === 'pet') want.sit = 1; if (R.st === 'sleep') want.lie = 1;
    R.sit += (want.sit - R.sit) * Math.min(1, dt * 4); R.lie += (want.lie - R.lie) * Math.min(1, dt * 2.5);
    if (moving) R.ph += dist * (2.2 / 0.16); const w = R.st === 'walk' ? 1 : 0;
    // corps : assis = buste relevé ; couché = tout contre le sol ; respiration
    const breathe = 1 + Math.sin(R.t * (R.st === 'sleep' ? 1.6 : 2.6)) * (R.st === 'sleep' ? 0.03 : 0.015);
    pivot.rotation.x = -0.7 * R.sit + (R.st === 'stretch' ? 0.25 * Math.min(1, R.idle - 3) : 0); pivot.position.y = Y - (Y - 0.075) * R.sit - (Y - 0.07) * R.lie + Math.abs(Math.sin(R.ph)) * 0.008 * w; body.scale.set(breathe, breathe, 1);
    pivot.position.z = -0.1 - 0.02 * R.sit;
    // pattes
    for (let n = 0; n < 4; n++) { const l = legs[n]; const back = n >= 2; let rx = Math.sin(R.ph + (n === 0 || n === 3 ? 0 : Math.PI)) * 0.5 * w;
      if (!back) { l.position.y = Y - 0.005 + 0.035 * R.sit - (Y - 0.07) * R.lie; l.scale.y = 1 + 0.2 * R.sit - 0.45 * R.lie; l.position.z = 0.15 - 0.07 * R.sit + 0.02 * R.lie; l.rotation.x = rx + 1.45 * R.lie; }
      else { l.rotation.x = rx - 1.35 * R.sit - 1.3 * R.lie; l.position.y = Y - 0.01 - (Y - 0.085) * R.sit - (Y - 0.075) * R.lie; l.position.z = -0.075 + 0.02 * R.sit; } }
    if (R.st === 'groom') { const lift = Math.min(1, R.t * 2); legs[1].rotation.x = -1.05 * lift + Math.sin(R.t * 10) * 0.08 * lift; legs[1].scale.y = 1.2 - 0.5 * lift; legs[1].position.y += 0.03 * lift; }
    if (R.st === 'stretch') { const k = Math.min(1, (R.idle - 3) * 1.5) * (1 - Math.max(0, R.idle - 4.5)); legs[0].rotation.x = -0.6 * k; legs[1].rotation.x = -0.6 * k; }
    // tête : regarde autour, s'incline pour manger / se lécher, ronronne
    R.lookT -= dt; if (R.lookT <= 0) { R.lookT = 1.5 + Math.random() * 3; R.look = (Math.random() - 0.5) * 1.1; }
    let hx = 0.7 * R.sit + Math.sin(R.ph * 2) * 0.05 * w, hy = (R.st === 'walk' ? 0 : R.look) * (1 - R.lie), hz = 0;
    if (R.st === 'eat') { hx = 1.15 + Math.sin(R.t * 9) * 0.08; hy = 0; }
    if (R.st === 'groom') { hx = 0.7 + 0.5 + Math.sin(R.t * 10) * 0.12; hy = 0.5; }
    if (R.st === 'pet') { hz = Math.sin(R.t * 2) * 0.25; hx = 0.7 * R.sit - 0.2; }
    if (R.st === 'sleep') { hx = 0.5; hy = 0.9; }
    head.rotation.x += (hx - 0.7 * R.sit - head.rotation.x) * Math.min(1, dt * 6); head.rotation.y += (hy - head.rotation.y) * Math.min(1, dt * 4); head.rotation.z += (hz - head.rotation.z) * Math.min(1, dt * 4);
    neck.rotation.x = 0.7 * R.sit + (R.st === 'eat' ? 0.35 : 0); neck.position.y = 0.065 - (R.st === 'eat' ? 0.04 : 0);   // la tête reste droite quand il est assis
    // yeux : clignement, yeux mi-clos de bonheur, fermés en dormant
    R.blink -= dt; let lid = 0; if (R.blink < 0.12) lid = 1 - Math.abs(R.blink - 0.06) / 0.06; if (R.blink <= 0) R.blink = 2 + Math.random() * 4;
    if (R.st === 'pet' || R.st === 'eat') lid = 0.75; if (R.st === 'sleep' || R.lie > 0.5) lid = 1; setLids(lid);
    // oreilles qui frémissent
    R.ear -= dt; const tw = R.ear < 0.2 ? Math.sin(R.ear * 60) * 0.25 : 0; if (R.ear <= 0) R.ear = 2 + Math.random() * 5; ears[0].rotation.z = 0.28 + tw; ears[1].rotation.z = -0.28 + (R.ear > 1 ? 0 : tw * 0.5);
    // queue : levée en marchant, posée en vague quand il est assis, frétillante quand on le caresse, enroulée quand il dort
    for (let k = 0; k < tail.length; k++) { const s = tail[k]; const wave = Math.sin(R.t * (R.st === 'pet' ? 9 : 2.2) - k * 0.6) * (R.st === 'pet' ? 0.12 : 0.18);
      const walkUp = k === 0 ? 1.35 : k < 5 ? 0.05 : -0.35;   // queue dressée, bout recourbé
      const rest = k === 0 ? -0.75 : 0.12;                    // au repos : tombe puis remonte un peu
      const sitC = k === 0 ? -0.2 : 0.02;                      // assis : posée au sol, enroulée sur le côté
      const petC = k === 0 ? 1.45 : k < 5 ? 0.02 : -0.25;
      const pose = R.st === 'pet' ? petC : w > 0 ? walkUp : R.sit > 0.5 ? sitC : rest;
      s.rotation.x += (pose - s.rotation.x) * Math.min(1, dt * 6); s.rotation.y = wave + (R.sit > 0.5 || R.lie > 0.3 ? 0.32 * Math.max(R.sit, R.lie) : 0); }
    // gamelle et cœurs
    bowl.visible = R.st === 'eat';
    hearts.forEach((h, k) => { h.visible = R.st === 'pet'; if (h.visible) { const t = (R.t * 0.6 + k / 3) % 1; h.position.set(Math.sin(k * 2 + t * 6) * 0.06, 0.34 + t * 0.32, 0.2); h.rotation.y = R.t * 2.5 + k; (h.material as THREE.MeshBasicMaterial).opacity = 1 - t; } });
  };
  g.scale.setScalar(1.35);   // un peu plus grand que nature : on le voit bien à côté des habitants
  return g;
}
