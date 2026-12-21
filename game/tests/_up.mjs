import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4186', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 600 } }); await p.goto('http://localhost:4186/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 300000 }); await p.waitForTimeout(2000);
const res = [];
for (const [x, z, key] of [[52, 0, 's'], [52, 0, 'w'], [48, 2, 'a'], [56, 2, 'd'], [64, 0, 's'], [64, 0, 'w'], [70, 2, 'd'], [40, 0, 's']]) {
  const r = await p.evaluate(async ([x, z, key]) => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); if (!g.interior) { g.enter(g.island.buildings.find((b) => b.kind === 'musee')); await new Promise((r) => setTimeout(r, 3000)); }
    const O = g.interior.group.position; g.pos.set(O.x + x, O.y, O.z + z); g.player.root.position.copy(g.pos);
    const code = { w: 'KeyW', s: 'KeyS', a: 'KeyA', d: 'KeyD' }[key]; window.dispatchEvent(new KeyboardEvent('keydown', { key, code })); await new Promise((r) => setTimeout(r, 4000)); window.dispatchEvent(new KeyboardEvent('keyup', { key, code }));
    await new Promise((r) => setTimeout(r, 2500)); return `${x},${z},${key} → ${g.interior ? 'dedans ' + (g.pos.x - O.x).toFixed(1) + ',' + (g.pos.z - O.z).toFixed(1) : 'SORTI'}`; }, [x, z, key]);
  res.push(r);
}
console.log(res.join('\n')); await b.close(); srv.kill();
