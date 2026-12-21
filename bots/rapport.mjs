/*
 * Rassemble les résultats de toutes les parties et écrit un rapport lisible (Markdown) :
 *   1. les bugs, classés du plus grave au plus fréquent, avec où et comment les reproduire ;
 *   2. le « regard de joueur » : ce qu'un joueur cosy (île de vacances), un joueur bac à sable
 *      (bûcheron / construction) et un joueur gestion/économie penseraient, chiffres à l'appui ;
 *   3. les mesures brutes (pour comparer deux versions du jeu).
 *
 * Utilisable seul pour refaire un rapport à partir d'un dossier existant :
 *   node rapport.mjs rapports/2026-12-21-04-10
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GRAV = { bloquant: 0, bug: 1, gene: 2, idee: 3 };
const GRAV_TXT = { bloquant: '🔴 Bloquant', bug: '🟠 Bug', gene: '🟡 Gêne', idee: '💡 Idée' };
const med = (a) => { if (!a?.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const moy = (a) => (a?.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const f1 = (v) => (v == null || !isFinite(v) ? '—' : Math.round(v * 10) / 10);

export function agreger(resultats) {
  const A = { parties: resultats.length, ok: resultats.filter((r) => r.ok).length, minutes: 0, findings: {}, stats: {}, listes: {}, toasts: {}, dialogues: {}, blocages: {}, raccourcis: {}, erreursJS: {}, etapes: {}, frames: { n: 0, total: 0, lents: 0, pire: 0 }, parProfil: {}, matrice: {}, economie: null, personnages: {}, fins: {} };
  for (const r of resultats) {
    const min = ((r.fin ?? r.debut) - r.debut) / 60000 || 0; A.minutes += isFinite(min) ? min : 0;
    const P = (A.parProfil[r.profil] ??= { parties: 0, minutes: 0, problemes: 0 }); P.parties++; P.minutes += isFinite(min) ? min : 0;
    A.fins[r.issue] = (A.fins[r.issue] ?? 0) + 1;
    for (const e of r.erreurs ?? []) { const k = e.replace(/\d+:\d+/g, '').slice(0, 200); A.erreursJS[k] = (A.erreursJS[k] ?? 0) + 1; }
    for (const e of r.etat?.erreursJeu ?? []) { const k = 'Erreur attrapée par le jeu : ' + e; A.erreursJS[k] = (A.erreursJS[k] ?? 0) + 1; }
    for (const f of Object.values(r.findings ?? {})) {
      P.problemes++;
      // regrouper les variantes d'un même problème (un objet ou une durée différente dans le titre)
      const m = /^(Une grande alerte s'affiche en plus de la notification) pour « (.+) »$/.exec(f.titre);
      const titre = m ? (f.gravite === 'idee' ? m[1] + ' (prise d\'un poisson ou d\'un insecte)' : m[1] + ' de ramassage') : f.titre;
      const k = f.type + '|' + titre;
      const F = (A.findings[k] ??= { ...f, titre, n: 0, parties: new Set(), profils: new Set(), positions: [], captures: [], objets: new Set() });
      if (m) F.objets.add(m[2]);
      F.n += f.n; F.parties.add(r.n); F.profils.add(r.profil);
      if (f.pos && F.positions.length < 6) F.positions.push(f.pos);
      if (f.capture) F.captures.push(f.capture);
      if (GRAV[f.gravite] < GRAV[F.gravite]) F.gravite = f.gravite;
    }
    for (const [k, v] of Object.entries(r.stats ?? {})) {
      if (typeof v === 'number') A.stats[k] = (A.stats[k] ?? 0) + v;
      else if (Array.isArray(v) && v.every((x) => typeof x === 'number')) (A.listes[k] ??= []).push(...v);
      else if (Array.isArray(v)) (A.listes[k] ??= []).push(...v);
    }
    for (const [k, v] of Object.entries(r.stats?.matriceOutils ?? {})) (A.matrice[k] ??= {})[v] = ((A.matrice[k] ??= {})[v] ?? 0) + 1;
    for (const [k, v] of Object.entries(r.stats?.personnages ?? {})) A.personnages[k] = (A.personnages[k] ?? 0) + v;
    if (r.stats?.economie) A.economie = r.stats.economie;
    for (const [k, v] of Object.entries(r.toasts ?? {})) A.toasts[k] = (A.toasts[k] ?? 0) + v;
    for (const [k, v] of Object.entries(r.dialogues ?? {})) { const D = (A.dialogues[k] ??= { n: 0, parties: 0, maxParPartie: 0, len: v.len }); D.n += v.n; D.parties++; D.maxParPartie = Math.max(D.maxParPartie, v.n); }
    for (const b of r.blocages ?? []) A.blocages[b.cause] = (A.blocages[b.cause] ?? 0) + 1;
    for (const [k, v] of Object.entries(r.raccourcis ?? {})) A.raccourcis[k] = (A.raccourcis[k] ?? 0) + v;
    for (const e of r.etapes ?? []) (A.etapes[e.nom] ??= []).push(e.t);
    if (r.frames) { A.frames.n += r.frames.n; A.frames.total += r.frames.total; A.frames.lents += r.frames.lents; A.frames.pire = Math.max(A.frames.pire, r.frames.pire); }
  }
  return A;
}

/** Le « regard de joueur » : règles écrites à partir de ce que remarquent les vrais joueurs de ces genres. */
export function regardJoueur(A) {
  const S = A.stats, Lst = A.listes, out = { cosy: [], bac: [], gestion: [], tous: [] };
  const parMin = (k) => (S[k] ?? 0) / Math.max(0.1, A.minutes);
  const add = (qui, titre, preuve, idee) => out[qui].push({ titre, preuve, idee });

  // --- joueur cosy (île de vacances, collection, ambiance) ---
  const att = med(Lst['attente avant touche (s)']);
  if (att != null && att > 10) add('cosy', 'La pêche fait trop attendre', `attente médiane avant une touche : ${f1(att)} s`, 'Viser 4 à 8 s ; ajouter des petites touches « fausses » (le bouchon frémit) pour garder l\'attention.');
  const lancers = S['lancers'] ?? 0, pris = S['poissons attrapés'] ?? 0, rates = S['poissons ratés'] ?? 0;
  if (lancers >= 5) {
    const reac = Lst['réactions ratées (s)'] ?? [];
    if (rates / Math.max(1, pris + rates) > 0.4) add('cosy', 'Beaucoup de poissons ratés', `${rates} ratés pour ${pris} attrapés ; réactions ratées : médiane ${f1(med(reac))} s`, 'Élargir la fenêtre de ferrage (environ 0,8 s) ou faire vibrer/sonner plus fort à la touche.');
    else add('cosy', 'La pêche est confortable', `${pris} poissons pour ${lancers} lancers`, '');
    const refus = Object.values(A.findings).filter((f) => /lancer refuse/.test(f.titre)).reduce((a, f) => a + f.n, 0);
    if (refus > 3) add('cosy', 'Le lancer refuse de partir face à l\'eau', `${refus} refus alors que l'eau était juste devant`, 'Accepter un angle plus large face à l\'eau, ou montrer pourquoi ça ne lance pas.');
    const ok = Lst['temps de réaction du bot (s)'] ?? [], ko = Lst['réactions ratées (s)'] ?? [];
    if (ko.length >= 3) add('cosy', 'Le temps pour ferrer le poisson', `réussi jusqu'à ${f1(Math.max(...ok.filter((x) => !ko.includes(x)), 0))} s ; raté dès ${f1(Math.min(...ko))} s (un humain réagit en 0,3 à 0,8 s, plus sur téléphone)`, 'Si la fenêtre est plus courte que 0,8 s, beaucoup de joueurs rateront sans comprendre pourquoi.');
  }
  const comb = (A.listes['combats (difficulté, habileté, réussi)'] ?? []).filter((c) => Array.isArray(c));
  if (comb.length >= 3) {
    const deb = comb.filter((c) => c[1] < 0.6), hab = comb.filter((c) => c[1] >= 0.6); const taux = (a) => (a.length ? Math.round((100 * a.filter((c) => c[2]).length) / a.length) : null);
    add('cosy', 'Le mini-jeu de pêche à jauge', `${comb.length} combats ; réussite des bots débutants ${taux(deb) ?? '—'} %, des bots habiles ${taux(hab) ?? '—'} % ; durée médiane ${f1(med(Lst['durée du combat à la jauge (s)']))} s ; temps dans la zone verte ${f1(med(Lst['temps passé dans la zone verte (%)']))} %`, (taux(deb) ?? 100) < 50 ? 'Trop dur pour un débutant : élargir la zone verte des poissons communs, ou faire baisser la jauge moins vite.' : (med(Lst['durée du combat à la jauge (s)']) ?? 0) > 12 ? 'Combats longs : sur un poisson commun, viser 4 à 8 s pour ne pas lasser.' : 'Difficulté raisonnable.');
  }
  const envoles = S['insectes envolés'] ?? 0, ins = S['insectes attrapés'] ?? 0, filets = S['coups de filet ratés'] ?? 0;
  if (envoles + ins + filets >= 4) {
    if ((envoles + filets) / (envoles + ins + filets) > 0.5) add('cosy', 'Les insectes sont frustrants à attraper', `${ins} attrapés, ${envoles} envolés, ${filets} coups de filet ratés`, 'Un joueur s\'approche en marchant : n\'effrayer l\'insecte que si l\'on court ; zone de filet un peu plus grande.');
  }
  const rep = Object.entries(A.dialogues).filter(([, d]) => d.maxParPartie >= 4).sort((a, b) => b[1].maxParPartie - a[1].maxParPartie);
  if (rep.length) add('cosy', 'Les personnages répètent les mêmes phrases', rep.slice(0, 3).map(([k, d]) => `« ${k.slice(0, 80)} » ×${d.maxParPartie} dans une même partie`).join(' ; '), 'Plus de répliques par personnage, varier selon l\'heure, la saison, l\'amitié ; ne pas redire la même phrase deux fois de suite.');
  const toastsMin = Object.values(A.toasts).reduce((a, b) => a + b, 0) / Math.max(0.1, A.minutes);
  if (toastsMin > 4) add('cosy', 'Trop de messages à l\'écran', `${f1(toastsMin)} messages par minute de jeu en moyenne`, 'Regrouper les récoltes (« Bois ×3 » qui se met à jour) dans un coin discret ; garder les grandes alertes pour les vrais évènements.');
  const top = Object.entries(A.toasts).sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] > 10) add('cosy', 'Message vu très souvent', `« ${top[0]} » ×${top[1]}`, 'Si un message revient tout le temps, il doit devenir discret (icône, son) ou disparaître.');
  if (S['aucun arbre à fruits disponible']) add('cosy', 'Plus aucun fruit à secouer', `${S['aucun arbre à fruits disponible']} fois, un bot voulait secouer un arbre et n'a trouvé aucun fruit (hiver ou arbres déjà secoués)`, 'En hiver : pommes de pin, branches, neige à ramasser… pour que secouer un arbre donne toujours quelque chose.');
  if (S['ramassage refusé : sac plein'] || A.toasts['Ton sac est plein !'] > 5) add('cosy', 'Le sac se remplit trop vite', `« Ton sac est plein » vu ${A.toasts['Ton sac est plein !'] ?? 0} fois`, 'Empiler davantage les objets identiques, ou une amélioration du sac plus tôt dans l\'histoire.');
  for (const [nom, ts] of Object.entries(A.etapes).filter(([n]) => n.startsWith('quête'))) if (med(ts) > 600) add('cosy', 'Étape d\'histoire longue', `« ${nom.slice(8, 90)} » atteinte au bout de ${f1(med(ts) / 60)} min (médiane)`, 'Un nouveau joueur doit toujours savoir quoi faire : une flèche, un objectif à l\'écran.');

  // --- joueur bac à sable (bûcheron, construction, liberté) ---
  const coups = med(Lst['coups de hache par arbre']);
  if (S['arbres frappés']) add('bac', 'Le rendement du bois', `${f1((S['bois récolté'] ?? 0) / S['arbres frappés'])} objets par arbre, ${f1(coups)} coups par arbre, ${f1(parMin('bois récolté'))} bois/minute (tous bots confondus)`, (S['bois récolté'] ?? 0) / S['arbres frappés'] < 1 ? 'Un coup de hache devrait toujours donner quelque chose (au moins 1 bois) : un joueur Minecraft s\'attend à un retour immédiat.' : 'Rendement correct : vérifier que les arbres repoussent pour ne pas raser l\'île.');
  if (A.etapes['plus d\'arbres']) add('bac', 'On peut raser toute l\'île', `${A.etapes['plus d\'arbres'].length} partie(s) où le bûcheron n\'avait plus d\'arbre`, 'Faire repousser les souches en quelques jours et vendre des pousses.');
  if (S['coups de hache sans rien obtenir'] > 3) add('bac', 'Coups de hache sans résultat', `${S['coups de hache sans rien obtenir']} arbres frappés sans rien obtenir`, 'Donner un retour (copeaux, son, petite branche) même quand l\'arbre ne lâche rien.');
  const blocMin = parMin('blocages contre un obstacle');
  if (blocMin > 3) add('bac', 'Les déplacements accrochent', `${f1(blocMin)} blocages par minute ; causes : ${Object.entries(A.blocages).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([c, n]) => c + ' ' + n).join(', ')}`, 'Faire glisser le personnage le long des obstacles au lieu de l\'arrêter net ; collisions plus rondes autour des arbres et des rochers.');
  const ab = S['trajets abandonnés'] ?? 0, re = S['trajets réussis'] ?? 0;
  if (ab + re > 10 && ab / (ab + re) > 0.15) add('bac', 'Des endroits difficiles à atteindre', `${ab} trajets abandonnés sur ${ab + re} (${f1((100 * ab) / (ab + re))} %)`, 'Ajouter des rampes ou des ponts, ou vérifier que ces endroits ne sont pas fermés par erreur.');
  const pr = S['sauts à la perche réussis'] ?? 0, pf = S['sauts à la perche refusés'] ?? 0;
  if (pr + pf >= 3) add('bac', 'La perche', `${pr} sauts réussis, ${pf} refusés`, pf > pr ? 'Montrer quand la perche est utilisable (bouchon/flèche au bord de l\'eau) et expliquer pourquoi elle refuse.' : 'La perche fonctionne bien.');
  const rien = Object.entries(A.matrice).filter(([, v]) => v.rien).map(([k]) => k);
  if (rien.length) add('bac', 'Outils qui ne réagissent pas', rien.slice(0, 12).join(' · '), 'Chaque outil sur chaque chose devrait au moins faire un petit geste ou un message (« la pelle rebondit sur le rocher »).');

  // --- joueur gestion / économie ---
  const ppm = Object.entries(Lst).filter(([k]) => k.startsWith('Poufs/minute : ')).map(([k, v]) => [k.slice(15), moy(v)]).filter(([, v]) => v != null).sort((a, b) => b[1] - a[1]);
  if (ppm.length >= 2) {
    add('gestion', 'Ce que rapporte chaque activité', ppm.map(([a, v]) => `${a} ${f1(v)} Poufs/min`).join(' · '), '');
    if (ppm[ppm.length - 1][1] > 0 && ppm[0][1] / ppm[ppm.length - 1][1] > 5) add('gestion', 'Économie déséquilibrée', `« ${ppm[0][0]} » rapporte ${f1(ppm[0][1] / ppm[ppm.length - 1][1])} fois plus que « ${ppm[ppm.length - 1][0]} »`, 'Rapprocher les gains pour que toutes les activités vaillent le coup, ou assumer une activité « riche » plus difficile.');
  }
  if (S['Poufs gagnés en vendant']) add('gestion', 'Ventes', `${S['Poufs gagnés en vendant']} Poufs gagnés en ${S['visites à la boutique'] ?? 0} visites (${f1(moy(Lst['gain par visite boutique']))} par visite)`, '');
  if (A.economie) {
    const E = A.economie; const t = Object.entries(E.prixParType).map(([k, v]) => `${k} ${v.min}–${v.max}`).join(' · ');
    add('gestion', 'Fourchettes de prix par type', t, '');
    if (E.gratuits?.length) add('gestion', 'Objets à 0 Poufs', E.gratuits.slice(0, 15).join(', '), 'Vérifier si c\'est voulu (sinon ils ne se vendent pas).');
    const cr = E.critteres ?? []; if (cr.length) add('gestion', 'Bêtes les plus chères / les moins chères', cr.slice(0, 3).map((c) => c[0] + ' ' + c[1]).join(', ') + ' … ' + cr.slice(-3).map((c) => c[0] + ' ' + c[1]).join(', '), '');
  }
  const rac = Object.entries(A.raccourcis).filter(([k]) => !k.startsWith('outil donné'));
  if (rac.length) add('tous', 'Actions que le bot n\'a pas réussi à faire « à la main »', rac.map(([k, n]) => `${k} ×${n}`).join(' · '), 'Ce sont des endroits où l\'interface n\'est pas évidente (ou pas encore comprise par le bot) : à regarder.');
  return out;
}

