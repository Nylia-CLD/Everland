// Photo de l'île pour l'écran de chargement (rendu du jeu lui-même, sans interface).
//   node conception/chargement/photo.mjs ete sortie.png       (printemps, ete, automne, hiver)
//   puis : python3 conception/chargement/image.py sortie.png game/public/chargement/ete.webp
// À refaire si l'île TEST ou les bâtiments changent beaucoup.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url'; import { existsSync } from 'fs';
const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), { chromium } = createRequire(path.join(racine, 'game/'))('playwright');
const [, , saison, sortie] = process.argv, W = 1920, H = 1080;
const b = await chromium.launch({ ...(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
await p.addInitScript(() => { window.__forceHour = 10; const r = window.requestAnimationFrame.bind(window); let stop = false; window.__stop = () => { stop = true; }; window.requestAnimationFrame = (f) => stop ? 0 : r(f); });
await p.goto(pathToFileURL(path.join(racine, 'Everland - TEST.html')).href + '?saison=' + saison);
await p.waitForFunction(() => window.__game?.started && !document.querySelector('.loading'), null, { timeout: 200000, polling: 500 });
const d = await p.evaluate(([W, H]) => {
  window.__stop(); const g = window.__game, THREE = window.__dbg.THREE, m = 4096;
  g.resize = g.qTick = g.fadeOccluders = () => {}; g.renderer.setPixelRatio(1); g.renderer.setSize(W, H, false); if (g.post) { g.post.composer.setPixelRatio(1); g.post.composer.setSize(W, H); }
  g.camera.aspect = W / H; g.camera.far = 900; g.player.root.visible = false;
  // brume repoussée, ombres sur toute l'île (en jeu : autour du personnage), soleil bas à gauche
  const lumiere = g.updateLight.bind(g); g.sun.shadow.map?.dispose(); g.sun.shadow.map = null;
  g.updateLight = () => { lumiere(); const c = new THREE.Vector3(5, 0, 18), s = g.sun.shadow.camera; g.sun.target.position.copy(c); g.sun.position.copy(c).addScaledVector(new THREE.Vector3(-0.75, 0.62, 0.45).normalize(), 150); g.sun.target.updateMatrixWorld();
    Object.assign(s, { left: -62, right: 62, top: 50, bottom: -50, near: 10, far: 320 }); s.updateProjectionMatrix(); g.sun.shadow.bias = -0.0006; g.sun.shadow.normalBias = 0.05; g.sun.shadow.mapSize.set(m, m); g.scene.fog.near = 95; g.scene.fog.far = 420; };
  g.updateCamera = () => { const c = g.camera; c.position.set(22, 20, 88); c.fov = 41; c.updateProjectionMatrix(); c.lookAt(5, 7, 17); c.updateMatrixWorld(); };
  g.frame(); g.frame(); return g.canvas.toDataURL('image/png'); }, [W, H]);
fs.writeFileSync(sortie, Buffer.from(d.split(',')[1], 'base64')); await b.close();
