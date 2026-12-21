import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4192', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1000, height: 600 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
await p.goto('http://localhost:4192/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 200000 }); await p.waitForTimeout(2000);
await p.evaluate(() => { const g = window.__game; g.setSetting('alwaysDay', true); for (let k = 0; k < 8; k++) g.ui.closeDialog(); });
const at = async (name, x, z, dist = 9, h = 5) => { await p.evaluate(([x, z, dist, h]) => { const g = window.__game; const q = g.island.standNear(x, z); g.pos.copy(q); g.player.root.position.copy(q); g.camDist = dist; g.camH = h; g.camYaw = 0; }, [x, z, dist, h]); await p.waitForTimeout(2200); await p.screenshot({ path: `/tmp/L_${name}.png` }); };
const door = (id) => p.evaluate((id) => { const b = window.__game.island.buildings.find((x) => x.kind === id || x.id === id); return [b.door.x, b.door.z]; }, id);
for (const id of ['mairie', 'boutique', 'house']) { const [x, z] = await door(id); await at(id, x, z + 1.5, 16, 7); }
// cascades : points où la rivière descend fort
const falls = await p.evaluate(() => { const M = window.__map; const out = []; for (let j = 2; j < M.H - 2; j++) for (let i = 2; i < M.W - 2; i++) { const c = M.cell[M.idx(i, j)]; if (c !== 'river') continue; const w = M.toWorld(i, j), w2 = M.toWorld(i, j + 1); const a = window.__hAt(w.x, w.z), b = window.__hAt(w2.x, w2.z); if (Math.abs(a - b) > 0.9) out.push([w.x, w.z]); } return out.slice(0, 3); });

// visée lance-pierre
await p.evaluate(() => { const g = window.__game; g.save.tool = 'slingshot'; g.player.setTool('slingshot'); g.balloonT = 0; });
await p.waitForTimeout(1500); await p.keyboard.down(' '); await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/L_aim.png' }); await p.keyboard.up(' '); await p.waitForTimeout(1200);
console.log('falls', falls.length, 'ERR', errs.join('\n')); await b.close(); srv.kill();
