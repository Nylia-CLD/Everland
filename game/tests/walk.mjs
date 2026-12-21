import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4186', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 640 } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message));
const ev = (f, a) => p.evaluate(f, a);
await p.goto('http://localhost:4186/'); await p.waitForSelector('.creator2', { timeout: 120000 });
await p.fill('#nm', 'Lynda'); await p.click('.c2-go'); await p.click('.c2-confirm .yes');
await p.waitForSelector('.isle', { timeout: 30000 }); await p.waitForTimeout(400);
await p.click('.isle[data-n="1"]'); await p.click('.go'); await p.waitForTimeout(4500);
const r = await ev(() => {
  const g = window.__game; g.ui.closeDialog(); g.camYaw = 0;
  const decks = g.island.decks.map((d) => ({ ...d })); const bw = decks.find((d) => d.x1 - d.x0 < 2.5 && d.z1 - d.z0 > 5); const main = decks.find((d) => d.x1 - d.x0 > 12);
  const door = g.island.buildings.find((x) => x.id === 'aeroport').door;
  const start = { x: (bw.x0 + bw.x1) / 2, z: bw.z0 - 1.0 }; const q = g.island.standNear(start.x, start.z); g.pos.copy(q); g.player.root.position.copy(q);
  const wps = [{ x: start.x, z: bw.z1 + 0.6 }, { x: main.x0 + 1.2, z: door.z + 1.2 }, { x: door.x, z: door.z + 0.9 }, { x: main.x1 - 1.2, z: main.z1 - 1.0 }, { x: main.x0 + 1.2, z: main.z0 + 0.6 }];
  const log = []; for (const w of wps) { let stuck = 0, last = g.pos.clone(); for (let k = 0; k < 900; k++) { const dx = w.x - g.pos.x, dz = w.z - g.pos.z, L = Math.hypot(dx, dz); if (L < 0.3) break; g.joy = { on: true, x: dx / L, y: dz / L }; if (g.ui.dialogOpen) g.ui.closeDialog(); g.movePlayer(1 / 60); if (k % 30 === 29) { if (g.pos.distanceTo(last) < 0.05) { stuck++; if (stuck > 2) break; } last = g.pos.clone(); } } log.push({ to: [+w.x.toFixed(1), +w.z.toFixed(1)], at: [+g.pos.x.toFixed(1), +g.pos.z.toFixed(1)], ok: Math.hypot(w.x - g.pos.x, w.z - g.pos.z) < 0.4 }); }
  g.joy = { on: false, x: 0, y: 0 };
  const px = g.pos.x, pz0 = g.pos.z; const dbg = []; for (let z = pz0 - 0.3; z < pz0 + 0.8; z += 0.1) { const c = g.island.canStand(px, z, g.pos.y, false); dbg.push([+z.toFixed(1), c.ok, +c.y.toFixed(2)]); } const sol = g.island.solids.filter((s) => px > s.x0 - 1 && px < s.x1 + 1 && pz0 > s.z0 - 1 && pz0 < s.z1 + 1); const dk = g.island.decks.filter((s) => px > s.x0 && px < s.x1 && pz0 > s.z0 - 1 && pz0 < s.z1 + 1);
  return { dbg, sol, dk, py: g.pos.y, bw, main, door: [door.x, door.z], log, solids: g.island.solids.filter((s) => s.x1 > main.x0 - 1 && s.x0 < main.x1 + 1 && s.z1 > main.z0 - 1 && s.z0 < main.z1 + 1).map((s) => [s.x0, s.x1, s.z0, s.z1].map((v) => +v.toFixed(1))) };
});
console.log(JSON.stringify(r));
console.log('ERR', errs.join('\n'));
await b.close(); srv.kill();
