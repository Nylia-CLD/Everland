/*
 * Les profils de bots : chacun joue d'une façon différente.
 * Chaque profil est une fonction async qui joue jusqu'à B.finAt (temps réel, en secondes).
 * Ajouter un profil : écrire une fonction ici + l'ajouter dans PROFILS de lancer.mjs.
 */
(() => {
  const B = window.__bots, g = window.__game;
  const { sleep, now, pick, dist2, stat, find, statList } = { ...B, stat: B.stat, find: B.find };
  const rnd = B.rnd;
  const vivant = () => now() < B.finAt && !B.arret;
  const inv = () => g.save.inv.filter(Boolean).map((s) => s.id + ':' + s.n).join(',');
  const gained = (before) => { const m = {}; for (const s of g.save.inv) if (s) m[s.id] = (m[s.id] ?? 0) + s.n; for (const s of before) if (s) m[s.id] = (m[s.id] ?? 0) - s.n; return Object.fromEntries(Object.entries(m).filter(([, v]) => v > 0)); };
  const snap = () => g.save.inv.filter(Boolean).map((s) => ({ ...s }));
  const T = (B.timer = (k, t0) => statList('durée ' + k, now() - t0));

  // ================== activités de base (réutilisées par plusieurs profils) ==================
  const A = (B.activites = {});

  /** ramasse les objets tombés autour (fruits, bois, pierres…) en marchant dessus */
  A.ramasser = async (rayon = 6) => {
    for (let k = 0; k < 8; k++) {
      const d = (g.island.drops ?? []).filter((d) => d.t >= 1 && dist2(d.mesh.position, g.pos) < rayon).sort((a, b) => dist2(a.mesh.position, g.pos) - dist2(b.mesh.position, g.pos))[0];
      if (!d) return;
      const t0 = now(); const n0 = g.island.drops.length;
      await B.walkTo(d.mesh.position.x, d.mesh.position.z, { range: 0.35, timeout: 8 });
      await sleep(0.4);
      if (g.island.drops.includes(d)) { stat('objets au sol impossibles à ramasser'); if (B.bagFull()) stat('ramassage refusé : sac plein'); else find('ramassage', 'gene', `Objet au sol que le joueur n'arrive pas à ramasser (${B.itemName(d.id)})`, {}, { x: Math.round(d.mesh.position.x * 10) / 10, y: 0, z: Math.round(d.mesh.position.z * 10) / 10, lieu: B.where() }); return; }
      T('ramasser un objet', t0); void n0;
    }
  };

  A.secouer = async () => {
    const tr = B.nearestThing('tree', (t) => t.data?.fruit && !g.island.edits['shook:' + t.i + ',' + t.j]);
    if (!tr) { stat('aucun arbre à fruits disponible'); return false; }
    if (g.save.tool !== 'none') g.setTool(g.save.tool);
    const t0 = now(); if (!(await B.approach(tr.mesh.position, 1.05))) return false;
    const d0 = g.island.drops.length; await B.act(); await sleep(1.6);
    if (g.island.drops.length > d0) { stat('arbres secoués avec succès'); T('secouer un arbre', t0); await A.ramasser(); return true; }
    stat('secouages sans résultat'); return false;
  };

  A.couper = async () => {
    if (!B.tool(g.save.tools.includes('axe') ? 'axe' : 'axe_pierre')) { stat('hache impossible à prendre'); return false; }
    const tr = B.nearestThing('tree', (t) => t.data?.kind !== 'stump'); if (!tr) { stat('plus aucun arbre'); return false; }
    const kind = tr.data?.kind ?? '?';
    const t0 = now(), before = snap(), m0 = g.save.money; if (!(await B.approach(tr.mesh.position, 1.05))) return false;
    let coups = 0; const there = () => g.island.things.has(tr.key);
    for (; coups < 6 && there(); coups++) { await B.act(); await sleep(0.55); }
    await sleep(0.8); await A.ramasser(4);
    const got = gained(before); const nb = Object.values(got).reduce((a, b) => a + b, 0);
    statList('coups de hache par arbre', coups); stat('bois récolté', nb); stat('arbres frappés');
    if (!there()) stat('arbres abattus');
    stat('arbres frappés : ' + kind); stat('bois obtenu : ' + kind, nb);
    if (!nb && g.save.money === m0) { stat('coups de hache sans rien obtenir'); if (!B.lastToastT || now() - B.lastToastT > 8) find('outil', 'idee', `La hache sur un arbre « ${kind} » ne donne rien et n'affiche aucun message`, {}, null); }
    T('couper un arbre', t0);
    return nb > 0;
  };

  A.rocher = async () => {
    const rk = B.nearestThing('rock'); if (!rk) return false;
    B.tool('shovel'); const t0 = now(), before = snap();
    if (!(await B.approach(rk.mesh.position, 1.25))) return false;
    for (let k = 0; k < 4; k++) { await B.act(); await sleep(0.6); }
    await A.ramasser(4); const nb = Object.values(gained(before)).reduce((a, b) => a + b, 0);
    stat('pierres et minerais récoltés', nb); stat('rochers frappés'); T('frapper un rocher', t0); return nb > 0;
  };

  A.creuser = async () => {
    const d = B.nearestThing('dig'); if (!d) { stat('aucun trou à creuser'); return false; }
    B.tool('shovel'); const t0 = now(), before = snap();
    if (!(await B.approach(d.mesh.position, 0.9))) return false;
    await B.act(); await sleep(1.2); if (g.ui.dialogOpen) await B.talkThrough();
    const got = gained(before);
    if (Object.keys(got).length) { stat('trous creusés avec trouvaille'); for (const id of Object.keys(got)) stat('trouvé : ' + B.itemName(id)); T('creuser un trou', t0); return true; }
    if (g.island.things.has(d.key)) { stat('coups de pelle à côté du trou'); find('outil', 'gene', 'Coup de pelle sur un trou à fossile sans rien obtenir (il faut viser très précisément ?)', {}, B.P()); }
    return false;
  };

  /** cherche un endroit de rive d'où on voit le poisson */
  const rive = (f) => {
    for (const d of [1.7, 2.1, 2.5, 2.9]) for (let a = 0; a < 16; a++) {
      const x = f.base.x + Math.cos((a / 16) * 6.283) * d, z = f.base.z + Math.sin((a / 16) * 6.283) * d;
      const st = g.island.canStand(x, z, window.__hAt(x, z), false); if (st.ok && !st.swim) return { x, z };
    }
    return null;
  };
  A.pecher = async (reaction = 0.2 + rnd() * 0.7) => {
    const sh = (g.fishSh ?? []).filter((f) => f.base).sort((a, b) => dist2(a.base, g.pos) - dist2(b.base, g.pos));
    const f = sh.find((x) => rive(x)); if (!f) { stat('aucun poisson accessible'); return false; }
    B.tool('rod'); const spot = rive(f); const t0 = now();
    if (!(await B.walkTo(spot.x, spot.z, { range: 0.4, timeout: 30, label: 'rive' }))) return false;
    B.face(f.base.x, f.base.z); await sleep(0.2);
    await B.act(); await sleep(0.4);
    if (!g.fishing) {
      stat('lancers ratés (pas de ligne)');
      // y a-t-il vraiment de l'eau juste devant (entre 1,4 et 2,6 m) ? Si oui, le refus est un vrai problème
      const fx = Math.sin(g.facing), fz = Math.cos(g.facing); let eau = 0; for (let d = 1.4; d <= 2.6; d += 0.3) if (B.WATER.has(B.cellKind(g.pos.x + fx * d, g.pos.z + fz * d))) eau++;
      if (eau >= 3) find('peche', 'gene', 'Le lancer refuse de partir alors que l\'eau est juste devant', { message: B.lastToast }); return false;
    }
    stat('lancers'); const tc = now(); let state = g.fishing?.state;
    while (g.fishing && now() - tc < 45) { if (g.fishing.state === 'bite') break; await sleep(0.05); }
    if (!g.fishing) { stat('lignes perdues sans touche'); return false; }
    if (g.fishing.state !== 'bite') { stat('attentes de touche trop longues (45 s)'); find('peche', 'idee', 'Le poisson ne mord pas en 45 s : attente très longue pour un joueur', {}, B.P()); await B.act(); return false; }
    statList('attente avant touche (s)', now() - tc); state = 'bite';
    await sleep(reaction); const before = snap();
    await B.act(); await sleep(0.15);
    // mini-jeu à jauge (si présent) : on garde l'hameçon dans la zone verte en tenant Espace
    if (g.fishing?.state === 'fight' && g.fishing.fg) {
      stat('combats à la jauge'); const tf = now(); const fg = g.fishing.fg; const diff = fg.d ?? 0;
      const skill = B.skill ??= 0.3 + rnd() * 0.7;   // 1 = joueur très habile, 0.3 = débutant
      const pas = 0.05 + (1 - skill) * 0.2, avance = 0.15 + skill * 0.35;
      let dans = 0, total = 0;
      while (g.fishing && g.fishing.state === 'fight' && now() - tf < 60) {
        const f = g.fishing.fg; if (!f) break;
        const prevu = f.hook + f.hv * avance + (rnd() - 0.5) * (1 - skill) * 0.25;
        if (prevu < f.zone) g.keys.add(' '); else g.keys.delete(' ');
        total++; if (Math.abs(f.hook - f.zone) <= f.w / 2) dans++;
        await sleep(pas);
      }
      g.keys.delete(' ');
      const dur = now() - tf; statList('durée du combat à la jauge (s)', dur); statList('temps passé dans la zone verte (%)', (100 * dans) / Math.max(1, total));
      (B.log.stats['combats (difficulté, habileté, réussi)'] ??= []).push([Math.round(diff * 100) / 100, Math.round(skill * 100) / 100, null]);
      if (dur >= 60) find('peche', 'bug', 'Combat à la jauge qui ne se termine jamais (plus d\'une minute)', { difficulte: diff });
      await sleep(1.5);
      const ok = Object.keys(gained(before)).length > 0; B.log.stats['combats (difficulté, habileté, réussi)'].at(-1)[2] = ok;
      if (ok) { stat('poissons attrapés'); for (const id of Object.keys(gained(before))) stat('poisson : ' + B.itemName(id)); statList('durée du combat gagné (s)', dur); T('pêcher un poisson', t0); return true; }
      stat('poissons échappés pendant la jauge'); return false;
    }
    await sleep(1.0); if (g.ui.dialogOpen) await B.talkThrough();
    const got = gained(before);
    statList('temps de réaction du bot (s)', reaction);
    if (Object.keys(got).length) { stat('poissons attrapés'); for (const id of Object.keys(got)) stat('poisson : ' + B.itemName(id)); T('pêcher un poisson', t0); return true; }
    stat('poissons ratés'); (B.log.stats['réactions ratées (s)'] ??= []).push(Math.round(reaction * 100) / 100); void state; return false;
  };

  A.insecte = async () => {
    const bg = (g.bugs ?? []).filter((b) => b.mesh?.visible !== false).sort((a, b) => dist2(a.mesh.position, g.pos) - dist2(b.mesh.position, g.pos))[0];
    if (!bg) { stat('aucun insecte visible'); return false; }
    B.tool('net'); const t0 = now(), before = snap();
    // un joueur s'approche lentement d'un insecte
    const ok = await B.walkTo(bg.mesh.position.x, bg.mesh.position.z, { range: 1.3, timeout: 20, run: false });
    if (!ok) return false;
    B.face(bg.mesh.position.x, bg.mesh.position.z); await B.act(); await sleep(1.2); if (g.ui.dialogOpen) await B.talkThrough();
    const got = gained(before);
    if (Object.keys(got).length) { stat('insectes attrapés'); for (const id of Object.keys(got)) stat('insecte : ' + B.itemName(id)); T('attraper un insecte', t0); return true; }
    stat(bg.flee || bg.mode === 'flee' ? 'insectes envolés' : 'coups de filet ratés'); return false;
  };

  A.herbe = async () => {
    const w = B.nearestThing('weed'); if (!w) return false;
    if (g.save.tool !== 'none') g.setTool(g.save.tool);
    if (!(await B.approach(w.mesh.position, 0.8))) return false;
    const before = snap(); await B.act(); await sleep(0.5);
    if (Object.keys(gained(before)).length) { stat('mauvaises herbes arrachées'); return true; }
    stat('herbes impossibles à arracher'); return false;
  };

  A.parler = async (policy = 'hasard') => {
    const n = g.npcs.filter((n) => n.toy.root.visible).sort((a, b) => dist2(a.toy.root.position, g.pos) - dist2(b.toy.root.position, g.pos))[B.rnd() < 0.6 ? 0 : 1];
    if (!n) return false;
    const ok = await B.approach(n.toy.root.position, 1.2, { label: 'personnage ' + (n.name ?? n.id) });
    if (!ok) { stat('personnages impossibles à rejoindre'); return false; }
    B.face(n.toy.root.position.x, n.toy.root.position.z);
    await B.act(); await sleep(0.4);
    if (!g.ui.dialogOpen) { stat('parler sans réponse'); find('dialogue', 'gene', `Appuyer sur Action à côté de ${n.name ?? n.id} ne lance aucun dialogue`, {}, B.P()); return false; }
    stat('conversations'); (B.log.stats.personnages ??= {})[n.name ?? n.id] = ((B.log.stats.personnages ?? {})[n.name ?? n.id] ?? 0) + 1;
    await B.talkThrough(policy); return true;
  };

  const vendable = (s) => { try { const d = window.__dbg.itemDef(s.id); return d && d.kind !== 'plan' && d.price > 0 && !/^o_|^g_|^f_|plan|ticket/.test(s.id); } catch { return false; } };
  A.vendre = async () => {
    const b = g.island.buildings.find((b) => b.kind === 'boutique'); if (!b) { stat('pas de boutique pour vendre'); return false; }
    if (!(await B.enterBuilding(b))) return false;
    await sleep(1); const n = g.intNpc; const m0 = g.save.money;
    if (n) { await B.walkTo(n.root.position.x, n.root.position.z + 1.3, { range: 0.6, timeout: 15 }); B.face(n.root.position.x, n.root.position.z); await B.act(); await sleep(0.5); }
    if (g.ui.dialogOpen) await B.talkThrough((labels) => labels.findIndex((l) => /vendre/i.test(l)));
    // le panneau de vente : on clique sur les objets s'il y a des cartes cliquables
    let clicks = 0;
    for (let k = 0; k < 30 && g.ui.panelKind; k++) { const c = [...document.querySelectorAll('.win:not(.hidden) .card, .win:not(.hidden) [data-i]')].find((e) => e.offsetParent); if (!c) break; c.click(); clicks++; await sleep(0.25); const y = [...document.querySelectorAll('.win:not(.hidden) button')].find((e) => /vendre|oui|tout/i.test(e.textContent)); if (y) { y.click(); await sleep(0.25); } }
    await B.closePanels();
    if (g.save.money === m0) { const sel = g.save.inv.map((s, i) => [s, i]).filter(([s]) => s && vendable(s)); if (sel.length) { B.raccourci('vendre par la fonction du jeu'); for (let k = sel.length - 1; k >= 0; k--) g.sell(sel[k][1], true); } }
    const gain = g.save.money - m0; stat('Poufs gagnés en vendant', gain); stat('visites à la boutique'); statList('gain par visite boutique', gain);
    await B.leave(); return gain > 0;
  };

  A.donner = async () => {
    const b = g.island.buildings.find((b) => b.kind === 'musee');
    const dons = () => g.save.inv.map((s, i) => [s, i]).filter(([s]) => s && window.__dbg.itemDef(s.id)?.museum && !g.shared.museum[s.id]);
    if (!dons().length) return false;
    if (!b) { stat('objets de musée mais pas de musée'); return false; }
    if (!(await B.enterBuilding(b))) return false; await sleep(1);
    const n = g.intNpc; if (n) { await B.walkTo(n.root.position.x, n.root.position.z + 1.3, { range: 0.6, timeout: 15 }); B.face(n.root.position.x, n.root.position.z); await B.act(); await sleep(0.5); }
    if (g.ui.dialogOpen) await B.talkThrough((l) => l.findIndex((x) => /don/i.test(x)));
    await B.closePanels();
    let k = 0; for (const [, i] of dons().reverse()) { B.raccourci('donner au musée par la fonction du jeu'); const r = g.donate(i); if (/Merveilleux|expose/.test(r)) k++; }
    stat('dons au musée', k); await B.leave(); return k > 0;
  };

  A.placerPlan = async () => {
    const slot = g.save.inv.findIndex((s) => s && /^plan_/.test(s.id) && !/rampe|pont|parcelle/.test(s.id));
    if (slot < 0 && !g.placing) return false;
    const id = slot >= 0 ? g.save.inv[slot].id : 'déjà en main';
    if (!g.placing) { try { g.useItem(slot); } catch (e) { find('erreur', 'bug', 'Utiliser un plan plante : ' + e.message); return false; } await sleep(0.5); if (g.ui.dialogOpen) await B.talkThrough(); }
    return A.poser(id);
  };
  /** pose l'objet en main en vue de dessus, comme avec la souris : on cherche une case verte */
  A.poser = async (id = '') => {
    if (!g.placing) { stat('placement non démarré'); return false; }
    if (!g.topView) await B.key('g'); await sleep(0.3);
    const st = g.pos.clone(); let essais = 0; const t0 = now();
    for (let r = 4; r < 32 && vivant(); r += 1.5) for (let a = 0; a < 16; a++) {
      essais++;
      g.cursor = st.clone(); g.cursor.x += Math.cos((a / 16) * 6.283 + r) * r; g.cursor.z += Math.sin((a / 16) * 6.283 + r) * r;
      let why; try { why = g.buildTarget()?.why; } catch (e) { find('erreur', 'bug', 'Calcul de placement qui plante : ' + e.message); return false; }
      if (!why) {
        await B.act(); await sleep(0.8); if (g.ui.dialogOpen) await B.talkThrough();
        statList('cases essayées avant de trouver une place', essais); T('poser ' + id, t0);
        if (g.topView) await B.key('g');
        if (!g.placing) { stat('poses réussies'); B.etape('posé : ' + id); return true; }
      } else if (essais % 40 === 0) await sleep(0.02);
    }
    find('placement', 'gene', `Impossible de trouver une place pour « ${id} » autour du joueur (${essais} cases essayées)`);
    g.cancelPlacing?.(); if (g.topView) await B.key('g');
    // un joueur irait voir ailleurs : on part explorer avant de réessayer
    B.echecsPose = (B.echecsPose ?? 0) + 1; await A.explorer(); return false;
  };

  /** suit l'objectif affiché (questSummary) comme le ferait un joueur qui lit le panneau */
  A.histoire = async () => {
    const q = B.quete();
    if (/Poser|parcelles/.test(q) && g.save.inv.some((s) => s && /^plan_/.test(s.id) && !/rampe|pont/.test(s.id))) {
      const slot = g.save.inv.findIndex((s) => s && /^plan_/.test(s.id) && !/rampe|pont/.test(s.id));
      try { g.useItem(slot); } catch (e) { find('erreur', 'bug', 'Utiliser un plan plante : ' + e.message); return false; }
      await sleep(0.5); if (g.ui.dialogOpen) await B.talkThrough(); return A.poser(g.save.inv[slot]?.id ?? 'plan');
    }
    if (/Brindille|apporter|habitants|Camping : parler|Musée/.test(q)) {
      const b = g.island.buildings.find((b) => b.kind === 'mairie') ?? g.island.buildings.find((b) => b.kind === 'tente');
      if (!b) { const n = g.npcs.find((n) => /maire/.test(n.id)); if (n) { await B.approach(n.toy.root.position, 1.2); await B.act(); await B.talkThrough('premier'); } return false; }
      if (!(await B.enterBuilding(b))) return false; await sleep(0.8);
      const n = g.intNpc; if (n) { await B.walkTo(n.root.position.x, n.root.position.z + 1.3, { range: 0.6, timeout: 15 }); B.face(n.root.position.x, n.root.position.z); await B.act(); await sleep(0.5); }
      if (g.ui.dialogOpen) await B.talkThrough((l) => { const k = l.findIndex((x) => /musée|habitants|camping|plan/i.test(x)); return k >= 0 ? k : 0; });
      await B.closePanels(); await B.leave(); stat('visites à Mme Brindille pour l\'histoire'); return true;
    }
    return false;
  };

  A.explorer = async () => {
    const W = window.__map; for (let k = 0; k < 20; k++) {
      const i = Math.floor(rnd() * W.W), j = Math.floor(rnd() * W.H); const p = W.toWorld(i, j);
      if (B.WATER.has(B.cellKind(p.x, p.z))) continue;
      const t0 = now(); const ok = await B.walkTo(p.x, p.z, { range: 1.5, timeout: 35, run: true, label: 'case ' + i + ',' + j });
      statList('distance d\'exploration (m)', dist2(p, g.pos)); if (ok) T('traverser l\'île', t0); return ok;
    }
    return false;
  };

  // ================== profils ==================
  const PR = (B.profils = {});

  /** Partie banale depuis zéro : suit l'histoire (Mme Brindille, plans, tente, maison, musée…) et vit sa vie. */
  PR.banal = async () => {
    // chaque bot « banal » a ses goûts : les poids changent selon la graine
    const gout = { secouer: 1 + rnd() * 3, herbe: rnd() * 2, pecher: rnd() * 4, insecte: rnd() * 4, creuser: 1 + rnd() * 3, rocher: rnd() * 2, couper: rnd() * 2, parler: 1 + rnd() * 3, explorer: rnd() * 2 };
    B.log.stats.gouts = Object.fromEntries(Object.entries(gout).map(([k, v]) => [k, Math.round(v * 10) / 10]));
    let q = B.quete(), qT = now();
    while (vivant()) {
      if (g.ui.dialogOpen) { await B.talkThrough('premier'); continue; }
      if (g.ui.blocking?.()) { await B.closePanels(); continue; }
      const nq = B.quete();
      for (const [mot, id] of [['boutique', 'plan_boutique'], ['mairie', 'plan_mairie'], ['musée', 'plan_musee'], ['camping', 'plan_camping']]) if (new RegExp('Poser (la|le) ' + mot + '[^.]*plan dans le sac', 'i').test(nq) && !B.has(id)) find('histoire', 'gene', `L'objectif dit « plan dans le sac » pour ${mot}, mais ce plan n'est pas dans le sac`, { objectif: nq }, null);
      if (nq !== q) { B.etape('quête : ' + nq.slice(0, 80)); q = nq; qT = now(); }
      if (now() - qT > 360) { find('progression', 'gene', 'Bloqué sur la même étape de l\'histoire depuis 6 minutes : « ' + q.slice(0, 120) + ' »', {}, null); qT = now(); }
      // 1. suivre la flèche jaune (le guide) comme un nouveau joueur
      if (g.guide?.visible) { const p = g.guide.position; await B.walkTo(p.x, p.z, { range: 1.4, timeout: 30, label: 'flèche du guide' }); await A.parler('premier'); continue; }
      // 2. poser ce qu'on a en main ou un plan du sac
      if ((B.echecsPose ?? 0) < 6 && (g.placing || g.save.inv.some((s) => s && /^plan_(maison|mairie|boutique|musee|camping|tente)/.test(s.id)))) { await A.placerPlan(); continue; }
      if ((B.echecsPose ?? 0) >= 6) { find('placement', 'bug', 'Partie bloquée : impossible de poser un bâtiment obligatoire après 6 essais à différents endroits', { quete: B.quete() }, null); B.echecsPose = 3; }
      // 2b. suivre l'objectif du moment (une fois sur deux : un vrai joueur se laisse distraire)
      if (rnd() < 0.5 && (await A.histoire())) continue;
      // 3. vendre quand le sac déborde, donner au musée
      if (g.save.inv.filter(Boolean).length > g.save.bag * 0.7) { await A.vendre(); continue; }
      if (rnd() < 0.15 && (await A.donner())) continue;
      // 4. sinon une activité selon ses goûts
      const tot = Object.values(gout).reduce((a, b) => a + b, 0); let r = rnd() * tot, choix = 'secouer';
      for (const [k, v] of Object.entries(gout)) { r -= v; if (r <= 0) { choix = k; break; } }
      stat('activité choisie : ' + choix);
      await A[choix]?.();
    }
  };

  /** Bûcheron : coupe du bois en boucle, vend, recommence (façon joueur Minecraft) */
  PR.bucheron = async () => { while (vivant()) { if (B.bagFull()) { await A.vendre(); continue; } if (!(await A.couper())) { if (!B.nearestThing('tree', (t) => t.data?.kind !== 'stump')) { B.etape('plus d\'arbres'); find('ressource', 'idee', 'Le bûcheron a coupé tous les arbres accessibles : les arbres repoussent-ils ? (ressource épuisée)', {}, null); await A.rocher(); } } } };

  /** Fossiles : creuse tous les trous, ramène au musée */
  PR.fossiles = async () => { let vides = 0; while (vivant()) { if (B.bagFull()) await A.vendre(); if (await A.creuser()) { vides = 0; continue; } vides++; if (!B.nearestThing('dig')) { B.etape('plus de trous à fossiles'); await A.donner(); await A.explorer(); } if (vides > 6) { await A.donner(); await A.explorer(); vides = 0; } } await A.donner(); };

  PR.pecheur = async () => { while (vivant()) { if (B.bagFull()) { await A.vendre(); await A.donner(); continue; } await A.pecher(); } };
  PR.insectes = async () => { while (vivant()) { if (B.bagFull()) { await A.vendre(); continue; } if (!(await A.insecte())) await A.explorer(); } };

  /** Perche et échelle : franchir les rivières et les falaises */
  PR.perche = async () => {
    const W = window.__map;
    while (vivant()) {
      // une case de rivière au hasard, puis la rive la plus proche
      let target = null;
      for (let k = 0; k < 400 && !target; k++) { const i = Math.floor(rnd() * W.W), j = Math.floor(rnd() * W.H); if (W.cell[W.idx(i, j)] === 'river') target = W.toWorld(i, j); }
      if (!target) { stat('pas de rivière sur l\'île'); await A.explorer(); continue; }
      let bank = null; for (let d = 1.2; d < 4 && !bank; d += 0.4) for (let a = 0; a < 12; a++) { const x = target.x + Math.cos(a / 12 * 6.283) * d, z = target.z + Math.sin(a / 12 * 6.283) * d; const st = g.island.canStand(x, z, window.__hAt(x, z), false); if (st.ok && !B.WATER.has(B.cellKind(x, z))) { bank = { x, z }; break; } }
      if (!bank || !(await B.walkTo(bank.x, bank.z, { range: 0.4, timeout: 40, label: 'rive pour la perche' }))) continue;
      B.tool('pole'); B.face(target.x, target.z); const p0 = g.pos.clone(); await B.act(); await sleep(1.4);
      if (dist2(p0, g.pos) > 1.2) {
        stat('sauts à la perche réussis');
        if (B.WATER.has(B.cellKind(g.pos.x, g.pos.z))) find('perche', 'bug', 'Atterrissage dans l\'eau après un saut à la perche');
        if (!g.island.canStand(g.pos.x, g.pos.z, g.pos.y, false).ok) find('perche', 'bug', 'Atterrissage dans un obstacle après un saut à la perche');
      } else { stat('sauts à la perche refusés'); if (!B.lastToastT || now() - B.lastToastT > 1.5) find('perche', 'idee', 'La perche ne fait rien face à la rivière, sans aucun message pour expliquer pourquoi', {}, B.P()); }
      // falaises : l'échelle
      if (rnd() < 0.4) {
        let cl = null; for (let k = 0; k < 400 && !cl; k++) { const i = Math.floor(rnd() * W.W), j = Math.floor(rnd() * W.H); if (W.cell[W.idx(i, j)] === 'cliff') cl = W.toWorld(i, j); }
        if (cl && (await B.walkTo(cl.x, cl.z, { range: 1.6, timeout: 30, label: 'falaise' }))) { B.tool('ladder'); B.face(cl.x, cl.z); const y0 = g.pos.y; await B.act(); await sleep(0.8); await B.act(); await sleep(2); stat(Math.abs(g.pos.y - y0) > 0.5 ? 'échelles réussies' : 'échelles sans effet'); }
      }
    }
  };

  /** Outils : essaie chaque outil sur chaque chose et note ce qui se passe (ou ne se passe pas) */
  PR.outils = async () => {
    const cibles = ['tree', 'rock', 'weed', 'bush', 'berry', 'dig', 'pnj', 'eau'];
    const res = (B.log.stats.matriceOutils ??= {});
    while (vivant()) for (const tool of g.save.tools.filter((t) => t !== 'none').concat('none')) for (const c of cibles) {
      if (!vivant()) return;
      let pos = null;
      if (c === 'pnj') { const n = g.npcs.find((n) => n.toy.root.visible); pos = n?.toy.root.position; }
      else if (c === 'eau') { const f = (g.fishSh ?? [])[0]; const r = f && rive(f); if (r) { await B.walkTo(r.x, r.z, { range: 0.5, timeout: 30 }); pos = f.base; } }
      else pos = B.nearestThing(c)?.mesh.position;
      if (!pos) continue;
      if (c !== 'eau' && !(await B.approach(pos, c === 'rock' ? 1.25 : 1.0))) continue;
      B.face(pos.x, pos.z); if (tool === 'none') { if (g.save.tool !== 'none') g.setTool(g.save.tool); } else B.tool(tool);
      const before = JSON.stringify([g.save.money, inv(), g.island.things.size, g.island.drops.length]); const tt = B.lastToastT ?? 0;
      await B.act(); await sleep(1.3); const dlg = g.ui.dialogOpen; if (dlg) await B.talkThrough('premier'); if (g.fishing) await B.act();
      const after = JSON.stringify([g.save.money, inv(), g.island.things.size, g.island.drops.length]);
      const msg = (B.lastToastT ?? 0) > tt ? B.lastToast : '';
      const out = before !== after ? 'effet' : dlg ? 'dialogue' : msg ? 'message : ' + msg.slice(0, 60) : g.moveAnim ? 'mouvement' : 'rien';
      res[tool + ' → ' + c] = out;
      if (out === 'rien') find('retour', 'idee', `Utiliser « ${tool} » sur « ${c} » ne fait rien et n'affiche rien (le joueur ne sait pas pourquoi)`, {}, null);
    }
  };

  /** Bâtiments : entrer dans chacun, longer les murs, toucher chaque point d'intérêt, ressortir */
  PR.batiments = async () => {
    while (vivant()) for (const b of [...g.island.buildings]) {
      if (!vivant()) return;
      const t0 = now(); if (!(await B.enterBuilding(b))) continue; T('entrer dans ' + b.kind, t0); B.etape('entré : ' + b.kind);
      const I = g.interior; await sleep(0.8);
      // longer les murs dans 8 directions
      for (let k = 0; k < 8 && g.interior; k++) { const a = (k / 8) * 6.283; if (Math.cos(a) > 0.3) continue; /* pas vers la porte */ B.stick(Math.sin(a), Math.cos(a)); await sleep(1.2); }
      B.stop();
      if (!g.interior) { find('batiment', 'bug', `Sorti de « ${b.kind} » par accident en marchant le long des murs`); continue; }
      // points d'intérêt
      for (const sp of (I.spots ?? []).slice(0, 12)) {
        if (!g.interior || !vivant()) break;
        const tgt = { x: B.intOrigin.x + sp.x, z: B.intOrigin.z + sp.z };
        await B.walkTo(tgt.x, tgt.z + 0.9, { range: 0.6, timeout: 12, label: b.kind + ' : ' + sp.kind });
        B.face(tgt.x, tgt.z); const lvl = g.pos.y; await B.act(); await sleep(0.8);
        if (g.ui.dialogOpen) await B.talkThrough('hasard'); await B.closePanels();
        stat('points d\'intérêt testés'); if (sp.kind === 'stairs') { stat(Math.abs(g.pos.y - lvl) > 0.5 ? 'escaliers pris' : 'escaliers sans effet'); }
      }
      const t1 = now(); await B.leave(); T('sortir de ' + b.kind, t1);
      if (!g.interior) await sleep(1.5);
    }
  };

  /** Dialogues et personnages : parle à tout le monde, essaie tous les choix */
  PR.dialogues = async () => {
    let tour = 0;
    while (vivant()) {
      tour++;
      for (const n of g.npcs.filter((n) => n.toy.root.visible)) {
        if (!vivant()) return;
        if (!(await B.approach(n.toy.root.position, 1.2, { label: 'personnage ' + (n.name ?? n.id) }))) continue;
        B.face(n.toy.root.position.x, n.toy.root.position.z); await B.act(); await sleep(0.4);
        if (g.ui.dialogOpen) await B.talkThrough((labels) => tour % labels.length); else stat('parler sans réponse');
      }
      // et le personnel des bâtiments
      for (const b of g.island.buildings) {
        if (!vivant()) return; if (!(await B.enterBuilding(b))) continue; await sleep(0.8);
        const n = g.intNpc; if (n) { await B.walkTo(n.root.position.x, n.root.position.z + 1.3, { range: 0.6, timeout: 12 }); B.face(n.root.position.x, n.root.position.z); await B.act(); await sleep(0.4); if (g.ui.dialogOpen) await B.talkThrough((labels) => tour % labels.length); await B.closePanels(); }
        await B.leave(); await sleep(1);
      }
    }
  };

  /** Apparence : change de tenue, de couleurs, achète des vêtements, regarde que le personnage reste correct */
  PR.apparence = async () => {
    const base = JSON.parse(JSON.stringify(g.save.look ?? {}));
    while (vivant()) {
      // ouvrir le téléphone et chaque appli
      await B.key('t'); await sleep(0.6);
      const apps = [...document.querySelectorAll('.win:not(.hidden) button, .win:not(.hidden) .app, .phone .app')].filter((e) => e.offsetParent).slice(0, 14);
      stat('applis du téléphone vues', apps.length);
      for (let k = 0; k < apps.length && vivant(); k++) { const list = [...document.querySelectorAll('.win:not(.hidden) button, .win:not(.hidden) .app, .phone .app')].filter((e) => e.offsetParent); const a = list[k]; if (!a) break; const lbl = a.textContent.trim().slice(0, 30); try { a.click(); } catch (e) { find('interface', 'bug', 'Clic qui plante dans le téléphone : ' + lbl); } await sleep(0.6); for (const c of [...document.querySelectorAll('.win:not(.hidden) .card, .win:not(.hidden) [data-i]')].filter((e) => e.offsetParent).slice(0, 3)) { c.click(); await sleep(0.3); } if (g.ui.dialogOpen) await B.talkThrough('hasard'); await B.closePanels(); await B.key('t'); await sleep(0.5); }
      await B.closePanels();
      // varier l'apparence en mélangeant les valeurs connues
      const look = JSON.parse(JSON.stringify(base));
      for (const k of Object.keys(look)) { const v = look[k]; if (typeof v === 'number') look[k] = Number.isInteger(v) && v < 40 ? Math.floor(rnd() * 8) : Math.floor(rnd() * 0xffffff); }
      try { g.setLook(look); B.raccourci('changer d\'apparence par la fonction du jeu'); stat('apparences essayées'); } catch (e) { find('apparence', 'bug', 'Changer d\'apparence plante : ' + e.message, { look }); }
      await sleep(0.5);
      const bx = B.boxOf(g.player.root); const h = bx.mx.y - bx.mn.y, w = Math.max(bx.mx.x - bx.mn.x, bx.mx.z - bx.mn.z);
      if (!isFinite(h) || h < 0.6 || h > 3.5 || w > 3) find('apparence', 'bug', `Personnage déformé après changement d'apparence (hauteur ${Math.round(h * 100) / 100} m, largeur ${Math.round(w * 100) / 100} m)`, { look }, null);
      for (const o of (g.save.outfits ?? [])) { try { g.setLook({ ...look, outfit: o }); stat('tenues essayées'); } catch (e) { find('apparence', 'bug', 'Tenue qui plante : ' + o + ' ' + e.message); } await sleep(0.2); }
      await A.explorer();
    }
  };

  /** Économie : vend, achète, calcule ce que rapporte chaque activité, cherche les combines */
  PR.economie = async () => {
    const D = window.__dbg; const items = Array.isArray(D.ITEMS) ? D.ITEMS : Object.values(D.ITEMS);
    const E = (B.log.stats.economie = { prixParType: {}, plusChers: [], gratuits: [], critteres: [] });
    for (const it of items) { const t = (E.prixParType[it.kind] ??= { n: 0, min: Infinity, max: 0, somme: 0 }); t.n++; t.min = Math.min(t.min, it.price ?? 0); t.max = Math.max(t.max, it.price ?? 0); t.somme += it.price ?? 0; if (!it.price) E.gratuits.push(it.id); }
    E.plusChers = items.filter((i) => i.price).sort((a, b) => b.price - a.price).slice(0, 8).map((i) => i.name + ' ' + i.price);
    E.critteres = D.ALL_CRITTERS.map((c) => [c.name, c.price, c.where]).sort((a, b) => b[1] - a[1]);
    // boucle : activités les plus rentables + ventes
    while (vivant()) {
      // valeur gagnée = Poufs + prix de vente des objets récoltés (même sans boutique sur l'île)
      const val = () => g.save.money + g.save.inv.reduce((a, s) => { if (!s) return a; try { const d = window.__dbg.itemDef(s.id); return a + (d.kind === 'plan' ? 0 : (d.price ?? 0) * (d.kind === 'furniture' ? 0.25 : 1) * s.n); } catch { return a; } }, 0);
      const v0 = val(), t0 = now(); const act = pick(['pecher', 'insecte', 'secouer', 'creuser', 'rocher', 'couper', 'herbe']);
      await A[act]();
      const dt = now() - t0; statList('Poufs/minute : ' + act, ((val() - v0) / Math.max(1, dt)) * 60);
      if (B.bagFull()) await A.vendre().catch(() => {});
    }
  };

  /** Joueur au hasard : appuie sur n'importe quoi, n'importe quand */
  PR.aleatoire = async () => {
    const keys = ['w', 'a', 's', 'd', ' ', 'e', 'g', 'v', 'Tab', 'Escape', 'f', 'i', 'm', 't', 'c', 'r', 'Enter', '1', '2', '3', 'q', 'z'];
    while (vivant()) {
      const r = rnd();
      if (r < 0.35) { const a = rnd() * 6.283; B.stick(Math.sin(a), Math.cos(a), rnd() < 0.5); await sleep(0.2 + rnd() * 1.5); B.stop(); }
      else if (r < 0.75) await B.key(pick(keys), 0.03 + rnd() * 0.3);
      else if (r < 0.92) { const x = rnd() * innerWidth, y = rnd() * innerHeight; const el = document.elementFromPoint(x, y); try { el?.click?.(); } catch (e) { find('interface', 'bug', 'Clic qui plante : ' + e.message); } await sleep(0.1); }
      else { const t = pick(g.save.tools); try { g.setTool(t); } catch (e) { find('outil', 'bug', 'Changer d\'outil plante : ' + e.message); } }
      if (rnd() < 0.05 && g.ui.dialogOpen) await B.talkThrough('hasard');
      stat('entrées au hasard');
    }
  };

  /** Joueur absurde : fait exprès des choses bizarres pour casser le jeu */
  PR.absurde = async () => {
    const S = {
      'foncer dans un mur 15 s': async () => { const b = pick(g.island.buildings); await B.walkTo(b.door.x + 2.5, b.door.z - 1, { timeout: 15 }); const t0 = now(); while (now() - t0 < 15) { B.stick(0, -1, true); await sleep(0.1); } B.stop(); },
      'spammer Action 40 fois devant un arbre': async () => { const t = B.nearestThing('tree'); if (t && (await B.approach(t.mesh.position, 1))) for (let k = 0; k < 40; k++) { await B.key(' ', 0.02); await sleep(0.05); } },
      'entrer et sortir 6 fois très vite': async () => { const b = pick(g.island.buildings); for (let k = 0; k < 6; k++) { B.raccourci('entrer/sortir vite'); g.enter(b); await sleep(0.3 + rnd() * 0.8); g.exitInterior?.(); await sleep(0.2 + rnd() * 0.6); } await sleep(2); if (g.interior) await B.leave(); },
      'ouvrir le sac pendant la pêche': async () => { if (await A.pecher(5)) return; if (g.fishing) { await B.key('i'); await sleep(1); await B.key('Escape'); } },
      'changer d\'outil en pleine action': async () => { B.tool('axe'); const t = B.nearestThing('tree'); if (t && (await B.approach(t.mesh.position, 1))) { g.action(); for (const x of g.save.tools) { g.setTool(x); await sleep(0.05); } } },
      'courir dans la mer sans combinaison': async () => { const W = window.__map; for (let k = 0; k < 300; k++) { const i = Math.floor(rnd() * W.W), j = Math.floor(rnd() * W.H); if (W.cell[W.idx(i, j)] === 'sand') { const p = W.toWorld(i, j); if (await B.walkTo(p.x, p.z, { timeout: 30 })) { const t0 = now(); const a = rnd() * 6.283; while (now() - t0 < 6) { B.stick(Math.sin(a), Math.cos(a), true); await sleep(0.1); } B.stop(); } return; } } },
      'vue de dessus en marchant': async () => { await B.key('g'); const a = rnd() * 6.283; B.stick(Math.sin(a), Math.cos(a)); await sleep(3); B.stop(); await B.key(' '); await B.key('g'); },
      'téléphone ouvert/fermé 20 fois': async () => { for (let k = 0; k < 20; k++) { await B.key('t', 0.02); await sleep(0.05); } await B.closePanels(); },
      'pousser un personnage': async () => { const n = g.npcs.find((n) => n.toy.root.visible); if (!n) return; await B.approach(n.toy.root.position, 1); const t0 = now(); while (now() - t0 < 6) { const q = n.toy.root.position; B.stick(q.x - g.pos.x, q.z - g.pos.z, true); await sleep(0.1); } B.stop(); },
      'Échap pendant un placement': async () => { if (B.has('plan_rampe')) { g.useItem(g.save.inv.findIndex((s) => s?.id === 'plan_rampe')); await sleep(0.3); await B.key('Escape'); await B.key('Escape'); } },
      'vider tout le sac par terre': async () => { for (let k = 0; k < 6; k++) { const s = g.save.inv.findIndex(Boolean); if (s < 0) break; try { g.useItem(s); } catch (e) { find('erreur', 'bug', 'Utiliser un objet du sac plante : ' + e.message); } await sleep(0.3); if (g.ui.dialogOpen) await B.talkThrough('hasard'); if (g.placing) { await B.key(' '); await B.key('Escape'); } } },
      'aller au bord de la carte': async () => { const W = window.__map; const p = W.toWorld(pick([0, W.W - 1]), Math.floor(rnd() * W.H)); await B.walkTo(p.x, p.z, { timeout: 40, run: true }); },
      'sauter sur le bord d\'un pont': async () => { const br = B.nearestThing('bridge'); if (!br) return; await B.walkTo(br.mesh.position.x, br.mesh.position.z, { timeout: 25 }); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; B.stick(Math.sin(a), Math.cos(a), true); await sleep(0.6); } B.stop(); },
      's\'asseoir puis bouger tout de suite': async () => { await B.act(); B.stick(1, 0); await sleep(0.1); B.stop(); },
    };
    while (vivant()) { const [nom, f] = pick(Object.entries(S)); stat('scénario absurde : ' + nom); B.derniere = 'scénario absurde : ' + nom; B.log.timeline.push([Math.round(now() - B.t0), 'scénario', nom]); try { await f(); } catch (e) { find('erreur', 'bug', `Le scénario « ${nom} » a provoqué une erreur : ${e.message}`); } if (g.ui.dialogOpen) await B.talkThrough('hasard'); }
  };
})();
