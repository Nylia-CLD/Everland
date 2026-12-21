import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4198', '--strictPort'], { stdio: 'ignore', cwd: '/home/claude/game' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 560 } });
await p.goto('http://localhost:4198/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings.some((b) => b.kind === 'musee'), null, { timeout: 180000 }); await p.waitForTimeout(2000);
console.log(await p.evaluate(() => JSON.stringify(window.__game.island.buildings.map((b) => [b.id, b.kind, b.i, b.j, b.w, b.h]))));
await b.close(); srv.kill();
