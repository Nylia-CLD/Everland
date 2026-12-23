// Petite carte ronde en bas à gauche (21/12) : apparaît avec l'heure quand on ne bouge plus.
// L'île est « photographiée » vue du dessus avec le vrai rendu du jeu (une seule fois, puis
// seulement quand l'île a changé), et la carte affiche le coin autour du joueur, le nord en haut.
import * as THREE from 'three';
import { W, H, toWorld } from '../world/map';

const SHOT = 1024;          // taille de la photo de l'île
const VIEW = 22;            // rayon affiché autour du joueur, en mètres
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
  private enCours = false;
  /** photo de l'île vue du dessus. `attente` : sous l'écran de chargement, on lit l'image tout de suite */
  shoot(g: any, attente = false) {
    const a = toWorld(0, 0), b = toWorld(W - 1, H - 1);
    const x0 = Math.min(a.x, b.x) - 6, x1 = Math.max(a.x, b.x) + 6, z0 = Math.min(a.z, b.z) - 6, z1 = Math.max(a.z, b.z) + 6;
    const w = x1 - x0, h = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 1, 400);
    cam.position.set(cx, 200, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz);
    const sh = Math.round(SHOT * (h / w));
    const rt = new THREE.WebGLRenderTarget(SHOT, sh, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
    const R: THREE.WebGLRenderer = g.renderer, sc: THREE.Scene = g.scene, fog = sc.fog as THREE.Fog | null;
    // on cache ce qui n'a rien à faire sur une carte (joueurs, habitants, bulles)
    const hide: THREE.Object3D[] = [];
    const hideIf = (o: any) => { if (o && o.visible) { o.visible = false; hide.push(o); } };
    hideIf(g.player?.root); (g.npcs ?? []).forEach((n: any) => hideIf(n.toy?.root));
    Object.values(g.remotes ?? {}).forEach((r: any) => hideIf(r?.toy?.root ?? r?.root));
    // brume repoussée très loin, pas enlevée : sans brume, toutes les matières seraient à recompiler (gel d'une seconde ou plus)
    const f0 = fog && { n: fog.near, f: fog.far }; if (fog) { fog.near = 1e5; fog.far = 2e5; }
    const prev = R.getRenderTarget();
    try { R.setRenderTarget(rt); R.clear(); R.render(sc, cam); } finally { R.setRenderTarget(prev); if (fog && f0) { fog.near = f0.n; fog.far = f0.f; } hide.forEach((o) => (o.visible = true)); }
    this.dirty = false; this.lastShot = performance.now();
    const px = new Uint8Array(SHOT * sh * 4), fini = () => { rt.dispose(); this.developper(px, sh, { x0, z0, w, h }); };
    if (attente) { R.readRenderTargetPixels(rt, 0, 0, SHOT, sh, px); fini(); this.dirty = true; return; }   // refaite un peu plus tard, une fois toutes les maisons sorties de terre
    // en jeu : lecture en différé, sans bloquer la carte graphique (avant : le jeu s'arrêtait à chaque photo, toutes les 2 minutes et après chaque changement)
    const gl = R.getContext() as WebGL2RenderingContext, tampon = gl.createBuffer(), fb = (R as any).properties.get(rt).__webglFramebuffer;
    const avant = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, tampon); gl.bufferData(gl.PIXEL_PACK_BUFFER, px.byteLength, gl.STREAM_READ);
    gl.readPixels(0, 0, SHOT, sh, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, avant);
    const top = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); this.enCours = true;
    const voir = () => {
      const e = top ? gl.clientWaitSync(top, 0, 0) : gl.WAIT_FAILED;
      if (e === gl.TIMEOUT_EXPIRED) return void setTimeout(voir, 60);
      this.enCours = false; if (top) gl.deleteSync(top);
      if (e === gl.WAIT_FAILED) { this.dirty = true; gl.deleteBuffer(tampon); rt.dispose(); return; }
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, tampon); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(tampon); fini();
    };
    setTimeout(voir, 60);
  }
  private developper(px: Uint8Array, sh: number, box: { x0: number; z0: number; w: number; h: number }) {
    const c = document.createElement('canvas'); c.width = SHOT; c.height = sh; const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(SHOT, sh);
    for (let y = 0; y < sh; y++) img.data.set(px.subarray((sh - 1 - y) * SHOT * 4, (sh - y) * SHOT * 4), y * SHOT * 4);   // l'image GPU est à l'envers
    ctx.putImageData(img, 0, 0);
    // un peu plus doux et lumineux : les zones très boisées restent lisibles (pas de « bouillie » vert foncé)
    const soft = document.createElement('canvas'); soft.width = SHOT; soft.height = sh; const s2 = soft.getContext('2d')!;
    s2.filter = 'saturate(1.1) brightness(1.08) contrast(0.94) blur(0.6px)'; s2.drawImage(c, 0, 0);
    this.src = soft; this.box = box;
  }
  /** appelé quand la carte est visible */
  draw(g: any, now: number) {
    if (!g?.renderer || !g.scene || !g.started || g.interior || g.where !== 'home') { this.el.classList.add('off'); return; }
    this.el.classList.remove('off');
    if (!this.enCours && !g.prep && (!this.src || (this.dirty && now - this.lastShot > 15000) || now - this.lastShot > 120000)) { try { this.shoot(g); } catch (e) { console.warn('carte', e); return; } this.lastShot = now; }
    const src = this.src; if (!src) return; const { x0, z0, w, h } = this.box;
    const kx = src.width / w, kz = src.height / h;
    const px = (g.pos.x - x0) * kx, pz = (g.pos.z - z0) * kz, r = VIEW * kx;
    const c = this.cv.getContext('2d')!; c.clearRect(0, 0, OUT, OUT);
    c.fillStyle = '#7cc3d4'; c.fillRect(0, 0, OUT, OUT);
    c.drawImage(src, px - r, pz - r, r * 2, r * 2, 0, 0, OUT, OUT);
    // flèche du joueur : tournée comme lui
    this.me.style.transform = `translate(-50%,-50%) rotate(${Math.PI - (g.facing ?? 0)}rad)`;
  }
}
