/*
 * Bot testeur — code qui tourne DANS la page du jeu (injecté par lancer.mjs).
 *
 * Le bot joue comme un vrai joueur : il pousse le joystick, se tourne, appuie sur Action,
 * lit les dialogues et clique sur les choix. Pendant ce temps, des « détecteurs » surveillent
 * tout ce qui cloche (chute sous le sol, mur invisible, objet qui flotte, fruit qui se téléporte,
 * dialogue bloqué, erreur JavaScript…) et des « statistiques de joueur » mesurent le ressenti
 * (temps d'attente à la pêche, bois gagné par minute, phrases répétées, actions sans effet…).
 *
 * Rien ici ne modifie le code du jeu : on ne fait que lire son état et simuler des entrées.
 * Quand une étape n'est pas faisable « au clavier », le bot utilise une fonction du jeu et
 * le note dans stats.raccourcis (pour que le rapport le dise honnêtement).
 */
(() => {
  if (window.__bots) return;
  const g = window.__game, M = window.__map, hAt = window.__hAt;
  const B = (window.__bots = {});

  // ---------- outils de base ----------
  let seed = 1;
  B.seed = (s) => { seed = (s >>> 0) || 1; };
  const rnd = (B.rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647));
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const now = () => performance.now() / 1000;
  const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
  const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const r1 = (v) => Math.round(v * 10) / 10;
  const W0 = M.toWorld(0, 0), W1 = M.toWorld(1, 1);
  const SX = W1.x - W0.x, SZ = W1.z - W0.z;
  const cellOf = (x, z) => ({ i: Math.round((x - W0.x) / SX), j: Math.round((z - W0.z) / SZ) });
  const cellKind = (x, z) => { const c = cellOf(x, z); if (c.i < 0 || c.j < 0 || c.i >= M.W || c.j >= M.H) return 'hors-carte'; return M.cell[M.idx(c.i, c.j)]; };
  const WATER = new Set(['sea', 'river', 'pond', 'hors-carte']);
  const where = () => (g.interior ? 'intérieur:' + (g.interiorBld?.kind ?? '?') : g.where === 'home' ? 'île' : 'voyage:' + (g.theme?.id ?? g.where));
  const P = () => ({ x: r1(g.pos.x), y: r1(g.pos.y), z: r1(g.pos.z), lieu: where() });
  const suitOn = () => !!(g.has?.('combi') && g.save.suitOn);
  const itemName = (id) => { try { return window.__dbg.itemDef(id).name; } catch { return id; } };

  // ---------- journal ----------
  const L = (B.log = {
    profil: '', debut: Date.now(), findings: {}, stats: {}, toasts: {}, dialogues: {}, choix: {}, raccourcis: {},
    etapes: [], blocages: [], timeline: [], frames: { n: 0, lents: 0, pire: 0, total: 0 }, erreursSafe: [],
  });
  const stat = (B.stat = (k, v = 1) => { L.stats[k] = (L.stats[k] ?? 0) + v; });
  const statMax = (k, v) => { L.stats[k] = Math.max(L.stats[k] ?? -Infinity, v); };
  const statList = (k, v) => { (L.stats[k] ??= []).push(r1(v)); };
  B.raccourci = (k) => { L.raccourcis[k] = (L.raccourcis[k] ?? 0) + 1; };
  B.etape = (nom) => { if (!L.etapes.some((e) => e.nom === nom)) L.etapes.push({ nom, t: Math.round(now() - B.t0) }); };
  /**
   * Un problème trouvé. gravite : 'bloquant' | 'bug' | 'gene' | 'idee'.
   * Les doublons (même type, même endroit à 3 m près) sont fusionnés et comptés.
   */
  const find = (B.find = (type, gravite, titre, details = {}, pos = P()) => {
    const key = type + '|' + titre + '|' + (pos ? Math.round(pos.x / 3) + ',' + Math.round(pos.z / 3) + ',' + pos.lieu : '');
    const f = L.findings[key];
    if (f) { f.n++; return f; }
    L.findings[key] = { type, gravite, titre, details, pos, n: 1, t: Math.round(now() - B.t0), profil: L.profil };
    return L.findings[key];
  });

  // ---------- espions : messages, dialogues ----------
  const norm = (s) => String(s ?? '').replace(/<[^>]+>/g, '').replace(/\d[\d\s ]*/g, '#').trim().slice(0, 140);
  const BAD_TEXT = /undefined|NaN|\[object|\$\{|null\b|Infinity/;
  const oToast = g.ui.toast.bind(g.ui);
  g.ui.toast = (msg, big, ...r) => {
    const t = typeof msg === 'string' ? msg : JSON.stringify(msg);
    const k = norm(t); L.toasts[k] = (L.toasts[k] ?? 0) + 1;
    if (/Petit souci/.test(t)) find('erreur', 'bug', 'Le jeu affiche une erreur : ' + t.slice(0, 160));
    if (BAD_TEXT.test(t)) find('texte', 'bug', 'Message avec un texte cassé : « ' + t.slice(0, 120) + ' »');
    L.timeline.push([Math.round(now() - B.t0), 'message', t.slice(0, 100)]);
    B.lastToast = t; B.lastToastT = now();
    return oToast(msg, big, ...r);
  };
  const oSay = g.ui.say.bind(g.ui);
  g.ui.say = (name, text, toy, mood, choices) => {
    const k = (name || '—') + ' : ' + norm(text);
    const d = (L.dialogues[k] ??= { n: 0, len: String(text ?? '').length, choix: (choices ?? []).map((c) => c[0]) });
    d.n++;
    if (BAD_TEXT.test(String(text))) find('texte', 'bug', `Dialogue cassé chez ${name || '?'} : « ${String(text).slice(0, 120)} »`);
    if (String(text).length > 260) find('dialogue', 'gene', `Réplique très longue (${String(text).length} caractères) chez ${name || '?'}`, { texte: String(text).slice(0, 200) }, null);
    L.timeline.push([Math.round(now() - B.t0), 'dialogue', (name || '') + ': ' + String(text).slice(0, 80)]);
    return oSay(name, text, toy, mood, choices);
  };

  // ---------- notifications de ramassage (en bas à droite, x1 → x2) ----------
  if (window.__ilePickup) {
    const oPick = window.__ilePickup;
    window.__ilePickup = (id, n) => {
      const r = oPick(id, n); stat('ramassages notifiés');
      const t0 = now(); const toastAvant = B.lastToastT ?? 0;
      setTimeout(() => {
        const box = document.querySelector('.pickups'); if (!box) { if (now() - B.t0 > 8) find('notification', 'bug', 'Ramassage sans notification en bas à droite', { objet: id }, null); return; }
        const rowsTxt = [...box.querySelectorAll('.pk')].filter((e) => !e.classList.contains('out')).map((e) => e.querySelector('.pk-nm')?.textContent ?? '');
        const nom = id === '__poufs' ? 'Poufs' : itemName(id);
        if (rowsTxt.filter((t) => t === nom).length > 1) find('notification', 'bug', `Deux lignes pour « ${nom} » au lieu d'un compteur x2`, {}, null);
        const rc = box.getBoundingClientRect(); if (rc.width && (rc.left < innerWidth * 0.45 || rc.top < innerHeight * 0.35)) find('notification', 'gene', 'Les notifications de ramassage ne sont pas en bas à droite', { rect: [Math.round(rc.left), Math.round(rc.top)] }, null);
        const bg = getComputedStyle(box).backgroundColor; if (bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) find('notification', 'gene', 'Les notifications de ramassage ont un fond (elle veut sans fond)', { fond: bg }, null);
        if ((B.lastToastT ?? 0) > toastAvant && (B.lastToastT ?? 0) - t0 < 0.4 && new RegExp(nom.slice(0, 5), 'i').test(B.lastToast ?? '')) find('notification', /attrap/i.test(B.lastToast ?? '') ? 'idee' : 'gene', `Une grande alerte s'affiche en plus de la notification pour « ${nom} »`, { alerte: B.lastToast }, null);
      }, 120);
      return r;
    };
  }

  // ---------- entrées « comme un joueur » ----------
  /** pousse le joystick dans une direction du MONDE (le jeu tourne selon la caméra, on compense) */
  B.stick = (wx, wz, run = false) => {
    const len = Math.hypot(wx, wz); if (len < 1e-6) { g.joy = { on: false, x: 0, y: 0 }; return; }
    wx /= len; wz /= len; const yw = g.interior ? 0 : g.camYaw ?? 0; const cy = Math.cos(yw), sy = Math.sin(yw);
    const k = run ? 1 : 0.8;
    g.joy = { on: true, x: (wx * cy - wz * sy) * k, y: (wx * sy + wz * cy) * k };
  };
  B.stop = () => { g.joy = { on: false, x: 0, y: 0 }; };
  B.face = (x, z) => { g.facing = Math.atan2(x - g.pos.x, z - g.pos.z); g.player.root.rotation.y = g.facing; };
  B.key = async (key, hold = 0.06) => {
    const code = key.length === 1 ? 'Key' + key.toUpperCase() : key; B.derniere = 'touche ' + key;
    dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true }));
    await sleep(hold);
    dispatchEvent(new KeyboardEvent('keyup', { key, code, bubbles: true }));
  };
  /** appuyer sur Action (comme Espace), en respectant l'anti-spam du jeu */
  B.act = async () => { await sleep(0.33); B.derniere = 'Action (outil ' + g.save.tool + ')'; try { g.ui.dialogOpen ? g.ui.advance() : g.action(); } catch (e) { find('erreur', 'bug', 'Action qui plante : ' + e.message); } await sleep(0.1); };
  B.tool = (id) => {
    if (!g.save.tools.includes(id)) { g.save.tools.push(id); B.raccourci('outil donné au bot : ' + id); }
    if (g.save.tool !== id) { g.setTool(id); }
    return g.save.tool === id;
  };
  B.has = (id) => g.save.inv.some((s) => s && s.id === id);
  B.count = (id) => g.save.inv.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);
  B.bagFull = () => g.save.inv.filter(Boolean).length >= g.save.bag;

  // ---------- dialogues ----------
  /** policy : 'premier' | 'hasard' | 'tout' | fonction(labels) → index */
  B.talkThrough = async (policy = 'premier', max = 30) => {
    let n = 0; const t0 = now();
    while (g.ui.dialogOpen && n < max) {
      n++;
      const txt = g.ui.fullText ?? '';
      const bs = [...document.querySelectorAll('.choices button')];
      if (bs.length) {
        const labels = bs.map((b) => b.textContent.trim());
        let k = 0;
        if (policy === 'hasard') k = Math.floor(rnd() * bs.length);
        else if (typeof policy === 'function') k = Math.max(0, Math.min(bs.length - 1, policy(labels) | 0));
        else { k = labels.findIndex((l) => !/plus tard|au revoir|non merci|rien|pas maintenant|laisser/i.test(l)); if (k < 0) k = 0; }
        const key = norm(txt).slice(0, 60) + ' → ' + labels[k]; L.choix[key] = (L.choix[key] ?? 0) + 1;
        const before = JSON.stringify([g.save.money, g.save.inv.length, g.placing ? 1 : 0, g.ui.panelKind, g.ui.queue?.length]);
        bs[k].click(); await sleep(0.5);
        const after = JSON.stringify([g.save.money, g.save.inv.length, g.placing ? 1 : 0, g.ui.panelKind, g.ui.queue?.length]);
        if (before === after && !g.ui.dialogOpen && !B.lastToastT || (before === after && !g.ui.dialogOpen && now() - B.lastToastT > 1)) stat('choix sans effet visible');
      } else { g.ui.advance(); await sleep(0.25 + rnd() * 0.4); }
      if (now() - t0 > 40) { find('dialogue', 'bloquant', 'Dialogue impossible à fermer (40 s)', { texte: txt.slice(0, 160) }); g.ui.closeDialog(); break; }
    }
    if (n >= max && g.ui.dialogOpen) { find('dialogue', 'bug', 'Dialogue en boucle (plus de ' + max + ' répliques)', { texte: (g.ui.fullText ?? '').slice(0, 160) }); g.ui.closeDialog(); }
    return n;
  };
  B.closePanels = async () => { for (let k = 0; k < 4 && (g.ui.panelKind || g.ui.blocking?.()); k++) { await B.key('Escape'); await sleep(0.2); } if (g.ui.blocking?.() && !g.ui.dialogOpen) { g.ui.closeAll?.(); } };

  // ---------- se déplacer ----------
  /**
   * Cause probable d'un blocage : on refait les mêmes tests que island.canStand, dans le même ordre,
   * pour dire CE QUI bloque (bâtiment, rambarde, case occupée, pente…). « case occupée sans objet »
   * = vrai mur invisible.
   */
  B.blockCause = (dx, dz, dist = 0.5) => {
    if (g.interior) return 'mur ou meuble (intérieur)';
    const x = g.pos.x + dx * dist, z = g.pos.z + dz * dist, I = g.island;
    for (const r of I.solids ?? []) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) { const b = I.buildings.find((b) => b.door && b.door.x > r.x0 - 3 && b.door.x < r.x1 + 3 && b.door.z > r.z0 - 3 && b.door.z < r.z1 + 3); return 'bâtiment' + (b ? ' ' + b.kind : ''); }
    for (const r of I.decks ?? []) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return 'terrasse/ponton (marche trop haute)';
    for (const b of I.bridgeList ?? []) { const rx = x - b.x0, rz = z - b.z0, t = rx * b.dx + rz * b.dz, sd = Math.abs(-rx * b.dz + rz * b.dx); if (t < -0.3 || t > b.len + 0.3 || sd > 1.35) continue; return sd < 0.46 ? 'pont (hauteur du tablier)' : 'pont (rambarde)'; }
    const c = cellOf(x, z); if (c.i < 0 || c.j < 0 || c.i >= M.W || c.j >= M.H) return 'bord de la carte';
    const k = M.idx(c.i, c.j), occ = I.occ?.[k];
    const ici = [...I.things.values()].filter((t) => t.i === c.i && t.j === c.j);
    const nom = (t) => ({ tree: 'arbre', rock: 'rocher', bush: 'buisson', fence: 'clôture', plant: 'plante posée', berry: 'buisson à baies' }[t.type] ?? t.type);
    if (occ === 3) {
      // case réservée à un bâtiment : est-ce que le bâtiment est vraiment là (dans sa boîte visible) ?
      const b = I.buildings.find((b) => c.i >= b.i && c.i < b.i + b.w && c.j >= b.j && c.j < b.j + b.h);
      if (b?.group) { const bx = (b.group.__box ??= boxOf(b.group)); if (x > bx.mn.x - 0.3 && x < bx.mx.x + 0.3 && z > bx.mn.z - 0.3 && z < bx.mx.z + 0.3) return 'bâtiment ' + b.kind; return 'MUR INVISIBLE autour du bâtiment ' + b.kind + ' (son emprise dépasse ses murs)'; }
      return 'CASE DE BÂTIMENT SANS BÂTIMENT (occ=3)';
    }
    if (occ === 1) return ici.length ? nom(ici[0]) : 'CASE BLOQUÉE SANS OBJET (occ=1)';
    if (occ === 2) return 'eau sous un pont';
    if (occ === 4) return 'objet posé (banc, lampadaire, déco…)';
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of I.things.values()) if (t.i === c.i + a && t.j === c.j + b && ['tree', 'rock', 'bush'].includes(t.type) && t.mesh && Math.hypot(t.mesh.position.x - x, t.mesh.position.z - z) < ({ tree: 0.75, rock: 0.62, bush: 0.55 })[t.type]) return nom(t);
    const kind = M.cell[k];
    if (WATER.has(kind)) return 'eau';
    const y = hAt(x, z); const pente = Math.max(Math.abs(hAt(x + 0.18, z) - hAt(x - 0.18, z)), Math.abs(hAt(x, z + 0.18) - hAt(x, z - 0.18))) / 0.36;
    if (kind === 'cliff') return 'falaise';
    if (Math.abs(y - g.pos.y) > 0.5) return 'marche trop haute (' + r1(y - g.pos.y) + ' m)';
    if (pente > 0.42) return 'pente trop raide sans falaise visible';
    for (const n of g.npcs) if (n.toy.root.visible && dist2(n.toy.root.position, { x, z }) < 0.8) return 'personnage';
    if (window.__ileBlk?.(x, z)) return 'décor solide (mur, muret, étal, clôture…)';
    if (I.canStand(x, z, g.pos.y, suitOn()).ok) return 'rien (le jeu dit que la place est libre : objet posé, clôture ou carte de collisions ?)';
    return 'rien de visible';
  };
  /**
   * Marche vers (x,z). Contourne les obstacles en tâtonnant (comme un joueur), abandonne après `timeout`.
   * Retourne true si arrivé à moins de `range`.
   */
  B.walkTo = async (x, z, { range = 1.0, timeout = 25, run = rnd() < 0.5, label = '' } = {}) => {
    const t0 = now(); let lastP = g.pos.clone(), lastT = now(), detour = 0, detourUntil = 0, blocks = 0;
    const startLieu = where();
    while (now() - t0 < timeout) {
      if (where() !== startLieu) { B.stop(); return false; }
      if (g.ui.dialogOpen) { B.stop(); await B.talkThrough(); }
      if (g.ui.blocking?.()) { await B.closePanels(); }
      const dx = x - g.pos.x, dz = z - g.pos.z, d = Math.hypot(dx, dz);
      if (d < range) { B.stop(); stat('trajets réussis'); return true; }
      let a = Math.atan2(dx, dz);
      if (now() < detourUntil) a += detour;
      B.stick(Math.sin(a), Math.cos(a), run);
      await sleep(0.1);
      if (now() - lastT > 0.5) {
        const moved = dist2(g.pos, lastP);
        if (moved < 0.08 && !g.busy && !g.fishing && !g.moveAnim && !g.ui.blocking?.()) {
          blocks++; stat('blocages contre un obstacle');
          let cause = B.blockCause(Math.sin(a), Math.cos(a), 0.3); if (/^rien/.test(cause)) cause = B.blockCause(Math.sin(a), Math.cos(a), 0.55);
          L.blocages.push({ ...P(), cause });
          if (/CASE|MUR INVISIBLE|rien de visible/.test(cause)) find('collision', 'bug', 'Mur invisible : ' + cause, {});
          else if (/^rien/.test(cause)) find('collision', 'gene', 'Bloqué alors que le jeu dit la place libre (à vérifier sur la capture)', {});
          if (/pente trop raide/.test(cause)) find('collision', 'gene', 'Fausse pente : une pente bloque le joueur sans contour de falaise', { cause });
          if (blocks >= 6 && (await B.escapeCheck())) return false;
          detour = (rnd() < 0.5 ? -1 : 1) * (0.7 + rnd() * 1.4); detourUntil = now() + 0.6 + rnd() * 0.9;
        }
        lastP = g.pos.clone(); lastT = now();
      }
    }
    B.stop(); stat('trajets abandonnés');
    if (label) { (L.stats.inaccessibles ??= []).push(label); }
    return false;
  };
  /** le personnage peut-il encore bouger ? Teste 8 directions. Sinon → coincé (vrai bug). */
  B.escapeCheck = async () => {
    const p0 = g.pos.clone();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; B.stick(Math.sin(a), Math.cos(a)); await sleep(0.35); if (dist2(g.pos, p0) > 0.15) { B.stop(); return false; } }
    B.stop();
    if (g.ui.blocking?.() || g.busy || g.fishing || g.seat) return false;
    find('collision', 'bloquant', 'Personnage complètement coincé (ne peut aller dans aucune direction)', { cause: B.blockCause(0, 1) });
    B.etape('coincé');
    return true;
  };
  /** se placer à côté d'une chose et la regarder */
  B.approach = async (pos, dist = 1.0, opts = {}) => {
    const a = Math.atan2(g.pos.x - pos.x, g.pos.z - pos.z) + (rnd() - 0.5) * 0.6;
    const ok = await B.walkTo(pos.x + Math.sin(a) * dist, pos.z + Math.cos(a) * dist, { range: 0.45, timeout: 20, ...opts });
    // comme un joueur : on avance encore un peu vers la chose jusqu'à la toucher
    const t1 = now(); while (dist2(g.pos, pos) > dist && now() - t1 < 0.8) { B.stick(pos.x - g.pos.x, pos.z - g.pos.z); await sleep(0.05); }
    B.stop(); B.face(pos.x, pos.z); await sleep(0.15);
    return ok || dist2(g.pos, pos) < dist + 0.8;
  };
  B.things = (type) => [...g.island.things.values()].filter((t) => t.type === type && t.mesh);
  B.nearestThing = (type, filt = () => true) => B.things(type).filter(filt).sort((a, b) => dist2(a.mesh.position, g.pos) - dist2(b.mesh.position, g.pos))[0];
  B.enterBuilding = async (b) => {
    if (g.interior) await B.leave();
    B.derniere = 'entrer dans ' + b.kind; const d = b.door; const ok = await B.walkTo(d.x, d.z + 0.2, { range: 0.6, timeout: 30, label: 'porte ' + b.kind });
    const t0 = now();
    while (!g.interior && now() - t0 < 4) { B.stick(-(Math.sin(0)), -1); await sleep(0.2); if (g.ui.dialogOpen) await B.talkThrough(); }
    B.stop();
    if (!g.interior && ok) { B.face(d.x, d.z - 1); await B.act(); await sleep(1.5); }
    if (!g.interior) { stat('entrées ratées'); find('batiment', 'gene', `Difficile d'entrer dans « ${b.kind} » en marchant vers la porte`, {}, { x: r1(d.x), y: 0, z: r1(d.z), lieu: 'île' }); B.raccourci('entrer par la fonction du jeu'); g.enter(b); await sleep(2.5); }
    if (g.interior) stat('entrées réussies');
    return !!g.interior;
  };
  B.leave = async () => {
    if (!g.interior) return true; const I = g.interior; const t0 = now();
    // la porte est au milieu du mur du fond (+z) : on revient au milieu puis on pousse vers la porte
    while (g.interior && now() - t0 < 25) {
      if (g.ui.dialogOpen) await B.talkThrough();
      if (g.ui.blocking?.()) await B.closePanels();
      const dx = B.intOrigin.x - g.pos.x;
      B.stick(Math.abs(dx) > 0.4 ? Math.sign(dx) : 0, 1, true);
      await sleep(0.2);
    }
    B.stop();
    if (g.interior) { find('batiment', 'bug', `Impossible de ressortir de « ${I.kind} » en marchant vers la porte`); B.raccourci('sortir par la fonction du jeu'); g.exitInterior(); await sleep(2.5); }
    return !g.interior;
  };

  // ---------- détecteurs qui tournent à chaque image ----------
  B.t0 = now();
  B.intOrigin = { x: 3000, z: 3000 };   // INT_ORIGIN du jeu (world/interior.ts) : les intérieurs sont construits loin de l'île
  let prev = g.pos.clone(), prevLieu = where(), prevT = now(), badStand = 0, airT = 0, dlgT = 0, lastNpcCheck = 0, lastHideCheck = 0;
  const watchedDrops = new Map();
  const oFrame = g.frame.bind(g);
  g.frame = () => {
    const a = performance.now(); oFrame(); const ms = performance.now() - a;
    const F = L.frames; F.n++; F.total += ms; if (ms > 50) F.lents++; F.pire = Math.max(F.pire, ms);
    if (ms > 300 && now() - B.t0 > 5) { const f = find('lenteur', ms > 1000 ? 'bug' : 'gene', ms > 1000 ? 'Le jeu se fige plus d\'une seconde' : 'Le jeu saccade (une image prend plus de 0,3 s)', {}, null); (f.details.ms ??= []).length < 8 && f.details.ms.push(Math.round(ms)); (f.details.pendant ??= []).length < 8 && f.details.pendant.push(B.derniere ?? '?'); }
    try { B.tick(); } catch (e) { (L.erreursBot ??= []).push(String(e.message)); }
  };
  B.tick = () => {
    if (!g.started) return;
    const t = now(), dt = t - prevT; prevT = t;
    const p = g.pos, lieu = where();
    if (!isFinite(p.x + p.y + p.z)) { find('position', 'bloquant', 'Position du joueur invalide (NaN)'); return; }
    // téléportation inattendue (hors portes / échelles / voyages)
    const jump = dist2(p, prev);
    if (lieu === prevLieu && !g.interior && jump > 2.5 && !g.moveAnim && !g.entering && !g.exiting && !g.traveling && !B.expectTeleport) {
      find('position', 'bug', `Le joueur a été téléporté de ${r1(jump)} m d'un coup`, { de: { x: r1(prev.x), z: r1(prev.z) }, message: B.lastToast && t - B.lastToastT < 1 ? B.lastToast : '' });
    }
    if (lieu !== prevLieu && g.interior) { B.intX = p.x; B.intZ = p.z; stat('changements de lieu'); }
    prev = p.clone(); prevLieu = lieu;
    // dehors : sol, obstacles, eau
    if (!g.interior && g.island && !g.moveAnim && g.where === 'home') {
      const st = g.island.canStand(p.x, p.z, p.y, true);
      const ground = hAt(p.x, p.z);
      if (p.y < ground - 0.5 && !g.swimming) find('position', 'bug', 'Le joueur passe sous le sol');
      if (st.ok && Math.abs(p.y - st.y) > 0.7 && !g.swimming) { airT += dt; if (airT > 0.6) find('position', 'bug', p.y > st.y ? 'Le joueur flotte en l\'air' : 'Le joueur est enfoncé dans le sol', { ecart: r1(p.y - st.y) }); } else airT = 0;
      if (!st.ok) { badStand += dt; if (badStand > 0.5) { find('collision', 'bug', 'Le joueur se retrouve DANS un obstacle : ' + B.blockCause(0, 0, 0), { derniereAction: B.derniere ?? '' }); badStand = -30; } } else badStand = 0;
      if (g.swimming && !suitOn()) find('eau', 'bug', 'Le joueur nage sans combinaison équipée (interdit)');
    }
    // dialogue qui reste ouvert
    if (g.ui.dialogOpen) { dlgT += dt; if (dlgT > 60) { find('dialogue', 'bloquant', 'Dialogue resté ouvert plus d\'une minute'); dlgT = 0; } } else dlgT = 0;
    // fruits / objets qui tombent : chute animée ou téléportation ?
    for (const d of g.island?.drops ?? []) {
      if (!watchedDrops.has(d)) watchedDrops.set(d, { first: d.mesh.position.clone(), last: d.mesh.position.clone(), chemin: 0, from: d.from?.clone?.(), to: d.to?.clone?.(), ys: [d.mesh.position.y], t0: t, id: d.id, done: false });
      const w = watchedDrops.get(d); if (w.done) continue;
      w.ys.push(d.mesh.position.y); w.chemin += d.mesh.position.distanceTo(w.last); w.last.copy(d.mesh.position);
      if (d.t >= 1 || t - w.t0 > 3) {
        w.done = true; stat('objets tombés observés');
        const ground = hAt(d.mesh.position.x, d.mesh.position.z);
        const top = Math.max(...w.ys), startH = w.first.y - hAt(w.first.x, w.first.z);
        if (w.chemin < 0.15 || w.ys.length < 3) find('chute', 'gene', `« ${itemName(d.id)} » apparaît par terre sans aucune animation (téléporté)`, { hauteurDepart: r1(startH), images: w.ys.length, chemin: r1(w.chemin) }, { x: r1(d.mesh.position.x), y: r1(ground), z: r1(d.mesh.position.z), lieu });
        else if (w.from && w.to && dist2(w.from, w.to) > 0.3 && w.from.y - ground > 1.2) stat('chutes animées depuis un arbre');
        const gap = d.mesh.position.y - ground;
        if (gap > 0.45) find('flottant', 'bug', `« ${itemName(d.id)} » reste en l'air après sa chute (${r1(gap)} m)`, {}, { x: r1(d.mesh.position.x), y: r1(d.mesh.position.y), z: r1(d.mesh.position.z), lieu });
        if (gap < -0.25) find('flottant', 'bug', `« ${itemName(d.id)} » s'enfonce dans le sol après sa chute`, {}, { x: r1(d.mesh.position.x), y: r1(d.mesh.position.y), z: r1(d.mesh.position.z), lieu });
        if (WATER.has(cellKind(d.mesh.position.x, d.mesh.position.z))) find('chute', 'bug', `« ${itemName(d.id)} » tombe dans l'eau (impossible à ramasser)`, {}, { x: r1(d.mesh.position.x), y: 0, z: r1(d.mesh.position.z), lieu });
      }
    }
    // personnages : dans les murs, dans l'eau, sous le sol (toutes les 2 s)
    if (t - lastNpcCheck > 2 && !g.interior && g.where === 'home') {
      lastNpcCheck = t;
      for (const n of g.npcs) {
        const q = n.toy.root.position; if (!n.toy.root.visible) continue;
        const pos = { x: r1(q.x), y: r1(q.y), z: r1(q.z), lieu: 'île' };
        const st = g.island.canStand(q.x, q.z, q.y, false);
        if (!st.ok && !n.staff) find('pnj', 'bug', `${n.name ?? n.id} est dans un obstacle ou dans l'eau`, { cause: WATER.has(cellKind(q.x, q.z)) ? 'eau' : 'obstacle' }, pos);
        const gy = hAt(q.x, q.z); if (q.y < gy - 0.4) find('pnj', 'bug', `${n.name ?? n.id} est enfoncé dans le sol`, {}, pos);
        if (q.y > gy + 1.2 && st.ok && Math.abs(q.y - st.y) > 0.6) find('pnj', 'bug', `${n.name ?? n.id} flotte en l'air`, {}, pos);
      }
    }
    // joueur caché par un bâtiment / un arbre (toutes les 3 s)
    if (t - lastHideCheck > 3 && !g.interior && g.camera && g.where === 'home') {
      lastHideCheck = t; B.hiddenCheck();
    }
  };
  B.hiddenCheck = () => {
    const cam = g.camera; if (!cam) return;
    const head = g.pos.clone(); head.y += 1.0;
    const dir = head.clone().sub(cam.position); const len = dir.length(); dir.normalize();
    const targets = [];
    for (const b of g.island.buildings) if (b.group && dist2(b.door, g.pos) < 18) targets.push(['bâtiment ' + b.kind, b.group]);
    for (const t of g.island.things.values()) if (t.type === 'tree' && t.mesh && dist2(t.mesh.position, g.pos) < 8) targets.push(['arbre', t.mesh]);
    if (!targets.length) return;
    // test par boîtes englobantes (three.js est minifié dans le HTML, on évite d'en dépendre)
    for (const [nom, obj] of targets) {
      if (!obj.visible) continue;
      const box = (obj.__box ??= boxOf(obj));
      if (segHitsBox(cam.position, dir, len - 0.6, box)) { stat('secondes joueur caché'); find('camera', 'gene', `Le joueur est caché derrière : ${nom}`, {}); break; }
    }
  };
  function boxOf(o) { const mn = { x: Infinity, y: Infinity, z: Infinity }, mx = { x: -Infinity, y: -Infinity, z: -Infinity }; o.updateWorldMatrix?.(true, true); o.traverse((c) => { if (!c.geometry || !c.visible) return; c.geometry.boundingBox || c.geometry.computeBoundingBox(); const bb = c.geometry.boundingBox; if (!bb) return; for (let k = 0; k < 8; k++) { const v = bb.min.clone(); v.x = k & 1 ? bb.max.x : bb.min.x; v.y = k & 2 ? bb.max.y : bb.min.y; v.z = k & 4 ? bb.max.z : bb.min.z; v.applyMatrix4(c.matrixWorld); for (const a of ['x', 'y', 'z']) { mn[a] = Math.min(mn[a], v[a]); mx[a] = Math.max(mx[a], v[a]); } } }); return { mn, mx }; }
  B.boxOf = boxOf;
  function segHitsBox(o, d, len, { mn, mx }) { let t0 = 0, t1 = len; for (const a of ['x', 'y', 'z']) { if (Math.abs(d[a]) < 1e-9) { if (o[a] < mn[a] || o[a] > mx[a]) return false; continue; } let ta = (mn[a] - o[a]) / d[a], tb = (mx[a] - o[a]) / d[a]; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) return false; } return true; }

  // ---------- scan de l'île : objets flottants, enfoncés, dans l'eau ----------
  B.scanIle = () => {
    if (g.interior || g.where !== 'home') return 0;
    let n = 0; const skip = new Set(['bridge', 'dig', 'money']);
    const check = (nom, obj, extra = {}) => {
      obj.updateWorldMatrix?.(true, true);
      const { mn, mx } = boxOf(obj); if (!isFinite(mn.y)) return;
      const cx = (mn.x + mx.x) / 2, cz = (mn.z + mx.z) / 2;
      const hx = Math.min(0.35, (mx.x - mn.x) / 3), hz = Math.min(0.35, (mx.z - mn.z) / 3);
      const gs = [hAt(cx, cz), hAt(cx - hx, cz - hz), hAt(cx + hx, cz - hz), hAt(cx - hx, cz + hz), hAt(cx + hx, cz + hz)];
      const gMax = Math.max(...gs), gMin = Math.min(...gs);
      const pos = { x: r1(cx), y: r1(mn.y), z: r1(cz), lieu: 'île' };
      const onDeck = g.island.decks?.some((r) => cx > r.x0 - 0.5 && cx < r.x1 + 0.5 && cz > r.z0 - 0.5 && cz < r.z1 + 0.5) || B.things('bridge').some((b) => dist2(b.mesh.position, { x: cx, z: cz }) < 3.5);
      n++;
      if (!onDeck && mn.y - gMax > 0.12) find('flottant', mn.y - gMax > 0.4 ? 'bug' : 'gene', `${nom} flotte au-dessus du sol (${r1(mn.y - gMax)} m)`, extra, pos);
      if (mx.y < gMin + 0.05) find('flottant', 'bug', `${nom} est complètement enterré`, extra, pos);
      const k = cellKind(cx, cz); if (WATER.has(k) && !onDeck && k !== 'hors-carte') find('placement', 'bug', `${nom} est posé dans l'eau (${k})`, extra, pos);
      if (k === 'cliff') find('placement', 'gene', `${nom} est posé sur une falaise`, extra, pos);
    };
    for (const t of g.island.things.values()) { if (!t.mesh || skip.has(t.type)) continue; check({ tree: 'Arbre', rock: 'Rocher', weed: 'Mauvaise herbe', berry: 'Buisson à baies', bush: 'Buisson', flower: 'Fleur', plant: 'Plante' }[t.type] ?? t.type, t.mesh, { type: t.type, kind: t.data?.kind }); }
    for (const [id, o] of g.island.objs ?? []) { const m = o.mesh ?? o.group ?? (o.isObject3D ? o : null); if (m) check('Objet posé ' + (o.id ?? id), m); }
    for (const b of g.island.buildings) if (b.group) {
      const { mn } = boxOf(b.group); const gy = hAt(b.door.x, b.door.z);
      if (mn.y - gy > 0.35) find('flottant', 'bug', `Bâtiment ${b.kind} surélevé au-dessus du sol (${r1(mn.y - gy)} m)`, {}, { x: r1(b.door.x), y: r1(mn.y), z: r1(b.door.z), lieu: 'île' });
    }
    // arbres trop près des bâtiments, rochers dans les arbres
    const trees = B.things('tree');
    for (const t of trees) for (const r of g.island.solids ?? []) { const q = t.mesh.position; if (q.x > r.x0 - 0.6 && q.x < r.x1 + 0.6 && q.z > r.z0 - 0.6 && q.z < r.z1 + 0.6) { find('placement', 'gene', 'Arbre dans l\'emprise d\'un bâtiment (ou de sa clôture)', {}, { x: r1(q.x), y: 0, z: r1(q.z), lieu: 'île' }); break; } }
    // insectes et poissons mal placés
    for (const b of g.bugs ?? []) { const q = b.mesh.position; if (q.y < hAt(q.x, q.z) - 0.3) find('placement', 'bug', `Insecte « ${b.c?.name} » sous le sol`, {}, { x: r1(q.x), y: r1(q.y), z: r1(q.z), lieu: 'île' }); }
    for (const f of g.fishSh ?? []) { const q = f.base ?? f.mesh.position; let eau = false; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (WATER.has(cellKind(q.x + a, q.z + b))) eau = true; if (!eau) find('placement', 'bug', `Ombre de poisson hors de l'eau`, { kind: f.kind }, { x: r1(q.x), y: 0, z: r1(q.z), lieu: 'île' }); }
    return n;
  };

  // ---------- résumé pour le lanceur ----------
  B.rapport = () => {
    L.fin = Date.now();
    L.etat = { argent: g.save.money, sac: g.save.inv.filter(Boolean).map((s) => s.id + '×' + s.n), musee: Object.keys(g.shared?.museum ?? {}).length, batiments: g.island?.buildings.map((b) => b.kind), quete: safeQ(), lieu: where(), erreursJeu: [...(g.safeErr ?? [])] };
    return JSON.parse(JSON.stringify(L));
  };
  const safeQ = () => { try { return g.questSummary(); } catch { return ''; } };
  B.quete = safeQ;
  B.where = where; B.cellKind = cellKind; B.P = P; B.sleep = sleep; B.now = now; B.pick = pick; B.dist2 = dist2; B.statList = statList; B.statMax = statMax; B.suitOn = suitOn; B.itemName = itemName; B.WATER = WATER;
})();
