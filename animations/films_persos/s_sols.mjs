// GIF : marche puis course sur chaque sol (traces, poussière, éclaboussures)
import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs';
const HTML = process.env.HTML || '/tmp/out2/Petite Ile a Deux - TEST.html';
const { browser, page } = await open(HTML, 760, 520);
await prep(page);
const want = (process.env.SOLS || 'neige,sable,eau,pierre,bois,terre').split(',');
// chemins posés pour l'essai (pavés, planches, terre) à côté d'une ligne d'herbe
const spots = await page.evaluate((want) => {
  const g = window.__game, A = window.__animPersosAPI, out = {};
  const p0 = g.pos.clone();
  for (let r = 2; r < 60; r += 0.7) for (let a = 0; a < 6.28; a += 0.13) {
    const x = p0.x + Math.cos(a) * r, z = p0.z + Math.sin(a) * r;
    for (const dirK of [0, 1, 2, 3]) {
      const da = dirK * Math.PI / 2 + a; const dx = Math.sin(da), dz = Math.cos(da);
      const s0 = g.island.canStand(x, z, 0.5, false); if (!s0.ok || s0.swim) continue;
      const sol = A.surfaceAt(x, z, s0.y ?? window.__hAt(x, z)); if (!want.includes(sol) || out[sol]) continue;
      let ok = true; for (let q = 1; q <= 17; q++) { const xx = x + dx * q * 0.75, zz = z + dz * q * 0.75; const s = g.island.canStand(xx, zz, 0.5, false); if (!s.ok || s.swim || A.surfaceAt(xx, zz, s.y ?? window.__hAt(xx, zz)) !== sol) { ok = false; break; } }
      if (ok && (sol === 'neige' || sol === 'herbe')) { const occ = g.island.occ; for (let q = -2; q <= 19 && ok; q++) for (let a2 = -5; a2 <= 5 && ok; a2++) for (let b2 = -5; b2 <= 5 && ok; b2++) { const xx = x + dx * q * 0.75 + a2, zz = z + dz * q * 0.75 + b2; const ci = Math.floor(xx + 61), cj = Math.floor(-zz + 49); if (ci < 0 || cj < 0 || ci >= 122 || cj >= 110 || (occ[cj * 122 + ci] === 3 || (Math.abs(a2) <= 1 && Math.abs(b2) <= 1 && occ[cj * 122 + ci] !== 0))) ok = false; } }
      if (ok && (sol === 'neige' || sol === 'herbe')) { (out.__cands ||= []).push({ x, z, face: da }); if (out.__cands.length < 60) continue; }
      if (ok) out[sol] = { x, z, face: da };
    }
  }
  // sols posés : trois bandes parallèles à la ligne d'herbe/neige
  // une base où les 3 bandes parallèles sont sur de l'herbe plate, sans eau ni obstacle, caméra dégagée
  const M = window.__map, cellOk = (x, z, h0) => { const ci = Math.floor(x + 61), cj = Math.floor(-z + 49); if (ci < 0 || cj < 0 || ci >= 122 || cj >= 110) return false; const k = cj * 122 + ci; return M.cell[k] === 'grass' && g.island.occ[k] === 0 && Math.abs(window.__hAt(x, z) - h0) < 0.35; };
  let base = null;
  for (const c of (out.__cands || [])) { const px = Math.cos(c.face), pz = -Math.sin(c.face), dx = Math.sin(c.face), dz = Math.cos(c.face), h0 = window.__hAt(c.x, c.z); let ok = true;
    for (let off = -3.3; off <= 6.6 && ok; off += 1.1) for (let q = -1; q <= 18 && ok; q++) if (!cellOk(c.x + px * off + dx * q * 0.75, c.z + pz * off + dz * q * 0.75, h0)) ok = false;
    if (ok) { base = c; break; } }
  if (base) out.neige = base; else console.log("pas de base dégagée");
  delete out.__cands;
  if (base) { const px = Math.cos(base.face), pz = -Math.sin(base.face), dx = Math.sin(base.face), dz = Math.cos(base.face);
    [['pierre', 'paves', 2.2], ['bois', 'dalles', -2.2], ['terre', 'terre', 4.4]].forEach(([sol, kind, off]) => { if (!want.includes(sol)) return; let ok = true;
      for (let q = -1; q <= 18; q++) { const x = base.x + px * off + dx * q * 0.75, z = base.z + pz * off + dz * q * 0.75; const c = { i: Math.floor(x + 61), j: Math.floor(-z + 49) }; g.doEdit('path:' + c.i + ',' + c.j, kind); }
      out[sol] = { x: base.x + px * off, z: base.z + pz * off, face: base.face }; }); }
  return out;
}, want);
console.log(JSON.stringify(spots));
for (const sol of want) {
  const s = spots[sol]; if (!s) { console.log('pas trouvé', sol); continue; }
  await page.evaluate((s) => { const g = window.__game; g.pos.set(s.x, window.__hAt(s.x, s.z), s.z); g.player.root.position.copy(g.pos); g.facing = s.face; g.player.root.rotation.y = s.face; g.camYaw = s.face + Math.PI;
    window.__cam = { yaw: s.face + 1.25, d: 4.4, h: 1.9, ly: 0.3 }; document.querySelectorAll('.toast').forEach(e => e.remove()); }, s);
  await step(page, 15);
  const d = await film(page, 'sol_' + sol, 3.4, { fps: 25, each: async (t, i) => {
    if (i === 3) await page.evaluate(() => window.__game.keys.add('arrowup'));
    if (i === 40) await page.evaluate(() => window.__game.keys.add('shift'));
    if (i === 72) await page.evaluate(() => { window.__game.keys.delete('arrowup'); window.__game.keys.delete('shift'); });
    await page.evaluate(() => { const g = window.__game; g.camYaw = g.facing + Math.PI; if (g.ui.dialogOpen) g.ui.closeDialog(); document.querySelectorAll('.toast').forEach(e => e.remove()); });
  } });
  gif(d, `/tmp/h/sol_${sol}.gif`, { fps: 25, w: 460 });
  console.log('gif', sol);
}
await browser.close();
