import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4198', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1000, height: 600 } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message + ' @ ' + (e.stack || '').split('\n')[1])); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://localhost:4198/'); await p.waitForSelector('.creator2', { timeout: 120000 });
await p.fill('#nm', 'Test'); await p.click('.c2-go'); await p.click('.c2-confirm .yes');
await p.waitForSelector('.isle', { timeout: 30000 }); await p.waitForTimeout(400); await p.click('.isle[data-n="0"]'); await p.click('.go'); await p.waitForTimeout(4000);
const step = async (name, f) => { try { const v = await p.evaluate(f); console.log(name, JSON.stringify(v)?.slice(0, 220)); } catch (e) { console.log(name, 'EXC', e.message.slice(0, 200)); } };
await step('setup', () => { const g = window.__game; g.renderer.render = () => {}; if (g.post) g.post.render = () => {}; for (let k = 0; k < 8; k++) g.ui.closeDialog(); g.save.money = 99999; g.setSetting('alwaysDay', 1); return g.save.inv.filter(Boolean).map((s) => s.id); });
const run = async (n) => { for (let q = 0; q < n; q += 20) { await p.evaluate(() => { const g = window.__game; for (let k = 0; k < 20; k++) { if (g.ui.dialogOpen && !document.querySelector('.choices button')) g.ui.closeDialog(); g.frame(); } }); await p.waitForTimeout(60); } };
// insecte
await step('bug', () => { const g = window.__game; const bg = g.bugs[0]; if (!bg) return 'aucun insecte'; g.save.tool = 'net'; g.player.setTool('net'); g.pos.copy(bg.mesh.position); g.pos.z += 0.6; g.pos.y = bg.base.y; g.facing = Math.PI; const n0 = g.save.inv.filter(Boolean).length; g.swingNet(); return { c: bg.c.id, n0 }; });
await run(80);
await step('bug2', () => window.__game.save.inv.filter(Boolean).map((s) => s.id).slice(-3));
// pêche
await step('fish', () => { const g = window.__game; for (const f of g.fishSh) for (const d of [1.6, 2.2, 2.8, 3.4]) { g.save.tool = 'rod'; g.player.setTool('rod'); for (let a = 0; a < 16; a++) { const x = f.base.x + Math.cos(a / 16 * 6.28) * d, z = f.base.z + Math.sin(a / 16 * 6.28) * d; const st = g.island.canStand(x, z, window.__hAt(x, z), false); if (st.ok && !st.swim) { g.pos.set(x, st.y, z); g.facing = Math.atan2(f.base.x - x, f.base.z - z); g.cast(); return { cast: !!g.fishing, state: g.fishing?.state, kind: f.kind }; } } } return 'pas de rive ' + g.fishSh.length; });
for (let k = 0; k < 12; k++) { await run(40); const st = await p.evaluate(() => window.__game.fishing?.state); if (st === 'bite') { await p.evaluate(() => window.__game.reel()); break; } if (!st) break; }
await run(60);
await step('fish2', () => { const g = window.__game; return { fishing: g.fishing?.state ?? null, last: g.save.inv.filter(Boolean).map((s) => s.id).slice(-2) }; });
// creuser / secouer / couper / rocher
await step('dig', () => { const g = window.__game; const d = [...g.island.things.values()].find((t) => t.type === 'dig'); if (!d) return 'aucun trou'; g.save.tool = 'shovel'; g.player.setTool('shovel'); g.pos.set(d.mesh.position.x, d.mesh.position.y, d.mesh.position.z + 0.9); g.facing = Math.PI; g.action(); return 'ok'; });
await run(60);
await step('shake', () => { const g = window.__game; const t = [...g.island.things.values()].find((t) => t.type === 'tree'); g.save.tool = 'none'; g.player.setTool('none'); g.pos.set(t.mesh.position.x, t.mesh.position.y, t.mesh.position.z + 1.1); g.facing = Math.PI; g.action(); return t.data.kind; });
await run(60);
await step('rock', () => { const g = window.__game; const t = [...g.island.things.values()].find((t) => t.type === 'rock'); g.save.tool = 'shovel'; g.player.setTool('shovel'); g.pos.set(t.mesh.position.x, t.mesh.position.y, t.mesh.position.z + 1.3); g.facing = Math.PI; for (let k = 0; k < 3; k++) g.action(); return 'ok'; });
await run(60);
await step('chop', () => { const g = window.__game; const t = [...g.island.things.values()].find((t) => t.type === 'tree'); g.save.tool = 'axe'; g.player.setTool('axe'); g.pos.set(t.mesh.position.x, t.mesh.position.y, t.mesh.position.z + 1.1); g.facing = Math.PI; for (let k = 0; k < 4; k++) g.action(); return 'ok'; });
await run(60);
// boutique / musée / voyage
await step('tent', () => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); g.moveTent(); g.topView = true; const st = g.pos; for (let r = 5; r < 30; r++) for (let a = 0; a < 24; a++) { g.cursor = new (g.pos.constructor)(st.x + Math.cos(a / 24 * 6.28) * r, 0, st.z + Math.sin(a / 24 * 6.28) * r); if (!g.buildTarget().why) { g.action(); return 'posée'; } } return 'non'; });
await run(30);
await step('sell', () => { const g = window.__game; const m0 = g.save.money; const i = g.save.inv.findIndex((s) => s && g.save.inv.indexOf(s) >= 0 && !s.id.startsWith('plan')); g.sell(i); return { gain: g.save.money - m0 }; });
await step('donate', () => { const g = window.__game; const i = g.save.inv.findIndex((s) => s && window.__dbg.ALL_CRITTERS.some((c) => c.id === s.id)); return i < 0 ? 'rien à donner' : g.donate(i); });
await step('trip', () => { const g = window.__game; g.buyTrip(window.__THEMES[0]); return 'ok'; });
await run(200);
await step('trip2', () => { const g = window.__game; return { where: g.where, theme: g.theme?.id }; });
await step('back', () => { const g = window.__game; g.travel(null); return 'ok'; });
await run(200);
await step('back2', () => { const g = window.__game; return { where: g.where }; });
// maison + intérieur + meuble
await step('house', () => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); const slot = g.save.inv.findIndex((s) => s && s.id === 'plan_maison'); if (slot < 0) return 'pas de plan'; g.useItem(slot); g.topView = true; const st = g.pos; for (let r = 5; r < 30; r++) for (let a = 0; a < 24; a++) { g.cursor = new (g.pos.constructor)(st.x + Math.cos(a / 24 * 6.28) * r, 0, st.z + Math.sin(a / 24 * 6.28) * r); if (!g.buildTarget().why) { g.action(); g.topView = false; return 'posée'; } } return 'non'; });
await run(40);
await step('enter', () => { const g = window.__game; const h = g.island.buildings.find((b) => b.kind === 'house'); if (!h) return 'pas de maison'; g.enter(h); return 'ok'; });
await run(120);
await p.waitForTimeout(2500); await step('inside', () => { const g = window.__game; return { interior: g.interior?.id }; });
await step('exit', () => { const g = window.__game; g.exitInterior(); return 'ok'; });
await run(120);
await step('craft', () => { const g = window.__game; g.give('branche'); g.give('branche'); g.give('branche'); g.give('pierre'); try { g.craft({ out: 'o_etabli', needs: [['branche', 1]] }); } catch (e) { return 'err ' + e.message; } return 'ok'; });
await step('emote', () => { const g = window.__game; g.emote('happy'); g.chat('Coucou'); return 'ok'; });
await run(60);
console.log('ERR', errs.slice(0, 10).join('\n'));
await b.close(); srv.kill();
