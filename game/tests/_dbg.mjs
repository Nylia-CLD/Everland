import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4189', '--strictPort'], { stdio: 'ignore', cwd: '/home/claude/game' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.goto('http://localhost:4189/?test=1'); await p.waitForFunction(() => window.__game?.island?.objs?.size > 5, null, { timeout: 300000 });
console.log(await p.evaluate(async () => { const g = window.__game; g.enter(g.island.buildings.find((b) => b.kind === 'musee')); await new Promise((r) => setTimeout(r, 4000)); const out = []; g.interior.group.traverse((o) => { if (o.name && o.name.startsWith('SKEL')) { const T = o.constructor; o.updateMatrixWorld(true); const bb = new (Object.getPrototypeOf(g.pos).constructor)(); out.push(o.name + ' rot=' + [o.rotation.x, o.rotation.y, o.rotation.z].map((v) => v.toFixed(2)) + ' parentRot=' + [o.parent.rotation.x, o.parent.rotation.y].map((v) => v.toFixed(2))); } }); return out.join(' | '); }));
await b.close(); srv.kill();
