#!/usr/bin/env node
/*
 * Compare deux séries de bots (avant / après une modification du jeu) :
 * problèmes nouveaux, problèmes disparus, mesures qui ont beaucoup changé.
 *
 *   node comparer.mjs rapports/2026-12-21-serie2 rapports/2026-12-21-serie3
 *
 * Écrit COMPARAISON.md dans le dossier de la nouvelle série.
 */
import fs from 'node:fs';
import path from 'node:path';

const [a, b] = process.argv.slice(2).map((p) => path.resolve(p));
if (!a || !b) { console.error('Usage : node comparer.mjs <ancienne série> <nouvelle série>'); process.exit(1); }
const lire = (d) => JSON.parse(fs.readFileSync(path.join(d, 'resume.json'), 'utf8')).agregat;
const A = lire(a), B = lire(b);
const cle = (f) => f.type + '|' + f.titre.replace(/\d+(\.\d+)?/g, '#');
const idx = (X) => { const m = new Map(); for (const f of Object.values(X.findings)) { const k = cle(f); const o = m.get(k); if (o) { o.n += f.n; o.parties = o.parties.concat(f.parties); } else m.set(k, { ...f }); } return m; };
const FA = idx(A), FB = idx(B);
const ordre = { bloquant: 0, bug: 1, gene: 2, idee: 3 };
const tri = (l) => l.sort((x, y) => ordre[x.gravite] - ordre[y.gravite] || y.parties.length - x.parties.length);
const nouveaux = tri([...FB.entries()].filter(([k]) => !FA.has(k)).map(([, f]) => f));
const disparus = tri([...FA.entries()].filter(([k]) => !FB.has(k)).map(([, f]) => f));
const pire = tri([...FB.entries()].filter(([k, f]) => FA.has(k) && f.n / B.minutes > (2 * FA.get(k).n) / A.minutes && f.n > 5).map(([k, f]) => ({ ...f, avant: FA.get(k).n })));
const G = { bloquant: '🔴', bug: '🟠', gene: '🟡', idee: '💡' };
const L = [`# Comparaison des séries de bots`, '', `Avant : \`${path.basename(a)}\` (${A.parties} parties, ${Math.round(A.minutes)} min) · Après : \`${path.basename(b)}\` (${B.parties} parties, ${Math.round(B.minutes)} min)`, ''];
L.push(`## Nouveaux problèmes (${nouveaux.length})`, '');
for (const f of nouveaux) L.push(`- ${G[f.gravite]} ${f.titre} — ${f.n} fois, ${f.parties.length} partie(s), profils : ${f.profils.join(', ')}${f.positions?.[0] ? ` · ex. ${f.positions[0].lieu} (x ${f.positions[0].x}, z ${f.positions[0].z})` : ''}`);
L.push('', `## Problèmes qui ont disparu (${disparus.length})`, '', '_Corrigés, ou simplement pas rencontrés cette fois : à confirmer avec plus de parties._', '');
for (const f of disparus) L.push(`- ${G[f.gravite]} ${f.titre} (avant : ${f.n} fois)`);
L.push('', `## Problèmes devenus beaucoup plus fréquents (${pire.length})`, '');
for (const f of pire) L.push(`- ${G[f.gravite]} ${f.titre} : ${f.avant} → ${f.n} fois`);
L.push('', '## Mesures qui ont changé de plus de 30 %', '', '| Mesure | Avant (par min) | Après (par min) |', '|---|---|---|');
for (const k of new Set([...Object.keys(A.stats), ...Object.keys(B.stats)])) {
  const va = (A.stats[k] ?? 0) / A.minutes, vb = (B.stats[k] ?? 0) / B.minutes;
  if (Math.max(va, vb) > 0.2 && Math.abs(vb - va) / Math.max(va, vb) > 0.3) L.push(`| ${k} | ${va.toFixed(2)} | ${vb.toFixed(2)} |`);
}
L.push('', `Erreurs JavaScript : avant ${Object.keys(A.erreursJS).length} différentes, après ${Object.keys(B.erreursJS).length}.`);
for (const e of Object.keys(B.erreursJS).filter((e) => !(e in A.erreursJS))) L.push(`- nouvelle : \`${e.slice(0, 200)}\``);
fs.writeFileSync(path.join(b, 'COMPARAISON.md'), L.join('\n'));
console.log(path.join(b, 'COMPARAISON.md'));
