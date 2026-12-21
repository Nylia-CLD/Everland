import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4190', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 640 } });
const ev = (f, a) => p.evaluate(f, a);
await p.goto('http://localhost:4190/'); await p.waitForSelector('.creator2', { timeout: 120000 });
await p.fill('#nm', 'Lynda'); await p.click('.c2-go'); await p.click('.c2-confirm .yes');
await p.waitForSelector('.isle', { timeout: 30000 }); await p.waitForTimeout(400);
await p.click('.isle[data-n="1"]'); await p.click('.go'); await p.waitForTimeout(3500);
const r = await ev(() => { const g = window.__game; for (let k = 0; k < 6; k++) g.ui.closeDialog(); g.camYaw = 0; const M = window.__map; const OX = M.toWorld(0, 0).x - 0.5, OZ = M.toWorld(0, 0).z + 0.5;
  const out = []; for (const r of M.getRamps()) { const a = { x: OX + r.u0, z: OZ - r.v0 }, bb = { x: OX + r.u1, z: OZ - r.v1 }; const q = g.island.standNear(a.x - (bb.x - a.x) * 0.15, a.z - (bb.z - a.z) * 0.15); g.pos.copy(q); g.player.root.position.copy(q); const y0 = g.pos.y;
    const tgt = { x: bb.x + (bb.x - a.x) * 0.25, z: bb.z + (bb.z - a.z) * 0.25 };
    for (let k = 0; k < 700; k++) { if (g.ui.dialogOpen) g.ui.closeDialog(); const dx = tgt.x - g.pos.x, dz = tgt.z - g.pos.z, L = Math.hypot(dx, dz); if (L < 0.3) break; g.joy = { on: true, x: dx / L, y: dz / L }; g.movePlayer(1 / 60); }
    g.joy = { on: false, x: 0, y: 0 }; out.push({ id: r.id, dh: +(r.h1 - r.h0).toFixed(2), len: +Math.hypot(r.u1 - r.u0, r.v1 - r.v0).toFixed(1), climbed: +(g.pos.y - y0).toFixed(2), reached: Math.hypot(tgt.x - g.pos.x, tgt.z - g.pos.z) < 0.5 }); }
  return out; });
console.log(JSON.stringify(r));
await b.close(); srv.kill();
