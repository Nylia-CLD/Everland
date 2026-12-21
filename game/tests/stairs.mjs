import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4184', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1000, height: 600 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4184/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 200000 }); await p.waitForTimeout(2000);
await p.evaluate(() => { const g = window.__game; g.setSetting('alwaysDay', true); for (let k = 0; k < 8; k++) g.ui.closeDialog(); });
// musée de l'extérieur
await p.evaluate(() => { const g = window.__game; const b = g.island.buildings.find((x) => x.kind === 'musee'); const q = g.island.standNear(b.door.x, b.door.z + 2); g.pos.copy(q); g.player.root.position.copy(q); g.camDist = 14; g.camH = 7; });
await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/S_ext.png' });
// entrer à pied
await p.evaluate(() => { const g = window.__game; const b = g.island.buildings.find((x) => x.kind === 'musee'); const q = b.door.clone(); q.z += 0.6; g.pos.copy(q); g.player.root.position.copy(q); g.facing = Math.PI; g.doorLock = null; });
await p.keyboard.down('z'); await p.waitForTimeout(2500); await p.keyboard.up('z'); await p.waitForTimeout(3000);
const inMus = await p.evaluate(() => { const g = window.__game; const b = g.island.buildings.find((x) => x.kind === 'musee'); return [g.interior?.kind, (g.pos.x - b.door.x).toFixed(2), (g.pos.z - b.door.z).toFixed(2), g.facing.toFixed(2), g.doorLock, b.group.position.z - b.door.z]; });
// marcher vers l'escalier (hall, x=0) : on monte tout droit
await p.evaluate(() => { const g = window.__game; g.pos.set(3000, 0, 3000 - 2.0); g.player.root.position.copy(g.pos); });
await p.keyboard.down('z'); await p.waitForTimeout(3000); await p.keyboard.up('z'); await p.waitForTimeout(2500);
const up = await p.evaluate(() => (window.__game.pos.x - 3000).toFixed(1) + ',' + (window.__game.pos.z - 3000).toFixed(1));
await p.screenshot({ path: '/tmp/S_up.png' });
// redescendre : marcher vers le bas (vers la caméra)
await p.keyboard.down('s'); await p.waitForTimeout(3500); await p.keyboard.up('s'); await p.waitForTimeout(2500);
const down = await p.evaluate(() => (window.__game.pos.x - 3000).toFixed(1) + ',' + (window.__game.pos.z - 3000).toFixed(1));
// sortir : continuer vers le bas
await p.keyboard.down('s'); await p.waitForTimeout(16000); await p.keyboard.up('s'); await p.waitForTimeout(3000);
const out = await p.evaluate(() => [!!window.__game.interior, (window.__game.pos.x - 3000).toFixed(1), (window.__game.pos.z - 3000).toFixed(1), window.__game.ui.dialogOpen, window.__game.ui.blocking?.()]);
console.log(JSON.stringify({ inMus, up, down, stillInside: out }), 'ERR', errs.join('\n'));
// mairie : la carte
await p.evaluate(() => { const g = window.__game; const b = g.island.buildings.find((x) => x.kind === 'mairie'); if (g.interior) g.exitInterior(); setTimeout(() => g.enter(b), 1500); }); await p.waitForTimeout(5000);
await p.evaluate(() => { const g = window.__game; g.pos.set(3000, 0, 3000 + 0.5); g.player.root.position.copy(g.pos); }); await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/S_mairie.png' });
await b.close(); srv.kill();
