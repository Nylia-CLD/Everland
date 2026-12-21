import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4197', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1000, height: 600 } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://localhost:4197/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 180000 }); await p.waitForTimeout(2500);
const ev = (f, a) => p.evaluate(f, a);
const keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyE', 'KeyG', 'KeyV', 'Tab', 'Escape', 'KeyF', 'KeyI', 'KeyM', 'Digit1', 'Digit2', 'Digit3', 'KeyQ', 'KeyR', 'Enter', 'ShiftLeft'];
let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const sanity = () => ev(() => { const g = window.__game; const bad = []; const q = g.pos; if (!isFinite(q.x + q.y + q.z)) bad.push('pos NaN'); if (q.y < -3 || q.y > 30) bad.push('y ' + q.y.toFixed(1)); if (!isFinite(g.save.money) || g.save.money < 0) bad.push('money ' + g.save.money); if (g.save.inv.length > g.save.bag) bad.push('inv>bag'); if (g.save.inv.some((x) => !x || !x.id)) bad.push('inv item vide'); return bad; });
const bads = new Set();
// 1. spam clavier aléatoire (y compris pendant dialogues, menus, vue du dessus)
for (let s = 0; s < 500; s++) { const k = keys[Math.floor(rnd() * keys.length)]; if (rnd() < 0.5) { await p.keyboard.down(k); await p.waitForTimeout(20 + rnd() * 200); await p.keyboard.up(k); } else await p.keyboard.press(k); if (rnd() < 0.15) await p.mouse.click(rnd() * 1000, rnd() * 600); if (s % 50 === 0) (await sanity()).forEach((x) => bads.add('spam:' + x)); }
console.log('spam ok', errs.length);
// 2. entrer/sortir de chaque bâtiment très vite, plusieurs fois
for (let r = 0; r < 3; r++) for (const id of await ev(() => window.__game.island.buildings.map((b) => b.id))) { await ev((id) => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); if (g.interior) g.exitInterior(); const b = g.island.buildings.find((x) => x.id === id); if (b) g.enter(b); }, id); await p.waitForTimeout(rnd() * 300); await ev(() => { const g = window.__game; if (g.interior) g.exitInterior(); }); await p.waitForTimeout(rnd() * 200); }
await p.waitForTimeout(3000); (await sanity()).forEach((x) => bads.add('portes:' + x)); console.log('portes ok', errs.length, await ev(() => !!window.__game.interior));
// 3. déplacer tous les bâtiments, puis annuler / déplacer encore
const mv = await ev(async () => { const g = window.__game; const out = []; for (const b of [...g.island.buildings]) { if (b.kind === 'aeroport') continue; for (let k = 0; k < 8; k++) g.ui.closeDialog(); try { g.moveBuilding(b.id, b.kind); out.push(b.id + ':' + (g.placing ? g.placing.kind ?? 'placing' : 'none')); g.placing = null; } catch (e) { out.push(b.id + ' ERR ' + e.message); } } return out; });
console.log('move', mv.join(' '));
// 4. vue du dessus + vider le sac + jeter / poser plein d'objets au même endroit
await ev(() => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); for (let k = 0; k < 40; k++) g.give(['pomme', 'buisson', 'friandise_lion', 'thon', 'carotte'][k % 5]); });
for (let k = 0; k < 30; k++) { await ev((k) => { const g = window.__game; const it = g.save.inv[k % Math.max(1, g.save.inv.length)]; try { if (it) g.useItem(it.id); } catch (e) { console.error('useItem ' + it?.id + ' ' + e.message); } for (let j = 0; j < 3; j++) g.ui.closeDialog(); }, k); await p.keyboard.press('Space'); }
(await sanity()).forEach((x) => bads.add('objets:' + x));
// 5. voyage pendant un dialogue, sauvegarde/rechargement
await ev(() => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); g.persist(); });
await p.reload(); await p.waitForFunction(() => window.__game?.started, null, { timeout: 180000 }); await p.waitForTimeout(3000);
const after = await ev(() => { const g = window.__game; return { m: g.save.money, b: g.island.buildings.length, mus: Object.keys(g.shared.museum).length, inv: g.save.inv.length }; }); console.log('reload', JSON.stringify(after));
// 6. téléportation dans l'eau, sur les falaises, hors carte
const tp = await ev(async () => { const g = window.__game; const M = window.__map; const res = []; for (const [x, z] of [[-999, -999], [999, 999], [0, 0], [M.toWorld(5, 5).x, M.toWorld(5, 5).z]]) { g.pos.set(x, 0, z); g.player.root.position.copy(g.pos); await new Promise((r) => setTimeout(r, 700)); res.push([g.pos.x.toFixed(0), g.pos.y.toFixed(1), g.pos.z.toFixed(0)].join(',')); } return res; });
console.log('tp', tp.join(' | ')); (await sanity()).forEach((x) => bads.add('tp:' + x));
console.log('BADS', [...bads].join('; '));
console.log('ERR', errs.length, [...new Set(errs)].slice(0, 12).join('\n'));
await b.close(); srv.kill();
