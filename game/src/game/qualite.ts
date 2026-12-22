// 22/12 (feuille de route 10.6) : réglage d'image adapté à l'ordinateur.
// « Auto » (par défaut) : on devine un premier niveau d'après la carte graphique, puis on mesure les images par seconde
// pendant le jeu et on baisse (ou remonte) d'un cran. La résolution suit aussi la taille de l'écran : un grand écran
// ne doit pas faire calculer 4 fois plus de pixels qu'un portable.
import type * as THREE from 'three';

export type Niveau = 'basse' | 'moyenne' | 'haute';
const ORDRE: Niveau[] = ['basse', 'moyenne', 'haute'];
const CLE = 'ile-qualite-auto';

/** pixels calculés au plus par image pour chaque niveau (1920×1080 = 2,07 millions) */
const BUDGET: Record<Niveau, number> = { basse: 1.0e6, moyenne: 2.2e6, haute: 4.2e6 };
const PR_MAX: Record<Niveau, number> = { basse: 0.75, moyenne: 1, haute: 2 };

/** finesse de l'image : celle du niveau, mais jamais plus de pixels que le budget, quelle que soit la taille de l'écran */
export function finesse(n: Niveau, w: number, h: number): number {
  const dpr = window.devicePixelRatio || 1;
  const base = Math.min(PR_MAX[n], n === 'haute' ? dpr : PR_MAX[n]);
  const plafond = Math.sqrt(BUDGET[n] / Math.max(1, w * h));
  return Math.max(0.5, Math.min(base, plafond));
}

/** nom de la carte graphique (vide si le navigateur le cache) */
export function carteGraphique(r: THREE.WebGLRenderer): string {
  try {
    const gl = r.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  } catch { return ''; }
}

/** premier niveau deviné, avant toute mesure */
export function deviner(carte: string): Niveau {
  const c = carte.toLowerCase();
  if (/swiftshader|llvmpipe|software|basic render/.test(c)) return 'basse';
  const petit = (navigator.hardwareConcurrency || 8) <= 4 || /mobi|android|iphone|ipad/i.test(navigator.userAgent);
  if (/nvidia|geforce|rtx|gtx|radeon rx|radeon pro|apple m\d/.test(c) && !petit) return 'haute';
  return 'moyenne';
}

export class QualiteAuto {
  niveau: Niveau;
  ips = 0; // images par seconde mesurées
  private t = 0; private n = 0; private bons = 0; private calmeAvantMontee = 0;
  private plafond: Niveau = 'haute';
  constructor(carte: string) {
    let n: Niveau = deviner(carte);
    try { const s = JSON.parse(localStorage.getItem(CLE) || 'null'); if (s && s.carte === carte && ORDRE.includes(s.niveau)) { n = s.niveau; this.plafond = ORDRE.includes(s.plafond) ? s.plafond : 'haute'; } } catch { /* */ }
    this.niveau = n;
    this.carte = carte;
  }
  carte: string;
  private garder() { try { localStorage.setItem(CLE, JSON.stringify({ carte: this.carte, niveau: this.niveau, plafond: this.plafond })); } catch { /* */ } }
  /** à appeler à chaque image avec le vrai temps écoulé (secondes). Renvoie true si le niveau change. */
  mesure(vrai: number): boolean {
    if (vrai <= 0 || vrai > 2) return false; // onglet caché, gros chargement : on ignore (mais un PC très lent, à 2 images/s, compte)
    this.t += vrai; this.n++;
    if (this.t < 4) return false;
    this.ips = this.n / this.t; this.t = 0; this.n = 0;
    this.calmeAvantMontee = Math.max(0, this.calmeAvantMontee - 4);
    const i = ORDRE.indexOf(this.niveau);
    if (this.ips < 38 && i > 0) {
      // trop lent : un cran plus bas, et on ne remontera plus au-dessus de ce qui a ramé
      this.plafond = ORDRE[i - 1]; this.niveau = ORDRE[i - 1]; this.bons = 0; this.calmeAvantMontee = 60; this.garder(); return true;
    }
    if (this.ips > 57) this.bons++; else this.bons = 0;
    if (this.bons >= 3 && this.calmeAvantMontee <= 0 && i < ORDRE.indexOf(this.plafond)) {
      this.niveau = ORDRE[i + 1]; this.bons = 0; this.garder(); return true;
    }
    return false;
  }
}
