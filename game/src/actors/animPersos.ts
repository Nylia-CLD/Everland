// @ts-nocheck
/* =====================================================================
   Petite Île à Deux — ANIMATIONS DES PERSONNAGES (anim-persos)
   ---------------------------------------------------------------------
   Module séparé (importé par main.ts). Il ne remplace aucun fichier : il
   attend que le jeu soit lancé puis enveloppe quelques méthodes.

   1. FLUIDITÉ GÉNÉRALE (tous les personnages : joueur, autre joueur, habitants)
      - « inertialisation » : quand une pose change d'un coup (s'asseoir, se lever,
        entrer dans l'eau, fin d'un geste, début d'un geste…), le corps ne saute
        plus : l'écart est rattrapé en douceur (0,15 à 0,45 s), sans ralentir
        les gestes eux-mêmes.
      - la vitesse de marche monte et descend en douceur (plus de jambes qui
        partent d'un coup à l'arrêt) ;
      - les demi-tours brusques (se tourner vers quelqu'un pour lui parler…)
        deviennent une rotation rapide et lisse.
   2. NAGE : vrai crawl quand on avance (bras en moulin, battements de jambes,
      roulis, tête qui respire sur le côté), sur place on fait du « surplace »
      (bras qui godillent, jambes en pédalage). Sillage d'écume et ronds dans
      l'eau. Palmes jaunes + tuba sur la tenue de plongée.
   3. PLONGÉE : inspiration, canard tête la première (les palmes sortent de
      l'eau), éclaboussure, bulles sous l'eau, remontée, on s'ébroue.
   4. TENUE DE PLONGÉE : petite pirouette + étincelles quand on la met ou l'enlève.
      En sortant de la mer : on s'ébroue comme un chien, gouttes d'eau.
   5. PARLER AUX HABITANTS : salut animé, puis gestes pendant qu'ils parlent,
      selon l'humeur (explique, ravi, amoureux + cœurs, surpris, triste, fâché,
      endormi). Le joueur écoute et hoche la tête.
   6. S'ASSEOIR / S'ALLONGER : on se pose en douceur (petit saut), jambes qui
      se balancent, mains sur les genoux, regard qui se promène. Allongé :
      respiration, puis on s'endort (yeux fermés, « Z » qui s'envolent).
   7. ENTRER / SORTIR des bâtiments : on avance vers la porte pendant le fondu,
      à l'arrivée on regarde autour de soi ; dehors on s'étire.
   8. ATTENTE : après quelques secondes sans bouger, petits gestes (regarder
      autour, s'étirer, taper du pied, se balancer, bâiller la nuit).
   9. GESTES refaits : saluer, dire non, sauter (préparation, envol, réception).
   ===================================================================== */
import * as THREE from 'three';
import { Toy } from './toy';
import { doorsOf } from '../world/portes';
import { toCell, cell as CELL, idx as cidx, inside, heightAt, SEA_Y, OX, OY, S as GS, NX, wG, mG } from '../world/map';

const W: any = window as any;
if (!W.__animPersos) {
  W.__animPersos = 'anim-persos 1';
  const boot = () => {
    const g = W.__game;
    if (!g || !g.player || !g.scene || !g.started || !g.ui) return setTimeout(boot, 450);
    try { install(g); } catch (e) { console.error('[anim-persos] installation impossible', e); }
  };
  setTimeout(boot, 450);
}

