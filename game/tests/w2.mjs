import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4190', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage(); await p.goto('http://localhost:4190/tests/blank.html');
const r = await p.evaluate(async () => { const M = await import('/src/world/map.ts'); M.generate({ kind: 'home', seed: 8 }); const ch = { river: '~', pond: 'o', grass: '.', cliff: '#', sand: 's', sea: ' ', ramp: '/' }; let out = ''; for (let j = 75; j >= 48; j--) { let l = ''; for (let i = 48; i < 80; i++) { const k = M.idx(i, j); l += (ch[M.cell[k]] ?? '?') ; } out += j + ' ' + l + '   ' + Array.from({ length: 32 }, (_, n) => M.level[M.idx(48 + n, j)]).join('') + '\n'; } return out + JSON.stringify(M.rivers.map((r) => r.pts.slice(0, 4).map((q) => q.map((v) => v.toFixed(1))))) + JSON.stringify(M.ponds); });
console.log(r); await b.close(); srv.kill();
