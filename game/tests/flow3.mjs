import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4178', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
const ev = (f, a) => p.evaluate(f, a);
const shot = async (n, w = 600) => { await p.waitForTimeout(w); await p.screenshot({ path: `/tmp/h${n}.png` }); };
await p.goto('http://localhost:4178/'); await p.waitForSelector('.creator2', { timeout: 120000 });
await p.fill('#nm', 'Lynda'); await p.click('.c2-go'); await p.click('.c2-confirm .yes');
await p.waitForSelector('.isle', { timeout: 30000 }); await shot(0, 500);
await p.click('.isle[data-n="1"]'); await p.click('.go'); await p.waitForTimeout(4000);
await ev(() => { const g = window.__game; g.alwaysDay = true; g.ui.closeDialog(); });
await shot(1, 1500);
// tente
await ev(() => { const g = window.__game; const t = g.island.buildings.find((b) => b.kind === 'tente'); g.pos.copy(t.door); g.facing = Math.PI; g.action(); });
await shot(2, 1500);
await ev(() => { const g = window.__game; g.mayorTalk(g.intNpc); });
await shot(3, 800);
const inv = await ev(() => { const g = window.__game; g.ui.closeDialog(); g.ui.closeDialog(); return g.save.inv.map((s) => s.id); });
await ev(() => window.__game.exitInterior()); await p.waitForTimeout(1500);
// poser mairie, maison, boutique, fontaine, banc
const placed = await ev(() => { const g = window.__game; const out = [];
  const tryB = (item) => { const i = g.save.inv.findIndex((s) => s.id === item); if (i < 0) return item + ':none'; g.useItem(i); const st = g.pos.clone(); for (let r = 4; r < 40; r += 2) for (let a = 0; a < 6.28; a += 0.4) { g.pos.set(st.x + Math.cos(a) * r, 0, st.z + Math.sin(a) * r); g.facing = 0; if (!g.buildTarget().why) { g.place(); g.pos.copy(st); return item + ':ok'; } } g.cancelPlacing(); g.pos.copy(st); return item + ':fail'; };
  out.push(tryB('plan_mairie'), tryB('plan_boutique'), tryB('plan_maison'));
  const tryO = (item) => { const i = g.save.inv.findIndex((s) => s.id === item); g.useItem(i); const st = g.pos.clone(); for (let r = 3; r < 30; r += 1.5) for (let a = 0; a < 6.28; a += 0.5) { g.pos.set(st.x + Math.cos(a) * r, 0, st.z + Math.sin(a) * r); g.facing = 0; const c = g.frontCell(1.3); if (!g.island.canPlaceObj(g.carry.k, c.i, c.j, 0)) { g.decoAction(); g.pos.copy(st); return item + ':ok'; } } g.pos.copy(st); return item + ':fail'; };
  out.push(tryO('o_fontaine'), tryO('o_banc'), tryO('o_lampadaire'));
  return out; });
await p.waitForTimeout(1500);
await ev(() => { const g = window.__game; const m = g.island.buildings.find((b) => b.kind === 'mairie'); const f = [...g.island.objs.values()].find((o) => o.k === 'o_fontaine'); const t = f ? f.mesh.position : m.door; g.pos.set(t.x, 0, t.z + 4); g.facing = Math.PI; });
await shot(4, 1500);
await ev(() => { const g = window.__game; const m = g.island.buildings.find((b) => b.kind === 'mairie'); g.pos.copy(m.door); g.pos.z += 2.5; g.facing = Math.PI; g.camDist = 16; g.camH = 9; });
await shot(5, 1500);
// déplacer la fontaine en mode aménagement
const mv = await ev(() => { const g = window.__game; const f = [...g.island.objs.values()].find((o) => o.k === 'o_fontaine'); if (!f) return 'nofountain'; const c = g.island.at(f.i, f.j); g.pos.set(c.x, 0, c.z - 1.2); g.facing = 0; g.toggleDeco(); g.decoAction(); const carrying = !!g.carry; g.pos.x += 5; g.updateDecoGhost(); g.carry.r = 1; g.decoAction(); g.toggleDeco(); const f2 = g.island.objs.get(f.id); return [carrying, f2 && f2.i !== f.i]; });
// roue d'outils
await ev(() => window.__game.ui.toggleWheel()); await shot(6, 500); await ev(() => window.__game.ui.toggleWheel());
// rocher
const rk = await ev(() => { const g = window.__game; const r = [...g.island.things.values()].find((t) => t.type === 'rock'); const p0 = r.mesh.position; g.pos.set(p0.x, p0.y, p0.z + 1.1); g.facing = Math.PI; g.setTool('shovel'); g.action(); return [p0.x, p0.z]; });
await shot(7, 900); await p.waitForTimeout(800);
const money0 = await ev(() => window.__game.save.inv.length);
// mairie intérieur
await ev(() => { const g = window.__game; g.setTool('shovel'); const m = g.island.buildings.find((b) => b.kind === 'mairie'); g.pos.copy(m.door); g.facing = Math.PI; g.action(); });
await shot(8, 1600);
await ev(() => window.__game.exitInterior()); await p.waitForTimeout(1300);
await ev(() => { const g = window.__game; const m = g.island.buildings.find((b) => b.kind === 'boutique'); g.pos.copy(m.door); g.facing = Math.PI; g.action(); });
await shot(9, 1600);
await ev(() => window.__game.exitInterior()); await p.waitForTimeout(1300);
await ev(() => { const g = window.__game; const m = g.island.buildings.find((b) => b.kind === 'house'); g.pos.copy(m.door); g.pos.z += 3; g.facing = Math.PI; g.setTool('net'); });
await shot(10, 1500);
await ev(() => { const g = window.__game; const ap = g.island.buildings.find((b) => b.kind === 'aeroport'); g.pos.copy(ap.door); g.pos.z += 1; g.facing = Math.PI; g.camDist = 22; g.camH = 14; });
await shot(11, 1800);
console.log(JSON.stringify({ inv, placed, mv, rk, money0 }));
console.log('ERR', errs.slice(0, 10).join('\n'));
await b.close(); srv.kill();
