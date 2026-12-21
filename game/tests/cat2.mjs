import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4182', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1000, height: 600 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
await p.goto('http://localhost:4182/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee') && window.__game.animals.some((a) => a.a.id === 'chat'), null, { timeout: 200000 }); await p.waitForTimeout(2500);
const r0 = await p.evaluate(() => { const g = window.__game; g.setSetting('alwaysDay', true); for (let k = 0; k < 8; k++) g.ui.closeDialog(); const c = g.animals.find((a) => a.a.id === 'chat'); const d = c.npc.toy.root.position.distanceTo(g.pos); g.camDist = 9; g.camH = 6; return { dist: d.toFixed(1), sard: g.count('sardine') }; });
await p.screenshot({ path: '/tmp/cat_spawn.png' });
// aller près du chat et lui parler
await p.evaluate(() => { const g = window.__game; const c = g.animals.find((a) => a.a.id === 'chat'); const q = c.npc.toy.root.position.clone(); q.z += 1.3; q.x += 0.9; g.pos.copy(q); g.player.root.position.copy(q); g.camDist = 4.5; g.camH = 2.2; g.talkAnimal(c); });
await p.waitForTimeout(800); await p.evaluate(() => window.__game.ui.finishTyping?.()); await p.waitForTimeout(400);
const opts = await p.evaluate(() => [...document.querySelectorAll('.dialog .choices button')].map((b) => b.textContent));
await p.evaluate(() => { [...document.querySelectorAll('.dialog .choices button')].find((b) => b.textContent.includes('caresser'))?.click(); }); await p.waitForTimeout(2000); await p.screenshot({ path: '/tmp/cat_pet.png' });
await p.waitForTimeout(4000);
await p.evaluate(() => { const g = window.__game; const c = g.animals.find((a) => a.a.id === 'chat'); for (let k = 0; k < 5; k++) g.ui.closeDialog(); g.talkAnimal(c); }); await p.waitForTimeout(800); await p.evaluate(() => window.__game.ui.finishTyping?.()); await p.waitForTimeout(400);
await p.evaluate(() => { [...document.querySelectorAll('.dialog .choices button')].find((b) => b.textContent.includes('donner'))?.click(); }); await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/cat_eat.png' });
const r1 = await p.evaluate(() => ({ sard: window.__game.count('sardine'), love: window.__game.shared.love?.chat }));
console.log(JSON.stringify({ r0, opts, r1 }), 'ERR', errs.join('\n')); await b.close(); srv.kill();
