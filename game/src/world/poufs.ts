// Les Poufs : monnaie en étoile à quatre branches. Pièce seule (bronze/argent/or), pile, bourse en tissu,
// boîte miniature et coffret de couple selon la somme.
import * as THREE from 'three';
import { M, sph, cyl, rbox, box } from './props';

const starGeo = (() => { const s = new THREE.Shape(); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 2, r = k % 2 ? 0.045 : 0.12; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (!k) s.moveTo(x, y); else s.quadraticCurveTo(Math.cos(a - Math.PI / 8) * r * 0.75, Math.sin(a - Math.PI / 8) * r * 0.75, x, y); } return new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3 }); })();
const MET: Record<string, THREE.Material> = {};
const metal = (c: number) => MET[c] ?? (MET[c] = new THREE.MeshStandardMaterial({ color: c, metalness: 0.65, roughness: 0.28, emissive: c, emissiveIntensity: 0.12 }));
export function poufCoin(kind: 'bronze' | 'argent' | 'or' = 'or') { const m = new THREE.Mesh(starGeo, metal(kind === 'bronze' ? 0xd08a4a : kind === 'argent' ? 0xdfe6ee : 0xffcc3a)); m.castShadow = true; return m; }
export const poufId = (n: number) => (n < 150 ? 'pouf_piece' : n < 600 ? 'pouf_pile' : n < 3000 ? 'pouf_bourse' : n < 12000 ? 'pouf_boite' : 'pouf_coffret');
export const isPouf = (id: string) => id === 'sac_pieces' || id.startsWith('pouf_');
export function poufMesh(id: string) {
  const g = new THREE.Group();
  if (id === 'pouf_piece') { const c = poufCoin('argent'); c.rotation.x = -0.3; c.position.y = 0.12; g.add(c); }
  else if (id === 'pouf_pile') { for (let k = 0; k < 5; k++) { const c = poufCoin(k % 2 ? 'or' : 'bronze'); c.rotation.set(-Math.PI / 2, 0, k * 0.4); c.position.y = 0.02 + k * 0.045; g.add(c); } }
  else if (id === 'pouf_bourse' || id === 'sac_pieces') {
    const cloth = new THREE.MeshPhysicalMaterial({ color: 0xc98a5a, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xffe0c0) });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), cloth); b.scale.set(1, 0.9, 1); b.position.y = 0.14; g.add(b);
    g.add(cyl(cloth, 0, 0.26, 0, 0.06, 0.07, 0.05, 10)); const tie = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 14), M(0xf07f72, 0.6)); tie.rotation.x = Math.PI / 2; tie.position.y = 0.27; g.add(tie);
    const c = poufCoin('or'); c.scale.setScalar(0.8); c.position.set(0, 0.16, 0.15); g.add(c);
  } else if (id === 'pouf_boite') {
    g.add(rbox(M(0x7cc25a, 0.5), 0, 0, 0, 0.36, 0.2, 0.26, 0.04)); g.add(rbox(M(0xffd25e, 0.4), 0, 0.2, 0, 0.38, 0.07, 0.28, 0.03));
    const c = poufCoin('or'); c.scale.setScalar(0.7); c.rotation.x = -Math.PI / 2; c.position.y = 0.26; g.add(c);
  } else {   // coffret de couple
    g.add(rbox(M(0xf7a0bc, 0.45), 0, 0, 0, 0.44, 0.24, 0.3, 0.05)); g.add(rbox(M(0xfff4e0, 0.4), 0, 0.24, 0, 0.46, 0.08, 0.32, 0.03));
    const h = new THREE.Shape(); h.moveTo(0, -0.05); h.bezierCurveTo(-0.1, 0.02, -0.06, 0.09, 0, 0.04); h.bezierCurveTo(0.06, 0.09, 0.1, 0.02, 0, -0.05);
    const hm = new THREE.Mesh(new THREE.ExtrudeGeometry(h, { depth: 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }), M(0xf0505f, 0.3)); hm.position.set(0, 0.14, 0.16); g.add(hm);
    for (const x of [-0.1, 0.1]) { const c = poufCoin('or'); c.scale.setScalar(0.55); c.rotation.x = -Math.PI / 2; c.position.set(x, 0.3, 0); g.add(c); }
  }
  g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
