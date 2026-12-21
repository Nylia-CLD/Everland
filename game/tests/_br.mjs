import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4192', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 600 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4192/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.length > 3, null, { timeout: 300000 }); await p.waitForTimeout(2000);
const bl = await p.evaluate(() => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); window.__forceHour = 12; return g.island.bridgeList.map((x) => ({ key: x.key, x0: x.x0, z0: x.z0, dx: x.dx, dz: x.dz, len: x.len })); });
console.log(JSON.stringify(bl));
for (let k = 0; k < Math.min(3, bl.length); k++) { await p.evaluate((B) => { const g = window.__game; const x = B.x0 + B.dx * B.len / 2, z = B.z0 + B.dz * B.len / 2; g.pos.set(x, g.island.heightAt ? g.island.heightAt(x, z) : g.pos.y, z + 2.5); g.player.root.position.copy(g.pos); }, bl[k]); await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/br' + k + '.png' }); }
console.log('errs', errs); await b.close(); srv.kill();