// ---------------------------------------------------------------------------
// petits outils mathématiques
// ---------------------------------------------------------------------------
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const sm = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };                 // smoothstep
const smr = (x: number) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };  // smootherstep
const seg = (t: number, a: number, b: number) => sm((t - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const outBack = (x: number) => { x = clamp(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));
const wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const noise = (t: number, s: number) => (Math.sin(t * 1.0 + s) * 0.5 + Math.sin(t * 2.31 + s * 1.7) * 0.3 + Math.sin(t * 0.47 + s * 3.1) * 0.2);
const env = (t: number, dur: number, i = 0.25, o = 0.35) => sm(t / i) * (1 - sm((t - (dur - o)) / o));

// canaux animés d'un personnage : [pièce, propriété, axe]
const CH: [string, string, string][] = [
  ['body', 'position', 'x'], ['body', 'position', 'y'], ['body', 'position', 'z'],
  ['body', 'rotation', 'x'], ['body', 'rotation', 'y'], ['body', 'rotation', 'z'],
  ['body', 'scale', 'x'], ['body', 'scale', 'y'], ['body', 'scale', 'z'],
  ['head', 'rotation', 'x'], ['head', 'rotation', 'y'], ['head', 'rotation', 'z'],
  ['armL', 'rotation', 'x'], ['armL', 'rotation', 'y'], ['armL', 'rotation', 'z'],
  ['armR', 'rotation', 'x'], ['armR', 'rotation', 'y'], ['armR', 'rotation', 'z'],
  ['legL', 'rotation', 'x'], ['legL', 'rotation', 'z'], ['legR', 'rotation', 'x'], ['legR', 'rotation', 'z'],
  ['toolSlot', 'rotation', 'x'], ['toolSlot', 'rotation', 'z'],
];
const NCH = CH.length;
const IDX: Record<string, number> = {}; CH.forEach((c, i) => (IDX[c[0] + '.' + c[1][0] + c[2]] = i));
const isPos = (i: number) => CH[i][1] === 'position' || CH[i][1] === 'scale';

function install(g: any) {
  const P = Toy.prototype as any;
  const GP = Object.getPrototypeOf(g);
  const UP = Object.getPrototypeOf(g.ui);
  const itemDef = (id: string) => (W.__dbg && W.__dbg.itemDef ? W.__dbg.itemDef(id) : { name: id });

  // -------------------------------------------------------------------------
  // particules (écume, gouttes, bulles, cœurs, « Z », étincelles)
  // -------------------------------------------------------------------------
  const GEO = {
    ball: new THREE.IcosahedronGeometry(1, 1),
    ring: new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2),
    heart: (() => { const s = new THREE.Shape(); s.moveTo(0, -0.9); s.bezierCurveTo(-1.2, 0, -1.0, 0.95, 0, 0.45); s.bezierCurveTo(1.0, 0.95, 1.2, 0, 0, -0.9); const ge = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 10 }); ge.center(); return ge; })(),
    zed: (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0.5); s.lineTo(0.5, 0.5); s.lineTo(0.5, 0.32); s.lineTo(-0.2, -0.32); s.lineTo(0.5, -0.32); s.lineTo(0.5, -0.5); s.lineTo(-0.5, -0.5); s.lineTo(-0.5, -0.32); s.lineTo(0.2, 0.32); s.lineTo(-0.5, 0.32); s.closePath(); const ge = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false }); ge.center(); return ge; })(),
    star: new THREE.OctahedronGeometry(1, 0),
  };
  const baseMat: Record<string, THREE.Material> = {};
  const matOf = (key: string) => {
    if (!baseMat[key]) {
      const o: any = { foam: { color: 0xffffff, roughness: 0.35, emissive: 0x7f8f99 }, drop: { color: 0xcdeeff, roughness: 0.1, metalness: 0.1, emissive: 0x2a5a7a }, bubble: { color: 0xeafcff, roughness: 0.05, emissive: 0x5a8aa0 },
        ripple: { color: 0xffffff, roughness: 0.4, emissive: 0x9fb4c0, side: THREE.DoubleSide }, heart: { color: 0xff6f91, roughness: 0.5, emissive: 0x6a1030 }, zed: { color: 0x6f86e8, roughness: 0.6, emissive: 0x24306a },
        star: { color: 0xfff0a0, roughness: 0.3, emissive: 0xc0a040 }, dust: { color: 0xe8dcc0, roughness: 1, emissive: 0x403828 },
        sand: { color: 0xf3dfaa, roughness: 1, emissive: 0x5a4a2a }, earth: { color: 0xb89068, roughness: 1, emissive: 0x3a2818 }, snow: { color: 0xffffff, roughness: 0.8, emissive: 0x8a96a8 },
        leaf: { color: 0x86c95e, roughness: 0.9, emissive: 0x1e3a12, side: THREE.DoubleSide }, grain: { color: 0xd9c08a, roughness: 1, emissive: 0x3a3020 } }[key];
      baseMat[key] = new THREE.MeshStandardMaterial({ ...o, transparent: true, depthWrite: false });
    }
    return baseMat[key];
  };
  const parts: any[] = [];
  const freeMat: Record<string, any[]> = {};   // matériaux réutilisés : les jeter forçait three.js à recompiler le shader à la particule suivante (petit gel)
  function spawn(o: any) {
    const pool = freeMat[o.mat] || (freeMat[o.mat] = []);
    const mt = pool.pop() || (matOf(o.mat) as any).clone(); mt.__k = o.mat;
    const m = new THREE.Mesh(o.geo || GEO.ball, mt); m.castShadow = false; m.receiveShadow = false;
    m.position.copy(o.pos); const s = o.size ?? 0.05; if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]);
    if (o.rot) m.rotation.copy(o.rot); m.renderOrder = 3; g.scene.add(m);
    parts.push({ m, v: o.vel ? o.vel.clone() : new THREE.Vector3(), t: 0, life: o.life ?? 1, grav: o.grav ?? 9.8, drag: o.drag ?? 0, s0: m.scale.clone(), grow: o.grow ?? 0, op: o.op ?? 0.9, floorY: o.floorY, wob: o.wob ?? 0, spin: o.spin ?? 0, face: o.face, ph: Math.random() * 6 });
    return m;
  }
  function stepParts(dt: number) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i], m = p.m; p.t += dt; const k = p.t / p.life;
      p.v.y -= p.grav * dt; if (p.drag) p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt));
      m.position.addScaledVector(p.v, dt);
      if (p.wob) { m.position.x += Math.sin(p.t * 9 + p.ph) * p.wob * dt; m.position.z += Math.cos(p.t * 7 + p.ph) * p.wob * dt; }
      if (p.spin) m.rotation.y += p.spin * dt;
      if (p.face) m.quaternion.copy(g.camera.quaternion);
      if (p.floorY != null && m.position.y < p.floorY && p.v.y < 0) { p.t = Math.max(p.t, p.life * 0.92); m.position.y = p.floorY; p.v.set(0, 0, 0); }
      const f = p.grow ? 1 + p.grow * smr(k) : k > 0.75 ? Math.max(0.001, 1 - (k - 0.75) / 0.25) : sm(k / 0.08) * 0.6 + 0.4;
      m.scale.copy(p.s0).multiplyScalar(f);
      m.material.opacity = p.op * (p.grow ? 1 - smr(k) : 1 - sm((k - 0.7) / 0.3));
      if (p.t >= p.life) { g.scene.remove(m); const k2 = m.material.__k; if (k2 && freeMat[k2].length < 80) freeMat[k2].push(m.material); else m.material.dispose(); parts.splice(i, 1); }
    }
  }
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  function splash(at: THREE.Vector3, power = 1) {
    const y = at.y + 0.02;
    spawn({ geo: GEO.ring, mat: 'ripple', pos: new THREE.Vector3(at.x, y, at.z), size: 0.22, grow: 3.4 * power, life: 0.9, grav: 0, op: 0.6 });
    spawn({ geo: GEO.ring, mat: 'ripple', pos: new THREE.Vector3(at.x, y, at.z), size: 0.12, grow: 5 * power, life: 1.3, grav: 0, op: 0.35 });
    const n = Math.round(16 * power);
    for (let k = 0; k < n; k++) { const a = (k / n) * 6.283 + rnd(-0.2, 0.2), s = rnd(0.7, 1.6) * power; spawn({ mat: k % 3 ? 'drop' : 'foam', pos: new THREE.Vector3(at.x + Math.cos(a) * 0.15, y, at.z + Math.sin(a) * 0.15), vel: new THREE.Vector3(Math.cos(a) * s, rnd(2.2, 3.8) * power, Math.sin(a) * s), size: rnd(0.025, 0.05), life: rnd(0.55, 0.85), floorY: y - 0.02 }); }
    for (let k = 0; k < 7; k++) spawn({ mat: 'foam', pos: new THREE.Vector3(at.x + rnd(-0.25, 0.25), y, at.z + rnd(-0.25, 0.25)), size: [rnd(0.05, 0.08), 0.015, rnd(0.05, 0.08)], life: rnd(0.6, 1.0), grav: 0, grow: 1.3, op: 0.6 });
  }
  function ripple(at: THREE.Vector3, size = 0.3, life = 1.4, op = 0.4) { spawn({ geo: GEO.ring, mat: 'ripple', pos: new THREE.Vector3(at.x, at.y + 0.015, at.z), size, grow: 3.5, life, grav: 0, op }); }
  function bubbles(at: THREE.Vector3, n: number, topY: number) { for (let k = 0; k < n; k++) spawn({ mat: 'bubble', pos: at.clone().add(new THREE.Vector3(rnd(-0.12, 0.12), rnd(-0.1, 0.1), rnd(-0.12, 0.12))), vel: new THREE.Vector3(0, rnd(0.8, 1.6), 0), grav: -1.5, size: rnd(0.02, 0.045), life: rnd(0.5, 0.9), wob: 1.2, floorY: undefined, op: 0.8 }); void topY; }
  function sparkles(at: THREE.Vector3, n = 14) { for (let k = 0; k < n; k++) { const a = rnd(0, 6.283), s = rnd(0.6, 1.4); spawn({ geo: GEO.star, mat: k % 2 ? 'star' : 'bubble', pos: at.clone().add(new THREE.Vector3(0, rnd(0.2, 0.9), 0)), vel: new THREE.Vector3(Math.cos(a) * s, rnd(0.6, 1.8), Math.sin(a) * s), grav: 1.2, drag: 2.5, size: rnd(0.025, 0.05), life: rnd(0.6, 1.0), spin: 6 }); } }
  function heart(at: THREE.Vector3) { spawn({ geo: GEO.heart, mat: 'heart', pos: at.clone().add(new THREE.Vector3(rnd(-0.15, 0.15), 0, rnd(-0.1, 0.1))), vel: new THREE.Vector3(rnd(-0.1, 0.1), 0.55, 0), grav: 0, size: 0.07, life: 1.4, wob: 0.6, face: true, op: 0.95 }); }
  function zed(at: THREE.Vector3, k: number) { spawn({ geo: GEO.zed, mat: 'zed', pos: at.clone(), vel: new THREE.Vector3(0.12 + 0.05 * k, 0.32, 0), grav: 0, size: 0.09 + 0.03 * k, life: 2.2, wob: 0.35, face: true, op: 0.9 }); }

  // -------------------------------------------------------------------------
  // SOLS : chaque pas s'adapte au sol (herbe, sable sec ou mouillé, neige, terre,
  // pierre, gravier, bois, eau peu profonde) : traces de pattes, poussière,
  // éclaboussures et bruit de pas.
  // -------------------------------------------------------------------------
  const PATH_SOL: Record<string, string> = { terre: 'terre', sable: 'sable', herbe_sombre: 'herbe', gravier: 'gravier', dalles: 'bois' };
  function surfaceAt(x: number, z: number, y: number): string {
    if (x > 1500 && z > 1500) return 'bois';   // intérieurs (parquet)
    const c = toCell(x, z); if (!inside(c.i, c.j)) return 'eau';
    const k = cidx(c.i, c.j), isl = g.island;
    if (isl.occ && isl.occ[k] === 2) return 'bois';   // pont
    const pth = isl.things && isl.things.get('path:' + c.i + ',' + c.j);
    if (pth && pth.data && pth.data.kind) return PATH_SOL[pth.data.kind] || 'pierre';
    if (y < SEA_Y + 0.03) return 'eau';
    const gi = Math.round((x - OX) * GS), gj = Math.round((-z - OY) * GS), gk = gj * NX + gi;
    if (mG[gk] > 0.3 && wG[gk] > y - 0.02) return 'eau';   // bord de rivière / mare
    const cl = CELL[k];
    if (cl === 'sand' || cl === 'sea') return heightAt(x, z) < 0.07 ? 'sable_mouille' : 'sable';
    if (cl === 'cliff') return 'pierre';
    return isl.season === 'hiver' ? 'neige' : 'herbe';
  }
  // traces de pattes : un coussinet + 3 doigts, réserve de 70 traces qui s'effacent doucement
  const PRINT_TEX = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d')!;
    const grd = (cx: number, cy: number, rx: number, ry: number) => { x.save(); x.translate(cx, cy); x.scale(rx, ry); const gr = x.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 1, 0, 6.3); x.fill(); x.restore(); };
    grd(32, 40, 15, 13); grd(17, 19, 6.5, 8); grd(32, 13, 6.5, 8); grd(47, 19, 6.5, 8);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const PRINT_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const PRINT_COL: Record<string, [number, number]> = { sable: [0x8a6a3a, 0.78], sable_mouille: [0x6a5236, 0.8], neige: [0x7a8cb0, 0.78], terre: [0x5a3e26, 0.5] };
  const prints: any[] = [];
  function footprint(x: number, z: number, ry: number, kind: string, sc: number) {
    const pc = PRINT_COL[kind]; if (!pc) return;
    let P = prints.length < 70 ? null : prints.reduce((a, b) => (a.t > b.t ? a : b));
    if (!P) { const m = new THREE.Mesh(PRINT_GEO, new THREE.MeshBasicMaterial({ map: PRINT_TEX, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 2; P = { m, t: 0, life: 9, op: 0 }; prints.push(P); }
    const m = P.m; m.material.color.setHex(pc[0]); P.op = pc[1]; P.t = 0; P.life = kind === 'sable_mouille' ? 6 : 10;
    m.position.set(x, heightAt(x, z) + 0.012, z); m.rotation.set(0, ry, 0); m.scale.set(0.15 * sc, 1, 0.18 * sc); // 23/12 : plus grandes et plus marquées, lisibles à la caméra du jeu
    if (!m.parent) g.scene.add(m);
  }
  function stepPrints(dt: number) {
    for (const P of prints) { if (!P.m.parent) continue; P.t += dt; const k = P.t / P.life;
      P.m.material.opacity = P.op * Math.min(1, P.t / 0.12) * (1 - sm((k - 0.6) / 0.4));
      if (P.t >= P.life) g.scene.remove(P.m); }
  }
  // bruits de pas, synthétisés (doux, jamais deux fois pareils)
  let NB: AudioBuffer | null = null;
  function stepSound(kind: string, v: number) {
    const sf = g.sfx; if (!sf || !sf.on) return; const c = sf.ensure ? sf.ensure() : sf.ctx; if (!c || !sf.master) return;
    if (!NB) { NB = c.createBuffer(1, Math.floor(c.sampleRate * 0.5), c.sampleRate); const a = NB.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const t = c.currentTime + 0.005;
    const burst = (type: BiquadFilterType, f: number, q: number, dur: number, vol: number, att = 0.006, dl = 0) => {
      const s = c.createBufferSource(); s.buffer = NB; s.playbackRate.value = rnd(0.85, 1.15); const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f * rnd(0.9, 1.1); fl.Q.value = q;
      const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t + dl); gn.gain.linearRampToValueAtTime(vol * v, t + dl + att); gn.gain.exponentialRampToValueAtTime(0.0001, t + dl + dur);
      s.connect(fl).connect(gn).connect(sf.master); s.start(t + dl, rnd(0, 0.4), dur + 0.03); };
    const knock = (f: number, dur: number, vol: number) => { const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * rnd(0.92, 1.08), t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + dur);
      const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(vol * v, t + 0.004); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(gn).connect(sf.master); o.start(t); o.stop(t + dur + 0.02); };
    switch (kind) {
      case 'herbe': burst('bandpass', 2600, 0.8, 0.09, 0.22, 0.012); break;
      case 'sable': burst('lowpass', 1500, 0.7, 0.12, 0.26, 0.02); break;
      case 'sable_mouille': burst('lowpass', 800, 1, 0.1, 0.3, 0.01); knock(140, 0.05, 0.08); break;
      case 'neige': burst('bandpass', 3000, 1.4, 0.06, 0.24); burst('bandpass', 2200, 1.2, 0.08, 0.2, 0.006, 0.035); break;
      case 'terre': burst('lowpass', 950, 0.8, 0.08, 0.3); break;
      case 'gravier': burst('bandpass', 4200, 0.7, 0.1, 0.22); burst('bandpass', 2600, 0.9, 0.06, 0.12, 0.004, 0.03); break;
      case 'pierre': burst('highpass', 2600, 0.7, 0.035, 0.16, 0.002); knock(230, 0.06, 0.16); break;
      case 'bois': knock(150, 0.09, 0.34); burst('bandpass', 900, 1.2, 0.045, 0.12, 0.002); break;
      case 'eau': burst('bandpass', 1400, 0.9, 0.2, 0.3, 0.015); knock(620, 0.07, 0.06); break;
    }
  }
  /** un pied se pose : effets selon le sol */
  function footfall(T: any, S: any, side: number, k: number, run: number) {
    const R = T.root; if (!R.parent || !R.visible) return;
    const ry = R.rotation.y, sc = R.scale.x || 1, fx = Math.sin(ry), fz = Math.cos(ry), rx = Math.cos(ry), rz = -Math.sin(ry);
    const x = R.position.x + rx * 0.1 * side * sc + fx * 0.08 * sc, z = R.position.z + rz * 0.1 * side * sc + fz * 0.08 * sc;
    const kind = surfaceAt(x, z, R.position.y); S.sol = kind;
    const near = S.role === 'player' || (g.player && R.position.distanceTo(g.player.root.position) < 14);
    if (!near) return;
    // son du pas : si le module du son a branché window.__sonPas, c'est lui qui joue ; sinon petit son de secours
    const vol = S.role === 'player' ? (0.55 + 0.45 * run) * (k < 0.4 ? 0.6 : 1) : S.role === 'remote' || R.position.distanceTo(g.player.root.position) < 5 ? 0.25 : 0;
    const ev = { toy: T, role: S.role, sol: kind, pied: side > 0 ? 'droit' : 'gauche', course: run > 0.5, vitesse: k + run * 0.4, x, z, volume: vol };
    try { window.dispatchEvent(new CustomEvent('pas', { detail: ev })); } catch { /* */ }
    if (typeof W.__sonPas === 'function') { try { W.__sonPas(ev); } catch (e) { console.error('[anim-persos] __sonPas', e); } }
    else if (vol > 0) stepSound(kind, vol);
    footprint(x, z, ry, kind, sc);
    const y = R.position.y + 0.03, puff = (mat: string, n: number, op: number, up = 0.35, sz = 0.07) => { for (let q = 0; q < n; q++) spawn({ mat, pos: new THREE.Vector3(x + rnd(-0.04, 0.04), y, z + rnd(-0.04, 0.04)), vel: new THREE.Vector3(-fx * rnd(0.15, 0.5) * (0.4 + run) + rnd(-0.15, 0.15), rnd(0.12, up), -fz * rnd(0.15, 0.5) * (0.4 + run) + rnd(-0.15, 0.15)), grav: 0.12, drag: 2.6, size: [sz * rnd(0.8, 1.2), sz * 0.7, sz * rnd(0.8, 1.2)], grow: 2.2, life: rnd(0.45, 0.75), op }); };
    const kick = (mat: string, n: number, sz = 0.014) => { for (let q = 0; q < n; q++) spawn({ mat, pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(-fx * rnd(0.4, 1.0) + rnd(-0.3, 0.3), rnd(0.6, 1.3), -fz * rnd(0.4, 1.0) + rnd(-0.3, 0.3)), grav: 7, size: sz * rnd(0.7, 1.3), life: rnd(0.35, 0.55), floorY: R.position.y }); };
    switch (kind) {
      case 'sable': puff('sand', run > 0.5 ? 3 : 1, 0.32 + 0.1 * run); if (run > 0.5) kick('grain', 3); break;
      case 'sable_mouille': if (run > 0.5) kick('grain', 2, 0.012); break;
      case 'neige': puff('snow', run > 0.5 ? 3 : 2, 0.5, 0.4, 0.075); if (run > 0.5) kick('snow', 3, 0.018); break;
      case 'terre': puff('earth', run > 0.5 ? 3 : 1, 0.3 + 0.1 * run); break;
      case 'gravier': if (run > 0.5) puff('dust', 2, 0.25); break;
      case 'herbe': if (run > 0.5 && Math.random() < 0.6) for (let q = 0; q < 2; q++) spawn({ mat: 'leaf', geo: GEO.star, pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(-fx * rnd(0.3, 0.7) + rnd(-0.2, 0.2), rnd(0.7, 1.2), -fz * rnd(0.3, 0.7) + rnd(-0.2, 0.2)), grav: 5, drag: 1.2, size: [0.012, 0.035, 0.008], spin: rnd(-9, 9), life: 0.5, floorY: R.position.y }); break;
      case 'eau': { const wy = Math.max(SEA_Y, R.position.y) + 0.01; ripple(new THREE.Vector3(x, wy, z), 0.12 + 0.05 * run, 1.0, 0.45);
        for (let q = 0; q < 3 + 4 * run; q++) spawn({ mat: 'drop', pos: new THREE.Vector3(x, wy + 0.02, z), vel: new THREE.Vector3(rnd(-0.5, 0.5) - fx * 0.3, rnd(0.9, 1.7 + run), rnd(-0.5, 0.5) - fz * 0.3), size: rnd(0.014, 0.026), life: 0.5, floorY: wy }); break; }
    }
  }

  // -------------------------------------------------------------------------
  // état par personnage
  // -------------------------------------------------------------------------
  const toys = new Set<any>();
  function st(T: any) {
    let S = T.__ap; if (S) return S;
    S = T.__ap = { time: Math.random() * 10, seed: Math.random() * 100, spd: T.anim.speed || 0, last: new Float32Array(NCH), out: new Float32Array(NCH), tgt: new Float32Array(NCH), off: new Float32Array(NCH), offT: new Float32Array(NCH).fill(9), offD: new Float32Array(NCH).fill(0.3), init: false, key: '',
      stroke: 0, still: 0, fid: null, fidNext: 4 + Math.random() * 4, speak: null, dive: null, suit: null, shake: null, enter: null, arrive: null, lieT: 0, zT: 0, wakeT: 0, ripT: 0, nod: null,
      root: { applied: false, cp: new THREE.Vector3(), cry: 0, crx: 0, ap: new THREE.Vector3(), ary: 0, arx: 0, prevRY: null, prevRX: null, outRY: 0, outRX: 0, ry: null, rx: null, rp: null } };
    return S;
  }
  const get = (T: any, i: number) => T[CH[i][0]][CH[i][1]][CH[i][2]];
  const set = (T: any, i: number, v: number) => { T[CH[i][0]][CH[i][1]][CH[i][2]] = v; };
  const C = (n: string) => IDX[n];
  // raccourcis pour écrire une pose : mélange vers la valeur v avec le poids k
  const put = (T: any, n: string, v: number, k = 1) => { const i = IDX[n]; set(T, i, mix(get(T, i), v, k)); };
  const add = (T: any, n: string, v: number) => { const i = IDX[n]; set(T, i, get(T, i) + v); };

  // -------------------------------------------------------------------------
  // 1. ENVELOPPE DE Toy.update
  // -------------------------------------------------------------------------
  const origUpdate = P.update;
  P.update = function (dt: number) {
    const T = this, S = st(T), A = T.anim; toys.add(T);
    // on retire ce qu'on a ajouté à l'image précédente (seulement si personne n'a réécrit la valeur entre-temps)
    if (S.init) for (let i = 0; i < NCH; i++) { const v = get(T, i); if (Math.abs(v - S.out[i]) < 1e-6) set(T, i, v - S.last[i]); }
    if (!(dt > 0.0005)) {   // appel « technique » (prévision du bout de l'outil) : animation d'origine seule
      origUpdate.call(T, dt); for (let i = 0; i < NCH; i++) { S.last[i] = 0; S.out[i] = get(T, i); } S.init = true; return;
    }
    // vitesse lissée pour le cycle de marche (départ / arrêt en douceur)
    const raw = A.speed || 0; S.spd += (raw - S.spd) * (1 - Math.exp(-dt * (raw > S.spd ? 10 : 7))); if (Math.abs(raw - S.spd) < 0.004) S.spd = raw;
    A.speed = S.spd;
    try { origUpdate.call(T, dt); } finally { A.speed = raw; }
    const clean = S.tgt; for (let i = 0; i < NCH; i++) clean[i] = get(T, i);
    S.time += dt;
    let mode = '';
    try { mode = layer(T, S, dt); } catch (e) { console.error('[anim-persos]', e); }
    // inertialisation : rattrapage en douceur des changements brusques
    const key = (A.action || '') + '|' + (A.sit ? 1 : 0) + '|' + (A.swim ? 1 : 0) + '|' + mode;
    const changed = S.init && key !== S.key; const T0 = changed ? blendTime(S.key, key) : 0;
    const quiet = !A.action && !S.dive && !S.suit && !S.shake && !S.enter;
    for (let i = 0; i < NCH; i++) {
      const tg = get(T, i);
      if (S.init) {
        const cur = S.out[i]; const pop = isPos(i) ? 0.06 : Math.max(0.32, 11 * dt);
        if (changed) { S.off[i] = cur - tg; S.offT[i] = 0; S.offD[i] = T0; }
        else if (quiet && Math.abs(tg - S.prevTg[i]) > pop + Math.abs(S.prevTg[i] - S.prevTg2[i]) * 1.5) { S.off[i] = cur - tg; S.offT[i] = 0; S.offD[i] = 0.16; }
      }
      let o = 0; if (S.offT[i] < S.offD[i]) { S.offT[i] += dt; o = S.off[i] * (1 - smr(S.offT[i] / S.offD[i])); }
      const v = tg + o; set(T, i, v);
      if (!S.prevTg) { S.prevTg = new Float32Array(NCH); S.prevTg2 = new Float32Array(NCH); }
      S.prevTg2[i] = S.prevTg[i]; S.prevTg[i] = tg; S.out[i] = v; S.last[i] = v - clean[i];
    }
    if (!S.prevTg) { S.prevTg = new Float32Array(NCH); S.prevTg2 = new Float32Array(NCH); }
    S.key = key; S.init = true;
  };
  function blendTime(a: string, b: string) {
    const sa = a.split('|'), sb = b.split('|');
    if (sa[1] !== sb[1]) return 0.42;            // s'asseoir / se lever
    if (sa[2] !== sb[2]) return 0.45;            // entrer / sortir de l'eau
    if (sa[3] !== sb[3]) return sb[3] === 'lie' || sa[3] === 'lie' ? 0.5 : 0.32;
    return 0.24;                                  // début / fin d'un geste
  }

  // -------------------------------------------------------------------------
  // couches d'animation
  // -------------------------------------------------------------------------
  function role(T: any) { if (T === g.player) return 'player'; const n = (g.npcs || []).find((x: any) => x.toy === T); if (n) return n.staff ? 'staff' : 'npc'; if (T === g.intNpc || T === g.intNpc2) return 'staff'; for (const [, r] of g.remotes || []) if (r.toy === T) return 'remote'; return 'other'; }
  function layer(T: any, S: any, dt: number): string {
    const A = T.anim, t = S.time; let mode = '';
    if (!S.role || (S.roleT = (S.roleT || 0) - dt) < 0) { S.role = role(T); S.roleT = 2; }
    const isP = S.role === 'player';
    // palmes visibles seulement dans l'eau
    if (T.__fins) for (const f of T.__fins) f.visible = !!(A.swim || S.dive);
    // déclenchement de la plongée (aussi pour l'autre joueur, via l'action « dive »)
    if (A.action === 'dive' && !S.dive) S.dive = { t: 0, fx: 0 };
    if (S.dive) { mode = 'dive'; divePose(T, S, dt); return mode; }
    if (A.swim) { mode = 'swim'; swimPose(T, S, dt); }
    const lying = T.root.rotation.x < -1.0 || T.__lie;
    if (A.sit && !A.action) { mode = 'sit'; sitPose(T, S, t); }
    else if (lying && !A.swim) { mode = 'lie'; liePose(T, S, t, dt); }
    else if (S.lieT) { S.lieT = 0; if (S.slept) { S.slept = false; T.setMood('smile'); } }
    if (mode !== 'lie' && T.__blanket) T.__blanket.visible = false;
    if (A.action === 'wave') wavePose(T, A.actionT);
    else if (A.action === 'no') noPose(T, A.actionT);
    else if (A.action === 'jump') jumpPose(T, A.actionT);
    // démarche (marche / course) : rebond, dandinement, élan, virages penchés, poussière
    if (!A.swim && !A.sit && !lying && !S.dive && (!A.action || A.action === 'fish')) locomotion(T, S, dt);
    if (A.push && !A.action && !A.sit && !A.swim) { put(T, 'armL.rx', -1.45); put(T, 'armR.rx', -1.45); put(T, 'armL.rz', -0.3); put(T, 'armR.rz', 0.3); add(T, 'body.rx', 0.1); }   // deux mains sur les poignées de la brouette
    // robe : la jupe suit le corps avec un peu de retard (balancement, s'envole un peu en courant)
    skirtSway(T, S, dt);
    elbows(T, S, dt);
    // regard : la tête suit les personnages proches
    lookAround(T, S, dt, !A.action && !S.speak && !S.dive && !lying);
    // parler (habitants, personnel, joueur) ou écouter
    if (S.speak) { S.speak.t += dt; if (S.speak.t > S.speak.dur + 0.45) S.speak = null; }
    const talking = g.ui && g.ui.dialogOpen;
    if (S.speak && !A.action && !A.swim && !A.sit && !lying) { speakPose(T, S, S.speak); mode = mode || 'talk'; }
    // écouter : pose fondue (avant : on/off d'un coup, et un clignement à chaque choix de réponse)
    const lst = !(S.speak && !A.action && !A.swim && !A.sit && !lying) && isP && talking && g.ui.talkingTo && g.ui.talkingTo !== T && !A.action && !A.swim && !A.sit ? 1 : 0;
    S.lw = (S.lw || 0) + (lst - (S.lw || 0)) * (1 - Math.exp(-dt * (lst ? 7 : 4))); if (S.lw < 0.003) S.lw = 0;
    if (S.lw > 0 && !A.action && !A.swim && !A.sit) listenPose(T, S, t, S.lw);
    if (S.nod) { S.nod.t += dt; const e = bump(S.nod.t, 0, 0.55); add(T, 'head.rx', 0.22 * e * Math.sin(S.nod.t * 11.4)); if (S.nod.t > 0.6) S.nod = null; }
    if (S.eat) { S.eat.t += dt; if (!A.swim && !S.dive) { eatPose(T, S, S.eat, dt); mode = mode || 'eat'; } if (S.eat.t > EAT_T) { if (S.eat.m) S.eat.m.removeFromParent(); S.eat = null; } }
    // tenue de plongée enfilée / retirée
    if (S.suit) { S.suit.t += dt; suitPose(T, S.suit); if (S.suit.t > 1.25) S.suit = null; }
    // s'ébrouer en sortant de l'eau
    if (S.shake) { S.shake.t += dt; shakePose(T, S, S.shake, dt); if (S.shake.t > 0.9) S.shake = null; }
    // entrer / sortir d'un bâtiment, arrivée
    if (S.enter) { S.enter.t += dt; enterPose(T, S.enter); if (S.enter.t > 0.75) S.enter = null; }
    if (S.arrive) { S.arrive.t += dt; arrivePose(T, S.arrive); if (S.arrive.t > 1.6) S.arrive = null; }
    // petits gestes d'attente
    const idle = S.spd < 0.02 && !A.action && !A.sit && !A.swim && !lying && !S.speak && !S.suit && !S.enter && !S.arrive && !(isP && talking) && S.role !== 'remote';
    if (idle) { S.still += dt; } else { S.still = 0; if (S.fid) S.fid.cut = true; }
    if (S.fid) { S.fid.t += dt; const k = S.fid.cut ? (S.fid.kt = (S.fid.kt || 0) + dt, 1 - sm(S.fid.kt / 0.3)) : 1; fidgetPose(T, S.fid, k); if (S.fid.t > S.fid.dur || k <= 0) S.fid = null; }
    else if (idle && S.still > (S.role === 'staff' ? 2 : 4.5)) { S.fidNext -= dt; if (S.fidNext <= 0) { S.fidNext = 4 + Math.random() * 5; S.fid = pickFidget(S); } }
    return mode;
  }

  // ---------- démarche ----------
  function locomotion(T: any, S: any, dt: number) {
    const R = T.root, k = clamp(S.spd), run = clamp((S.spd - 1.0) / 0.4), w = T.walkPhase || 0;
    // vitesse de rotation (virages) et accélération, lissées
    const ry = R.rotation.y; const om = S.pry == null ? 0 : wrapA(ry - S.pry) / Math.max(dt, 1e-3); S.pry = ry;
    S.om = (S.om || 0) + (clamp(om, -8, 8) - (S.om || 0)) * (1 - Math.exp(-dt * 10));
    const acc = S.psp == null ? 0 : (S.spd - S.psp) / Math.max(dt, 1e-3); S.psp = S.spd;
    S.acc = (S.acc || 0) + (clamp(acc, -10, 10) - (S.acc || 0)) * (1 - Math.exp(-dt * 8));
    if (k < 0.02 && Math.abs(S.acc) < 0.05 && Math.abs(S.om) < 0.05) return;
    const sw = Math.sin(w), bob = Math.abs(sw), pass = Math.abs(Math.cos(w)), land = bob;   // land = 1 quand le pied se pose (jambes écartées)
    // rebond : le jeu de base monte le corps jambes écartées (effet « flottant »). On inverse : on descend
    // au contact, on remonte quand la jambe passe sous le corps, comme une vraie démarche de dessin animé.
    const kb = Math.min(1, S.spd || 0);   // la vitesse lissée, celle qu'a vue l'animation de base
    // passage marche → course : le jeu de base penche le corps d'un coup (×1,6 au-delà de 1,1) ; on en fait un fondu
    const sp0 = Math.min(1.5, S.spd || 0); add(T, 'body.rx', 0.06 * kb * (sm((sp0 - 0.95) / 0.3) - (sp0 > 1.1 ? 1 : 0)));
    add(T, 'body.py', 0.045 * kb * (pass - bob) + (0.022 * k + 0.045 * run) * pass);
    set(T, C('body.sy'), get(T, C('body.sy')) + 0.04 * kb * (1 - bob)); set(T, C('body.sx'), get(T, C('body.sx')) - 0.03 * kb * (1 - bob)); set(T, C('body.sz'), get(T, C('body.sz')) - 0.03 * kb * (1 - bob));   // on annule l'écrasement « au passage » du jeu de base
    const sq = (0.03 * k + 0.035 * run) * Math.pow(land, 6);
    set(T, C('body.sy'), get(T, C('body.sy')) - sq); set(T, C('body.sx'), get(T, C('body.sx')) + sq * 0.6); set(T, C('body.sz'), get(T, C('body.sz')) + sq * 0.6);
    // dandinement à la marche (moins en courant), penché en avant en courant, élan au départ / à l'arrêt
    const wad = sw * 0.055 * k * (1 - run * 0.6);
    add(T, 'body.rz', wad); add(T, 'body.rx', 0.05 * k + 0.12 * run + clamp(Math.abs(S.acc) * 0.035, 0, 0.12));
    // virages : on se penche dans le virage et on regarde où l'on va
    const bank = clamp(-S.om * 0.05 * (0.4 + k), -0.22, 0.22);
    add(T, 'body.rz', bank); add(T, 'head.ry', clamp(S.om * 0.07, -0.35, 0.35));
    // la tête compense (le regard reste stable)
    add(T, 'head.rx', -(0.05 * k + 0.12 * run) * 0.6 - (0.022 * k + 0.045 * run) * Math.cos(w * 2) * 0.4); add(T, 'head.rz', -wad * 0.7 - bank * 0.4);
    // bras : plus d'ampleur, écartés du corps ; jambes plus hautes en courant
    const hold = T.tool && T.tool !== 'none';
    add(T, 'armL.rx', -sw * 0.25 * run); if (!hold) add(T, 'armR.rx', sw * 0.25 * run);
    add(T, 'armL.rz', -(0.08 * k + 0.22 * run)); if (!hold) add(T, 'armR.rz', 0.08 * k + 0.22 * run);
    add(T, 'legL.rx', sw * 0.22 * run); add(T, 'legR.rx', -sw * 0.22 * run);
    // pas : chaque pied qui se pose déclenche les effets du sol (sons, traces, poussière, éclaboussures)
    const ph = Math.floor((w - Math.PI / 2) / Math.PI);
    if (S.step == null) S.step = ph;
    if (ph !== S.step) { const side = ((ph % 2) + 2) % 2 === 0 ? 1 : -1; S.step = ph; if (k > 0.12 && R.parent) { try { footfall(T, S, side, k, run); } catch (e) { /* jamais bloquant */ } } }
    // sol mou ou eau : on lève plus les genoux, pas plus lourds
    const soft = S.sol === 'eau' ? 1 : S.sol === 'neige' ? 0.6 : S.sol === 'sable' ? 0.35 : 0;
    S.soft = (S.soft || 0) + (soft - (S.soft || 0)) * (1 - Math.exp(-dt * 4));
    if (S.soft > 0.01 && k > 0.05) { const lf = S.soft * k; add(T, 'legL.rx', -Math.max(0, -sw) * 0.35 * lf); add(T, 'legR.rx', -Math.max(0, sw) * 0.35 * lf); add(T, 'body.py', 0.012 * lf * Math.abs(Math.cos(w))); add(T, 'armL.rz', -0.12 * lf); add(T, 'armR.rz', 0.12 * lf); }
  }
  // ---------- manger ----------
  function startEat(T: any, id: string) {
    const S = st(T); if (S.eat && S.eat.m) S.eat.m.removeFromParent();
    let m = null, col = 0xd9a060;
    try { m = W.__dbg.itemMesh(id, W.__dbg.itemDef(id)); const bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new THREE.Vector3()); const k = 0.2 / Math.max(sz.x, sz.y, sz.z, 0.01);   // 23/12 : 0,2 (au lieu de 0,15) pour se lire à la caméra du jeu m.scale.multiplyScalar(k);
      const c = bb.getCenter(new THREE.Vector3()).multiplyScalar(k); const w = new THREE.Group(); m.position.sub(c); w.add(m); m.traverse((o: any) => { if (o.isMesh && o.material && o.material.color && col === 0xd9a060) col = o.material.color.getHex(); o.castShadow = false; }); m = w;
    } catch { m = null; }
    if (m) { m.position.set(0, T.HY - 0.15, 0.4); m.rotation.x = 0.85; m.scale.setScalar(0.001); T.body.add(m); }   // penché vers la caméra : une assiette plate se voit de face
    S.eat = { t: 0, m, col, bites: 0 };
  }
  const EAT_T = 2.5, BITES = [0.62, 1.08, 1.54];
  function eatPose(T: any, S: any, e: any, dt: number) {
    const t = e.t, up = sm(t / 0.28) * (1 - sm((t - 1.75) / 0.25)), pat = bump(t, 1.9, EAT_T);
    put(T, 'armL.rx', -1.7, up); put(T, 'armR.rx', -1.7, up); put(T, 'armL.rz', 0.38, up); put(T, 'armR.rz', -0.38, up);
    put(T, 'armL.rx', -0.55, pat); put(T, 'armR.rx', -0.55, pat); put(T, 'armL.rz', 0.5, pat); put(T, 'armR.rz', -0.5, pat);   // petite tape sur le ventre
    add(T, 'body.py', Math.abs(Math.sin((t - 1.9) * 12)) * 0.02 * pat);
    let bite = 0; for (const b of BITES) bite += bump(t, b - 0.08, b + 0.2);
    add(T, 'head.rx', 0.14 * bite - 0.06 * up); add(T, 'body.rx', 0.05 * bite);
    add(T, 'head.rz', 0.05 * Math.sin(t * 17) * clamp(bite * 2));   // on mâche
    while (e.bites < BITES.length && t >= BITES[e.bites]) { e.bites++;
      try { T.talk && T.talk(0.16); } catch { /* */ }
      if (S.role === 'player' && g.sfx && g.sfx.tone) { try { g.sfx.tone(520 + e.bites * 60, 0.05, 'triangle', 0.08, -120); g.sfx.noise && g.sfx.noise(0.06, 2200, 0.05); } catch { /* */ } }
      if (e.m) { const hp = e.m.getWorldPosition(new THREE.Vector3()); const fx = Math.sin(T.root.rotation.y), fz = Math.cos(T.root.rotation.y);
        const mat = 'crumb' + e.col; if (!baseMat[mat]) baseMat[mat] = new THREE.MeshStandardMaterial({ color: e.col, roughness: 0.8, transparent: true, depthWrite: false });
        for (let q = 0; q < 5; q++) spawn({ mat, pos: hp.clone(), vel: new THREE.Vector3(fx * rnd(0.2, 0.6) + rnd(-0.4, 0.4), rnd(0.3, 0.9), fz * rnd(0.2, 0.6) + rnd(-0.4, 0.4)), grav: 6, size: rnd(0.012, 0.022), life: 0.6, floorY: T.root.position.y + 0.01 }); }
      if (e.bites === BITES.length) { try { T.setMood && T.setMood('happy', 1.4); } catch { /* */ } heart(T.root.position.clone().add(new THREE.Vector3(0, 1.15, 0))); }
    }
    if (e.m) { const left = 1 - e.bites / BITES.length; const s0 = sm(t / 0.25) * (left > 0 ? 0.35 + 0.65 * left : 0); e.m.scale.setScalar(Math.max(0.001, s0)); e.m.rotation.y = Math.sin(t * 2) * 0.3; }
  }
  // ---------- coudes ----------
  // Les bras étaient d'un seul bloc. On transforme chaque bras en maillage « à os » (deux os : épaule et coude),
  // sans toucher aux modèles : le poids de chaque sommet dépend de sa hauteur dans le bras (fondu sur 5 cm au coude).
  // La main (et l'outil) suit l'avant-bras. Coude à 0 = exactement l'ancien bras.
  const ELB_V = new THREE.Vector3(), ELB_M = new THREE.Matrix4();
  function rigArm(T: any, arm: any) {
    if (!arm.__elb) {
      arm.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(arm.matrixWorld).invert();
      const bb = new THREE.Box3(); arm.traverse((o: any) => { if (o.isMesh && !isUnder(o, T.hand)) { const b2 = new THREE.Box3().setFromObject(o).applyMatrix4(inv); bb.union(b2); } });
      if (bb.isEmpty() || bb.min.y > -0.08) return null;
      const yE = bb.min.y * 0.5; const b0 = new THREE.Bone(), b1 = new THREE.Bone(); b1.position.set(0, yE, 0); b0.add(b1); arm.add(b0);
      arm.__elb = { b0, b1, yE, sk: new THREE.Skeleton([b0, b1]), cur: 0 };
      if (arm === T.armR && T.hand && T.hand.parent === arm) { arm.remove(T.hand); T.hand.position.y -= yE; b1.add(T.hand); }
    }
    const E = arm.__elb; arm.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(arm.matrixWorld).invert();
    const todo: any[] = []; arm.traverse((o: any) => { if (o.isMesh && !o.isSkinnedMesh && !o.__elbDone && !isUnder(o, T.hand) && !isUnder(o, E.b0)) todo.push(o); });
    for (const m of todo) {
      m.__elbDone = true; const bb = new THREE.Box3().setFromObject(m).applyMatrix4(inv); if (bb.min.y > E.yE + 0.02) continue;   // manche courte : reste sur l'épaule
      const geo = m.geometry.clone(), P = geo.attributes.position, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      ELB_M.multiplyMatrices(inv, m.matrixWorld);
      for (let i = 0; i < n; i++) { ELB_V.fromBufferAttribute(P, i).applyMatrix4(ELB_M); const w = sm((E.yE + 0.025 - ELB_V.y) / 0.05); si[i * 4 + 1] = 1; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w; }
      geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
      const sk = new THREE.SkinnedMesh(geo, m.material); sk.position.copy(m.position); sk.quaternion.copy(m.quaternion); sk.scale.copy(m.scale); sk.castShadow = m.castShadow; sk.receiveShadow = m.receiveShadow; sk.visible = m.visible; sk.name = m.name; sk.__elbDone = true;
      const par = m.parent; const idx = par.children.indexOf(m); par.children[idx] = sk; sk.parent = par; m.parent = null;
      // les listes du jouet (habits, combinaison) gardent la bonne référence
      for (const L of [T.outfitParts, T.wet, T.accParts]) if (L) { const k = L.indexOf(m); if (k >= 0) L[k] = sk; }
      par.updateMatrixWorld(true); const b1r = E.b1.rotation.x; E.b1.rotation.x = 0; E.b0.updateMatrixWorld(true); sk.bind(E.sk); E.b1.rotation.x = b1r;
    }
    return E;
  }
  function isUnder(o: any, p: any) { for (let q = o; q; q = q.parent) if (q === p) return true; return false; }
  function elbows(T: any, S: any, dt: number) {
    S.elbT = (S.elbT || 0) - dt; if (S.elbT <= 0) { S.elbT = 1; try { rigArm(T, T.armL); rigArm(T, T.armR); } catch (e) { console.error('[anim-persos] coudes', e); T.armL.__elb = T.armL.__elb || { off: true }; } }
    const A = T.anim, k = clamp(S.spd), run = clamp((S.spd - 1.0) / 0.4), w = T.walkPhase || 0, sw = Math.sin(w);
    const tool = T.tool && T.tool !== 'none';
    let tL = 0.12 + 0.03 * Math.sin(S.time * 1.3), tR = tL;
    if (k > 0.02 && !A.swim && !A.sit) { tL = 0.2 + 0.25 * k + 1.1 * run + 0.18 * k * Math.max(0, -sw); tR = 0.2 + 0.25 * k + 1.1 * run + 0.18 * k * Math.max(0, sw); }
    if (A.sit) { tL = tR = 0.55; }
    if (A.push) tL = tR = 0.18;
    if (A.swim) { tL = 0.35 + 0.3 * Math.max(0, Math.sin(w)); tR = 0.35 + 0.3 * Math.max(0, -Math.sin(w)); }
    if (S.eat) { const u = sm(S.eat.t / 0.28) * (1 - sm((S.eat.t - 1.75) / 0.25)); tL = tR = mix(tL, 1.3, u); }
    if (S.speak && !A.action) { const sp = S.speak, kk = env(sp.t, sp.dur + 0.45, 0.28, 0.45); const E2: any = { happy: [0.5, 0.5], love: [1.7, 1.7], surprised: [0.55, 0.55], sad: [0.1, 0.1], angry: [1.75, 1.75], sleepy: [tL, 1.6] }[sp.mood] || [0.3, 0.6];
      tL = mix(tL, E2[0], kk); tR = mix(tR, E2[1], kk); }
    if (A.action === 'wave') tR = 0.7;
    if (A.action && A.action !== 'wave' && A.action !== 'fish') { tR = 0; if (A.action !== 'jump') tL = 0; }   // gestes d'outils : bras droit tendu comme prévu par leurs animations
    if (tool) tR = A.action ? 0 : Math.min(tR, 0.35);
    for (const [arm, t] of [[T.armL, tL], [T.armR, tR]] as any) { const E = arm.__elb; if (!E || E.off) continue;
      E.cur += (t - E.cur) * (1 - Math.exp(-dt * (A.action ? 18 : 9))); E.b1.rotation.x = -E.cur; }
  }
  // ---------- robe ----------
  function skirtSway(T: any, S: any, dt: number) {
    const J = T.__jupe; if (!J || J.parent !== T.body) return;
    const A = T.anim, k = clamp(S.spd), run = clamp((S.spd - 1.0) / 0.4), w = T.walkPhase || 0;
    const moving = !A.sit && !A.swim && !S.dive;
    const tz = moving ? -Math.sin(w) * 0.07 * k * (1 - run * 0.4) - clamp(-(S.om || 0) * 0.05, -0.2, 0.2) * 0.8 : 0;
    const tx = moving ? 0.06 * k + 0.16 * run + clamp(Math.abs(S.acc || 0) * 0.03, 0, 0.1) : A.sit ? -0.12 : 0;
    const sp = S.jp || (S.jp = { x: 0, z: 0, vx: 0, vz: 0 }); const K = 90, D = 11, h = Math.min(dt, 1 / 30);
    sp.vx += ((tx - sp.x) * K - sp.vx * D) * h; sp.x += sp.vx * h; sp.vz += ((tz - sp.z) * K - sp.vz * D) * h; sp.z += sp.vz * h;
    sp.x = clamp(sp.x, -0.3, 0.35); sp.z = clamp(sp.z, -0.3, 0.3);
    // rotation autour de la taille (y = 0,26), pas autour des pieds
    const yw = 0.26; J.rotation.set(sp.x, 0, sp.z);
    J.position.set(yw * Math.sin(sp.z), yw * (1 - Math.cos(sp.z)) + yw * (1 - Math.cos(sp.x)), -yw * Math.sin(sp.x));
  }
  // ---------- regard ----------
  function lookAround(T: any, S: any, dt: number, on: boolean) {
    S.lkT = (S.lkT || 0) - dt;
    if (S.lkT <= 0) {   // on choisit qui regarder 4 fois par seconde
      S.lkT = 0.25; S.lk = null; const R = T.root; if (!R.parent || !on) return;
      let best = 3.6, ry = R.rotation.y;
      for (const O of toys) { if (O === T || !O.root.parent || !O.root.visible) continue; const dx = O.root.position.x - R.position.x, dz = O.root.position.z - R.position.z, d = Math.hypot(dx, dz);
        if (d > best || d < 0.3 || Math.abs(O.root.position.y - R.position.y) > 1.5) continue; const a = wrapA(Math.atan2(dx, dz) - ry); if (Math.abs(a) > 1.9) continue; best = d; S.lk = O; }
    }
    let want = 0, wantX = 0;
    if (S.lk && on && S.lk.root.parent) { const R = T.root, O = S.lk.root; const dx = O.position.x - R.position.x, dz = O.position.z - R.position.z, d = Math.hypot(dx, dz);
      want = clamp(wrapA(Math.atan2(dx, dz) - R.rotation.y), -0.95, 0.95); wantX = clamp((R.position.y - O.position.y) * 0.3 / Math.max(d, 0.5), -0.3, 0.3) - 0.04; }
    const r = 1 - Math.exp(-dt * 5); S.lky = (S.lky || 0) + (want - (S.lky || 0)) * r; S.lkx = (S.lkx || 0) + (wantX - (S.lkx || 0)) * r;
    if (Math.abs(S.lky) > 0.002 || Math.abs(S.lkx) > 0.002) { add(T, 'head.ry', S.lky); add(T, 'head.rx', S.lkx); add(T, 'body.ry', S.lky * 0.15); }
  }

  // ---------- nage ----------
  function swimPose(T: any, S: any, dt: number) {
    const t = S.time; const k = sm(S.spd / 0.75);   // 0 = surplace, 1 = crawl
    S.stroke += dt * (2.6 + 3.6 * k); const w = S.stroke;
    const th = mix(0.1, 1.0, k);                  // inclinaison du corps
    const lift = mix(0.13, -0.02, k), bob = Math.sin(t * 2.1) * 0.035 * (1 - k) + Math.sin(w * 2) * 0.015 * k;
    const c = 0.32;                                // pivot à hauteur du ventre
    set(T, C('body.rx'), th); set(T, C('body.py'), -0.42 + lift + bob + c * (1 - Math.cos(th))); set(T, C('body.pz'), -c * Math.sin(th));
    set(T, C('body.ry'), 0.28 * Math.sin(w) * k + noise(t * 0.4, S.seed) * 0.15 * (1 - k)); set(T, C('body.rz'), 0.05 * Math.sin(t * 1.3) * (1 - k));
    set(T, C('body.sx'), 1); set(T, C('body.sy'), 1 + Math.sin(t * 2.2) * 0.012); set(T, C('body.sz'), 1);
    // bras : godille (surplace) ↔ moulin (crawl)
    for (const [arm, side, ph] of [['armR', 1, 0], ['armL', -1, Math.PI]] as [string, number, number][]) {
      const p = w + ph, cs = Math.cos(p), sn = Math.sin(p);
      const cx = -1.55 - 1.55 * cs, cz = side * (0.15 + 1.05 * Math.max(0, -sn)), cy = side * 0.25 * Math.max(0, -sn);
      const tx = -0.35 + 0.18 * Math.sin(t * 3.1 + ph), tz = side * (0.95 + 0.28 * Math.sin(t * 3.1 + ph * 0.5)), ty = side * 0.35 * Math.sin(t * 3.1);
      set(T, C(arm + '.rx'), mix(tx, cx, k)); set(T, C(arm + '.rz'), mix(tz, cz, k)); set(T, C(arm + '.ry'), mix(ty, cy, k));
    }
    // jambes : pédalage ↔ battements
    const fl = Math.sin(w * 2.0) * 0.42, pd = Math.sin(t * 2.6) * 0.55;
    set(T, C('legL.rx'), mix(pd, fl, k)); set(T, C('legR.rx'), mix(-pd, -fl, k)); set(T, C('legL.rz'), -0.12 * (1 - k)); set(T, C('legR.rz'), 0.12 * (1 - k));
    // tête : regarde devant, se tourne pour respirer
    set(T, C('head.rx'), mix(-0.05 + Math.sin(t * 1.7) * 0.04, -th * 0.72, k)); set(T, C('head.ry'), mix(noise(t * 0.5, S.seed + 3) * 0.5, 0.32 * Math.max(0, Math.sin(w)) * (Math.sin(w * 0.5) > 0 ? 1 : -1), k)); set(T, C('head.rz'), 0);
    // écume et ronds dans l'eau
    const R = T.root;
    if (k > 0.3) { S.wakeT -= dt; if (S.wakeT <= 0) { S.wakeT = 0.09; const fx = Math.sin(R.rotation.y), fz = Math.cos(R.rotation.y); for (const s of [-1, 1]) spawn({ mat: 'foam', pos: new THREE.Vector3(R.position.x - fz * 0.2 * s - fx * 0.3, R.position.y + 0.01, R.position.z + fx * 0.2 * s - fz * 0.3), vel: new THREE.Vector3(-fx * 0.25 - fz * 0.18 * s, 0, -fz * 0.25 + fx * 0.18 * s), grav: 0, size: [rnd(0.035, 0.05), 0.012, rnd(0.035, 0.05)], grow: 1.6, life: 0.8, op: 0.5 });
      if (Math.sin(w) > 0.92 || Math.sin(w + Math.PI) > 0.92) for (let n = 0; n < 3; n++) spawn({ mat: 'drop', pos: new THREE.Vector3(R.position.x + fx * 0.3, R.position.y + 0.05, R.position.z + fz * 0.3), vel: new THREE.Vector3(rnd(-0.5, 0.5), rnd(1.2, 2), rnd(-0.5, 0.5)), size: rnd(0.02, 0.035), life: 0.45, floorY: R.position.y }); } }
    S.ripT -= dt; if (S.ripT <= 0) { S.ripT = k > 0.3 ? 0.5 : 1.1; ripple(R.position, 0.32, 1.5, 0.35); }
  }

  // ---------- plongée ----------
  // 0–0,28 inspiration · 0,28–0,62 canard tête la première · 0,62–1,0 sous l'eau · 1,0–1,4 remontée · 1,4–1,7 on s'ébroue
  const DIVE_T = 1.7;
  function divePose(T: any, S: any, dt: number) {
    const D = S.dive; D.t += dt; const t = D.t, R = T.root;
    const prep = seg(t, 0, 0.28), plunge = seg(t, 0.26, 0.62), rise = seg(t, 1.0, 1.4);
    const th = mix(0.1, 2.45, plunge) * (1 - rise) + 0.1 * rise - 0.25 * bump(t, 0, 0.3);   // tête en bas puis on se redresse
    const depth = -0.42 + 0.1 * bump(t, 0, 0.3) - 1.15 * sm((t - 0.36) / 0.4) * (1 - rise) + 0.06 * Math.sin(Math.min(1, Math.max(0, (t - 1.25) / 0.3)) * Math.PI) * (t > 1.25 ? 1 : 0);
    const c = 0.32;
    set(T, C('body.rx'), th); set(T, C('body.py'), depth + c * (1 - Math.cos(th))); set(T, C('body.pz'), -c * Math.sin(th));
    set(T, C('body.ry'), 0); set(T, C('body.rz'), 0);
    const inh = bump(t, 0, 0.32); set(T, C('body.sx'), 1 + 0.05 * inh); set(T, C('body.sy'), 1 + 0.06 * inh - 0.05 * bump(t, 1.3, 1.45)); set(T, C('body.sz'), 1 + 0.05 * inh);
    // bras : on les lève, puis devant la tête pour fendre l'eau, brasse sous l'eau, puis bras écartés en remontant
    const armUp = -2.9 * prep, under = Math.sin((t - 0.62) * 9) * 0.5 * seg(t, 0.62, 0.7) * (1 - seg(t, 0.95, 1.05));
    for (const [arm, side] of [['armR', 1], ['armL', -1]] as [string, number][]) {
      set(T, C(arm + '.rx'), mix(armUp, -2.2 + under, seg(t, 0.62, 0.75)) * (1 - rise) + rise * (-0.6 + 0.3 * Math.sin(t * 10)));
      set(T, C(arm + '.rz'), side * (0.15 + 0.5 * seg(t, 0.62, 0.8) * (1 - rise) + 0.9 * rise * (1 - seg(t, 1.45, 1.7))));
      set(T, C(arm + '.ry'), 0);
    }
    // jambes : les palmes battent en l'air puis sous l'eau
    const kick = Math.sin(t * 16) * 0.45 * seg(t, 0.45, 0.6) * (1 - seg(t, 1.25, 1.4));
    set(T, C('legL.rx'), 0.25 * plunge * (1 - rise) + kick); set(T, C('legR.rx'), 0.25 * plunge * (1 - rise) - kick); set(T, C('legL.rz'), 0); set(T, C('legR.rz'), 0);
    // tête : on regarde le ciel en inspirant, on rentre la tête, puis on s'ébroue
    const shakeK = bump(t, 1.38, 1.7);
    set(T, C('head.rx'), -0.35 * prep * (1 - plunge) + 0.3 * plunge * (1 - rise)); set(T, C('head.ry'), Math.sin(t * 34) * 0.42 * shakeK); set(T, C('head.rz'), Math.sin(t * 34 + 1) * 0.12 * shakeK);
    // bouche en « o » pendant l'inspiration
    if (T.mouths) { const o = t > 0.05 && t < 0.4; if (o) { for (const [nm, m] of Object.entries(T.mouths) as any) m.visible = nm === 'o'; D.mo = true; } else if (D.mo) { D.mo = false; T.setMood(T.mood); } }
    // effets
    const at = R.position;
    if (!D.s1 && t > 0.5) { D.s1 = 1; splash(at, 1.0); try { g.sfx.play('splash'); } catch {} }
    if (t > 0.62 && t < 1.05) { D.bt = (D.bt || 0) - dt; if (D.bt <= 0) { D.bt = 0.07; const fx = Math.sin(R.rotation.y), fz = Math.cos(R.rotation.y); bubbles(new THREE.Vector3(at.x + fx * 0.35, at.y - 0.6, at.z + fz * 0.35), 2, at.y); } }
    if (!D.s2 && t > 1.22) { D.s2 = 1; splash(at, 0.7); }
    if (t > 1.42 && t < 1.66) { D.dt2 = (D.dt2 || 0) - dt; if (D.dt2 <= 0) { D.dt2 = 0.05; for (let n = 0; n < 3; n++) { const a = rnd(0, 6.28); spawn({ mat: 'drop', pos: new THREE.Vector3(at.x, at.y + 0.55, at.z), vel: new THREE.Vector3(Math.cos(a) * 1.6, rnd(0.8, 1.6), Math.sin(a) * 1.6), size: rnd(0.018, 0.03), life: 0.5, floorY: at.y }); } } }
    if (t >= DIVE_T) { S.dive = null; if (T.anim.action === 'dive') T.anim.action = ''; }
  }

  // ---------- assis / allongé ----------
  function sitPose(T: any, S: any, t: number) {
    const hold = T.tool && T.tool !== 'none';
    set(T, C('legL.rx'), -1.38 + 0.16 * Math.sin(t * 2.1 + S.seed)); set(T, C('legR.rx'), -1.38 + 0.16 * Math.sin(t * 2.1 + S.seed + 1.9));
    if (!hold) { put(T, 'armL.rx', -0.62); put(T, 'armR.rx', -0.62); put(T, 'armL.rz', -0.05); put(T, 'armR.rz', 0.05); }
    add(T, 'body.rx', 0.06); add(T, 'body.ry', noise(t * 0.25, S.seed) * 0.06);
    put(T, 'head.ry', noise(t * 0.32, S.seed + 7) * 0.55); put(T, 'head.rx', 0.05 + noise(t * 0.4, S.seed + 2) * 0.08); add(T, 'head.rz', Math.sin(t * 0.9) * 0.05);
  }
  // 23/12 : couverture quand on s'allonge dans un lit. La tête, très grosse, repose sur le matelas et le corps flottait au-dessus :
  // la couverture bordée remplit cet espace, comme dans les jeux d'île cosy. Motif à carreaux doux, dessinée une seule fois.
  const BLANKET_TEX = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d')!;
    x.fillStyle = '#fbf3e6'; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(240,160,170,0.35)'; x.fillRect(0, 0, 32, 64); x.fillRect(0, 0, 64, 32);
    x.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 64; i += 8) { x.fillRect(i, 31, 4, 2); x.fillRect(31, i, 2, 4); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 4); return t; })();
  function blanket(T: any, S: any) {
    if (!T.__lie) return;
    let B = T.__blanket;
    if (!B) {
      B = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.3, 6, 18), new THREE.MeshStandardMaterial({ map: BLANKET_TEX, roughness: 0.95 }));
      B.castShadow = true; B.receiveShadow = true; B.name = 'couverture'; T.root.add(B); T.__blanket = B;
    }
    // repère du perso : y = des pieds vers la tête, z = côté du ventre (vers le plafond une fois allongé)
    const k = smr(S.lieT / 0.45); B.visible = true;
    B.position.set(0, 0.2 * k, -0.04); B.scale.set(1.4, 0.84 * Math.max(0.05, k), 0.9);
  }
  function liePose(T: any, S: any, t: number, dt: number) {
    S.lieT += dt; blanket(T, S);
    put(T, 'armL.rx', 0.05); put(T, 'armR.rx', 0.05); put(T, 'armL.rz', -0.16); put(T, 'armR.rz', 0.16);
    put(T, 'legL.rx', 0); put(T, 'legR.rx', 0); put(T, 'legL.rz', -0.05); put(T, 'legR.rz', 0.05);
    const br = Math.sin(t * (S.slept ? 1.25 : 1.8)); set(T, C('body.sx'), 1 + 0.025 * br); set(T, C('body.sz'), 1 + 0.03 * br); set(T, C('body.sy'), 1); set(T, C('body.py'), 0);
    put(T, 'head.ry', S.slept ? 0.25 : noise(t * 0.3, S.seed) * 0.4); put(T, 'head.rx', 0);
    if (S.lieT > 3.2 && !S.slept) { S.slept = true; T.setMood('sleepy'); }
    if (S.slept) { S.zT -= dt; if (S.zT <= 0) { S.zT = 1.1; S.zk = ((S.zk || 0) + 1) % 3; const hp = T.head.getWorldPosition(new THREE.Vector3()); zed(hp.add(new THREE.Vector3(0, 0.35, 0)), S.zk); } }
  }

  // ---------- gestes refaits ----------
  function wavePose(T: any, t: number) {   // salut : bras qui monte avec un petit rebond, 3 coucous du poignet, tête penchée
    const up = outBack(t / 0.3), down = 1 - sm((t - 1.1) / 0.3), e = Math.min(up, 1.08) * down;
    const wv = Math.sin((t - 0.25) * 15) * seg(t, 0.22, 0.35) * down;
    set(T, C('armR.rx'), -2.55 * e); set(T, C('armR.rz'), (0.95 + wv * 0.38) * e); set(T, C('armR.ry'), wv * 0.25 * e);
    set(T, C('toolSlot.rx'), mix(T.toolRest, Math.PI, sm(e)));
    add(T, 'body.py', 0.05 * bump(t, 0, 0.35)); add(T, 'body.rz', -0.06 * e + 0.03 * wv); set(T, C('head.rz'), 0.14 * e); add(T, 'head.rx', -0.08 * e);
    set(T, C('armL.rz'), -0.18 * e);
  }
  function noPose(T: any, t: number) {   // « non » : la tête fait non, les épaules haussent, les bras s'ouvrent
    const k = env(t, 0.75, 0.1, 0.3);
    set(T, C('head.ry'), Math.sin(t * 17) * 0.4 * k * (1 - t / 0.9)); set(T, C('head.rx'), 0.06 * k);
    set(T, C('armL.rz'), -0.45 * k); set(T, C('armR.rz'), 0.45 * k); set(T, C('armL.rx'), -0.35 * k); set(T, C('armR.rx'), -0.35 * k);
    add(T, 'body.py', 0.02 * bump(t, 0.05, 0.4)); add(T, 'body.ry', Math.sin(t * 8.5) * 0.06 * k);
  }
  function jumpPose(T: any, t: number) {   // saut : on s'accroupit, on s'étire en l'air, on amortit à l'arrivée
    const crouch = bump(t, 0, 0.14), air = bump(t, 0.1, 0.44), land = bump(t, 0.42, 0.56);
    set(T, C('body.py'), -0.06 * crouch + 0.32 * air - 0.05 * land);
    set(T, C('body.sy'), 1 - 0.12 * crouch + 0.08 * air * (1 - Math.abs(0.5 - (t - 0.1) / 0.34)) - 0.1 * land); set(T, C('body.sx'), 1 + 0.08 * crouch + 0.07 * land - 0.03 * air); set(T, C('body.sz'), 1 + 0.08 * crouch + 0.07 * land - 0.03 * air);
    set(T, C('armL.rx'), 0.3 * crouch - 2.3 * air); set(T, C('armR.rx'), 0.3 * crouch - 2.3 * air); set(T, C('armL.rz'), -0.2 - 0.5 * air); set(T, C('armR.rz'), 0.2 + 0.5 * air);
    set(T, C('legL.rx'), 0.4 * air - 0.3 * crouch); set(T, C('legR.rx'), -0.2 * air - 0.3 * crouch); set(T, C('head.rx'), -0.2 * air + 0.1 * land);
  }

  // ---------- émotions lisibles de loin (bulles dessinées au-dessus de la tête, façon jeux d'île cosy) ----------
  const EMO_TEX: Record<string, THREE.Texture> = {};
  function emoTex(kind: string) {
    if (EMO_TEX[kind]) return EMO_TEX[kind];
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d')!; x.lineJoin = x.lineCap = 'round';
    const stroke = (w: number, c = '#3a2a2a') => { x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
    if (kind === 'surpris') {   // point d'exclamation jaune + traits qui jaillissent
      x.beginPath(); x.moveTo(52, 16); x.lineTo(76, 16); x.lineTo(70, 78); x.lineTo(58, 78); x.closePath(); x.fillStyle = '#ffd23a'; x.fill(); stroke(7);
      x.beginPath(); x.arc(64, 100, 11, 0, 6.3); x.fill(); stroke(7);
      for (const [a, b, c, d] of [[22, 30, 36, 44], [106, 30, 92, 44], [16, 70, 32, 70], [112, 70, 96, 70]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); stroke(8, '#ff9a3a'); }
    } else if (kind === 'fache') {   // veine de colère rouge (4 arcs)
      x.strokeStyle = '#e8383a'; x.lineWidth = 13;
      for (const [cx, cy, a0] of [[44, 44, 0], [84, 44, Math.PI / 2], [84, 84, Math.PI], [44, 84, -Math.PI / 2]]) { x.beginPath(); x.arc(cx, cy, 22, a0, a0 + Math.PI / 2); x.stroke(); }
    } else if (kind === 'triste') {   // trois traits de déprime bleus + une goutte
      for (const xx of [36, 64, 92]) { x.beginPath(); x.moveTo(xx, 14); x.bezierCurveTo(xx - 10, 40, xx + 10, 62, xx, 88); stroke(9, '#6a7ad8'); }
      x.beginPath(); x.moveTo(104, 84); x.bezierCurveTo(92, 104, 96, 118, 104, 118); x.bezierCurveTo(112, 118, 116, 104, 104, 84); x.fillStyle = '#8ad0ff'; x.fill(); stroke(5, '#3a6aa8');
    } else if (kind === 'note') {   // note de musique
      x.beginPath(); x.ellipse(46, 96, 20, 15, -0.4, 0, 6.3); x.fillStyle = '#ff7a9a'; x.fill(); stroke(6);
      x.beginPath(); x.moveTo(64, 92); x.lineTo(64, 20); x.quadraticCurveTo(92, 30, 100, 56); stroke(9);
    } else if (kind === 'goutte') {   // goutte de gêne
      x.beginPath(); x.moveTo(64, 14); x.bezierCurveTo(30, 66, 36, 112, 64, 112); x.bezierCurveTo(92, 112, 98, 66, 64, 14); x.fillStyle = '#9adcff'; x.fill(); stroke(7, '#3a6aa8');
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; EMO_TEX[kind] = t; return t;
  }
  const emos: any[] = [];
  function emote(T: any, kind: string, life = 1.6, side = 0.32) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: emoTex(kind), transparent: true, depthWrite: false, depthTest: false })); spr.renderOrder = 6; g.scene.add(spr);
    emos.push({ spr, T, t: 0, life, kind, side, s: 0.42 * (T.root.scale.x || 1) });
  }
  function stepEmos(dt: number) {
    for (let i = emos.length - 1; i >= 0; i--) { const e = emos[i]; e.t += dt; const u = e.t / e.life;
      const hp = e.T.head.getWorldPosition(new THREE.Vector3()); const cr = new THREE.Vector3(1, 0, 0).applyQuaternion(g.camera.quaternion);
      const bob = e.kind === 'note' ? e.t * 0.35 : e.kind === 'triste' ? -e.t * 0.04 : 0;
      e.spr.position.copy(hp).addScaledVector(cr, e.side).add(new THREE.Vector3(0, 0.42 + bob + (e.kind === 'surpris' ? 0.05 * bump(e.t, 0, 0.25) : 0), 0));
      const pulse = e.kind === 'fache' ? 1 + 0.12 * Math.max(0, Math.sin(e.t * 14)) : 1;
      e.spr.scale.setScalar(e.s * outBack(clamp(e.t / 0.22)) * pulse); e.spr.material.opacity = 1 - sm((u - 0.75) / 0.25);
      if (e.t >= e.life || !e.T.root.parent) { g.scene.remove(e.spr); e.spr.material.dispose(); emos.splice(i, 1); } }
  }
  // ---------- parler ----------
  function speakPose(T: any, S: any, sp: any) {
    const t = sp.t, k = env(t, sp.dur + 0.45, 0.28, 0.45), m = sp.mood, s = S.seed;
    const beat = Math.abs(Math.sin(t * 6.3)), talk = t < sp.dur ? 1 : 0;
    if (m === 'happy') {
      put(T, 'armL.rx', -1.75 + 0.2 * Math.sin(t * 8), k); put(T, 'armR.rx', -1.75 + 0.2 * Math.sin(t * 8 + 1), k); put(T, 'armL.rz', -0.75, k); put(T, 'armR.rz', 0.75, k);
      add(T, 'body.py', 0.05 * Math.abs(Math.sin(t * 7)) * k); add(T, 'head.rz', 0.13 * Math.sin(t * 3.6) * k); add(T, 'body.rz', 0.05 * Math.sin(t * 3.6) * k);
    } else if (m === 'love') {
      put(T, 'armL.rx', -2.15, k); put(T, 'armR.rx', -2.15, k); put(T, 'armL.rz', 0.52, k); put(T, 'armR.rz', -0.52, k);
      add(T, 'body.rz', 0.1 * Math.sin(t * 2.6) * k); add(T, 'head.rz', -0.16 * Math.sin(t * 2.6) * k); add(T, 'body.py', 0.02 * Math.abs(Math.sin(t * 5.2)) * k);
      sp.ht = (sp.ht || 0) - (t - (sp.lt || 0)); sp.lt = t; if (sp.ht <= 0 && t < sp.dur) { sp.ht = 0.55; const hp = T.head.getWorldPosition(new THREE.Vector3()); heart(hp.add(new THREE.Vector3(0, 0.45, 0))); }
    } else if (m === 'surprised') {
      const j = bump(t, 0, 0.35);
      put(T, 'armL.rx', -2.4, k); put(T, 'armR.rx', -2.4, k); put(T, 'armL.rz', -0.85, k); put(T, 'armR.rz', 0.85, k);
      add(T, 'body.py', 0.1 * j); add(T, 'body.rx', -0.16 * k); add(T, 'head.rx', -0.18 * k); add(T, 'body.pz', -0.05 * k);
    } else if (m === 'sad') {
      put(T, 'armL.rx', 0.12, k); put(T, 'armR.rx', 0.12, k); put(T, 'armL.rz', -0.04, k); put(T, 'armR.rz', 0.04, k);
      add(T, 'head.rx', 0.36 * k); add(T, 'body.rx', 0.12 * k); add(T, 'body.py', -0.02 * k); add(T, 'head.ry', 0.12 * Math.sin(t * 1.4) * k);
    } else if (m === 'angry') {
      put(T, 'armL.rx', -0.25, k); put(T, 'armR.rx', -0.25, k); put(T, 'armL.rz', -0.95, k); put(T, 'armR.rz', 0.95, k);
      add(T, 'body.py', 0.025 * Math.max(0, Math.sin(t * 9)) * k * talk); add(T, 'head.rx', 0.1 * k); add(T, 'body.ry', 0.08 * Math.sin(t * 4.5) * k);
    } else if (m === 'sleepy') {
      const y = bump(t, 0.1, 1.4);
      put(T, 'armR.rx', -2.5, y * k); put(T, 'armR.rz', 0.4, y * k); add(T, 'head.rx', -0.25 * y * k); add(T, 'head.rz', 0.18 * k);
    } else {   // « smile » : on explique, main tendue paume en l'air, petits hochements en rythme
      const g2 = Math.sin(t * 2.2 + s) > 0 ? 1 : 0, gw = sm(Math.abs(Math.sin(t * 1.1 + s)) * 1.5);
      put(T, 'armR.rx', -0.95 - 0.18 * beat * talk, k); put(T, 'armR.rz', 0.38 + 0.1 * Math.sin(t * 3), k); put(T, 'armR.ry', -0.35, k);
      put(T, 'armL.rx', -0.35 - 0.5 * g2 * gw * talk, k); put(T, 'armL.rz', -0.22 - 0.2 * g2 * gw, k);
      add(T, 'head.rx', (0.07 * Math.sin(t * 6.3) * talk + 0.02) * k); add(T, 'head.rz', 0.09 * Math.sin(t * 1.3 + s) * k); add(T, 'body.ry', 0.07 * Math.sin(t * 1.6) * k); add(T, 'body.py', 0.012 * beat * k * talk);
    }
  }
  function listenPose(T: any, S: any, t: number, w = 1) {
    add(T, 'head.rz', 0.08 * Math.sin(t * 0.8) * w); add(T, 'head.rx', 0.04 * w);
    put(T, 'armL.rx', 0.2, 0.6 * w); put(T, 'armR.rx', T.tool && T.tool !== 'none' ? get(T, C('armR.rx')) : 0.2, 0.6 * w); put(T, 'armL.rz', 0.08, 0.6 * w); put(T, 'armR.rz', -0.08, 0.6 * w);   // mains dans le dos
    add(T, 'body.py', 0.006 * Math.sin(t * 2) * w);
  }

  // ---------- tenue de plongée, s'ébrouer, portes ----------
  function suitPose(T: any, su: any) {
    const t = su.t, spin = smr(t / 0.62), hop = bump(t, 0, 0.62), pose = env(t - 0.55, 0.7, 0.15, 0.25) * (t > 0.55 ? 1 : 0);
    if (t < 0.62) add(T, 'body.ry', spin * Math.PI * 2); add(T, 'body.py', 0.18 * hop);
    put(T, 'armL.rz', -1.25, hop); put(T, 'armR.rz', 1.25, hop); put(T, 'armL.rx', -0.3, hop); put(T, 'armR.rx', -0.3, hop);
    if (su.on) { put(T, 'armR.rx', -1.9, pose); put(T, 'armR.rz', 0.15, pose); add(T, 'head.rz', 0.12 * pose); }   // pouce levé
    else { put(T, 'armR.rx', -2.5, pose); put(T, 'armR.rz', -0.45 + 0.25 * Math.sin(t * 10), pose); add(T, 'head.rx', 0.08 * pose); }   // ouf, on s'essuie le front
  }
  function shakePose(T: any, S: any, sh: any, dt: number) {
    const t = sh.t, k = env(t, 0.9, 0.08, 0.3);
    add(T, 'body.ry', Math.sin(t * 30) * 0.35 * k); add(T, 'head.ry', Math.sin(t * 30 - 0.6) * 0.45 * k); add(T, 'body.rz', Math.sin(t * 30 + 0.8) * 0.06 * k);
    put(T, 'armL.rz', -0.5, k); put(T, 'armR.rz', 0.5, k);
    sh.dt = (sh.dt || 0) - dt; if (sh.dt <= 0 && t < 0.7) { sh.dt = 0.04; const p = T.root.position; for (let n = 0; n < 2; n++) { const a = rnd(0, 6.28); spawn({ mat: 'drop', pos: new THREE.Vector3(p.x, p.y + 0.4, p.z), vel: new THREE.Vector3(Math.cos(a) * 1.8, rnd(0.6, 1.4), Math.sin(a) * 1.8), size: rnd(0.018, 0.03), life: 0.5, floorY: p.y + 0.01 }); } }
  }
  function enterPose(T: any, e: any) {   // on marche vers la porte pendant le fondu
    const t = e.t, w = t * 13, k = sm(t / 0.12) * (1 - sm((t - 0.5) / 0.25));   // les pas s'éteignent en douceur (avant : jambes figées d'un coup à 0,75 s)
    set(T, C('legL.rx'), Math.sin(w) * 0.6 * k); set(T, C('legR.rx'), -Math.sin(w) * 0.6 * k);
    if (!(T.tool && T.tool !== 'none')) set(T, C('armR.rx'), -Math.sin(w) * 0.5 * k);
    set(T, C('armL.rx'), Math.sin(w) * 0.5 * k); add(T, 'body.py', Math.abs(Math.sin(w)) * 0.04 * k); add(T, 'body.rx', 0.08 * k);
  }
  function arrivePose(T: any, a: any) {
    const t = a.t, k = env(t, 1.6, 0.25, 0.4);
    if (a.kind === 'in') {   // on découvre la pièce : regard à gauche, à droite, petit sourire
      add(T, 'head.ry', (Math.sin(t * 3.2) * 0.55) * k); add(T, 'head.rx', -0.08 * k); add(T, 'body.py', 0.03 * bump(t, 0, 0.3));
      if (!a.m && t > 0.9) { a.m = 1; T.setMood('happy', 0.8); }
    } else {                 // dehors : on s'étire au grand air
      const s = bump(t, 0.1, 1.4);
      put(T, 'armL.rx', -2.8, s); put(T, 'armR.rx', -2.8, s); put(T, 'armL.rz', -0.35, s); put(T, 'armR.rz', 0.35, s);
      set(T, C('body.sy'), get(T, C('body.sy')) + 0.06 * s); add(T, 'head.rx', -0.2 * s); add(T, 'body.py', 0.03 * s);
    }
    void k;
  }

  // ---------- attente ----------
  function pickFidget(S: any) {
    const night = (() => { try { return g.isNight && g.isNight(); } catch { return false; } })();
    const season = g.island && g.island.season, out = !g.interior;
    let list = S.role === 'staff' ? ['look', 'look', 'sway', 'nod'] : night ? ['look', 'stretch', 'yawn', 'tap', 'yawn'] : ['look', 'stretch', 'tap', 'sway', 'look', 'hum'];
    if (out && S.role !== 'staff' && season === 'hiver') list = list.concat(['shiver', 'shiver', 'blow']);
    if (out && S.role !== 'staff' && season === 'ete' && !night) list = list.concat(['fan', 'fan']);
    if (out && S.role !== 'staff' && season === 'automne') list = list.concat(['blow']);
    if (out && S.role !== 'staff' && season === 'printemps') list = list.concat(['sniff']);
    const kind = list[Math.floor(Math.random() * list.length)];
    const dur = { look: 3.2, stretch: 2.2, tap: 2.0, sway: 3.0, yawn: 2.2, nod: 1.6, hum: 3.0, shiver: 2.4, blow: 2.2, fan: 2.4, sniff: 2.2 }[kind];
    return { kind, t: 0, dur, dir: Math.random() < 0.5 ? -1 : 1 };
  }
  function fidgetPose(T: any, f: any, kk: number) {
    const t = f.t, k = env(t, f.dur, 0.4, 0.5) * kk, hold = T.tool && T.tool !== 'none';
    if (f.kind === 'look') { add(T, 'head.ry', f.dir * (0.6 * sm(t / 0.7) - 1.2 * seg(t, 1.3, 2.1)) * k + 0.0); add(T, 'head.rx', -0.06 * k); add(T, 'body.ry', f.dir * 0.12 * Math.sin(t * 1.2) * k); }
    else if (f.kind === 'stretch') { const s = bump(t, 0.2, 2.0); put(T, 'armL.rx', -2.9, s * kk); if (!hold) put(T, 'armR.rx', -2.9, s * kk); put(T, 'armL.rz', -0.25, s * kk); put(T, 'armR.rz', 0.25, s * kk); set(T, C('body.sy'), get(T, C('body.sy')) + 0.07 * s * kk); add(T, 'head.rx', -0.25 * s * kk); add(T, 'body.rz', 0.08 * Math.sin(t * 2.4) * s * kk); if (!f.m && t > 0.5) { f.m = 1; T.setMood('happy', 1.2); } }
    else if (f.kind === 'yawn') { const s = bump(t, 0.1, 2.0); if (!hold) { put(T, 'armR.rx', -2.6, s * kk); put(T, 'armR.rz', 0.5, s * kk); } add(T, 'head.rx', -0.28 * s * kk); set(T, C('body.sy'), get(T, C('body.sy')) + 0.04 * s * kk); if (!f.m && t > 0.3) { f.m = 1; T.setMood('sleepy', 1.6); } }
    else if (f.kind === 'tap') { const tap = Math.max(0, Math.sin(t * 9)) * k; add(T, 'legR.rx', -0.35 * tap); add(T, 'body.py', 0.01 * tap); put(T, 'armL.rz', -0.9, k); put(T, 'armL.rx', -0.2, k); if (!hold) { put(T, 'armR.rz', 0.9, k); put(T, 'armR.rx', -0.2, k); } add(T, 'head.rz', 0.08 * k); }
    else if (f.kind === 'sway' || f.kind === 'hum') { const s = Math.sin(t * (f.kind === 'hum' ? 4.2 : 2.4)); add(T, 'body.rz', 0.07 * s * k); add(T, 'head.rz', -0.12 * s * k); add(T, 'body.py', 0.012 * Math.abs(s) * k); if (f.kind === 'hum') { put(T, 'armL.rx', -0.5, k * 0.8); add(T, 'head.rx', -0.06 * k); } }
    else if (f.kind === 'shiver') {   // il fait froid : bras croisés, on se frotte les bras, on grelotte
      put(T, 'armL.rx', -1.35, k); put(T, 'armR.rx', -1.35, k); put(T, 'armL.rz', 0.62 + 0.12 * Math.sin(t * 9), k); put(T, 'armR.rz', -0.62 - 0.12 * Math.sin(t * 9 + 1.5), k);
      add(T, 'body.rz', Math.sin(t * 38) * 0.018 * k); add(T, 'head.rz', Math.sin(t * 41) * 0.025 * k); add(T, 'body.py', -0.015 * k); add(T, 'head.rx', 0.08 * k);
      if (!f.m && t > 0.3) { f.m = 1; T.setMood('sleepy', 0.5); }   // on plisse les yeux (pas de larme : on a froid, on n'est pas triste)
    } else if (f.kind === 'blow') {   // on souffle dans ses mains (buée)
      put(T, 'armL.rx', -1.95, k); put(T, 'armR.rx', -1.95, k); put(T, 'armL.rz', 0.48, k); put(T, 'armR.rz', -0.48, k); add(T, 'head.rx', 0.12 * k);
      const b = bump(t, 0.6, 1.6); if (b > 0.5 && !f.b) { f.b = 1; const hp = T.head.getWorldPosition(new THREE.Vector3()); const R = T.root, fx = Math.sin(R.rotation.y), fz = Math.cos(R.rotation.y);
        for (let n = 0; n < 5; n++) spawn({ mat: 'foam', pos: new THREE.Vector3(hp.x + fx * 0.32, hp.y - 0.1, hp.z + fz * 0.32), vel: new THREE.Vector3(fx * rnd(0.2, 0.4), rnd(0.05, 0.15), fz * rnd(0.2, 0.4)), grav: -0.1, drag: 1.5, size: rnd(0.03, 0.05), grow: 2.2, life: rnd(0.8, 1.2), op: 0.35 }); }
      if (!f.m && t > 0.5) { f.m = 1; T.setMood('happy', 1.4); }
    } else if (f.kind === 'fan') {   // il fait chaud : on s'évente avec la main
      if (!hold) { put(T, 'armR.rx', -2.2, k); put(T, 'armR.rz', -0.15 + 0.35 * Math.sin(t * 16), k); put(T, 'armR.ry', 0.4 * Math.sin(t * 16), k); }
      add(T, 'head.rx', -0.12 * k); add(T, 'head.rz', 0.1 * k); add(T, 'body.py', -0.01 * k);
      if (!f.m && t > 0.4) { f.m = 1; T.setMood('sleepy', 1.5); }
    } else if (f.kind === 'sniff') {   // printemps : on hume l'air
      add(T, 'head.rx', -0.3 * bump(t, 0.2, 1.8) * kk); add(T, 'body.sy', 0); set(T, C('body.sy'), get(T, C('body.sy')) + 0.04 * bump(t, 0.3, 1.2) * kk); add(T, 'head.ry', 0.25 * Math.sin(t * 2.2) * k);
      if (!f.m && t > 0.9) { f.m = 1; T.setMood('happy', 1.2); }
    }
    else if (f.kind === 'nod') { add(T, 'head.rx', 0.12 * Math.sin(t * 7) * bump(t, 0, 1.2) * kk); }
  }

  // -------------------------------------------------------------------------
  // 2. RACINE DES PERSONNAGES : demi-tours, s'asseoir, entrer (décalages visuels)
  //    appliqués juste avant le rendu, retirés au début de l'image suivante.
  // -------------------------------------------------------------------------
  const restoreRoots = () => {
    for (const T of toys) { const R = T.__ap && T.__ap.root; if (!R || !R.applied) continue; const r = T.root;
      if (r.position.distanceToSquared(R.ap) < 1e-10) r.position.copy(R.cp);
      if (Math.abs(r.rotation.y - R.ary) < 1e-7) r.rotation.y = R.cry;
      if (Math.abs(r.rotation.x - R.arx) < 1e-7) r.rotation.x = R.crx;
      R.applied = false; }
  };
  const applyRoots = (dt: number) => {
    for (const T of toys) {
      const S = T.__ap; if (!S) continue; const R = S.root, r = T.root; if (!r.parent) continue;
      R.cp.copy(r.position); R.cry = r.rotation.y; R.crx = r.rotation.x;
      // demi-tour brusque → rotation rapide et lisse
      // joueur immobile (fin de dialogue, se lever…) : le jeu le tourne d'un coup → rotation lisse. En marchant, on ne touche à rien.
      if (R.prevRY != null && T === g.player && (T.anim.speed || 0) < 0.05 && !R.ry) { const d = wrapA(R.outRY - r.rotation.y); if (Math.abs(wrapA(r.rotation.y - R.prevRY)) > 0.3 && Math.abs(d) > 0.3) R.ry = { off: d, t: 0, T: 0.16 + Math.abs(d) * 0.09 }; }
      if (R.prevRY != null && T !== g.player) { const d = wrapA(R.outRY - r.rotation.y); if (Math.abs(wrapA(r.rotation.y - R.prevRY)) > 0.45 && Math.abs(d) > 0.3) R.ry = { off: d, t: 0, T: 0.18 + Math.abs(d) * 0.09 }; }
      if (R.prevRX != null && Math.abs(r.rotation.x - R.prevRX) > 0.4) R.rx = { off: R.outRX - r.rotation.x, t: 0, T: 0.55 };
      let ry = r.rotation.y, rx = r.rotation.x;
      if (R.ry) { R.ry.t += dt; ry += R.ry.off * (1 - smr(R.ry.t / R.ry.T)); if (R.ry.t >= R.ry.T) R.ry = null; }
      if (R.rx) { R.rx.t += dt; rx += R.rx.off * (1 - smr(R.rx.t / R.rx.T)); if (R.rx.t >= R.rx.T) R.rx = null; }
      const p = r.position.clone();
      if (R.rp) { R.rp.t += dt; const u = clamp(R.rp.t / R.rp.T); p.addScaledVector(R.rp.dp, 1 - smr(u)); p.y += R.rp.hop * Math.sin(Math.PI * u); if (u >= 1) R.rp = null; }
      if (S.enter) { const u = sm(S.enter.t / 0.6); p.x += Math.sin(ry) * 0.75 * u; p.z += Math.cos(ry) * 0.75 * u; }
      R.prevRY = R.cry; R.prevRX = R.crx; R.outRY = ry; R.outRX = rx;
      r.position.copy(p); r.rotation.y = ry; r.rotation.x = rx; R.ap.copy(p); R.ary = ry; R.arx = rx; R.applied = true;
    }
  };
  // portes qui s'ouvrent (pivots « porte » posés par world/portes.ts)
  const doorAnims = new Map<any, any>();
  function swingDoor(b: any, open: boolean, delay = 0, T = 0.34) {
    if (!b || !b.group) return;
    for (const p of doorsOf(b.group)) { const prev = doorAnims.get(p); const cur = prev ? prev.val : p.rotation.y / ((p.userData.swing || 1) * 1.45) || 0;
      const q = { from: cur, to: open ? 1 : 0, t: -delay, T, val: cur };
      if (prev && delay > 0) { let L = prev; while (L.next) L = L.next; L.next = q; } else doorAnims.set(p, q); }
  }
  // la porte s'ouvre quand on s'en approche en marchant vers elle (et pendant l'entrée / la sortie), se referme ensuite
  function doorBrain(dt: number) {
    const P = g.player; if (!P || !g.island || !g.island.buildings) return;
    const R = P.root, sp = (P.__ap && P.__ap.spd) || 0;
    for (const b of g.island.buildings) {
      if (!b.group || !b.door) continue;
      if (b.__hasDoor == null) b.__hasDoor = doorsOf(b.group).length > 0; if (!b.__hasDoor) continue;
      if (!g.interior && !g.entering) { const dx = b.door.x - R.position.x, dz = b.door.z - R.position.z, d = Math.hypot(dx, dz);
        if (d < 1.7 && sp > 0.1 && Math.abs(wrapA(Math.atan2(dx, dz) - R.rotation.y)) < 0.9) b.__dHold = Math.max(b.__dHold || 0, 0.9); }
      // à deux : la porte s'ouvre aussi devant l'autre joueuse (avant, elle traversait la porte fermée en entrant)
      if (!g.interior && g.remotes) for (const [, r] of g.remotes) { const RR = r.toy.root, dx = b.door.x - RR.position.x, dz = b.door.z - RR.position.z;
        if (Math.hypot(dx, dz) < 1.7 && (r.toy.anim.speed || 0) > 0.1 && Math.abs(wrapA(Math.atan2(dx, dz) - RR.rotation.y)) < 0.9) b.__dHold = Math.max(b.__dHold || 0, 0.9); }
      b.__dHold = (b.__dHold || 0) - dt; const want = b.__dHold > 0;
      if (want !== !!b.__dOpen) { b.__dOpen = want; swingDoor(b, want, 0, want ? 0.32 : 0.5); }
    }
  }
  function stepDoors(dt: number) {
    try { doorBrain(dt); } catch (e) { /* */ }
    for (const [p, a] of doorAnims) { a.t += dt; if (a.t < 0) continue; const u = clamp(a.t / a.T);
      const e = a.to > a.from ? 1 - Math.pow(1 - u, 3) + Math.sin(u * Math.PI) * 0.06 : smr(u) - Math.sin(u * Math.PI) * 0.03 * (u > 0.7 ? 1 : 0);
      a.val = a.from + (a.to - a.from) * e; p.rotation.y = (p.userData.swing || 1) * 1.45 * a.val;
      if (u >= 1) { if (a.next) { a.next.from = a.val; doorAnims.set(p, a.next); } else doorAnims.delete(p); } }
  }
  // déplacement de la racine en douceur (s'asseoir, se lever), avec un petit saut
  const glideRoot = (T: any, from: THREE.Vector3, T0: number, hop: number, fromRy?: number) => { const S = st(T);
    // on se retourne pendant le petit saut (avant : demi-tour instantané en s'asseyant face au banc)
    if (fromRy != null) { const d = wrapA(fromRy - T.root.rotation.y); if (Math.abs(d) > 0.05) S.root.ry = { off: d, t: 0, T: T0 * 0.85 }; }
    const dp = from.clone().sub(T.root.position); if (dp.length() < 0.01 || dp.length() > 4) return; S.root.rp = { dp, t: 0, T: T0, hop }; };

  // minuteries au rythme des images (et pas de l'horloge réelle) : le résultat tombe pile à la fin du geste
  const timers: { t: number; f: () => void }[] = [];
  const later = (secs: number, f: () => void) => timers.push({ t: secs, f });
  // les habitants saluent le joueur (et se saluent entre eux) quand ils se croisent
  const greetCD = new Map<string, number>(); let greetT = 0;
  function greetings(dt: number) {
    greetT -= dt; if (greetT > 0 || g.interior || !g.npcs) return; greetT = 0.3;
    const now = performance.now() / 1000, P = g.player;
    const walkers = g.npcs.filter((n: any) => !n.staff && n.toy.root.visible && n.toy.root.parent);
    const can = (a: string, b: string) => { const k2 = a < b ? a + '|' + b : b + '|' + a; const t0 = greetCD.get(k2) || -1e9; if (now - t0 < 45) return false; greetCD.set(k2, now); return true; };
    const facing = (A: any, B: any) => Math.abs(wrapA(Math.atan2(B.root.position.x - A.root.position.x, B.root.position.z - A.root.position.z) - A.root.rotation.y)) < 1.3;
    for (const n of walkers) {
      const T = n.toy; if (T.anim.action || (g.ui && g.ui.talkingTo === T)) continue;
      const dP = P ? T.root.position.distanceTo(P.root.position) : 99;
      if (dP < 2.6 && dP > 0.6 && facing(T, P) && can(n.id, 'joueur')) { T.act('wave'); T.setMood('happy', 1.4); continue; }
      for (const m of walkers) { if (m === n || m.toy.anim.action) continue; const d = T.root.position.distanceTo(m.toy.root.position);
        if (d < 2.0 && d > 0.5 && facing(T, m.toy) && can(n.id, m.id)) { T.act('wave'); T.setMood('happy', 1.2); setTimeout(() => { if (!m.toy.anim.action) { m.toy.act('wave'); m.toy.setMood('happy', 1.2); } }, 350); break; } }
    }
  }
  const origFrame = GP.frame;
  let lastT = performance.now();
  GP.frame = function () {
    restoreRoots();
    return origFrame.apply(this, arguments);
  };
  const origFade = GP.fadeOccluders;
  GP.fadeOccluders = function (dt: number) {
    const r = origFade.apply(this, arguments);
    try {
      const now = performance.now(), d = Math.min(0.05, Math.max(0, (now - lastT) / 1000)); lastT = now;
      // un personnage retiré de la scène sort de la liste
      for (const T of toys) if (!T.root.parent) toys.delete(T);
      applyRoots(d); stepParts(d); stepPrints(d); stepDoors(d); stepEmos(d);
      for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= d; if (timers[i].t <= 0) { const f = timers[i].f; timers.splice(i, 1); try { f(); } catch (e) { console.error('[anim-persos]', e); } } }
      greetings(d);
      // arrivée dans un bâtiment / dehors
      const inside = !!this.interior; if (this.__apIn !== undefined && inside !== this.__apIn && this.player) { const S = st(this.player); S.enter = null; S.arrive = { t: 0, kind: inside ? 'in' : 'out' }; } this.__apIn = inside;
    } catch (e) { console.error('[anim-persos]', e); }
    return r;
  };

  // -------------------------------------------------------------------------
  // 3. ENVELOPPES DU JEU
  // -------------------------------------------------------------------------
  // plongée : même résultat qu'avant (bulles → prise), mais un vrai geste
  GP.dive = function () {
    if (this.busy) return;
    const near = this.bubbles.find((b: any) => Math.hypot(b.p.x - this.pos.x, b.p.z - this.pos.z) < 1.6);
    this.busy = true; this.player.act('dive');
    let fired = false; const finish = () => {
      if (fired) return; fired = true; this.busy = false;
      if (!near) return this.ui.toast('Rien ici… cherche les bulles à la surface !');
      near.mesh.removeFromParent(); this.bubbles = this.bubbles.filter((b: any) => b !== near);
      const pool: [string, number][] = [['crevette', 30], ['oursin', 22], ['saint_jacques', 18], ['concombre', 14], ['poulpe', 9], ['hippocampe', 5]]; let r = Math.random() * 100, id = 'crevette'; for (const [x, w] of pool) { r -= w; if (r <= 0) { id = x; break; } }
      if (!this.give(id)) return this.ui.toast('Ton sac est plein.'); this.persist(); this.showOff(id, `Tu as attrapé : ${itemDef(id).name} !`);
    };
    later(DIVE_T - 0.3, finish); setTimeout(finish, DIVE_T * 3000);   // au rythme de l'animation (sécurité : 3× la durée si le jeu est en pause)
  };
  // s'asseoir / se lever : on glisse jusqu'au siège avec un petit saut
  const origSeat = GP.useSeat;
  GP.useSeat = function () {
    const from = this.player.root.position.clone(), ry0 = this.player.root.rotation.y; const ok = origSeat.apply(this, arguments);
    if (ok && this.seat) { glideRoot(this.player, from, this.seat.lie ? 0.55 : 0.42, this.seat.lie ? 0.25 : 0.14, ry0); this.player.__lie = !!this.seat.lie; const S = st(this.player); S.lieT = 0; S.slept = false; }
    return ok;
  };
  const origStand = GP.standUp;
  GP.standUp = function () {
    const from = this.player.root.position.clone(), ry0 = this.player.root.rotation.y; const was = !!this.seat; const r = origStand.apply(this, arguments);
    if (was) { glideRoot(this.player, from, 0.38, 0.12, ry0); this.player.__lie = false; }
    return r;
  };
  // manger : on porte l'aliment à la bouche à deux mains, trois bouchées, miettes, on se tapote le ventre
  const origUse = GP.useItem;
  GP.useItem = function (i: number) {
    const s0 = this.save && this.save.inv && this.save.inv[i]; const id = s0 && s0.id; let food = false;
    try { food = !!(id && W.__dbg && W.__dbg.itemDef(id).kind === 'food'); } catch { /* */ }
    const n0 = food ? (this.count ? this.count(id) : 0) : 0;
    const r = origUse.apply(this, arguments);
    try { if (food && this.player && (!this.count || this.count(id) < n0)) { startEat(this.player, id); faceCamera(this); } } catch (e) { console.error('[anim-persos] manger', e); }
    return r;
  };
  // 23/12 (6.6) : vue de dos, la grosse tête cachait tout (aliment, bouchées) : on se tourne vers la caméra en douceur, comme pour montrer une trouvaille
  function faceCamera(G: any) {
    const P = G.player, c = G.camera; if (!P || !c || G.swimming || G.seat) return;
    const R = P.root, ry0 = R.rotation.y, want = Math.atan2(c.position.x - R.position.x, c.position.z - R.position.z);
    const d = wrapA(ry0 - want); if (Math.abs(d) < 0.3) return;
    G.facing = want; R.rotation.y = want; const S = st(P); S.root.ry = { off: d, t: 0, T: 0.22 + Math.abs(d) * 0.1 };
  }
  // tenue de plongée : pirouette + étincelles
  const origSuit = GP.toggleSuit;
  GP.toggleSuit = function () {
    const before = !!(this.save && this.save.suitOn); const r = origSuit.apply(this, arguments); const after = !!(this.save && this.save.suitOn);
    if (before !== after) { st(this.player).suit = { t: 0, on: after }; sparkles(this.player.root.position, 18); }
    return r;
  };
  // entrer dans l'eau (éclaboussure) / en sortir (on s'ébroue)
  const origSwim = GP.setSwim;
  GP.setSwim = function (on: boolean) {
    const was = !!this.swimming; const r = origSwim.apply(this, arguments);
    if (on && !was) splash(new THREE.Vector3(this.pos.x, this.player.root.position.y, this.pos.z), 0.8);
    if (!on && was && !this.interior && !this.entering) st(this.player).shake = { t: 0 };
    return r;
  };
  // les habitants vont parfois s'asseoir sur un banc proche de chez eux
  const benchTaken = new Set<any>();
  const BENCH = /banc|bench/; // 23/12 : « rondin » faisait asseoir les habitants sur la clôture en rondins
  function seatOf(obj: any) {
    const bb = new THREE.Box3().setFromObject(obj), ctr = bb.getCenter(new THREE.Vector3()), h = bb.max.y - bb.min.y, ry = obj.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry);
    let y = bb.min.y + Math.min(0.5, h * 0.42), off = 0.08; const rc = new THREE.Raycaster();
    for (const o of [0.12, 0.08, 0.16, 0.04, 0.2]) { rc.set(new THREE.Vector3(ctr.x + fx * o, bb.max.y + 0.5, ctr.z + fz * o), new THREE.Vector3(0, -1, 0)); const hit = rc.intersectObject(obj, true)[0]; if (hit && hit.point.y < bb.min.y + 0.62 && hit.point.y > bb.min.y + 0.15) { off = o; y = hit.point.y + 0.02; break; } }
    const front = new THREE.Vector3(ctr.x + fx * 0.8, 0, ctr.z + fz * 0.8); front.y = W.__hAt ? W.__hAt(front.x, front.z) : bb.min.y;
    return { seat: new THREE.Vector3(ctr.x + fx * (off + 0.04), y, ctr.z + fz * (off + 0.04)), front, ry };
  }
  function goBench(n: any, maxD: number) {
    let best: any = null, bd = maxD;
    for (const [id, o] of g.island.objs) { const k = g.island.edits['obj:' + id]?.k || ''; if (!BENCH.test(k) || benchTaken.has(o.mesh) || !o.mesh.parent) continue; const d = o.mesh.position.distanceTo(n.home); if (d < bd) { bd = d; best = o.mesh; } }
    if (!best) return false;
    const sObj = seatOf(best);
    if (!g.chemins.proche(sObj.front.x, sObj.front.z, 0.5)) return false;
    n.__bench = { obj: best, s: sObj, sitting: false, t: 0 }; n.target = sObj.front.clone();
    return true;
  }
  const origNPC = GP.updateNPC;
  if (origNPC) GP.updateNPC = function (n: any, dt: number) {
    const T = n.toy;
    if (n.staff || n.quad || !T.root.visible || this.interior) return origNPC.apply(this, arguments);
    const B = n.__bench;
    if (B && B.sitting) {
      T.anim.speed = 0; T.anim.sit = true; if (this.ui.talkingTo !== T) B.t -= dt;
      if (B.t <= 0 || !B.obj.parent) { const from = T.root.position.clone(); T.anim.sit = false; T.root.position.copy(B.s.front); glideRoot(T, from, 0.4, 0.12); benchTaken.delete(B.obj); n.__bench = null; n.wait = 1 + Math.random() * 2; }
      T.update(dt); return;
    }
    const r = origNPC.apply(this, arguments);
    try {
      if (B && !n.target) {
        if (T.root.position.distanceTo(B.s.front) < 0.6 && !benchTaken.has(B.obj)) { const from = T.root.position.clone(), ry0 = T.root.rotation.y; T.root.position.copy(B.s.seat); T.root.rotation.y = B.s.ry; T.anim.sit = true; T.anim.speed = 0; glideRoot(T, from, 0.45, 0.14, ry0); B.sitting = true; B.t = 9 + Math.random() * 12; benchTaken.add(B.obj); }
        else n.__bench = null;
      } else if (!B && !n.target && n.wait > 0.5 && Math.random() < dt * 0.05) {
        goBench(n, 9);
      }
    } catch (e) { console.error('[anim-persos]', e); n.__bench = null; }
    return r;
  };

  // entrer / sortir d'un bâtiment : on avance vers la porte pendant le fondu
  const origEnter = GP.enter;
  GP.enter = function (bld: any) { const b = !!this.entering; const r = origEnter.apply(this, arguments);
    if (!b && this.entering && this.player) { st(this.player).enter = { t: 0 }; this.__porteB = bld; if (bld) bld.__dHold = 2.2; }
    return r; };
  const origExit = GP.exitInterior;
  GP.exitInterior = function () { const b = !!this.exiting; const r = origExit.apply(this, arguments);
    if (!b && this.exiting && this.player) { st(this.player).enter = { t: 0 }; const bld = this.__porteB; if (bld) bld.__dHold = 2.8; }
    return r; };
  // parler à un habitant : les deux se tournent l'un vers l'autre en douceur (plus de demi-tour instantané)
  const origTalk = GP.talkTo;
  GP.talkTo = function (n: any) {
    const ry0 = this.player.root.rotation.y; const r = origTalk.apply(this, arguments);
    try { const S = st(this.player), d = wrapA(ry0 - this.player.root.rotation.y); if (Math.abs(d) > 0.05) S.root.ry = { off: d, t: 0, T: 0.18 + Math.abs(d) * 0.09 }; } catch { /* */ }
    return r;
  };
  // dialogues : la personne qui parle fait des gestes selon son humeur, le joueur hoche la tête
  const origNext = UP.next;
  UP.next = function () {
    const r = origNext.apply(this, arguments);
    try {
      const T = this.talkingTo;
      if (T && this.dialogOpen) {
        const txt = String(this.fullText || ''); const S = st(T);
        S.speak = { t: 0, dur: Math.max(1.2, Math.min(3.6, txt.length * 0.045)), mood: T.mood || 'smile' }; { const EM: any = { surprised: 'surpris', angry: 'fache', sad: 'triste', happy: 'note' }; const ek = EM[S.speak.mood]; if (ek && !emos.some((e) => e.T === T && e.t < 0.8)) emote(T, ek, ek === 'note' ? 1.3 : 1.7); }
        if (g.player && T !== g.player) st(g.player).nod = { t: -0.25 };
      }
    } catch (e) { console.error('[anim-persos]', e); }
    return r;
  };

  // -------------------------------------------------------------------------
  // 4. TENUE DE PLONGÉE : palmes et tuba (en plus de la combinaison d'origine)
  // -------------------------------------------------------------------------
  const finMat = new THREE.MeshStandardMaterial({ color: 0xf6c431, roughness: 0.45 });
  const finMat2 = new THREE.MeshStandardMaterial({ color: 0xe0a21c, roughness: 0.5 });
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0xff8a3d, roughness: 0.4 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x2a3a6a, roughness: 0.5 });
  const finGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.045, 0); s.bezierCurveTo(-0.06, 0.1, -0.1, 0.2, -0.085, 0.27); s.quadraticCurveTo(-0.04, 0.24, 0, 0.255); s.quadraticCurveTo(0.04, 0.24, 0.085, 0.27); s.bezierCurveTo(0.1, 0.2, 0.06, 0.1, 0.045, 0); s.closePath(); const ge = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 10 }); ge.rotateX(Math.PI / 2); ge.translate(0, 0.01, 0.02); return ge; })();
  const shoeGeo = new THREE.SphereGeometry(0.055, 14, 10), ribGeo = new THREE.BoxGeometry(0.008, 0.01, 0.2), capGeo = new THREE.CylinderGeometry(0.03, 0.026, 0.05, 12);
  const tubeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.36, 0.5, -0.02), new THREE.Vector3(0.37, 0.25, 0.02), new THREE.Vector3(0.34, -0.05, 0.1), new THREE.Vector3(0.24, -0.15, 0.22), new THREE.Vector3(0.1, -0.16, 0.3)]), 24, 0.022, 10, false);
  const origWet = P.setWetsuit;
  P.setWetsuit = function (on: boolean) {
    origWet.call(this, on); this.__fins = [];
    if (!on || !this.wet) return;
    const addW = (p: any, o: any) => { p.add(o); this.wet.push(o); };
    for (const leg of [this.legL, this.legR]) {
      const f = new THREE.Group(); const blade = new THREE.Mesh(finGeo, finMat); f.add(blade);
      const shoe = new THREE.Mesh(shoeGeo, finMat2); shoe.scale.set(1, 0.6, 1.4); shoe.position.set(0, 0.015, 0.02); f.add(shoe);
      for (const sx of [-0.03, 0.03]) { const rib = new THREE.Mesh(ribGeo, finMat2); rib.position.set(sx, 0.022, 0.15); f.add(rib); }
      f.position.set(0, -0.135, 0.02); f.rotation.x = 0.15; f.visible = false; addW(leg, f); this.__fins.push(f);
    }
    // tuba : tube orange sur le côté de la tête, embout devant la bouche
    const sn = new THREE.Group();
    sn.add(new THREE.Mesh(tubeGeo, tubeMat));
    const cap = new THREE.Mesh(capGeo, tipMat); cap.position.set(0.36, 0.52, -0.02); sn.add(cap);
    const sc = (this.HR && this.HR.a ? this.HR.a / 0.37 : 1); sn.scale.setScalar(sc);
    addW(this.head, sn);
  };
  // la combinaison déjà portée au démarrage reçoit aussi palmes et tuba
  try { if (g.player && (g.save?.suitOn || g.swimming)) g.player.setWetsuit(true); } catch { /* */ }

  W.__animPersosAPI = { surfaceAt, footfall, emote, startEat, goBench, st, splash, sparkles, heart, zed, ripple, toys };
  console.log('[anim-persos] prêt');
}
