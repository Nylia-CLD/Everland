// visite : extérieur + intérieur de chaque bâtiment (captures dans /tmp/tour)
import { chromium } from 'playwright'; import { spawn } from 'child_process'; import fs from 'fs';
fs.mkdirSync('/tmp/tour', { recursive: true });
const only = (process.env.ONLY || 'mairie,boutique,musee,aeroport,camping,house').split(',');
const srv = spawn('npx', ['vite', '--port', '4199', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 700 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4199/?test=1'); await p.waitForFunction(() => window.__game?.island?.objs?.size > 5, null, { timeout: 300000 }); await p.waitForTimeout(1500);
for (const kind of only) {
  const ok = await p.evaluate((kind) => { const g = window.__game; window.__forceHour = 11; for (let k = 0; k < 8; k++) g.ui.closeDialog(); const B = g.island.buildings.find((x) => x.kind === kind); if (!B) return false;
    g.pos.set(B.door.x + 1.5, g.pos.y, B.door.z + 5); g.player.root.position.copy(g.pos); g.camDist = 13; g.camH = 7; g.camYaw = 0; return true; }, kind);
  if (!ok) { console.log('pas de', kind); continue; }
  await p.waitForTimeout(2500); await p.screenshot({ path: `/tmp/tour/${kind}_ext.png` });
  await p.evaluate((kind) => { const g = window.__game; const B = g.island.buildings.find((x) => x.kind === kind); g.enter(B); }, kind);
  await p.waitForTimeout(4500);
  const info = await p.evaluate(() => { const g = window.__game; const I = g.interior; if (!I) return null; return { w: I.w, d: I.d, ox: g.pos.x, oz: g.pos.z, oy: g.pos.y }; });
  if (!info) { console.log(kind, 'pas entré'); continue; }
  const views = [[0, info.d / 2 - 1.5, 0, 10, 6], [0, 0, Math.PI, 9, 5], [-info.w / 4, 0, Math.PI / 2, 8, 5], [info.w / 4, 0, -Math.PI / 2, 8, 5]];
  let n = 0;
  for (const [dx, dz, yaw, cd, ch] of views) {
    await p.evaluate(([dx, dz, yaw, cd, ch, info]) => { const g = window.__game; const I = g.interior; const cx = info.ox, cz = info.oz - (info.d / 2 - 1.2); g.pos.set(cx + dx, info.oy, cz + dz + (info.d / 2 - 1.2) - info.d / 2 + 1.2); g.player.root.position.copy(g.pos); g.camDist = cd; g.camH = ch; g.camYaw = yaw; }, [dx, dz, yaw, cd, ch, info]);
    await p.waitForTimeout(1800); await p.screenshot({ path: `/tmp/tour/${kind}_in${n++}.png` });
  }
  await p.evaluate(() => { const g = window.__game; g.exitInterior?.(); g.leave?.(); }); await p.waitForTimeout(3500);
}
console.log('errs', errs.slice(0, 3)); await b.close(); srv.kill();