function md(A, R, cfg) {
  const L = [];
  const F = Object.values(A.findings).sort((a, b) => GRAV[a.gravite] - GRAV[b.gravite] || b.parties.size - a.parties.size || b.n - a.n);
  L.push(`# Rapport des bots testeurs — ${new Date().toLocaleString('fr-FR')}`, '');
  L.push(`**${A.parties} parties** (${A.ok} terminées normalement, issues : ${Object.entries(A.fins).map(([k, v]) => k + ' ×' + v).join(', ')}), **${f1(A.minutes)} minutes** de jeu au total, ${cfg.duree} s par partie.`, '');
  L.push(`Résumé : **${F.filter((f) => f.gravite === 'bloquant').length} bloquants**, **${F.filter((f) => f.gravite === 'bug').length} bugs**, **${F.filter((f) => f.gravite === 'gene').length} gênes**, **${F.filter((f) => f.gravite === 'idee').length} idées**, **${Object.keys(A.erreursJS).length} erreurs JavaScript différentes**.`, '');
  L.push('| Profil | Parties | Minutes | Problèmes notés |', '|---|---|---|---|');
  for (const [p, v] of Object.entries(A.parProfil)) L.push(`| ${p} — ${cfg.PROFILS?.[p]?.but ?? ''} | ${v.parties} | ${f1(v.minutes)} | ${v.problemes} |`);
  L.push('', '## 1. Bugs et problèmes trouvés', '');
  if (!F.length) L.push('Aucun problème détecté.');
  let k = 0;
  for (const f of F) {
    k++; L.push(`### ${k}. ${GRAV_TXT[f.gravite]} — ${f.titre}`);
    L.push(`- Vu **${f.n} fois** dans **${f.parties.size} partie(s)** (profils : ${[...f.profils].join(', ')}) · catégorie : ${f.type}`);
    if (f.positions.length) L.push(`- Où : ${f.positions.slice(0, 4).map((p) => `${p.lieu} (x ${p.x}, z ${p.z})`).join(' ; ')}`);
    if (f.objets?.size) L.push(`- Objets concernés : ${[...f.objets].slice(0, 15).join(', ')}${f.objets.size > 15 ? '…' : ''}`);
    if (f.details && Object.keys(f.details).length) L.push(`- Détails : \`${JSON.stringify(f.details).slice(0, 240)}\``);
    for (const c of f.captures.slice(0, 2)) L.push(`- Capture : ![](captures/${c})`);
    L.push('');
  }
  if (Object.keys(A.erreursJS).length) { L.push('## 2. Erreurs JavaScript (console)', ''); for (const [e, n] of Object.entries(A.erreursJS).sort((a, b) => b[1] - a[1]).slice(0, 25)) L.push(`- ×${n} \`${e.replace(/`/g, "'")}\``); L.push(''); }
  L.push('## 3. Le regard des joueurs', '', '_Règles tirées de ce que remarquent les joueurs de ces genres, appliquées aux mesures des bots. Les chiffres sont des preuves, les idées sont des propositions à valider._', '');
  for (const [qui, titre] of [['cosy', 'Joueur·se « île cosy » (collection, ambiance, personnages)'], ['bac', 'Joueur·se « bac à sable » (récolte, construction, liberté)'], ['gestion', 'Joueur·se « gestion / économie »'], ['tous', 'Pour tous']]) {
    if (!R[qui].length) continue; L.push(`### ${titre}`, '');
    for (const x of R[qui]) L.push(`- **${x.titre}** — ${x.preuve}${x.idee ? `  \n  → ${x.idee}` : ''}`);
    L.push('');
  }
  const banals = R.parties?.filter((r) => r.profil === 'banal' && r.timeline?.length).slice(0, 2) ?? [];
  if (banals.length) {
    L.push('## Récit d\'une partie banale (vue par le bot)', '');
    for (const r of banals) {
      const mm = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
      L.push(`**Partie ${r.n}** — ${r.etat?.argent ?? '?'} Poufs à la fin, ${r.etat?.musee ?? 0} pièce(s) au musée, bâtiments : ${(r.etat?.batiments ?? []).join(', ')}. Objectif affiché à la fin : « ${r.etat?.quete ?? ''} »`, '');
      const ev = [...(r.timeline ?? []).map(([t, k, x]) => [t, k === 'dialogue' ? `on me dit : « ${x} »` : k === 'message' ? `le jeu m'affiche « ${x} »` : `j'essaie : ${x}`]), ...(r.etapes ?? []).map((e) => [e.t, `✅ ${e.nom}`]), ...Object.values(r.findings ?? {}).filter((f) => f.gravite !== 'idee').map((f) => [f.t, `⚠️ ${f.titre}`])].sort((a, b) => a[0] - b[0]);
      let last = ''; for (const [t, x] of ev.slice(0, 60)) { if (x === last) continue; last = x; L.push(`- ${mm(t)} ${x}`); }
      L.push('');
    }
  }
  L.push('## 4. Mesures brutes', '');
  L.push('| Mesure | Valeur |', '|---|---|');
  for (const [k2, v] of Object.entries(A.stats).sort()) L.push(`| ${k2} | ${v} |`);
  for (const [k2, v] of Object.entries(A.listes).sort()) if (v.length && typeof v[0] === 'number') L.push(`| ${k2} | médiane ${f1(med(v))} · moyenne ${f1(moy(v))} · ${v.length} mesures |`);
  L.push('', `Images calculées : ${A.frames.n} · temps moyen de calcul d'une image (sans le dessin) ${f1(A.frames.total / Math.max(1, A.frames.n))} ms · images lentes (> 50 ms) ${A.frames.lents} · pire ${f1(A.frames.pire)} ms`, '');
  if (Object.keys(A.etapes).length) { L.push('**Étapes atteintes (médiane, en secondes après le début)**', ''); for (const [e, t] of Object.entries(A.etapes)) L.push(`- ${e} : ${f1(med(t))} s (${t.length} partie(s))`); L.push(''); }
  const tt = Object.entries(A.toasts).sort((a, b) => b[1] - a[1]).slice(0, 15);
  if (tt.length) { L.push('**Messages les plus vus**', ''); for (const [m, n] of tt) L.push(`- ×${n} « ${m} »`); L.push(''); }
  if (Object.keys(A.blocages).length) { L.push('**Causes des blocages en marchant**', ''); for (const [c, n] of Object.entries(A.blocages).sort((a, b) => b[1] - a[1])) L.push(`- ${c} : ${n}`); L.push(''); }
  if (Object.keys(A.matrice).length) { L.push('**Outil × cible : ce qui se passe**', ''); for (const [c, v] of Object.entries(A.matrice).sort()) L.push(`- ${c} : ${Object.keys(v).join(' / ')}`); L.push(''); }
  if (Object.keys(A.personnages).length) { L.push('**Conversations par personnage** : ' + Object.entries(A.personnages).map(([n, v]) => `${n} ${v}`).join(', '), ''); }
  L.push('## 5. Ce que les bots ne savent pas juger', '', '- La beauté, l\'ambiance, si un modèle « ressemble » à ce qu\'il doit être : les captures servent à ça, il faut les regarder.', '- Le plaisir réel : les règles ci-dessus repèrent les signes connus de frustration (attente, répétition, échec, blocage), pas le fun.', '- Le jeu à deux en réseau : non testé ici.', '');
  return L.join('\n');
}

export function ecrireRapport(resultats, dossier, cfg = {}) {
  const A = agreger(resultats); const R = regardJoueur(A); R.parties = resultats;
  const fichier = path.join(dossier, 'RAPPORT.md');
  fs.writeFileSync(fichier, md(A, R, cfg));
  const ser = JSON.parse(JSON.stringify(A, (k, v) => (v instanceof Set ? [...v] : v)));
  fs.writeFileSync(path.join(dossier, 'resume.json'), JSON.stringify({ agregat: ser, regard: { ...R, parties: undefined } }, null, 1));
  return fichier;
}

// utilisation directe : node rapport.mjs <dossier>
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dossier = path.resolve(process.argv[2] ?? '.');
  const parties = fs.readdirSync(path.join(dossier, 'parties')).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dossier, 'parties', f), 'utf8')));
  const { PROFILS } = await import('./profils-liste.mjs').catch(() => ({ PROFILS: {} }));
  console.log(ecrireRapport(parties, dossier, { duree: '?', PROFILS }));
}
