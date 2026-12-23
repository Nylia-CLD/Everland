// Caméra autour d'un bâtiment : à chaque endroit où l'on peut marcher, on fait un tour complet en temps simulé
// et on mesure de combien la caméra se déplace en un quart de seconde. Échec au-delà de 3,5 m.
//   npx vite --port 5199, puis : node tests/camera-mairie.mjs [bâtiment=mairie] [images/s=60] [secondes par tour=12]
import { chromium } from 'playwright';
import { existsSync } from 'fs';
const [kind = 'mairie', fps = 60, tour = 12] = process.argv.slice(2);
const chrome = existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {};
const b = await chromium.launch({ ...chrome, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } });
await p.goto(process.env.URL || 'http://localhost:5199/?test=1');
await p.waitForFunction((k) => window.__game?.started && window.__game.island.buildings.some((x) => x.kind === k), kind, { timeout: 240000 });
await p.waitForTimeout(8000);   // modèles des bâtiments
const r = await p.evaluate(([kind, fps, tour]) => {
  const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog();
  let t = performance.now() + 1e5; performance.now = () => t;
  const m = g.island.buildings.find((x) => x.kind === kind), c0 = m.group.position; g.pos.set(c0.x, 0, c0.z); g.camObsT = 0; g.camObsUpdate(0);
  const B = m._cbox, w = Math.max(1, Math.round(fps / 4)), N = fps * tour, L = [], head = g.pos.clone(); let cache = 0, images = 0;
  for (let x = B.min.x - 4; x <= B.max.x + 4; x += 1.3) for (let z = B.min.z - 4; z <= B.max.z + 6; z += 1.3) {
    const s = g.island.canStand(x, z, m.door.y, false); if (!s.ok) continue;
    g.pos.set(x, s.y, z); g.player.root.position.copy(g.pos); g.camYaw = 0; g.camInputT = -1e9; head.set(x, s.y + 0.95, z);
    const step = () => { t += 1000 / fps; g.updateCamera(Math.min(0.05, 1 / fps)); }, H = []; let max = 0, sauts = 0, last = -N;
    for (let i = 0; i < fps * 3; i++) step();
    for (let i = 0; i < N; i++) {
      g.camYaw = i / N * Math.PI * 2; step(); H.push(g.camera.position.clone());
      if (i % w === 0) { images++; if (g.camHit(head, H[i]) < H[i].distanceTo(head) - 0.1) cache++; }
      if (i >= w) { const d = H[i].distanceTo(H[i - w]); max = Math.max(max, d); if (d > 3.5) { if (i - last > w) sauts++; last = i; } }
    }
    L.push({ x: +(x - c0.x).toFixed(1), z: +(z - c0.z).toFixed(1), max: +max.toFixed(2), sauts });
  }
  return { L: L.sort((a, c) => c.max - a.max), cache: (100 * cache / images).toFixed(1) };
}, [kind, +fps, +tour]);
await b.close();
const sauts = r.L.reduce((s, q) => s + q.sauts, 0);
console.log(`${kind}, ${fps} images/s, ${tour} s par tour : ${r.L.length} endroits, ${sauts} saut(s), pire ${r.L[0]?.max} m, personnage caché ${r.cache} % du temps`);
if (!r.L.length || sauts) { console.table(r.L.slice(0, 5)); process.exit(1); }
