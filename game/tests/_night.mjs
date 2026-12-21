import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4186', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 560 } });
await p.goto('http://localhost:4186/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 300000 });
for (const h of [4, 13]) { await p.evaluate((h) => { window.__forceHour = h; const g = window.__game; const m = g.island.buildings.find((b) => b.kind === 'musee'); g.pos.set(m.door.x, g.pos.y, m.door.z + 4); g.player.root.position.copy(g.pos); }, h); await p.waitForTimeout(3000); await p.screenshot({ path: `/tmp/n_${h}.png` }); }
await b.close(); srv.kill();
