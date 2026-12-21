import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4187', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 700 } }); await p.goto('http://localhost:4187/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 300000 }); await p.waitForTimeout(2000);
const shots = JSON.parse(process.env.SHOTS || '[[47,1,16,10],[59,1,16,10],[75,1,16,10]]'); const kind = process.env.KIND || 'musee';
let n = 0; for (const [x, z, cd, ch] of shots) {
  await p.evaluate(async ([x, z, cd, ch, kind]) => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); if (!g.interior) { g.enter(g.island.buildings.find((b) => b.kind === kind)); await new Promise((r) => setTimeout(r, 3500)); }
    const O = g.interior.group.position; g.pos.set(O.x + x, O.y, O.z + z); g.player.root.position.copy(g.pos); g.camDist = cd; g.camH = ch; }, [x, z, cd, ch, kind]);
  await p.waitForTimeout(2500); await p.screenshot({ path: `/tmp/up${n++}.png` }); }
await b.close(); srv.kill();
