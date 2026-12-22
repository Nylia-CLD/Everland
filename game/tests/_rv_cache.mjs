// 3.2 : le personnage est-il caché ? Autour de chaque bâtiment (4 côtés) et derrière des arbres, 8 directions de caméra.
import { chromium } from 'playwright';
const url = process.argv[2] || 'file:///tmp/out/Petite%20Ile%20a%20Deux%20-%20TEST.html';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling'] });
const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage();
await p.addInitScript(() => { window.__forceHour = 11; });
await p.goto(url); await p.waitForFunction(() => window.__game?.started && window.__game.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 300000 });
await p.waitForTimeout(3000);
const spots = await p.evaluate(() => { const g = window.__game, L = [];
  for (let k = 0; k < 10; k++) g.ui.closeDialog?.();
  for (const B of g.island.buildings) { if (!B.group || B.kind === 'hydravion') continue; const r = g.island.wallRect?.(B); if (!r) continue;
    const x0 = r.x0 ?? r.minX, x1 = r.x1 ?? r.maxX, z0 = r.z0 ?? r.minZ, z1 = r.z1 ?? r.maxZ; if (![x0, x1, z0, z1].every((v) => typeof v === 'number')) continue;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (const [x, z, c] of [[cx, z0 - 0.8, 'nord'], [cx, z1 + 0.8, 'sud'], [x0 - 0.8, cz, 'ouest'], [x1 + 0.8, cz, 'est']]) L.push({ nom: B.kind + ' ' + c, x, z }); }
  const arbres = [...g.island.things.values()].filter((t) => t.type === 'tree' && t.mesh && t.data?.kind !== 'stump');
  for (const t of arbres.filter((_, k) => k % Math.max(1, Math.floor(arbres.length / 8)) === 0).slice(0, 8)) L.push({ nom: 'arbre ' + t.data?.kind, x: t.mesh.position.x + 0.9, z: t.mesh.position.z + 0.3 });
  return L; });
const res = [];
for (const s of spots) {
  for (let k = 0; k < 8; k++) {
    const yaw = k * Math.PI / 4;
    await p.evaluate(([s, yaw]) => { const g = window.__game; g.pos.set(s.x, window.__hAt(s.x, s.z), s.z); g.player.root.position.copy(g.pos); g.camYaw = yaw; g.joy.on = false; }, [s, yaw]);
    await p.waitForTimeout(1100); await p.evaluate(() => { window.__game.silT = 0; }); await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const g = window.__game; const RC = g._camRc?.constructor || g.camera.constructor; const c = g.camera.position.clone(), T = g.player.root.position;
      const cible = [0.95, 0.4].map((h) => T.clone().setY(T.y + h)); let cache = 0, par = '';
      for (const H of cible) { const d = H.clone().sub(c), L = d.length(); const rc = new g._camRc.constructor(c, d.normalize(), 0.1, L - 0.35);
        const h = rc.intersectObjects(g.scene.children, true).find((h) => { const o = h.object; if (!o.visible || !o.isMesh || o.userData?.isSil) return false; let q = o; while (q) { if (q === g.player.root || !q.visible) return false; q = q.parent; } const m = Array.isArray(o.material) ? o.material[0] : o.material; return !(m?.transparent && (m.opacity ?? 1) < 0.6) && m?.visible !== false && !m?.depthTest === false; });
        if (h) { cache++; let q = h.object, n = []; while (q && n.length < 4) { if (q.name) n.push(q.name); q = q.parent; } par ||= n.join('<') || h.object.type; } }
      return { cache, par, sil: !!g.silMat?.visible, mode: g.camMode }; });
    if (r.cache) res.push({ lieu: s.nom, yaw: +yaw.toFixed(2), ...r });
  }
  process.stdout.write('.');
}
console.log('\nendroits testés', spots.length, '× 8 ; cas cachés', res.length);
const par = {}; for (const r of res) { const k = r.lieu.split(' ')[0] + ' ← ' + r.par.split('<').slice(0, 2).join('<'); par[k] = (par[k] || 0) + 1; }
console.log(Object.entries(par).sort((a, b) => b[1] - a[1]).map(([k, v]) => v + '  ' + k).join('\n'));
const tout = res.filter((r) => r.cache === 2); console.log('caché en entier', tout.length, 'dont sans silhouette', tout.filter((r) => !r.sil).length); console.log(tout.filter((r) => !r.sil).map((r) => r.lieu + ' yaw ' + r.yaw + ' ← ' + r.par).join('\n'));
await b.close();
