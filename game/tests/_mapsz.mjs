import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4193', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4193/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.length > 3, null, { timeout: 300000 }); await p.waitForTimeout(2000);
console.log(await p.evaluate(() => { const g = window.__game; return { blds: g.island.buildings.length, fish: g.fishSh.reduce((a, f) => (a[f.kind] = (a[f.kind] || 0) + 1, a), {}), water: g.waterCells && Object.fromEntries(Object.entries(g.waterCells).map(([k, v]) => [k, v.length])) }; }));
await p.evaluate(() => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); window.__forceHour = 12; g.camera.zoom = 0.16; g.camera.updateProjectionMatrix(); g.camDist = (g.camDist || 1); });
await p.waitForTimeout(3000); await p.screenshot({ path: '/tmp/over.png' }); console.log('errs', errs); await b.close(); srv.kill();
