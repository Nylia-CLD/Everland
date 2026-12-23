// Bot « silhouette » : le personnage caché derrière un arbre (vu depuis la caméra) doit apparaître en silhouette,
// et seulement à ce moment-là. Usage : node silhouette.mjs --html "<TEST.html>" --sortie rapports/<dossier>
import { chromium } from 'playwright';
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const HTML = path.resolve(arg('--html', '../Petite Ile a Deux - TEST.html')), SORTIE = arg('--sortie', 'rapports/silhouette');
fs.mkdirSync(SORTIE, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const err = []; p.on('pageerror', (e) => err.push(e.message));
await p.addInitScript(() => { window.__forceHour = 14; });
await p.goto(pathToFileURL(HTML).href);
await p.waitForFunction(() => window.__game?.started && window.__game.island?.buildings?.some((x) => x.kind === 'musee'), null, { timeout: 240000 });
await wait(8000);
// cas : derrière un arbre (0,9 m et 1,5 m), à côté d'un arbre (2,5 m sur le côté), en terrain dégagé
const cas = await p.evaluate(() => {
  const g = window.__game, T = [...g.island.things.values()].filter((t) => t.type === 'tree' && t.mesh?.visible);
  const P = g.pos, out = [];
  T.sort((a, c) => Math.hypot(a.mesh.position.x - P.x, a.mesh.position.z - P.z) - Math.hypot(c.mesh.position.x - P.x, c.mesh.position.z - P.z));
  for (const t of T.slice(0, 40)) { if (out.length >= 6) break; const q = t.mesh.position; if (out.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 12)) continue; out.push({ x: q.x, z: q.z, id: t.kind || t.id || '' }); }
  return out;
});
const res = [];
async function mesure(nom, fn) {
  await p.evaluate(fn); await wait(7000);
  const r = await p.evaluate(() => {
    const g = window.__game, c = g.camera.position, P = g.pos;
    // part du personnage réellement cachée : rayons caméra → 5 points du corps, comptés touchés par un arbre
    const trees = [...g.island.things.values()].filter((t) => t.type === 'tree' && t.mesh?.visible).map((t) => t.mesh);
    const R = new (Object.getPrototypeOf(g._silRc ?? {}).constructor ?? Object)();
    let cach = null;
    if (R.set) { cach = 0; for (const dy of [0.2, 0.45, 0.7, 1.0, 1.2]) { const o = P.clone(); o.y += dy; const d = o.clone().sub(c), L = d.length(); R.set(c, d.divideScalar(L)); R.near = 0.1; R.far = L - 0.3; if (R.intersectObjects(trees, true).some((h) => h.object.visible && h.object.isMesh)) cach++; } }
    return { sil: !!g.silMat?.visible, cache: cach, dist: +Math.hypot(c.x - P.x, c.z - P.z).toFixed(1) };
  });
  const f = `${nom}.jpg`; await p.screenshot({ path: path.join(SORTIE, f), type: 'jpeg', quality: 72 });
  res.push({ nom, ...r, photo: f }); console.log(nom, JSON.stringify(r));
}
const placer = (x, z) => { const g = window.__game, y = window.__hAt(x, z); g.pos.set(x, y, z); g.player.root.position.copy(g.pos); g.joy.on = false; };
let k = 0;
for (const t of cas) {
  k++;
  for (const [nom, recul, cote] of [['derriere-0.9', 0.9, 0], ['derriere-1.5', 1.5, 0], ['a-cote-2.5', 0.3, 2.5]]) {
    await mesure(`arbre${k}-${nom}`, new Function(`const placer=${placer.toString()};const g=window.__game,c=g.camera.position,P=g.pos;let dx=c.x-P.x,dz=c.z-P.z;const L=Math.hypot(dx,dz);dx/=L;dz/=L;placer(${t.x}-dx*${recul}+dz*${cote},${t.z}-dz*${recul}-dx*${cote});`));
  }
}
await mesure('degage', new Function(`const placer=${placer.toString()};const g=window.__game,s=g.island.buildings.find(b=>b.kind==='mairie');placer(s.door.x,s.door.z+9);`));
fs.writeFileSync(path.join(SORTIE, 'silhouette.json'), JSON.stringify({ res, erreurs: err }, null, 1));
console.log('erreurs', err.length); await b.close();
