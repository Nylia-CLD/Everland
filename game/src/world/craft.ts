// Établi (artisanat simple, sans chaîne de production) et coffre de rangement.
import * as THREE from 'three';
import { M, box, rbox, cyl, sph } from './props';
import { plankTex } from './tent';

export function workbenchModel() {
  const g = new THREE.Group(); const wood = M(0xc08a58, 0.8), dark = M(0x7a5232, 0.85);
  const pt = plankTex('#d6a370', '#b07e52', 5); pt.repeat.set(1, 0.6);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.8), [wood, wood, new THREE.MeshStandardMaterial({ map: pt, roughness: 0.8 }), wood, wood, wood]); top.position.y = 0.82; g.add(top);
  for (const x of [-0.72, 0.72]) for (const z of [-0.3, 0.3]) g.add(box(dark, x, 0.38, z, 0.1, 0.76, 0.1));
  g.add(box(dark, 0, 0.2, 0, 1.5, 0.06, 0.6));
  // outils posés : marteau, scie, pot de clous, rouleau de plan
  const ham = new THREE.Group(); ham.add(box(M(0x9a6a40), 0, 0, 0, 0.05, 0.05, 0.34)); ham.add(box(M(0x8a8f9a, 0.3, { metalness: 0.6 }), 0, 0, 0.17, 0.14, 0.07, 0.07)); ham.position.set(-0.45, 0.91, 0.05); ham.rotation.y = 0.4; g.add(ham);
  const saw = new THREE.Group(); saw.add(box(M(0xcfd4dc, 0.25, { metalness: 0.7 }), 0, 0, 0, 0.42, 0.01, 0.12)); saw.add(rbox(M(0xe0704a, 0.5), 0.26, 0, 0, 0.12, 0.03, 0.1, 0.02)); saw.position.set(0.3, 0.89, -0.15); saw.rotation.y = -0.3; g.add(saw);
  g.add(cyl(M(0x6aa8e8, 0.4), 0.55, 0.88, 0.2, 0.07, 0.12, 0.07, 12));
  const roll = cyl(M(0xf4ead2, 0.8), 0, 0, 0, 0.05, 0.45, 0.05, 10); roll.rotation.z = Math.PI / 2; roll.position.set(-0.05, 0.93, 0.22); g.add(roll);
  // panneau à outils au fond
  g.add(box(M(0xb88458, 0.85), 0, 1.35, -0.36, 1.5, 0.9, 0.05));
  for (let k = 0; k < 5; k++) g.add(sph(M(0x5a4030), -0.6 + k * 0.3, 1.6, -0.33, 0.02));
  g.add(box(M(0x8a8f9a, 0.3, { metalness: 0.6 }), -0.3, 1.3, -0.32, 0.06, 0.4, 0.02)); g.add(box(M(0xe8c060, 0.4), 0.15, 1.28, -0.32, 0.22, 0.05, 0.02)); g.add(box(M(0x7cc25a, 0.5), 0.5, 1.3, -0.32, 0.05, 0.35, 0.02));
  g.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function chestModel() {
  const g = new THREE.Group(); const wood = M(0xb8743f, 0.7), band = M(0xd9a03a, 0.35, { metalness: 0.5 });
  g.add(rbox(wood, 0, 0, 0, 0.9, 0.5, 0.6, 0.06));
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 16, 1, false, 0, Math.PI), wood); lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2; lid.position.y = 0.5; lid.scale.set(1, 1, 0.6); g.add(lid);
  for (const x of [-0.3, 0.3]) { g.add(box(band, x, 0.25, 0, 0.07, 0.52, 0.62)); const arc = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 16, Math.PI), band); arc.position.set(x, 0.5, 0); arc.rotation.y = Math.PI / 2; arc.scale.set(1, 0.6, 1); g.add(arc); }
  g.add(rbox(band, 0, 0.38, 0.31, 0.14, 0.16, 0.04, 0.02)); g.add(sph(M(0x5a3a1a), 0, 0.43, 0.335, 0.02));
  g.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

/** recettes : simples, une seule étape, avec ce qu'on ramasse sur l'île */
export interface Recipe { out: string; n?: number; needs: [string, number][]; label?: string }
export const RECIPES: Recipe[] = [
  { out: 'o_coffre', needs: [['bois', 6], ['fer', 1]] },
  { out: 'o_ruche_bois', needs: [['ruche_sauvage', 1], ['bois', 6]] },
  { out: 'o_ruche_bleue', needs: [['ruche_sauvage', 1], ['bois', 6], ['pierre', 1]] },
  { out: 'o_ruche_noyer', needs: [['ruche_sauvage', 1], ['bois', 8]] },
  { out: 'o_ruche_verte', needs: [['ruche_sauvage', 1], ['bois', 6], ['fleur_blanche', 2]] },
  { out: 'o_ruche_rose', needs: [['ruche_sauvage', 1], ['bois', 6], ['fleur_rose', 2]] },
  { out: 'o_ruche_jaune', needs: [['ruche_sauvage', 1], ['bois', 6], ['fleur_jaune', 2]] },
  { out: 'o_etal_miel', needs: [['bois', 10], ['miel', 3]] },
  { out: 'o_tonneau', needs: [['bois', 5], ['fer', 1]] },
  { out: 'o_pots_miel', needs: [['argile', 3]] },
  { out: 'o_cloture', n: 2, needs: [['bois', 3]] },
  { out: 'o_portillon', needs: [['bois', 4]] },
  { out: 'o_banc_bois', needs: [['bois', 6]] },
  { out: 'o_paves', n: 3, needs: [['pierre', 2]] },
  { out: 'o_lampadaire', needs: [['fer', 2], ['pierre', 1]] },
  { out: 'o_boite', needs: [['bois', 3], ['fer', 1]] },
  { out: 'o_buisson', n: 2, needs: [['herbe', 4], ['branche', 2]] },
  { out: 'o_buisson_fleuri', needs: [['herbe', 3], ['branche', 2], ['pierre', 1]] },
  { out: 'f_chair_stool_wood', needs: [['bois', 3]] },
  { out: 'f_table_small', needs: [['bois', 4]] },
  { out: 'f_chair_A_wood', needs: [['bois', 4], ['branche', 2]] },
  { out: 'f_table_medium', needs: [['bois', 8]] },
  { out: 'f_book_set', needs: [['bois', 2], ['herbe', 2]] },
  { out: 'f_cactus_small_A', needs: [['argile', 2], ['herbe', 1]] },
  { out: 'f_cactus_medium_A', needs: [['argile', 3], ['herbe', 2]] },
  { out: 'f_cabinet_small', needs: [['bois', 5], ['fer', 1]] },
  { out: 'o_haie', n: 2, needs: [['branche', 4], ['herbe', 2]] },
  { out: 'o_fontaine', needs: [['pierre', 12], ['fer', 2]] },
];
