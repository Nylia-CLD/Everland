import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4197', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.goto('http://localhost:4197/'); await p.waitForFunction(() => window.__dbg, null, { timeout: 120000 });
const r = await p.evaluate(() => { const { ITEMS, itemDef, itemMesh, ALL_CRITTERS } = window.__dbg; const bad = []; const ids = [...ITEMS.map((i) => i.id), ...ALL_CRITTERS.map((c) => c.id)];
  for (const id of ids) { const def = itemDef(id); const c = ALL_CRITTERS.find((x) => x.id === id); try { const m = itemMesh(id, def, c?.look, c?.size); let blue = false, n = 0; m.traverse((o) => { if (o.isMesh) { n++; if (o.material?.color?.getHex?.() === 0x5aaaf0) blue = true; } }); if (blue && n <= 2) bad.push(id + ':' + def.kind); } catch (e) { bad.push(id + ' ERR ' + e.message); } }
  return { total: ids.length, bad }; });
console.log(JSON.stringify(r)); await b.close(); srv.kill();
