// Petite carte ronde en bas à gauche (21/12) : apparaît avec l'heure quand on ne bouge plus.
// L'île est « photographiée » vue du dessus avec le vrai rendu du jeu (une seule fois, puis
// seulement quand l'île a changé), et la carte affiche le coin autour du joueur, le nord en haut.
import * as THREE from 'three';
import { W, H, toWorld } from '../world/map';

const SHOT = 1024;          // taille de la photo de l'île
const VIEW = 30;            // rayon affiché autour du joueur, en mètres
const OUT = 400;            // taille du dessin (affiché à 190 px : net sur les écrans fins)

export class MiniMap {
  el = document.createElement('div');
  private cv = document.createElement('canvas');
  private me = document.createElement('i');
  private src: HTMLCanvasElement | null = null;
  private dirty = true; private lastShot = -1e9;
  private box = { x0: 0, z0: 0, w: 1, h: 1 };
  constructor() {
    this.el.className = 'mmap';
    this.cv.width = this.cv.height = OUT; this.cv.className = 'mm-c';
    this.me.className = 'mm-me';
    const n = document.createElement('b'); n.className = 'mm-n'; n.textContent = 'N';
    this.el.append(this.cv, this.me, n);
  }
  /** l'île a changé (objet posé, bâtiment…) : nouvelle photo à la prochaine apparition */
  touch() { this.dirty = true; }
  private shoot(g: any) {
    const a = toWorld(0, 0), b = toWorld(W - 1, H - 1);
    const x0 = Math.min(a.x, b.x) - 6, x1 = Math.max(a.x, b.x) + 6, z0 = Math.min(a.z, b.z) - 6, z1 = Math.max(a.z, b.z) + 6;
    const w = x1 - x0, h = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 1, 400);
    cam.position.set(cx, 200, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz);
    const sh = Math.round(SHOT * (h / w));
    const rt = new THREE.WebGLRenderTarget(SHOT, sh, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
    const R: THREE.WebGLRenderer = g.renderer, sc: THREE.Scene = g.scene, fog = sc.fog;
    // on cache ce qui n'a rien à faire sur une carte (joueurs, habitants, bulles)
    const hide: THREE.Object3D[] = [];
    const hideIf = (o: any) => { if (o && o.visible) { o.visible = false; hide.push(o); } };
    hideIf(g.player?.root); (g.npcs ?? []).forEach((n: any) => hideIf(n.toy?.root));
    Object.values(g.remotes ?? {}).forEach((r: any) => hideIf(r?.toy?.root ?? r?.root));
    sc.fog = null;
    const prev = R.getRenderTarget();
    try { R.setRenderTarget(rt); R.clear(); R.render(sc, cam); } finally { R.setRenderTarget(prev); sc.fog = fog; hide.forEach((o) => (o.visible = true)); }
    const px = new Uint8Array(SHOT * sh * 4); R.readRenderTargetPixels(rt, 0, 0, SHOT, sh, px); rt.dispose();
    const c = document.createElement('canvas'); c.width = SHOT; c.height = sh; const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(SHOT, sh);
    for (let y = 0; y < sh; y++) img.data.set(px.subarray((sh - 1 - y) * SHOT * 4, (sh - y) * SHOT * 4), y * SHOT * 4);   // l'image GPU est à l'envers
    ctx.putImageData(img, 0, 0);
    // un peu plus doux et lumineux : les zones très boisées restent lisibles (pas de « bouillie » vert foncé)
    const soft = document.createElement('canvas'); soft.width = SHOT; soft.height = sh; const s2 = soft.getContext('2d')!;
    s2.filter = 'saturate(1.1) brightness(1.08) contrast(0.94) blur(0.6px)'; s2.drawImage(c, 0, 0);
    this.src = soft; this.box = { x0, z0, w, h }; this.dirty = false;
  }
  /** appelé quand la carte est visible */
  draw(g: any, now: number) {
    if (!g?.renderer || !g.scene || g.interior || g.where !== 'home') { this.el.classList.add('off'); return; }
    this.el.classList.remove('off');
    if (!this.src || (this.dirty && now - this.lastShot > 15000) || now - this.lastShot > 120000) { try { this.shoot(g); } catch (e) { console.warn('carte', e); return; } this.lastShot = now; }
    const src = this.src!; const { x0, z0, w, h } = this.box;
    const kx = src.width / w, kz = src.height / h;
    const px = (g.pos.x - x0) * kx, pz = (g.pos.z - z0) * kz, r = VIEW * kx;
    const c = this.cv.getContext('2d')!; c.clearRect(0, 0, OUT, OUT);
    c.fillStyle = '#7cc3d4'; c.fillRect(0, 0, OUT, OUT);
    c.drawImage(src, px - r, pz - r, r * 2, r * 2, 0, 0, OUT, OUT);
    // flèche du joueur : tournée comme lui
    this.me.style.transform = `translate(-50%,-50%) rotate(${Math.PI - (g.facing ?? 0)}rad)`;
  }
}
