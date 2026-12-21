import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4187', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 640 } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const ev = (f, a) => p.evaluate(f, a);
const shot = async (n, w = 1500) => { await p.waitForTimeout(w); await p.screenshot({ path: `/tmp/C${n}.png` }); };
await p.goto('http://localhost:4187/'); await p.waitForSelector('.creator2', { timeout: 120000 });
await p.fill('#nm', 'Lynda'); await p.click('.c2-go'); await p.click('.c2-confirm .yes');
await p.waitForSelector('.isle', { timeout: 30000 }); await p.waitForTimeout(400);
await p.click('.isle[data-n="1"]'); await p.click('.go'); await p.waitForTimeout(4500);
await ev(() => { const g = window.__game; g.setSetting('alwaysDay', 1); g.ui.closeDialog(); });
const mode = process.argv[2] || 'all';
// 1. intérieur mairie (tente)
await ev(() => { const g = window.__game; const t = g.island.buildings.find((x) => x.id === 'tente'); g.enter(t); }); await shot('tentint', 3000);
await ev(() => { const g = window.__game; g.exitInterior(); }); await p.waitForTimeout(2500);
// 2. animal qui marche : 4 images
const an = await ev(() => { const g = window.__game; const t = g.island.buildings.find((x) => x.id === 'tente'); const q = g.island.standNear(t.door.x + 4, t.door.z + 4); g.__testAnimals(q.x, q.z); g.pos.copy(q); g.pos.z += 3; g.player.root.position.copy(g.pos); g.camDist = 6; g.camH = 3; return [q.x, q.z]; });
for (let k = 0; k < 4; k++) await shot('walk' + k, 450);
// 3. buissons : arracher à la main
const bush = await ev(() => { const g = window.__game; const bs = [...g.island.things.values()].filter((t) => t.type === 'bush'); if (!bs.length) return 'none'; const t = bs[0]; const q = g.island.standNear(t.mesh.position.x, t.mesh.position.z + 1.0); g.pos.copy(q); g.player.root.position.copy(q); g.facing = Math.PI; g.save.tool = 'none'; g.player.setTool('none'); const n0 = bs.length; g.action(); const n1 = [...g.island.things.values()].filter((t) => t.type === 'bush').length; return { n0, n1, inv: g.save.inv.filter((s) => s && s.id === 'buisson').length, toast: [...document.querySelectorAll('.toast')].map((x) => x.textContent).slice(-1)[0] }; });
console.log('bush', JSON.stringify(bush));
// 4. trou à argent de près
await ev(() => { const g = window.__game; g.camDist = 5; g.camH = 3; const m = [...g.island.things.values()].find((t) => t.type === 'money'); if (m) { const q = g.island.standNear(m.mesh.position.x, m.mesh.position.z + 1.5); g.pos.copy(q); g.player.root.position.copy(q); } }); await shot('money', 2000);
await ev(() => { const g = window.__game; g.camDist = 20; g.camH = 16; const q = g.island.standNear(0, 0); g.pos.copy(q); g.player.root.position.copy(q); }); await shot('over', 2500);
await ev(() => { const g = window.__game; g.camDist = 11; g.camH = 7; const q = g.island.standNear(-10, -8); g.pos.copy(q); g.player.root.position.copy(q); }); await shot('trees', 2000);
console.log('ERR', errs.slice(0, 5).join('\n'));
await b.close(); srv.kill();
