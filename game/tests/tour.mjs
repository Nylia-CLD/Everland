import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4199', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 640 } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message + ' @ ' + (e.stack || '').split('\n')[1])); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://localhost:4199/?test=1'); await p.waitForFunction(() => window.__game?.started && window.__game.island.buildings.some((b) => b.kind === 'musee'), null, { timeout: 180000 });
await p.waitForTimeout(3000);
const ev = (f, a) => p.evaluate(f, a);
await ev(() => { const g = window.__game; g.setSetting('alwaysDay', 1); for (let k = 0; k < 8; k++) g.ui.closeDialog(); });
const info = await ev(() => { const g = window.__game; return { blds: g.island.buildings.map((b) => b.kind + (b.villager ? ':' + b.villager : '')), museum: Object.keys(g.shared.museum).length, animals: g.animals.length, money: g.save.money }; });
console.log(JSON.stringify(info));
const shotAt = async (name, kind, dz = 4.5, dist = 10, h = 6) => { await ev(([kind, dz, dist, h]) => { const g = window.__game; const b = g.island.buildings.find((x) => x.kind === kind || x.id === kind); if (!b) return; const q = g.island.standNear(b.door.x, b.door.z + dz); g.pos.copy(q); g.player.root.position.copy(q); g.camDist = dist; g.camH = h; g.doorLock = b.id; }, [kind, dz, dist, h]); await p.waitForTimeout(2200); await p.screenshot({ path: `/tmp/V_${name}.png` }); };
const inside = async (name, kind, spots) => { await ev((kind) => { const g = window.__game; const b = g.island.buildings.find((x) => x.kind === kind || x.id === kind); if (b) g.enter(b); }, kind); await p.waitForTimeout(3500); await p.screenshot({ path: `/tmp/V_${name}.png` });
  for (const [k, [dx, dz]] of (spots || []).entries()) { await ev(([dx, dz]) => { const g = window.__game; if (!g.interior) return; g.pos.set(3000 + dx, g.pos.y, 3000 + dz); g.player.root.position.copy(g.pos); }, [dx, dz]); await p.waitForTimeout(1500); await p.screenshot({ path: `/tmp/V_${name}${k + 1}.png` }); }
  await ev(() => { const g = window.__game; if (g.interior) g.exitInterior(); }); await p.waitForTimeout(2500); };
await shotAt('boutique', 'boutique', 2.5, 7, 4); await shotAt('maison', 'house', 2.5, 7, 4); await shotAt('maisonv', 'house_v_mochi', 2.5, 7, 4);
await ev(() => { const g = window.__game; const q = g.island.standNear(g.pos.x, g.pos.z); g.camDist = 26; g.camH = 22; }); await p.waitForTimeout(2000); await p.screenshot({ path: '/tmp/V_vue.png' });
await inside('in_musee', 'musee', [[55, 4], [4, 3]]);



// animaux près des gamelles
await ev(() => { const g = window.__game; const l = [...g.island.things.values()].find((t) => t.type === 'lure'); if (l) { const q = g.island.standNear(l.mesh.position.x, l.mesh.position.z + 4); g.pos.copy(q); g.player.root.position.copy(q); g.camDist = 12; g.camH = 7; } }); await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/V_animaux.png' });
console.log('ERR', errs.slice(0, 10).join('\n'));
await b.close(); srv.kill();
