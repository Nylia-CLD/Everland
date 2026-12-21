import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4201', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 700 } });
await p.goto('http://localhost:4201/?test=1'); await p.waitForFunction(() => window.__game?.island?.objs?.size > 5, null, { timeout: 300000 }); await p.waitForTimeout(3000);
const n = await p.evaluate(() => { const fs = []; window.__game.scene.traverse((o) => { if (o.name === 'cascade') fs.push(o); }); window.__fs = fs; return fs.length; });
for (let k = 0; k < Math.min(3, n); k++) { await p.evaluate((k) => { const g = window.__game; window.__forceHour = 11; for (let q = 0; q < 8; q++) g.ui.closeDialog(); const f = window.__fs[k]; const fw = { x: Math.sin(f.rotation.y), z: Math.cos(f.rotation.y) };
  g.pos.set(f.position.x + fw.x * 2.5 + 1, g.pos.y, f.position.z + fw.z * 2.5 + 1); g.player.root.position.copy(g.pos); g.camDist = 8; g.camH = 4.5; }, k); await p.waitForTimeout(4000); await p.screenshot({ path: `/tmp/fall${k}.png` }); }
console.log('cascades', n); await b.close(); srv.kill();
