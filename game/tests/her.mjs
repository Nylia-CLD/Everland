import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4181', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage(); await p.goto('http://localhost:4181/tests/blank.html');
const r = await p.evaluate(async () => { const M = await import('/src/world/map.ts'); M.RAMP_EDITS.blockers = [{ i: 87, j: 56, w: 4, h: 4 }]; M.generate({ kind: 'home', seed: 84555 }); return { ramps: M.getRamps().map((x) => [x.id, x.u0.toFixed(0), x.v0.toFixed(0), x.u1.toFixed(0), x.v1.toFixed(0)]), start: M.SPOTS.start, src: M.SPOTS.source }; });
console.log(JSON.stringify(r)); await b.close(); srv.kill();
