import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 560 } }); const msgs = []; p.on('console', (m) => { if (m.type() !== 'log') msgs.push(m.type() + ' ' + m.text().slice(0, 200)); }); p.on('pageerror', (e) => msgs.push('PAGE ' + e.message));
await p.goto('file:///mnt/user-data/outputs/Petite%20Ile%20a%20Deux%20-%20TEST.html'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 200000 }); await p.waitForTimeout(3000);
console.log(await p.evaluate(() => { let maps = 0, noimg = 0, nouv = 0, n = 0; const kinds = {}; window.__game.scene.traverse((o) => { if (o.isMesh) { n++; const m = o.material; if (m.map) { maps++; const im = m.map.image; if (!im || !im.width) noimg++; if (!o.geometry.attributes.uv) nouv++; kinds[im?.constructor?.name] = (kinds[im?.constructor?.name] || 0) + 1; } } }); return JSON.stringify({ n, maps, noimg, nouv, kinds }); }));
console.log(msgs.slice(0, 15).join('\n')); await b.close();
