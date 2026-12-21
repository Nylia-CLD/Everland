import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4183', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 640 } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const ev = (f, a) => p.evaluate(f, a);
const shot = async (n, w = 1500) => { await p.waitForTimeout(w); await p.screenshot({ path: `/tmp/F${n}.png` }); };
await p.goto('http://localhost:4183/'); await p.waitForSelector('.creator2', { timeout: 120000 });
await p.fill('#nm', 'Lynda'); await p.click('.c2-go'); await p.click('.c2-confirm .yes');
await p.waitForSelector('.isle', { timeout: 30000 }); await p.waitForTimeout(400);
await p.click('.isle[data-n="1"]'); await p.click('.go'); await p.waitForTimeout(4500);
await ev(() => { const g = window.__game; g.setSetting('alwaysDay', 1); g.ui.closeDialog(); g.island.season = 'hiver'; });
const T0 = [0, 0];
const go = async (x, z, n, d = 9, h = 5) => { await ev(([x, z, d, h]) => { const g = window.__game; g.camDist = d; g.camH = h; const q = g.island.standNear(x, z); g.pos.copy(q); g.player.root.position.copy(q); }, [x, z, d, h]); await shot(n); };
const T = await ev(() => { const g = window.__game; const t = g.island.buildings.find((b) => b.id === 'tente'); const a = g.island.buildings.find((b) => b.id === 'aeroport'); const m = [...g.island.things.values()].find((t) => t.type === 'money'); const d = [...g.island.things.values()].find((t) => t.type === 'dig'); return { t: [t.door.x, t.door.z], a: [a.door.x, a.door.z], m: m && [m.mesh.position.x, m.mesh.position.z], d: d && [d.mesh.position.x, d.mesh.position.z] }; });
T0[0] = T.t[0]; T0[1] = T.t[1]; await go(T.t[0], T.t[1] + 5, 'tent', 11, 6);
await ev(([x, z]) => { const g = window.__game; g.camDist = 22; g.camH = 14; g.pos.set(x, 0.24, z); g.player.root.position.copy(g.pos); }, [T.a[0] - 1, T.a[1] + 1]); await shot('air');
// marcher de la passerelle à la porte : doit passer
const walk = await ev(([x, z]) => { const g = window.__game; const I = g.island; let ok = 0, bad = 0; for (let t = 0; t <= 1; t += 0.05) { const px = x - 2.8 - 1.2 + 0 * t, pz = z - 5.5 + t * 4.5; const r = I.canStand(px, pz, 0.24, false); r.ok ? ok++ : bad++; } return { ok, bad }; }, T.a);
console.log('walk', JSON.stringify(walk));
if (T.m) await go(T.m[0], T.m[1] + 1.2, 'money', 6, 3);
if (T.d) await go(T.d[0], T.d[1] + 0.8, 'dig', 3.5, 3.5);
// animaux
const an = await ev(([a, b2]) => { const g = window.__game; const q = g.island.standNear(a + 6, b2 + 4); return [q.x, q.z]; }, T0);
await go(an[0], an[1] + 3, 'animals0', 7, 4);
await ev(([x, z]) => { const g = window.__game; const save = g.animals; const A = window.__ANIMALS; g.spawnAnimals = g.spawnAnimals; for (let k = 0; k < 5; k++) { g.shared.animals = []; } const sp = ['bunny', 'sheep', 'piglet', 'hamster', 'duckling']; return sp; }, an);
await ev(([x, z]) => { const g = window.__game; g.__testAnimals(x, z); }, an);
await shot('animals', 1800);
// inventaire
await ev(() => { const g = window.__game; for (const id of ['herbe', 'branche', 'buisson', 'carotte', 'tomate', 'oeuf', 'laine', 'truffe', 'trefle', 'cadeau', 'plan_pont', 'citrouille', 'mais', 'navet', 'pousse']) g.give(id); g.ui.toggleInventory(); });
await shot('inv', 900);
await ev(() => window.__game.ui.closeAll());
await go(-15, 5, 'view', 16, 10);
await go(0, -38, 'north', 26, 26); await go(-25, -30, 'north2', 26, 26);
await ev(() => { const g = window.__game; g.camDist = 9; g.camH = 5; const b = g.island.buildings.find((x) => x.id === 'aeroport'); g.enter(b); }); await shot('airint', 3000);
console.log('ERR', errs.slice(0, 6).join('\n'));
await b.close(); srv.kill();
