import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4188', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1200, height: 700 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => { window.__ROT = 0.35; });
await p.goto('http://localhost:4188/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 200000 }); await p.waitForTimeout(2000);
await p.evaluate(() => { const g = window.__game; g.setSetting('alwaysDay', true); for (let k = 0; k < 8; k++) g.ui.closeDialog(); for (const a of g.animals) a.npc.toy.root.removeFromParent(); g.animals = []; g.npcs = g.npcs.filter((n) => !n.id.startsWith('animal:') && !n.villager);
  // grand pré dégagé, animaux en rang, immobiles
  const M = window.__map; const st = M.SPOTS?.start ?? { i: 56, j: 30 }; const w = M.toWorld(st.i, st.j); const ANI = window.__dbg?.ANIMALS;
  const sp = ['hamster', 'duckling', 'bunny', 'cat', 'fox', 'dog', 'piglet', 'sheep', 'panda', 'deer', 'lion', 'alpaca', 'cow'];
  g.__zoo = sp.map((s, k) => { const m = window.__animalModel(s); const x = w.x - 7 + k * 1.15, z = w.z - 2; m.position.set(x, 0, z); m.rotation.y = window.__ROT ?? (Math.PI / 2 + 0.5); g.scene.add(m); return m; });
  g.world.visible = false; g.npcs.forEach((n) => (n.toy.root.visible = false)); g.pos.set(w.x, 0, w.z + 2); g.player.root.position.copy(g.pos); g.player.root.visible = false; g.camDist = 9; g.camH = 4; g.__fixY = true; });
await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/zoo.png' });
await p.evaluate(() => { const g = window.__game; g.pos.x += 3.5; g.player.root.position.copy(g.pos); g.camDist = 5; g.camH = 2; });
await p.waitForTimeout(2000); await p.screenshot({ path: '/tmp/zoo2.png' });
console.log('ERR', errs.join('\n')); await b.close(); srv.kill();
