import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4200', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 600 } });
await p.goto('http://localhost:4200/?test=1'); await p.waitForFunction(() => window.__game?.island?.objs?.size > 5, null, { timeout: 300000 }); await p.waitForTimeout(3000);
const r = await p.evaluate(() => { const g = window.__game; const bad = [];
  for (const t of g.island.things.values()) { if (t.type !== 'tree') continue;
    for (const bd of g.island.buildings) { if (t.i >= bd.i - 2 && t.i <= bd.i + bd.w + 1 && t.j >= bd.j - 2 && t.j <= bd.j + bd.h + 1) bad.push(`${t.key} dans ${bd.kind} (${t.i},${t.j}) / [${bd.i},${bd.j} ${bd.w}x${bd.h}]`); } }
  return { trees: [...g.island.things.values()].filter((t) => t.type === 'tree').length, bad }; });
console.log(JSON.stringify(r)); await b.close(); srv.kill();
