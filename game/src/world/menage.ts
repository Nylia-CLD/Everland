import * as THREE from 'three';

/** Une chose que la carte graphique garde en mémoire tant qu'on ne lui dit pas de l'oublier. */
type Gardee = { dispose(): void };

/** géométries réellement envoyées à la carte graphique (three.js s'abonne à « dispose » à ce moment-là), même vues un court instant */
const envoyees = new Set<Gardee>();
for (const C of [THREE.BufferGeometry, THREE.InstancedMesh] as any[]) {
  const abonner = C.prototype.addEventListener;
  C.prototype.addEventListener = function (type: string, f: any) { if (type === 'dispose') envoyees.add(this); abonner.call(this, type, f); };
}

/**
 * Ménage de la mémoire graphique.
 * Enlever un objet de la scène ne libère pas sa mémoire : bestioles parties, ancienne île après un voyage, objets ramassés…
 * tout s'accumulait pendant la partie. À chaque passage on note ce qui est dans la scène ; ce qui n'y est plus depuis
 * un moment est libéré. Sans risque pour un modèle partagé ou qui revient : three.js le renvoie alors à la carte graphique.
 * Les matières ne sont pas libérées (très légères), sinon leurs programmes seraient à recompiler et le jeu se figerait.
 */
export class Menage {
  private vus = new Map<Gardee, number>();   // chose → dernier moment où elle était dans la scène (secondes)

  /** note tout ce qui est sous `racine` comme présent au moment `t` */
  noter(racine: THREE.Object3D, t: number) {
    const mats = new Set<THREE.Material>(), vus = this.vus;
    racine.traverse((o: any) => {
      if (o.geometry) vus.set(o.geometry, t);
      if (o.isInstancedMesh) vus.set(o, t);
      if (o.skeleton) vus.set(o.skeleton, t);
      const m = o.material; if (Array.isArray(m)) for (const x of m) mats.add(x); else if (m) mats.add(m);
    });
    for (const m of mats) for (const k in m) { const v = (m as any)[k]; if (v && v.isTexture && !v.isRenderTargetTexture) vus.set(v, t); }
  }

  /** note la scène, puis libère ce qui n'y est plus depuis `delai` secondes ; rend le nombre de choses libérées */
  passer(scene: THREE.Scene, t: number, delai = 45): number {
    for (const x of envoyees) this.vus.set(x, t - 0.001); envoyees.clear();
    this.noter(scene, t);
    let n = 0;
    for (const [x, vu] of this.vus) if (vu < t && t - vu >= delai) { x.dispose(); this.vus.delete(x); n++; }
    return n;
  }
}
