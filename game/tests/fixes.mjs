import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4188', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1000, height: 600 } }); const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
await p.goto('http://localhost:4188/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 180000 }); await p.waitForTimeout(2500);
const ev = (f, a) => p.evaluate(f, a);
// 1. filet : spam Espace sur un insecte → une seule prise, les autres insectes restent
const r1 = await ev(async () => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); g.save.tool = 'net'; const bug = g.bugs.find((x) => x.mode === 'sol') || g.bugs[0]; if (!bug) return 'pas d\'insecte';
  const n0 = g.bugs.length, id = bug.c.id, have0 = g.save.inv.find((s) => s.id === id)?.n ?? 0; const f = g.front(1.0); bug.mesh.position.set(f.x, bug.mesh.position.y, f.z); bug.base?.copy?.(bug.mesh.position); bug.mode = 'fixe';
  for (let k = 0; k < 8; k++) { g.lastAct = 0; g.swingNet(); } await new Promise((r) => setTimeout(r, 900)); for (let k = 0; k < 8; k++) g.ui.closeDialog();
  return { pris: (g.save.inv.find((s) => s.id === id)?.n ?? 0) - have0, insectesAvant: n0, apres: g.bugs.length }; });
console.log('filet', JSON.stringify(r1));
// 2. anti-spam : 10 appuis rapides = 1 action
const r2 = await ev(() => { const g = window.__game; let n = 0; const o = g.useTool?.bind(g); g.save.tool = 'shovel'; const orig = g.dig.bind(g); g.dig = () => { n++; }; for (let k = 0; k < 10; k++) g.action(); g.dig = orig; return n; });
console.log('spam pelle (10 appuis)', r2);
// 3. entrées/sorties de bâtiments en rafale : mémoire stable
const geo = () => ev(() => window.__game.renderer.info.memory.geometries); const g0 = await geo();
const ids = await ev(() => window.__game.island.buildings.filter((b) => b.kind !== 'hydravion').map((b) => b.id));
for (let r = 0; r < 3; r++) for (const id of ids) { await ev((id) => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); if (g.interior) g.exitInterior(); const b = g.island.buildings.find((x) => x.id === id); g.enter(b); g.enter(b); }, id); await p.waitForTimeout(500); await ev(() => { const g = window.__game; g.exitInterior(); }); await p.waitForTimeout(600); }
await p.waitForTimeout(1500); console.log('mémoire formes', g0, '→', await geo(), 'dedans ?', await ev(() => !!window.__game.interior));
// 4. animation « non » + perche loin de l'eau
console.log('non', await ev(() => { const g = window.__game; g.refuse('test'); return g.player.anim.action; }));
console.log('erreurs', errs);
await b.close(); srv.kill();
