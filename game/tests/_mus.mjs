import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4185', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 700 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
await p.goto('http://localhost:4185/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 300000 }); await p.waitForTimeout(2000);
const go = async (kind, x, z, out) => { await p.evaluate(async ([kind, x, z]) => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); if (!g.interior || g.interior.kind !== kind) { if (g.interior) { g.exitInterior(); await new Promise((r) => setTimeout(r, 1500)); } g.enter(g.island.buildings.find((b) => b.kind === kind) ?? { ...g.island.buildings.find((b) => b.kind === 'musee'), kind }); await new Promise((r) => setTimeout(r, 2500)); }
  const O = g.interior.group.position; g.pos.set(O.x + x, O.y, O.z + z); g.player.root.position.copy(g.pos); g.stairsLock = true; }, [kind, x, z]); await p.waitForTimeout(2500); await p.screenshot({ path: out }); };
await go('musee', 0, 3.5, '/tmp/m_hall.png'); await go('musee', -14, 3.0, '/tmp/m_aqua.png'); await go('musee', 14, 3.0, '/tmp/m_ins.png'); await go('musee', -56.8, 0, '/tmp/m_av.png');
const mv = await p.evaluate(async () => { const g = window.__game; g.stairsLock = false; const x0 = g.pos.x; window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', code: 'KeyD' })); await new Promise((r) => setTimeout(r, 900)); window.dispatchEvent(new KeyboardEvent('keyup', { key: 'd', code: 'KeyD' })); return +(g.pos.x - x0).toFixed(2); });
console.log('jardin: déplacement', mv);
await go('musee', 0, 0.5, '/tmp/m_stairs.png'); await go('musee', 52, 1.5, '/tmp/m_up.png'); await go('musee', 68, 3.0, '/tmp/m_sta.png'); await go('musee', 49, 4.5, '/tmp/m_fos.png');
console.log('errs', errs); await b.close(); srv.kill();
