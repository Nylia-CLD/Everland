import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4191', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
const p = await b.newPage({ viewport: { width: 1000, height: 600 } }); p.on('crash', () => console.log('CRASH'));
await p.goto('http://localhost:4191/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 180000 }); await p.waitForTimeout(2500);
const census = () => p.evaluate(() => { const g = window.__game; const c = {}; const walk = (o, path, d) => { if (d > 3) return; for (const ch of o.children) { const k = path + '/' + (ch.name || ch.type); let n = 0; ch.traverse(() => n++); c[k] = (c[k] || 0) + n; walk(ch, k, d + 1); } }; walk(g.scene, '', 0); return c; });
const stat = () => p.evaluate(() => { const g = window.__game; const r = g.renderer?.info ?? g.R?.info; let n = 0; g.scene.traverse(() => n++); return { heap: Math.round(performance.memory.usedJSHeapSize / 1e6), geo: r?.memory.geometries, tex: r?.memory.textures, prog: r?.programs?.length, nodes: n }; });
console.log('début', JSON.stringify(await stat())); const c0 = await census(); await p.evaluate(() => (window.__toyTrace = {}));
const ids = await p.evaluate(() => window.__game.island.buildings.map((b) => b.id));
for (let r = 0; r < 4; r++) { for (const id of ids) { await p.evaluate((id) => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); if (g.interior) g.exitInterior(); const b = g.island.buildings.find((x) => x.id === id); if (b) g.enter(b); }, id); await p.waitForTimeout(150); await p.evaluate(() => { const g = window.__game; if (g.interior) g.exitInterior(); }); await p.waitForTimeout(100); }
  await p.waitForTimeout(1500); console.log('tour', r, JSON.stringify(await stat())); }
console.log(JSON.stringify(await p.evaluate(() => window.__toyTrace), null, 1)); const c1 = await census(); const d = Object.entries(c1).map(([k, v]) => [k, v - (c0[k] || 0)]).filter(([, v]) => v > 20).sort((a, b) => b[1] - a[1]).slice(0, 15); console.log(d.map((x) => x.join(' +')).join('\n'));
await b.close(); srv.kill();
