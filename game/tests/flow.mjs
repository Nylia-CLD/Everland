import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4175', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message + ' ' + (e.stack||'').split('\n')[1])); p.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
await p.goto('http://localhost:4175/');
await p.waitForSelector('.creator2', { timeout: 90000 });
await p.screenshot({ path: '/tmp/f0.png' });
await p.fill('#nm', 'Lynda'); await p.click('.c2-go'); await p.click('.c2-confirm .yes'); await p.waitForTimeout(2500);
const ev = async (f) => { const t = setTimeout(() => console.log('HANG', f.toString().slice(0, 120)), 15000); try { return await p.evaluate(f); } finally { clearTimeout(t); } };
await ev(() => { const g = window.__game; g.alwaysDay = true; });
await p.screenshot({ path: '/tmp/f1a.png' });
await p.keyboard.press('Space'); await p.waitForTimeout(300); await p.keyboard.press('Space'); await p.waitForTimeout(300);
await p.waitForTimeout(800); await p.screenshot({ path: '/tmp/f1.png' });
// aller à la porte de la mairie
const r1 = await ev(() => { const g = window.__game; g.ui.closeAll(); g.ui.closeDialog(); const m = g.island.buildings.find((b) => b.kind === 'mairie'); g.pos.copy(m.door); g.facing = Math.PI; g.action(); return { door: m.door.toArray(), n: g.island.buildings.length }; });
await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/f2.png' });
await ev(() => { const g = window.__game; g.pos.set(g.intNpc.root.position.x, 0, g.intNpc.root.position.z + 1.6); g.facing = Math.PI; g.action(); });
await p.waitForTimeout(600); await p.screenshot({ path: '/tmp/f3.png' });
for (let k = 0; k < 6; k++) { await p.keyboard.press('Space'); await p.waitForTimeout(250); }
const inv = await ev(() => window.__game.save.inv.map((s) => s.id));
// sortir et poser la maison
await ev(() => { const g = window.__game; g.ui.closeDialog(); g.exitInterior(); });
await p.waitForTimeout(1500);
const place = await ev(() => { const g = window.__game; const i = g.save.inv.findIndex((s) => s.id === 'plan_maison'); g.useItem(i); const st = g.island.at(56, 30); g.pos.copy(st); g.facing = 0; g.updateGhost(); const t = g.buildTarget(); return t; });
await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/f4.png' });
const placed = await ev(() => { const g = window.__game; for (let x = 30; x < 80; x += 3) for (let z = 20; z < 60; z += 3) { const pt = g.island.at(x, z); g.pos.copy(pt); g.updateGhost(); if (!g.buildTarget().why) { g.place(); return [x, z, g.island.buildings.map((b) => b.id)]; } } return 'none'; });
await p.waitForTimeout(1200); await p.screenshot({ path: '/tmp/f5.png' });
// entrer chez soi
await ev(() => { const g = window.__game; const h = g.island.buildings.find((b) => b.owner === g.net.me); g.pos.copy(h.door); g.facing = Math.PI; g.save.tool = 'none'; g.action(); });
await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/f6.png' });
await ev(() => { const g = window.__game; g.give('m_lit'); g.give('m_table'); const i = g.save.inv.findIndex((s) => s.id === 'm_table'); g.useItem(i); });
await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/f6b.png' });
await ev(() => { const g = window.__game; g.exitInterior(); });
await p.waitForTimeout(1200);
// pêche : aller près d'une ombre
const fish = await ev(() => { const g = window.__game; const f = g.fishSh.find((s) => s.kind === 'riviere') || g.fishSh[0]; const sp = f.mesh.position; for (let a = 0; a < 6.28; a += 0.3) { const x = sp.x + Math.cos(a) * 2.2, z = sp.z + Math.sin(a) * 2.2; const ok = g.island.canStand(x, z, window.__hAt(x, z), false); if (ok.ok) { g.pos.set(x, ok.y, z); g.player.root.position.copy(g.pos); g.facing = Math.atan2(sp.x - x, sp.z - z); g.setTool('rod'); return [f.c.id, f.kind]; } } return 'nofish ' + g.fishSh.length; });
await p.waitForTimeout(1300); await ev(() => window.__game.cast()); await p.waitForTimeout(800); await p.screenshot({ path: '/tmp/f7.png' });
let st = ''; for (let k = 0; k < 40; k++) { st = await ev(() => window.__game.fishing?.state); if (st === 'bite') { await ev(() => window.__game.reel()); break; } if (!st || st === 'empty') break; await p.waitForTimeout(150); }
await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/f8.png' });
await p.waitForTimeout(2000);
// échelle
const lad = await ev(() => { const g = window.__game; g.setTool('ladder'); for (let x = -50; x < 50; x += 1) for (let z = -40; z < 40; z += 1) { const ok = g.island.canStand(x, z, 0.55, false); if (!ok.ok || ok.y > 0.7 || ok.y < 0.4) continue; for (let a = 0; a < 6.28; a += 0.8) { const th = window.__game.island; const hx = x + Math.sin(a) * 1.5, hz = z + Math.cos(a) * 1.5; const h = th.canStand(hx, hz, 1.8, false); if (h.ok && h.y > 1.6) { g.pos.set(x, ok.y, z); g.facing = a; g.useLadder(); return [x, z, a, !!g.moveAnim]; } } } return 'none'; });
await p.waitForTimeout(1400); const lady = await ev(() => window.__game.pos.y);
await p.screenshot({ path: '/tmp/f9.png' });
// voyage

await ev(() => { const g = window.__game; g.save.money = 50000; g.ui.openPhoneApp('garde'); });
await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/f10.png' });
await ev(() => { const g = window.__game; g.ui.closeAll(); const ap = g.island.buildings.find((b) => b.kind === 'aeroport'); g.pos.copy(ap.door); g.facing = Math.PI; g.setTool('none'); g.save.tool='none'; g.action(); });
await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/f11.png' });
await ev(() => { const g = window.__game; g.exitInterior(); }); await p.waitForTimeout(1200); await p.screenshot({ path: '/tmp/f12.png' });
await ev(() => { const g = window.__game; g.buyTrip(window.__THEMES[0]); }); await p.waitForTimeout(4000); await p.screenshot({ path: '/tmp/f13.png' });
await ev(() => { const g = window.__game; g.camDist = 40; g.camH = 30; }); await p.waitForTimeout(2000); await p.screenshot({ path: '/tmp/f14.png' });

console.log(JSON.stringify({ r1, inv, place: place.why, placed, fish, st, lad, lady }));
console.log('ERR', errs.slice(0, 10).join('\n'));
await b.close(); srv.kill();
