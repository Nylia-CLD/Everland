// ===== Corrections du 21/12 : notifications de ramassage, gravité des objets qui tombent, carte de collisions =====
// (copie de conception/retours/corrections34.js ; importé par main.ts)
import { hullPoints, lowOf, restPose } from '../world/pose';
(function () {
  // ---------- notifications de ramassage (en bas à droite, sans fond) ----------
  let box = null; const rows = new Map(); const LIFE = 3600;
  const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
  function ensureBox() {
    if (box && box.isConnected) return box;
    box = document.createElement('div'); box.className = 'pickups'; document.body.append(box); return box;
  }
  function makeIcon(id) {
    const P = window.__ilePick; const w = document.createElement('span'); w.className = 'pk-ic';
    try {
      if (id === '__poufs') w.innerHTML = P.icon('coin', 26);
      else { w.innerHTML = P.thumb(id, 'pk-th'); later(() => P.fill(w)); }   // icône 3D dessinée hors de l'image en cours (évitait un gel de 1 à 2 s au 1er ramassage d'un objet)
    } catch (e) { w.textContent = (P && P.def && P.def(id)?.icon) || ''; }
    return w;
  }
  // exécute quand le navigateur est libre (au plus tard 1,2 s après)
  const later = (f) => (window.requestIdleCallback ? requestIdleCallback(() => { try { f(); } catch (e) {} }, { timeout: 1200 }) : setTimeout(() => { try { f(); } catch (e) {} }, 120));
  // pré-dessine en douceur les icônes des objets les plus ramassés, une par moment libre, pour que le 1er ramassage ne fasse pas saccader le jeu
  const WARM = ['bois', 'pierre', 'branche', 'bambou', 'herbe', 'buisson', 'pomme', 'orange', 'poire', 'peche', 'cerise', 'coco', 'argile', 'fer', 'or', 'coquillage', 'fossile', 'pepite', 'fraise', 'framboise'];
  let warmed = false;
  function warm() {
    if (warmed || !window.__ilePick || !live()) return; warmed = true;
    const P = window.__ilePick; const ids = WARM.filter((id) => { try { return !!P.def(id); } catch (e) { return false; } });
    const step = () => { const id = ids.shift(); if (!id) return; const s = document.createElement('span'); s.innerHTML = P.thumb(id, 'pk-th'); try { P.fill(s); } catch (e) {} setTimeout(() => later(step), 250); };
    setTimeout(() => later(step), 4000);
  }
  setInterval(warm, 2000);
  function nameOf(id, n) {
    if (id === '__poufs') return 'Poufs';
    try { return window.__ilePick.def(id).name; } catch (e) { return id; }
  }
  window.__ilePickup = function (id, n) {
    try {
      n = Number(n) || 1; if (!window.__ilePick || !live()) return;
      ensureBox(); let r = rows.get(id);
      if (r && r.el.isConnected && !r.el.classList.contains('out')) {
        r.n += n; r.num.textContent = 'x' + fmt(r.n);
        r.el.classList.remove('bump'); void r.el.offsetWidth; r.el.classList.add('bump');
        box.append(r.el);   // la dernière ligne mise à jour passe en bas
      } else {
        const el = document.createElement('div'); el.className = 'pk';
        const num = document.createElement('b'); num.className = 'pk-n'; num.textContent = 'x' + fmt(n);
        const nm = document.createElement('span'); nm.className = 'pk-nm'; nm.textContent = nameOf(id, n);
        el.append(makeIcon(id), num, nm); box.append(el);
        r = { el, num, n, timer: 0 }; rows.set(id, r);
        while (box.children.length > 5) { const f = box.firstElementChild; for (const [k, v] of rows) if (v.el === f) rows.delete(k); f.remove(); }
      }
      clearTimeout(r.timer); const rr = r;
      rr.timer = setTimeout(() => { rr.el.classList.add('out'); setTimeout(() => { rr.el.remove(); if (rows.get(id) === rr) rows.delete(id); }, 450); }, LIFE);
    } catch (e) { console.warn('pickup', e); }
  };

  // ---------- prêt : on n'anime pas les chutes pendant le chargement de l'île ----------
  let ready = 0;
  const poll = setInterval(() => { if (window.__game && window.__game.started) { ready = Date.now(); clearInterval(poll); } }, 500);
  const live = () => ready && Date.now() - ready > 3000;


  // ---------- collisions « physiques » : tout ce qui est solide entre les genoux et la tête bloque ----------
  // On dessine une fois (et après chaque changement de bâtiment) une carte 2D au 10 cm près de tout ce qui est
  // construit sur l'île : murs, murets, piliers, étals, jardinières, clôtures du camping, phare, gros rochers décoratifs…
  // Le corps du personnage (rayon 0,28 m) ne peut pas entrer dans ces zones. Les objets posés, arbres, rochers,
  // buissons et ponts gardent leurs propres collisions.
  const CELL = 0.1, X0 = -90, Z0 = -90, N = 1800, BODY = 0.28, LOW = 0.22, HIGH = 1.35;
  let raw = null, dil = null, sig = '', building = false;
  const gi = (x, z) => { const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
  window.__ileBlk = function (x, z) { if (!dil) return false; const k = gi(x, z); return k >= 0 && dil[k] === 1; };
  const SKIPNAME = /water|eau|jet|flame|glow|foam|cascade|smoke|fumee|bee|sway|flower|fleur|leaf|leaves|feuill|grass|herbe|lamp_/i;
  function rebuild() {
    const g = window.__game, I = g && g.island, H = window.__hAt; if (!I || !H || !I.scene) return;
    const t0 = performance.now(); building = true;
    const skip = new Set(); for (const t of I.things.values()) skip.add(t.mesh); for (const o of I.objs.values()) skip.add(o.mesh); for (const d of I.drops) skip.add(d.mesh);
    const r = new Uint8Array(N * N);
    const decks = I.decks || [];
    const doors = I.buildings.map((b) => { const dx = b.group.position.x - b.door.x, dz = b.group.position.z - b.door.z, L = Math.hypot(dx, dz) || 1; return { x: b.door.x, z: b.door.z, ux: dx / L, uz: dz / L }; });
    const freeAt = (x, z) => { for (const d of decks) if (x > d.x0 - 0.05 && x < d.x1 + 0.05 && z > d.z0 - 0.05 && z < d.z1 + 0.05) return true;
      for (const d of doors) { const hx = x - d.x, hz = z - d.z, a = hx * d.ux + hz * d.uz, l = Math.abs(hx * d.uz - hz * d.ux); if (a > -0.9 && a < 1.7 && l < 0.8) return true; } return false; };
    const V = g.pos.constructor; const A = new V(), B = new V(), C = new V(), P = new V();
    const M4 = I.scene.matrixWorld.constructor; const im = new M4(), wm = new M4();
    const mark = (x, y, z, gy) => { if (y < gy + LOW || y > gy + HIGH) return; const k = gi(x, z); if (k < 0 || r[k]) return; if (freeAt(x, z)) return; r[k] = 1; };
    const tri = (a, b, c) => {
      const ymin = Math.min(a.y, b.y, c.y), ymax = Math.max(a.y, b.y, c.y);
      const cx = (a.x + b.x + c.x) / 3, cz = (a.z + b.z + c.z) / 3; const g0 = H(cx, cz);
      if (ymax < g0 + LOW - 0.6 || ymin > g0 + HIGH + 0.6) return;
      const e = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)); const n = Math.min(80, Math.max(1, Math.ceil(e / 0.07)));
      const big = e > 0.6;
      for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
        const fu = u / n, fv = v / n; P.set(a.x + (b.x - a.x) * fu + (c.x - a.x) * fv, a.y + (b.y - a.y) * fu + (c.y - a.y) * fv, a.z + (b.z - a.z) * fu + (c.z - a.z) * fv);
        mark(P.x, P.y, P.z, big ? H(P.x, P.z) : g0);
      }
    };
    I.scene.updateMatrixWorld(true);
    const meshes = [];
    for (const top of I.scene.children) { if (skip.has(top) || top.isLight) continue; top.traverse((m) => { if (!m.isMesh || !m.visible) return; if (SKIPNAME.test(m.name || '')) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat && mat.transparent && mat.opacity < 0.5) return; let p = m, hid = false; while (p) { if (p.visible === false) { hid = true; break; } p = p.parent; } if (!hid) meshes.push(m); }); }
    let tris = 0;
    for (const m of meshes) {
      const geo = m.geometry, pos = geo.attributes.position; if (!pos) continue; const idx = geo.index;
      if (!geo.boundingBox) geo.computeBoundingBox();
      const cnt = m.isInstancedMesh ? m.count : 1;
      for (let q = 0; q < cnt; q++) {
        if (m.isInstancedMesh) { m.getMatrixAt(q, im); wm.multiplyMatrices(m.matrixWorld, im); } else wm.copy(m.matrixWorld);
        // boîte entière hors de la bande genoux-tête : on saute tout le maillage
        const bb = geo.boundingBox.clone().applyMatrix4(wm); const gc = H((bb.min.x + bb.max.x) / 2, (bb.min.z + bb.max.z) / 2);
        if (bb.max.y < gc + LOW - 0.6 || bb.min.y > gc + HIGH + 0.6) continue;
        if (bb.max.x - bb.min.x > 60 || bb.max.z - bb.min.z > 60) continue;   // sol, mer…
        const nt = idx ? idx.count / 3 : pos.count / 3; tris += nt;
        for (let t = 0; t < nt; t++) {
          const i0 = idx ? idx.getX(3 * t) : 3 * t, i1 = idx ? idx.getX(3 * t + 1) : 3 * t + 1, i2 = idx ? idx.getX(3 * t + 2) : 3 * t + 2;
          A.fromBufferAttribute(pos, i0).applyMatrix4(wm); B.fromBufferAttribute(pos, i1).applyMatrix4(wm); C.fromBufferAttribute(pos, i2).applyMatrix4(wm);
          tri(A, B, C);
        }
      }
    }
    // élargir de la taille du corps
    const d = new Uint8Array(N * N); const RC = Math.ceil(BODY / CELL); const disk = [];
    for (let a = -RC; a <= RC; a++) for (let b = -RC; b <= RC; b++) if (a * a + b * b <= RC * RC) disk.push(b * N + a);
    for (let j = RC; j < N - RC; j++) for (let i = RC; i < N - RC; i++) { const k = j * N + i; if (!r[k]) continue; for (const o of disk) d[k + o] = 1; }
    raw = r; dil = d; building = false;
    window.__ileBlkInfo = { ms: Math.round(performance.now() - t0), meshes: meshes.length, tris };
  }
  window.__ileBlkRebuild = rebuild;
  const signature = () => { const I = window.__game?.island; if (!I || !I.scene) return ''; return (I.solids ? I.solids.length : 0) + '|' + I.buildings.map((b) => b.id + ':' + b.group.position.x.toFixed(1) + ',' + b.group.position.z.toFixed(1) + ':' + (b.look || '')).join(';') + '|' + (I.edits?.['camping:lvl'] ?? '') + (I.edits?.['camping:size'] ?? ''); };
  setInterval(() => { try { if (!ready || building) return; if (window.__game.interior) return; const s = signature(); if (s && s !== sig) { sig = s; rebuild(); } } catch (e) { console.warn('collisions', e); building = false; } }, 2500);

  // ---------- gravité des objets qui tombent (fruits, branches, minerais…) ----------
  const G = 9.8;   // la hauteur au repos vient de la forme de l'objet (world/pose.ts), plus d'une valeur fixe de 10 cm
  // quand l'image rame, la chute suit le temps réel (petits pas de 0,05 s au plus) : avant, l'objet restait en l'air au ralenti
  window.__ileDropStep = function (d, dt, hAt) { for (let r = Math.min(dt, 0.5); r > 1e-6 && d.t < 1; r -= 0.05) dropStep(d, Math.min(r, 0.05), hAt); };
  const dropStep = function (d, dt, hAt) {
    const m = d.mesh;
    if (!d.ph) {   // initialisation
      d.ph = 1; d.pts = hullPoints(m); d.q = restPose(d.pts, !!d.upright, Math.random() * 6.28); d.gy = d.to.y - 0.1; d.to.y = d.gy + lowOf(d.pts, d.q); d.p = d.from.clone(); d.age = 0; d.bounces = 0;
      const drop = d.from.y - d.to.y; const hx = d.to.x - d.from.x, hz = d.to.z - d.from.z;
      d.fallStraight = d.fall || drop > 1.2;   // tombé d'un arbre : chute verticale, puis roule
      if (d.fallStraight) { d.vy = 0; d.vx = 0; d.vz = 0; }
      else {   // projeté (rocher…) : petit saut en cloche jusqu'à sa place
        const vy0 = 2.6, h = Math.max(-0.5, d.from.y - d.to.y); const T = (vy0 + Math.sqrt(vy0 * vy0 + 2 * G * h)) / G;
        d.vy = vy0; d.vx = hx / T; d.vz = hz / T;
      }
      d.rx = (Math.random() - 0.5) * 6; d.rz = (Math.random() - 0.5) * 6;
    }
    d.age += dt; const p = d.p;
    d.vy -= G * dt; p.x += d.vx * dt; p.y += d.vy * dt; p.z += d.vz * dt;
    const low = lowOf(d.pts, m.quaternion); let ground = hAt(p.x, p.z) + low;
    // vers la fin, on vise exactement la case d'arrivée (pour ne pas finir dans un objet)
    const toDist = Math.hypot(d.to.x - p.x, d.to.z - p.z);
    if (toDist < 0.35) ground = ground + (d.gy + low - ground) * (1 - toDist / 0.35);
    if (p.y <= ground) {
      p.y = ground;
      if (d.vy < -0.9 && d.bounces < 3) {   // rebond amorti
        d.bounces++; d.vy = -d.vy * (d.bounces === 1 ? 0.32 : 0.25);
        if (d.fallStraight && d.bounces === 1) {   // après l'impact, roule jusqu'à sa place
          const T = 2 * d.vy / G + 0.25; d.vx = (d.to.x - p.x) / T; d.vz = (d.to.z - p.z) / T;
        } else { d.vx *= 0.55; d.vz *= 0.55; }
      } else {   // au sol : glisse/roule jusqu'à la case prévue puis s'arrête
        d.vy = 0; const k = Math.min(1, dt * 7);
        p.x += (d.to.x - p.x) * k; p.z += (d.to.z - p.z) * k; d.vx *= 0.8; d.vz *= 0.8;
        m.quaternion.slerp(d.q, Math.min(1, dt * 9));   // se couche dans sa position de repos
        if ((toDist < 0.03 && m.quaternion.angleTo(d.q) < 0.03) || d.age > 3) { p.copy(d.to); d.t = 1; }
      }
    }
    m.position.copy(p);
    const sp = Math.hypot(d.vx, d.vz);
    if (d.t < 1 && d.vy !== 0 && (p.y > ground + 0.01 || sp > 0.05)) { m.rotation.x += d.rx * dt * (0.4 + sp); m.rotation.z += d.rz * dt * (0.4 + sp); }
    if (d.t >= 1 || d.age > 4) { m.position.copy(d.to); m.quaternion.copy(d.q); d.t = 1; }   // sécurité
  };

  // ---------- fruits restants vus par l'autre joueur : ils tombent au lieu de disparaître ----------
  window.__ileFruitFall = function (island, group) {
    if (!group) return;
    if (!live()) { group.removeFromParent(); return; }
    const scene = island.scene; const hAt = window.__hAt; if (!scene || !hAt) { group.removeFromParent(); return; }
    group.parent && group.parent.updateMatrixWorld(true);
    const list = [...group.children]; group.name = 'fruits_tombent';
    for (const f of list) { scene.attach(f); f.userData.__fall = { vy: -Math.random() * 0.5, b: 0, t: 0, pts: hullPoints(f) }; }
    group.removeFromParent();
    let last = performance.now();
    const step = () => {
      const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now; let alive = 0;
      for (const f of list) {
        const s = f.userData.__fall; if (!s) continue; s.t += dt;
        const g = hAt(f.position.x, f.position.z) + lowOf(s.pts, f.quaternion);
        if (s.b < 3) { s.vy -= G * dt; f.position.y += s.vy * dt; f.rotation.x += dt * 3; if (f.position.y <= g) { f.position.y = g; if (s.vy < -0.9) { s.b++; s.vy = -s.vy * 0.3; } else s.b = 3; } alive++; }
        else if (s.t < 4.5) { alive++; if (s.t > 3.5) f.scale.multiplyScalar(1 - dt * 3); }   // il reste un instant au sol puis l'autre joueur le ramasse
        else { f.removeFromParent(); f.userData.__fall = null; }
      }
      if (alive) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
})();
