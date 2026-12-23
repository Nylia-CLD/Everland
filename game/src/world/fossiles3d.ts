import * as THREE from 'three';
import { grain } from './grainMeubles';   /* 23/12 (8.3) : os et pierre grenés (sorte 1) */
import { Geo } from './poissons3d';
// 22/12, étape 8.3 : les sept fossiles à trouver. Chacun tient dans 0,34 m de large : au musée il est doublé dans une vitrine de 0,72 m.
const OS = 0xf0e4c6, OS2 = 0xcdb488, CREUX = 0x6a5238, ROC = 0x8f7b63, ROC2 = 0x655341;
const mel = (a: number | THREE.Color, b: number | THREE.Color, t: number) => new THREE.Color(a as any).lerp(new THREE.Color(b as any), Math.max(0, Math.min(1, t)));
const lisse = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const bruit = (x: number, y: number, z: number) => (Math.sin(x * 2.1 + y * 1.3) * Math.sin(y * 2.7 + z * 1.9) + Math.sin(z * 2.3 + x * 1.7 + 1) * 0.6 + Math.sin(x * 5.3 + z * 4.1) * Math.sin(y * 4.7 + 2) * 0.5) / 2.1;
/** os : crème, plus sombre dans les creux, léger grain */
const os = (v: THREE.Vector3, k = 1) => mel(OS, OS2, 0.5 * lisse(0.1, 0.8, bruit(v.x * 4, v.y * 4, v.z * 4)) * k + 0.35 * lisse(0.1, -0.9, v.y));
/** gangue de pierre : dessus presque plat, bords cassés, strates claires et sombres */
function gangue(g: Geo, rx: number, h: number, rz: number, s = 0) {
  g.masse(0, h * 0.5, 0, rx, h * 0.5, rz, (v) => mel(mel(ROC, 0xa8937a, lisse(0.55, 1, v.y)), ROC2, 0.75 * lisse(0.25, 0.75, Math.sin(v.y * 7 + bruit(v.x * 2, s, v.z * 2) * 2)) * lisse(0.9, 0.3, v.y) + 0.35 * lisse(0.2, 0.8, bruit(v.x * 5, v.y * 5 + s, v.z * 5))), (v) => { const a = Math.atan2(v.z, v.x), c = 1 + 0.07 * Math.sin(a * 5 + s) + 0.05 * Math.sin(a * 9 + s * 2) + 0.05 * bruit(v.x * 4, v.y * 4, v.z * 4); const q = Math.hypot(v.x, v.z); if (q > 0.001) { const k = Math.min(1, q * 1.5) / q * c; v.x *= k; v.z *= k; } v.y = Math.sign(v.y) * Math.min(1, Math.abs(v.y) * 1.7) * (1 + 0.06 * bruit(v.x * 5, s, v.z * 5)); }, 44);
}
const F: Record<string, (g: Geo) => void> = {
  ammonite(g) {   // spirale serrée à fortes côtes, couchée sur sa pierre et relevée vers l'avant
    gangue(g, 0.155, 0.06, 0.135, 1); const pts: number[][] = [], T = 3.4; for (let i = 0; i <= 90; i++) { const t = i / 90, a = -0.6 - t * T * 6.2832, r = 0.098 * Math.exp(-t * 2.75); pts.push([Math.cos(a) * r, Math.sin(a) * r, 0]); }
    const m = new THREE.Matrix4().makeRotationX(-0.95); m.setPosition(0, 0.105, 0); g.place(m, () => { g.boyau(pts, (t) => 0.0405 * Math.exp(-t * 2.6) * (1 + 0.085 * Math.sin(190 * (1 - Math.exp(-t * 1.6)))) * Math.min(1, 0.55 + t * 30), (t, n, s) => t < 0.004 ? CREUX : mel(mel(0xe0a868, 0xa8622e, lisse(0.35, 0.95, Math.abs(s)) * 0.6), 0x4a2e1c, lisse(0.1, -0.9, Math.sin(190 * (1 - Math.exp(-t * 1.6)))) * 0.75), 0.92, 300, 18, new THREE.Vector3(0, 0, 1)); g.boule(0, 0, 0, 0.008, 0.008, 0.009, 0xc89a62, 10); });
  },
  dent(g) {   // grande dent de carnivore : émail brun strié, bord en scie, racine d'os cassée
    gangue(g, 0.12, 0.05, 0.1, 3); const p = [[-0.035, 0.03, 0], [-0.04, 0.1, 0], [-0.012, 0.2, 0], [0.062, 0.29, 0]];
    g.boyau(p, (t) => t < 0.36 ? 0.05 + 0.006 * Math.sin(t * 40) * (t < 0.3 ? 1 : 0) : 0.0535 * Math.sqrt(Math.max(0.0004, 1 - (t - 0.36) / 0.645)) ** 1.25, (t, n, s) => t < 0.34 ? mel(OS, OS2, 0.5 + 0.5 * Math.sin(s * 9 + t * 30)) : mel(mel(0x7a4a2a, 0xd8a868, lisse(0.36, 0.95, t)), 0x4a2c1a, 0.3 * lisse(0.4, 1, Math.sin(s * 22)) + (t < 0.38 ? 0.5 : 0)), 0.68, 80, 28, new THREE.Vector3(0, 0, 1));
    for (let k = 0; k < 17; k++) { const t = 0.42 + k * 0.032, c = new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...(v as [number, number, number])))), q = c.getPoint(t), d = c.getTangent(t), r = 0.0535 * Math.sqrt(Math.max(0.0004, 1 - (t - 0.36) / 0.645)) ** 1.25; g.boule(q.x + d.y * r * 0.98, q.y - d.x * r * 0.98, 0, 0.0042, 0.0042, 0.0032, 0xe8c48c, 7); }
  },
  trilobite(g) {   // tête en croissant à pointes, yeux à facettes, douze anneaux en trois lobes, queue en éventail
    gangue(g, 0.145, 0.065, 0.165, 5); const m = new THREE.Matrix4().makeRotationX(0.2); m.setPosition(0, 0.062, 0); const A = 0x6b4a34, B = 0xb58a5e; g.place(m, () => {
      const lobes = (v: THREE.Vector3) => { const x = Math.abs(v.x); v.y *= x < 0.32 ? 1.25 : 0.78 + 0.18 * Math.sin((x - 0.32) * 4.6); };
      g.masse(0, 0.004, 0.078, 0.092, 0.036, 0.05, (v) => mel(A, B, lisse(0.2, 1, v.y) * 0.8 + 0.2 * bruit(v.x * 9, 0, v.z * 9)), (v) => { if (v.z < 0) v.z *= 0.35 + 0.5 * Math.abs(v.x) ** 3; lobes(v); }, 40); g.masse(0, 0.026, 0.084, 0.033, 0.026, 0.036, (v) => mel(A, B, 0.35 + lisse(0.2, 1, v.y) * 0.6), undefined, 22);
      for (const s of [-1, 1]) { g.boyau([[s * 0.084, 0.006, 0.076], [s * 0.099, 0.006, 0.03], [s * 0.088, 0.004, -0.03]], (t) => 0.0105 * (1 - t * 0.85), () => mel(A, B, 0.5), 0.7, 14, 8); g.masse(s * 0.05, 0.034, 0.08, 0.0125, 0.013, 0.0175, (v) => Math.sin(v.z * 16) * Math.sin(v.y * 14) > 0 ? 0x3a261c : 0x8a5f40, undefined, 16); }
      for (let k = 0; k < 11; k++) { const z = 0.05 - k * 0.0148, w = 0.081 * (1 - 0.045 * k - 0.0022 * k * k); g.masse(0, 0.004, z, w, 0.031 - k * 0.0009, 0.0098, (v) => mel(mel(A, B, lisse(0.1, 1, v.y) * 0.85), 0x4a3224, lisse(0.05, 0, Math.abs(Math.abs(v.x) - 0.32)) * 0.7), lobes, 20); for (const s of [-1, 1]) g.boyau([[s * w * 0.9, 0.006, z], [s * (w + 0.012), 0.003, z - 0.008]], (t) => 0.006 * (1 - t * 0.75), () => mel(A, B, 0.55), 0.7, 4, 6); }
      g.masse(0, 0.003, -0.113, 0.042, 0.022, 0.032, (v) => mel(A, B, 0.25 + 0.6 * lisse(-0.2, 0.7, Math.sin(Math.atan2(v.x, -v.z - 0.4) * 9))), lobes, 40); });
  },
  crane(g) {   // tricératops : collerette festonnée, deux grandes cornes, corne de nez, bec, orbites
    const o = (v: THREE.Vector3) => os(v);
    g.masse(0, 0.075, 0.03, 0.066, 0.06, 0.092, (v) => (Math.abs(v.x) > 0.5 && (v.z + 0.02) ** 2 / 0.05 + (v.y - 0.45) ** 2 / 0.1 < 1) ? CREUX : os(v), (v) => { v.x *= 1 - 0.45 * lisse(-0.1, 1, v.z); }, 48); g.boyau([[0, 0.092, 0.085], [0, 0.078, 0.128], [0, 0.036, 0.15]], (t) => 0.033 * (1 - t * 0.72), (t, n, s) => mel(OS2, 0x9a7a52, t * 0.8), 0.72, 24, 14);
    g.boyau([[0, 0.034, -0.03], [0, 0.026, 0.06], [0, 0.03, 0.115]], (t) => 0.036 - 0.018 * t, (t, n, s) => mel(OS, OS2, 0.55), 0.7, 20, 12); for (const s of [-1, 1]) for (let k = 0; k < 7; k++) g.boule(s * (0.033 - k * 0.0022), 0.047, 0.005 + k * 0.014, 0.004, 0.0075, 0.0055, OS, 7);
    const m = new THREE.Matrix4().makeRotationX(-0.38); m.setPosition(0, 0.15, -0.062); g.place(m, () => { g.masse(0, 0, 0, 0.142, 0.122, 0.021, (v) => { const x = Math.abs(v.x), t = (x - 0.45) ** 2 / 0.05 + (v.y - 0.2) ** 2 / 0.12; return t < 1 ? mel(CREUX, OS2, lisse(0.5, 1, t) * 0.6) : mel(os(v), OS2, 0.35 * lisse(0.5, 1, Math.sin(Math.atan2(v.y, v.x) * 26))); }, (v) => { v.z = v.z + 0.9 * (v.x * v.x) - (((Math.abs(v.x) - 0.45) ** 2 / 0.05 + (v.y - 0.2) ** 2 / 0.12) < 1 ? 0.3 * Math.sign(v.z) : 0); }, 56); for (let k = 0; k < 15; k++) { const a = -0.35 + k / 14 * (Math.PI + 0.7), x = Math.cos(a), y = Math.sin(a); g.masse(x * 0.142, y * 0.122, 0.0185 * x * x, 0.0165, 0.0165, 0.012, o, undefined, 12); } });
    for (const s of [-1, 1]) { g.boyau([[s * 0.036, 0.118, 0.04], [s * 0.048, 0.17, 0.068], [s * 0.052, 0.205, 0.12], [s * 0.046, 0.214, 0.168]], (t) => 0.0205 * (1 - t * 0.93) ** 0.8, (t, n, s2) => mel(mel(OS2, OS, lisse(0, 0.4, t)), 0xb8925e, 0.35 * lisse(0.3, 1, Math.sin(t * 60)) + lisse(0.75, 1, t) * 0.4), 1, 40, 14); g.boyau([[s * 0.05, 0.088, 0.0], [s * 0.078, 0.062, -0.012], [s * 0.086, 0.042, -0.02]], (t) => 0.019 * (1 - t * 0.55), () => mel(OS, OS2, 0.35), 0.7, 10, 10); g.boule(s * 0.02, 0.084, 0.124, 0.0055, 0.0095, 0.0085, CREUX, 10); } g.boyau([[0, 0.108, 0.095], [0, 0.135, 0.11], [0, 0.156, 0.13]], (t) => 0.0165 * (1 - t * 0.9), () => mel(OS, OS2, 0.3), 1, 14, 12);
  },
  oeuf(g) {   // ponte de trois œufs, un fendu, au creux d'un nid pétrifié
    g.masse(0, 0.032, 0, 0.158, 0.034, 0.15, (v) => mel(ROC, ROC2, 0.4 + 0.5 * bruit(v.x * 5, v.y * 3, v.z * 5)), (v) => { const q = Math.hypot(v.x, v.z); if (v.y > 0) v.y = 0.9 * lisse(0.35, 0.8, q) * Math.sqrt(Math.max(0, 1 - ((q - 0.8) / 0.22) ** 2 * (q > 0.8 ? 1 : 0))) + 0.05; v.multiplyScalar(1 + 0.05 * bruit(v.x * 7, 1, v.z * 7)); }, 50);
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832 + Math.sin(k * 5) * 0.1, r = 0.135 + 0.01 * Math.sin(k * 3.1), s = 0.022 + 0.007 * Math.sin(k * 2.3); g.masse(Math.cos(a) * r, 0.052 + 0.006 * Math.sin(k * 7), Math.sin(a) * r, s * 1.15, s * 0.8, s, (v) => mel(k % 3 ? ROC : 0xc4b294, ROC2, 0.35 * lisse(0.2, -0.8, v.y) + 0.3 * bruit(v.x * 3 + k, v.y * 3, v.z * 3)), (v) => { v.multiplyScalar(1 + 0.12 * bruit(v.x * 2 + k, v.y * 2, v.z * 2)); }, 10); }
    for (const [x, z, rx, rz, c, f] of [[-0.048, -0.02, 0.35, 0.3, 0xe8dcc0, 0], [0.05, -0.028, 0.3, -0.35, 0xd8d8bc, 0], [0.002, 0.056, -0.25, 0.08, 0xf0e2c8, 1]]) { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)); m.setPosition(x, 0.094, z); g.place(m, () => g.masse(0, 0, 0, 0.049, 0.068, 0.049, (v) => { const t = Math.sin(v.x * 11 + x * 90) * Math.sin(v.y * 9) * Math.sin(v.z * 10 + 1), fe = f && v.z > 0 ? Math.abs(v.y - 0.25 - 0.11 * (Math.abs(((v.x * 4 + 9) % 1) - 0.5) * 4 - 1)) : 1; return fe < 0.035 ? 0x5a4430 : t > 0.3 ? 0x9a7a56 : mel(c, 0xb49a74, lisse(-0.1, -1, v.y) * 0.6); }, (v) => { const k = 1 - 0.16 * v.y; v.x *= k; v.z *= k; }, 44)); }
  },
  plume(g) {   // griffe de raptor : la grande griffe en faucille, encore attachée à son doigt
    gangue(g, 0.15, 0.055, 0.1, 8); g.boyau([[-0.128, 0.076, 0], [-0.1, 0.085, 0], [-0.05, 0.1, 0], [-0.026, 0.108, 0]], (t) => 0.021 + 0.011 * lisse(0.35, 0, t) + 0.013 * lisse(0.65, 1, t) - (t > 0.97 ? 0.012 : 0) - (t < 0.03 ? 0.012 : 0), (t, n) => mel(OS, OS2, 0.3 + 0.4 * lisse(0, -1, n)), 0.85, 30, 16, new THREE.Vector3(0, 0, 1));
    g.masse(-0.012, 0.115, 0, 0.034, 0.042, 0.027, (v) => os(v), undefined, 26); g.boyau([[-0.006, 0.12, 0], [0.06, 0.182, 0], [0.128, 0.168, 0], [0.156, 0.078, 0]], (t) => 0.042 * (1 - t) ** 0.72 + 0.001, (t, n, s) => mel(mel(0x9a6e44, 0x3f2a1e, lisse(0.08, 0.8, t)), 0xe0bc88, (t < 0.07 ? 0.6 : 0) + 0.28 * lisse(0.5, 1, Math.sin(s * 14))), 0.95, 60, 22, new THREE.Vector3(0, 0, 1)); g.boule(-0.004, 0.081, 0, 0.018, 0.016, 0.017, OS2, 12);
  },
  fossile(g) {   // fossile mystère : un grand os et des côtes qui dépassent d'un bloc de roche
    gangue(g, 0.15, 0.13, 0.115, 11); g.boyau([[-0.142, 0.142, 0.03], [-0.06, 0.142, 0.012], [0.06, 0.146, -0.006], [0.142, 0.158, -0.02]], (t) => 0.0225 + 0.012 * (lisse(0.25, 0, t) + lisse(0.75, 1, t)), (t, n) => mel(mel(OS, OS2, 0.35 * lisse(0.3, 1, Math.sin(t * 40 + n * 5))), 0xb4986c, lisse(-0.1, -0.9, n) * 0.6), 1, 40, 18); for (const [x, y, z] of [[-0.147, 0.147, 0.052], [-0.15, 0.143, 0.01], [0.15, 0.163, 0.002], [0.147, 0.158, -0.042]]) g.masse(x, y, z, 0.03, 0.031, 0.028, (v) => os(v), undefined, 20);
    for (let k = 0; k < 4; k++) { const x = -0.075 + k * 0.045; g.boyau([[x, 0.118, 0.075], [x + 0.008, 0.1, 0.112], [x + 0.014, 0.062, 0.12 - k * 0.003], [x + 0.018, 0.032, 0.1]], (t) => 0.0088 * (1 - t * 0.35), (t) => mel(OS, OS2, 0.3 + t * 0.4), 0.9, 18, 9); }
  },
};
let MAT: THREE.Material | undefined; const faits = new Map<string, THREE.Mesh>();
/** le fossile, ou null si l'id n'est pas dans la table (forme et matière partagées) */
export function fossile3d(id: string): THREE.Group | null {
  if (!F[id]) return null; let m = faits.get(id); if (!m) { const g = new Geo(); F[id](g); MAT ??= grain(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.78 }), 1); m = new THREE.Mesh(g.fini(), MAT); m.castShadow = true; faits.set(id, m); }
  const o = new THREE.Group(); o.add(m.clone()); return o;
}
