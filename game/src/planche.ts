import { objDef } from './world/deco';
import { airport3 } from './world/airport';
import * as DE from './world/deco';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { treeGeo, pineGeo, bushGeo, rockGeo, sculptMat } from './world/sculpt';
import * as N from './world/nature';
import { Toy } from './actors/toy';
import { loadModels, rawModel } from './world/models';
import { SPECIES, PLAYABLE, FISH, BUGS } from './core/data';

// Planche de présentation des modèles (outil de développement, pas dans le jeu)
const q = new URLSearchParams(location.search); const W = +(q.get('w') ?? 1600), H = +(q.get('h') ?? 900);
const cv = document.getElementById('c') as HTMLCanvasElement; const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true, alpha: true }); r.setSize(W, H); r.setPixelRatio(1);
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.outputColorSpace = THREE.SRGBColorSpace;
r.setClearColor(0xf6efdc, (window as any).__alpha ? 0 : 1); r.setScissorTest(true);
(window as any).__planche = (title: string, items: { name: string; obj: () => THREE.Object3D; h?: number }[], cols: number) => {
  const al = (window as any).__alpha; r.setClearColor(0xf6efdc, al ? 0 : 1); document.body.style.background = al ? 'transparent' : ''; (document.getElementById('t') as HTMLElement).textContent = title; document.querySelectorAll('.lb').forEach((e) => e.remove());
  r.setScissor(0, 0, W, H); r.setViewport(0, 0, W, H); r.clear();
  const rows = Math.ceil(items.length / cols), cw = W / cols, ch = (H - 60) / rows; let maxH = 0, maxW = 0; const objs = items.map((it) => it.obj()); for (const o of objs) { const sz = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); maxH = Math.max(maxH, sz.y); maxW = Math.max(maxW, sz.x, sz.z); }
  items.forEach((it, n) => {
    const sc = new THREE.Scene(); const o = objs[n]; sc.add(o);
    const box = new THREE.Box3().setFromObject(o); const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
    const hemi = new THREE.HemisphereLight(0xffffff, 0xc8b898, 1.3); sc.add(hemi); const sun = new THREE.DirectionalLight(0xfff4e0, 2.2); sun.position.set(ctr.x + 3, ctr.y + 6, ctr.z + 4); sun.target.position.copy(ctr); sc.add(sun, sun.target);
    sun.castShadow = true; const s = Math.max(size.x, size.y, size.z); Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: 30 }); sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6; sun.shadow.bias = -0.0005;
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(s * 0.9, 40), new THREE.ShadowMaterial({ opacity: 0.18 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = box.min.y + 0.001; gnd.receiveShadow = true; sc.add(gnd);
    o.traverse((m: any) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    const cam = new THREE.PerspectiveCamera(28, cw / ch, 0.05, 100); const same = (window as any).__same; const ref = same ? Math.max(maxH * 1.05, maxW * 1.1 * ch / cw) : Math.max(size.y, size.x * ch / cw); const dist = (ref * 0.62) / Math.tan((14 * Math.PI) / 180) + (same ? maxH * 0.35 : size.z * 0.5);
    cam.position.set(ctr.x + dist * 0.35, (same ? maxH / 2 : ctr.y) + dist * 0.32, ctr.z + dist * 0.88); if (same) cam.lookAt(ctr.x, maxH / 2, ctr.z); else cam.lookAt(ctr.x, ctr.y - size.y * 0.04, ctr.z);
    const col = n % cols, row = Math.floor(n / cols); const x0 = col * cw, y0 = H - 60 - (row + 1) * ch;
    r.setViewport(x0, y0 + 22, cw, ch - 22); r.setScissor(x0, y0 + 22, cw, ch - 22); r.render(sc, cam);
    const lb = document.createElement('div'); lb.className = 'lb'; lb.textContent = it.name; lb.style.left = x0 + cw / 2 + 'px'; lb.style.top = H - y0 - 24 + 'px'; document.body.append(lb);
  });
  return true;
};
const mk = (g: THREE.BufferGeometry) => new THREE.Mesh(g, sculptMat());
import { animalModel } from './world/animals';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import * as P from './world/props';
import { toolMesh } from './actors/toy';
import * as D from './core/data';
(window as any).__M = { objDef, animalModel, P, toolMesh, D, rawModel, treeGeo, pineGeo, bushGeo, rockGeo, sculptMat, mk, N, THREE, Toy, SPECIES, PLAYABLE, FISH, BUGS, DE, AP: airport3 };
(window as any).__glb = async (url: string) => { const L = new GLTFLoader(); L.setMeshoptDecoder((await import('three/examples/jsm/libs/meshopt_decoder.module.js')).MeshoptDecoder); const g = await L.loadAsync(url); return g.scene; };
loadModels('/').then(() => { (window as any).__ready = true; }).catch((e) => { console.error('loadModels', e?.message, e?.stack?.slice(0, 300)); (window as any).__ready = true; });

/** exporte des groupes three.js en GLB (base64) pour les lisser dans Blender ; marque les pièces brillantes (yeux, truffe) à garder telles quelles */
(window as any).__exportGLB = async (objs: THREE.Object3D[]) => {
  const sc = new THREE.Scene(); for (const o of objs) sc.add(o);
  sc.traverse((o: any) => { if (o.isMesh) { const m = o.material; const keep = m.isMeshBasicMaterial || (m.roughness ?? 1) < 0.35 || m.vertexColors; if (keep) o.userData.keep = 1; } });
  const ab: ArrayBuffer = await new GLTFExporter().parseAsync(sc, { binary: true }) as ArrayBuffer; let s = ''; const u = new Uint8Array(ab); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s);
};
