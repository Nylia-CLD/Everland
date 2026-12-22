/*
 * Examen « comme un vrai joueur » — code injecté dans la page par examen.mjs.
 * Ici : seulement des MESURES (tailles, caméra, objets coupés, gels). Les touches et la souris
 * sont envoyées depuis examen.mjs avec le vrai clavier / la vraie souris du navigateur.
 * Rien ne modifie le jeu, sauf la position du joueur et de la caméra pour prendre des photos
 * (c'est dit dans le rapport).
 */
(() => {
  if (window.__exam) return;
  const g = window.__game, hAt = window.__hAt;
  const X = (window.__exam = {});
  const V = g.pos.constructor;
  const r2 = (v) => Math.round(v * 100) / 100;

  // ---------- gels : notre propre compteur d'images + celui du jeu ----------
  X.gels = []; X.framesJeu = 0; X.contextePerdu = 0;
  let last = performance.now();
  const hist = []; const tick = () => { const t = performance.now(); const gap = t - last; last = t; const s = [...hist].sort((a, b) => a - b), med = s.length ? s[s.length >> 1] : 50; if (gap > Math.max(1500, med * 4) && !document.hidden) X.gels.push({ ms: Math.round(gap), image: Math.round(med), quand: X.etape ?? '', t: Math.round(t / 1000) }); hist.push(gap); if (hist.length > 60) hist.shift(); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  const oFrame = g.frame.bind(g); g.frame = (...a) => { X.framesJeu++; return oFrame(...a); };
  g.renderer.domElement.addEventListener('webglcontextlost', () => { X.contextePerdu++; });
  X.etat = () => ({
    dialogue: !!g.ui.dialogOpen, texte: (g.ui.fullText ?? '').slice(0, 140), choix: [...document.querySelectorAll('.choices button')].map((b) => b.textContent.trim()),
    bloque: !!g.ui.blocking?.(), panneau: g.ui.panelKind ?? null, frames: X.framesJeu, interieur: g.interior?.kind ?? null, outil: g.save.tool,
    souci: [...document.querySelectorAll('.toast, .toasts > *')].map((e) => e.textContent).filter((t) => /souci|erreur/i.test(t)).slice(0, 2),
  });


  // ---------- pixels réellement affichés (lus juste après le dessin) ----------
  let demande = null;
  const oRender = g.renderer.render.bind(g.renderer);
  g.renderer.render = (sc, cam) => {
    oRender(sc, cam);
    if (demande && sc === g.scene) {
      const gl = g.renderer.getContext(), Wc = gl.drawingBufferWidth, Hc = gl.drawingBufferHeight, px = new Uint8Array(4);
      let sombre = 0, n = 0; const bg = g.scene.background?.isColor ? g.scene.background : null; let fond = 0;
      for (let a = 0; a < 32; a++) for (let b = 0; b < 18; b++) {
        gl.readPixels(Math.floor((a + 0.5) * Wc / 32), Math.floor((b + 0.5) * Hc / 18), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); n++;
        const l = 0.3 * px[0] + 0.59 * px[1] + 0.11 * px[2]; if (l < 40) sombre++;
        if (bg && Math.abs(px[0] - bg.r * 255) < 14 && Math.abs(px[1] - bg.g * 255) < 14 && Math.abs(px[2] - bg.b * 255) < 14) fond++;
      }
      const r = demande; demande = null; r({ sombre: Math.round((sombre / n) * 100), fond: Math.round((fond / n) * 100) });
    }
  };
  X.pixels0 = () => new Promise((r) => { demande = r; setTimeout(() => { if (demande === r) { demande = null; r(null); } }, 3000); });

  /** analyse de la vraie capture d'écran (PNG en base64) : part d'image presque noire */
  X.analyse = async (b64) => {
    const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 36; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, 64, 36);
    const d = cx.getImageData(0, 0, 64, 36).data; let sombre = 0; for (let i = 0; i < d.length; i += 4) if (Math.max(d[i], d[i + 1], d[i + 2]) < 34) sombre++;  // vide : presque noir (les murs sombres du musée ne comptent pas)
    return { sombre: Math.round((sombre / (64 * 36)) * 100) };
  };
  // ---------- boîtes englobantes ----------
  const corners = (bb) => { const r = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) r.push(new V(x, y, z)); return r; };
  const visibleChain = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  /** boîte d'un objet en coordonnées monde (meshes visibles seulement) */
  X.box = (obj, skip) => {
    obj.updateMatrixWorld(true);
    const min = new V(Infinity, Infinity, Infinity), max = new V(-Infinity, -Infinity, -Infinity); let n = 0;
    obj.traverse((m) => {
      if (skip && skip(m)) return;
      if (!m.isMesh || !m.geometry || !visibleChain(m)) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      for (const c of corners(m.geometry.boundingBox)) { c.applyMatrix4(m.matrixWorld); min.min(c); max.max(c); n++; }
    });
    if (!n) return null;
    return { min, max, size: new V(max.x - min.x, max.y - min.y, max.z - min.z) };
  };
  const maxDim = (b) => (b ? Math.max(b.size.x, b.size.y, b.size.z) : 0);
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  const inSlot = (m) => { for (let p = m; p; p = p.parent) if (p === g.player.toolSlot || p === g.player.held) return true; return false; };
  X.tailleJoueur = () => { const b = X.box(g.player.root, inSlot); return b ? r2(b.size.y) : 1; };

  // ---------- téléporter le joueur (pour les photos et les mesures) ----------
  X.place = (x, z, yaw) => {
    const y = g.interior ? g.pos.y : hAt(x, z);
    g.pos.set(x, y, z); g.player.root.position.copy(g.pos); if (yaw != null) { g.player.root.rotation.y = yaw; g.facing = yaw; }
    g.joy.on = false;
  };
  let camLibre = null;
  /** caméra posée à la main (photo) ; X.camJeu() rend la main au jeu */
  X.camPhoto = (px, py, pz, tx, ty, tz) => {
    if (!camLibre) { camLibre = g.updateCamera; g.updateCamera = () => {}; }
    g.camera.position.set(px, py, pz); g.camera.lookAt(tx, ty, tz); g.camera.near = 0.05; g.camera.updateProjectionMatrix();
  };
  X.camJeu = () => { if (camLibre) { g.updateCamera = camLibre; camLibre = null; } };

  // ---------- 1. tailles : fruits dans l'arbre / au sol, tous les objets, outils en main ----------
  X.arbresFruits = () => {
    const par = {};
    for (const t of g.island.things.values()) if (t.type === 'tree' && t.data?.fruit && t.mesh && !par[t.data.fruit]) {
      const FG = t.mesh.getObjectByName('fruits'); par[t.data.fruit] = { cle: t.i + ',' + t.j, x: t.mesh.position.x, z: t.mesh.position.z, n: FG?.children.length ?? 0 };
    }
    return par;
  };
  X.mesureArbre = (cle) => {
    const t = [...g.island.things.values()].find((q) => q.type === 'tree' && q.i + ',' + q.j === cle);
    const FG = t?.mesh.getObjectByName('fruits');
    const tailles = FG ? FG.children.map((c) => maxDim(X.box(c))).filter((v) => v > 0) : [];
    const arbre = X.box(t.mesh, (m) => { for (let p = m; p; p = p.parent) if (p === FG) return true; return false; });
    return { dansArbre: r2(med(tailles)), nb: tailles.length, hauteurArbre: arbre ? r2(arbre.size.y) : 0 };
  };
  X.secouer = (cle) => {
    const t = [...g.island.things.values()].find((q) => q.type === 'tree' && q.i + ',' + q.j === cle);
    delete g.island.edits['shook:' + t.i + ',' + t.j];
    const p = t.mesh.position; X.place(p.x, p.z + 1.4, Math.PI); g.shake(t);
  };
  X.mesureSol = (id) => {
    const ds = g.island.drops.filter((d) => d.id === id && (d.t == null || d.t >= 1));  // d.t >= 1 : chute finie
    return ds.map((d) => { const b = X.box(d.mesh); if (!b) return null; const sol = hAt(d.mesh.position.x, d.mesh.position.z); return { taille: r2(maxDim(b)), bas: r2(b.min.y - sol), haut: r2(b.max.y - sol) }; }).filter(Boolean);
  };
  X.viderSol0 = 1;

  /** vrai test : on fait tomber des objets comme le jeu (island.drop) sur une zone d'herbe dégagée */
  X.lacher = (ids) => {
    const M = window.__map, occ = new Set([...g.island.things.values()].map((t) => t.i + ',' + t.j));
    let best = null; for (let j = 4; j < M.H - 10 && !best; j++) for (let i = 4; i < M.W - 20; i++) { let ok = true; for (let a = -1; a <= 17 && ok; a++) for (let b = -1; b <= 7 && ok; b++) { const k = M.idx(i + a, j + b); if (M.cell[k] !== 'grass' || occ.has((i + a) + ',' + (j + b)) || M.level[k] !== M.level[M.idx(i, j)]) ok = false; } if (ok) { best = { i, j }; break; } }
    if (!best) return 0; const V3 = g.pos.constructor; X.viderSol();
    ids.forEach((id, k) => { const w = M.toWorld(best.i + (k % 8) * 2, best.j + (Math.floor(k / 8) % 3) * 2); /* une case vide entre deux objets : aucun voisin */ const y = hAt(w.x, w.z); try { g.island.drop(id, new V3(w.x, y + 1.6, w.z), new V3(w.x, y + 0.1, w.z), 1); } catch (e) { /* */ } });
    const w0 = M.toWorld(best.i, best.j); X.place(w0.x + 3.5, w0.z + 3.2); return ids.length;
  };
  /** une grande zone d'herbe sans rien autour (pour les photos de près) */
  X.zoneLibre = () => {
    const M = window.__map, occ = new Set([...g.island.things.values()].map((t) => t.i + ',' + t.j));
    const bat = g.island.buildings.map((b) => b.door);
    for (let j = 6; j < M.H - 6; j++) for (let i = 6; i < M.W - 6; i++) { let ok = true; for (let a = -4; a <= 4 && ok; a++) for (let b = -4; b <= 4 && ok; b++) { const k = M.idx(i + a, j + b); if (M.cell[k] !== 'grass' || occ.has((i + a) + ',' + (j + b)) || M.level[k] !== M.level[M.idx(i, j)]) ok = false; } if (ok) { const w = M.toWorld(i, j); if (bat.every((d) => !d || Math.hypot(d.x - w.x, d.z - w.z) > 9)) return w; } }
    return null;
  };
  X.chutesEnCours = () => g.island.drops.filter((d) => d.t != null && d.t < 1).length;
  X.mesureLaches = () => g.island.drops.filter((d) => d.t == null || d.t >= 1).map((d) => { const b = X.box(d.mesh); if (!b) return null; const sol = hAt(d.mesh.position.x, d.mesh.position.z); return { id: d.id, taille: r2(maxDim(b)), bas: r2(b.min.y - sol), haut: r2(b.max.y - sol) }; }).filter(Boolean);
  X.viderSol = () => { for (const d of g.island.drops.splice(0)) d.mesh.parent?.remove(d.mesh); };
  /** tous les objets du jeu, construits comme quand ils tombent par terre (itemMesh × 1,3) */
  X.tousLesObjets = () => {
    const D = window.__dbg, out = [];
    for (const it of (Array.isArray(D.ITEMS) ? D.ITEMS : Object.values(D.ITEMS))) {
      const id = it.id; const def = D.itemDef(id); let m = null;
      try { m = D.itemMesh(id, def); } catch (e) { out.push({ id, nom: def?.name, kind: def?.kind, erreur: String(e.message) }); continue; }
      if (!m) continue; m.scale.multiplyScalar(1.3); m.updateMatrixWorld(true);
      const b = X.box(m); out.push({ id, nom: def?.name, kind: def?.kind ?? def?.cat ?? def?.type ?? '?', taille: r2(maxDim(b)), haut: b ? r2(b.size.y) : 0, bas: b ? r2(b.min.y) : 0 });
    }
    return out;
  };
  X.outils = () => g.save.tools.filter((t) => t && t !== 'none');
  X.mesureOutil = (t) => {
    g.setTool ? g.setTool(t) : g.player.setTool(t);
    g.player.root.updateMatrixWorld(true);
    const b = X.box(g.player.toolSlot); const H = X.tailleJoueur();
    const h = new V(); g.player.hand.getWorldPosition(h);
    let main = Infinity; // distance main → objet (0 = la main touche l'outil)
    if (b) { const c = new V(Math.max(b.min.x, Math.min(h.x, b.max.x)), Math.max(b.min.y, Math.min(h.y, b.max.y)), Math.max(b.min.z, Math.min(h.z, b.max.z))); main = c.distanceTo(h); }
    const tete = X.box(g.player.head);
    let dansTete = 0; if (b && tete) { const ix = Math.max(0, Math.min(b.max.x, tete.max.x) - Math.max(b.min.x, tete.min.x)), iy = Math.max(0, Math.min(b.max.y, tete.max.y) - Math.max(b.min.y, tete.min.y)), iz = Math.max(0, Math.min(b.max.z, tete.max.z) - Math.max(b.min.z, tete.min.z)); dansTete = ix * iy * iz / Math.max(1e-6, tete.size.x * tete.size.y * tete.size.z); }
    // points de l'outil dans la tête (sphère de la tête) ou devant le visage
    const hm = g.player.headMesh ?? g.player.head; const hb = X.box(hm); let dedans = 0, visage = 0, tot = 0;
    if (hb) {
      const c = new V((hb.min.x + hb.max.x) / 2, (hb.min.y + hb.max.y) / 2, (hb.min.z + hb.max.z) / 2), R = Math.min(hb.size.x, hb.size.y, hb.size.z) / 2;
      const fwd = new V(Math.sin(g.player.root.rotation.y), 0, Math.cos(g.player.root.rotation.y)); const v = new V();
      g.player.toolSlot.traverse((m) => { if (!m.isMesh || !m.geometry?.attributes?.position) return; const P = m.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 400));
        for (let i = 0; i < P.count; i += st) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); tot++; const d = v.clone().sub(c); if (d.length() < R * 0.92) dedans++; else { const av = d.dot(fwd); const lat = d.clone().addScaledVector(fwd, -av).length(); if (av > 0 && av < R * 1.6 && lat < R * 0.6) visage++; } } });
    }
    return { outil: t, taille: r2(maxDim(b)), rapport: r2(maxDim(b) / H), main: r2(main), dansTete: r2(tot ? dedans / tot : 0), devantVisage: r2(tot ? visage / tot : 0), bas: b ? r2(b.min.y - g.pos.y) : 0 };
  };

  // ---------- 2. objets coupés par la caméra (plan proche) ----------
  X.coupes = () => {
    const cam = g.camera; cam.updateMatrixWorld(true); const inv = cam.matrixWorldInverse.clone().copy(cam.matrixWorld).invert();
    const near = cam.near, out = [];
    g.scene.traverse((m) => {
      if (!m.isMesh || !m.geometry || !visibleChain(m) || m.material?.visible === false) return;
      for (let p = m; p; p = p.parent) if (p === g.player.root) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const cs = corners(m.geometry.boundingBox).map((c) => c.applyMatrix4(m.matrixWorld));
      const w = { min: new V(Infinity, Infinity, Infinity), max: new V(-Infinity, -Infinity, -Infinity) }; cs.forEach((c) => { w.min.min(c); w.max.max(c); });
      const dim = Math.max(w.max.x - w.min.x, w.max.y - w.min.y, w.max.z - w.min.z);
      if (dim > 3.5 || dim < 0.08) return;  // sols, murs, plafonds : toujours « coupés », normal
      const depth = cs.map((c) => -c.clone().applyMatrix4(inv).z);
      const dmin = Math.min(...depth), dmax = Math.max(...depth);
      if (!(dmin < near + 0.02 && dmax > near)) return;
      // une partie devant le plan proche doit être à l'écran
      const vis = cs.filter((c, k) => depth[k] > near).some((c) => { const q = c.clone().project(cam); return Math.abs(q.x) < 1.05 && Math.abs(q.y) < 1.05; });
      if (!vis) return;
      let nom = ''; for (let p = m; p && !nom; p = p.parent) nom = p.name || p.userData?.id || p.userData?.kind || '';
      out.push({ nom: nom || m.geometry.type, centre: [r2((w.min.x + w.max.x) / 2), r2((w.min.y + w.max.y) / 2), r2((w.min.z + w.max.z) / 2)], taille: r2(dim), coupe: r2(Math.max(0, near - dmin)) });
    });
    return { near: r2(near), camY: r2(cam.position.y), objets: out };
  };
  X.batimentsAvecInterieur = () => g.island.buildings.filter((b) => b.kind !== 'hydravion').map((b, k) => ({ k, kind: b.kind }));
  X.entrer = (k) => { const b = g.island.buildings.filter((q) => q.kind !== 'hydravion')[k]; if (g.interior) g.exitInterior(); g.enter(b); };
  X.piece = () => { const I = g.interior; if (!I) return null; return { kind: I.kind, w: I.w ?? 10, d: I.d ?? 10, ox: 3000, oz: 3000 }; };


  // ---------- 4. matières : chaque outil sur chaque matière (son, geste, effet, message) ----------
  X.ev = null;
  // tous les sons du jeu passent par la carte son du navigateur : on compte chaque son qui démarre
  if (window.AudioScheduledSourceNode && !AudioScheduledSourceNode.prototype.__exam) { const o = AudioScheduledSourceNode.prototype.start; AudioScheduledSourceNode.prototype.start = function (...a) { if (X.ev) X.ev.audio++; return o.apply(this, a); }; AudioScheduledSourceNode.prototype.__exam = 1; }
  const oPlay = g.sfx.play.bind(g.sfx); g.sfx.play = (n, ...r) => { if (X.ev) X.ev.sons.push(n); return oPlay(n, ...r); };
  const oAct = g.player.act.bind(g.player); g.player.act = (n, ...r) => { if (X.ev) X.ev.gestes.push(n); return oAct(n, ...r); };
  const oToast2 = g.ui.toast.bind(g.ui); g.ui.toast = (m, ...r) => { if (X.ev) X.ev.messages.push(String(m).slice(0, 90)); return oToast2(m, ...r); };
  X.debutEv = () => { X.ev = { audio: 0, sons: [], gestes: [], messages: [], objets0: g.scene.children.length, drops0: g.island.drops.length, things0: g.island.things.size }; };
  X.finEv = () => { const e = X.ev; X.ev = null; let maxObj = 0; e.effets = Math.max(0, g.scene.children.length - e.objets0); e.tombes = g.island.drops.length - e.drops0; e.change = g.island.things.size - e.things0; e.dialogue = !!g.ui.dialogOpen; return e; };
  X.cibles = () => {
    const M = window.__map, T = [...g.island.things.values()];
    const occ = new Set(T.map((t) => t.i + ',' + t.j));
    const libre = (i, j, r = 1) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (occ.has((i + a) + ',' + (j + b))) return false; return true; };
    const L = []; const pres = g.pos;
    const plusProche = (arr) => arr.sort((a, b) => Math.hypot(a.x - pres.x, a.z - pres.z) - Math.hypot(b.x - pres.x, b.z - pres.z))[0];
    const cellules = (k, f = () => true) => { const r = []; for (let j = 2; j < M.H - 2; j += 1) for (let i = 2; i < M.W - 2; i += 1) if (M.cell[M.idx(i, j)] === k && f(i, j)) { const w = M.toWorld(i, j); r.push({ i, j, x: w.x, z: w.z }); } return r; };
    // sol devant soi : on se place sur la case voisine (sud) et on regarde vers le nord
    const sol = (nom, c) => c && L.push({ matiere: nom, x: c.x, z: c.z + 1.0, cx: c.x, cz: c.z });
    sol('herbe', plusProche(cellules('grass', (i, j) => libre(i, j, 2) && M.cell[M.idx(i, j + 1)] === 'grass' && M.level[M.idx(i, j)] === M.level[M.idx(i, j + 1)])));
    sol('sable', plusProche(cellules('sand', (i, j) => libre(i, j, 2) && M.cell[M.idx(i, j + 1)] === 'sand' && M.cell[M.idx(i, j - 1)] === 'sand' && M.cell[M.idx(i, j - 2)] === 'sand')));
    const mer = plusProche(cellules('sea', (i, j) => M.cell[M.idx(i, j + 1)] === 'sand' && libre(i, j + 1, 1)));
    if (mer) L.push({ matiere: 'eau (mer)', x: mer.x, z: mer.z + 1.0, cx: mer.x, cz: mer.z });
    const ch = plusProche(T.filter((t) => t.type === 'path' && t.mesh).map((t) => ({ x: t.mesh.position.x, z: t.mesh.position.z })));
    sol('chemin posé', ch);
    const arbre = plusProche(T.filter((t) => t.type === 'tree' && t.mesh && !['stump', 'palm', 'bamboo'].includes(t.data?.kind)).map((t) => ({ x: t.mesh.position.x, z: t.mesh.position.z + 1.25, cx: t.mesh.position.x, cz: t.mesh.position.z })));
    if (arbre) L.push({ matiere: 'arbre', ...arbre });
    const souche = plusProche(T.filter((t) => t.type === 'tree' && t.data?.kind === 'stump' && t.mesh).map((t) => ({ x: t.mesh.position.x, z: t.mesh.position.z + 1.1, cx: t.mesh.position.x, cz: t.mesh.position.z })));
    if (souche) L.push({ matiere: 'souche', ...souche });
    const roc = plusProche(T.filter((t) => t.type === 'rock' && t.mesh).map((t) => ({ x: t.mesh.position.x, z: t.mesh.position.z + 1.1, cx: t.mesh.position.x, cz: t.mesh.position.z })));
    if (roc) L.push({ matiere: 'caillou', ...roc });
    const fl = plusProche(T.filter((t) => t.type === 'flower' && t.mesh).map((t) => ({ x: t.mesh.position.x, z: t.mesh.position.z + 0.9, cx: t.mesh.position.x, cz: t.mesh.position.z })));
    if (fl) L.push({ matiere: 'fleur', ...fl });
    const b = g.island.buildings.find((q) => q.kind === 'boutique' || q.kind === 'house');
    if (b && g.island.wallRect) { const r = g.island.wallRect(b); const x0 = r.x0 ?? r.minX ?? r[0], x1 = r.x1 ?? r.maxX ?? r[2], z0 = r.z0 ?? r.minZ ?? r[1], z1 = r.z1 ?? r.maxZ ?? r[3]; if ([x0, x1, z0, z1].every((v) => typeof v === 'number')) L.push({ matiere: 'mur de bâtiment', x: x1 + 0.6, z: (z0 + z1) / 2, cx: x1 - 0.5, cz: (z0 + z1) / 2 }); }
    return L;
  };
  X.viser = (c, outil) => { X.place(c.x, c.z); const yaw = Math.atan2(c.cx - c.x, c.cz - c.z); g.player.root.rotation.y = yaw; g.facing = yaw; if (g.save.tool !== outil) { g.setTool ? g.setTool(outil) : g.player.setTool(outil); }  // setTool sur l'outil déjà en main le range (bascule)
    for (let i = 0; i < 6; i++) g.ui.closeDialog?.(); };

  // ---------- 3. caméra autour des obstacles ----------
  X.cam = () => { const c = g.camera.position, t = g.player.root.position; return { yaw: g.camYaw, cx: c.x, cy: c.y, cz: c.z, tx: t.x, ty: t.y, tz: t.z, d: Math.hypot(c.x - t.x, c.z - t.z), h: c.y - t.y, az: Math.atan2(c.x - t.x, c.z - t.z) }; };
  X.spotsCamera = () => {
    const L = [];
    for (const b of g.island.buildings) { if (b.kind === 'hydravion' || !b.door) continue; L.push({ nom: 'à côté de ' + b.kind, x: b.door.x + 1.2, z: b.door.z + 1.6 }); }
    const arbres = [...g.island.things.values()].filter((t) => t.type === 'tree' && t.mesh && t.data?.kind !== 'stump');
    for (const t of arbres.filter((_, k) => k % Math.max(1, Math.floor(arbres.length / 5)) === 0).slice(0, 5)) L.push({ nom: 'sous un arbre (' + t.data?.kind + ')', x: t.mesh.position.x + 1.1, z: t.mesh.position.z + 0.4 });
    return L;
  };
})();
