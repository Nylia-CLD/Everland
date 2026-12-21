import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4180', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 800, height: 500 } });
await p.goto('http://localhost:4180/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 200000 }); await p.waitForTimeout(2000);
console.log(await p.evaluate(() => { const g = window.__game; const out = []; for (const bd of g.island.buildings) { const res = []; for (let dz = 1.2; dz >= -0.4; dz -= 0.2) { const c = g.island.canStand(bd.door.x, bd.door.z + dz, g.pos.y, false); res.push(dz.toFixed(1) + (c.ok ? '' : 'X') ); } out.push(bd.kind + ' ' + res.join(' ')); } return out.join('\n') + '\nsolids near musee: ' + JSON.stringify(g.island.solids.filter((r) => { const m = g.island.buildings.find((x) => x.kind === 'musee'); return Math.abs((r.x0 + r.x1) / 2 - m.door.x) < 4 && Math.abs((r.z0 + r.z1) / 2 - m.door.z) < 3; })); }));
await b.close(); srv.kill();
