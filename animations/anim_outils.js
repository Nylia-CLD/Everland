/* =====================================================================
   Petite Île à Deux — ANIMATIONS DES OUTILS ET DES RÉCOLTES  (anim-outils)
   ---------------------------------------------------------------------
   Module autonome, importé par game/src/main.ts (il est donc dans les 2 HTML
   produits par « npm run build » puis « node scripts_single.mjs »).
   Il ne remplace aucun fichier du jeu : il attend que le jeu soit lancé
   (window.__game, window.__Toy) puis enveloppe quelques méthodes :

     Toy.act / Toy.update      → gestes plus longs et plus lisibles
     game.dig                  → la pelle s'enfonce, la terre vole, le trou se creuse en 2 temps
     game.chop                 → élan, coup, tronc qui tremble, copeaux, feuilles,
                                 le bois TOMBE au sol (à ramasser), l'arbre abattu bascule
     game.hitRock              → éclats de pierre, poussière, l'objet sort du rocher
     game.usePole              → la perche se plante dans l'eau, on passe par-dessus
     game.useLadder / climbLadder / takeLadder
                               → on pose l'échelle, on grimpe barreau par barreau,
                                 en haut (ou en bas) on la reprend automatiquement
     game.startAim / shoot     → on tend l'élastique, la pierre part vite avec une traînée
     island.applyEdit('hole:') → le trou grandit / se rebouche progressivement (aussi pour l'autre joueur)

   OUTILS INTERCHANGEABLES : les gestes bougent les bras, le corps et le
   « toolSlot » (la main), jamais le modèle de l'outil lui-même. Les effets
   (bout de la pelle, fourche du lance-pierre, longueur de la perche) sont
   déduits de la boîte englobante du modèle tenu. Un futur modèle peut
   préciser, en coordonnées locales du modèle :
     userData.tip   = Vector3  bout actif (lame de pelle, fer de hache…)
     userData.forks = [Vector3, Vector3]  extrémités de la fourche (lance-pierre)
     userData.band  = [Object3D…]  pièces de l'élastique à cacher quand on tend
   Convention : la main est à l'origine, le manche suit l'axe +Y du modèle.
   ===================================================================== */
(function () {
  'use strict';
  var VERSION = 'anim-outils 2';
  if (window.__animOutils) return;
  window.__animOutils = VERSION;

  function boot() {
    var g = window.__game, Toy = window.__Toy;
    if (!g || !Toy || !g.player || !g.island || !g.scene || !g.started) return setTimeout(boot, 400);
    try { install(g, Toy); } catch (e) { console.error('[anim-outils] installation impossible', e); }
  }
  setTimeout(boot, 400);

  function install(g, Toy) {
    // ------------------------------------------------------------------
    // Classes three.js récupérées sur les objets du jeu (pas de 2e copie de three)
    // ------------------------------------------------------------------
    var V3 = g.pos.constructor, Group = g.player.root.constructor, Quat = g.player.root.quaternion.constructor;
    var Mesh = null, Mat = null, BufGeo = null, BufAttr = null;
    g.scene.traverse(function (o) {
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh) return;
      if (!Mesh && o.type === 'Mesh') Mesh = o.constructor;
      var m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!Mat && m && m.type === 'MeshStandardMaterial') Mat = m.constructor;
      var geo = o.geometry;
      if (geo && !BufGeo) { var C = geo.constructor; while (C && C.prototype && Object.getPrototypeOf(C.prototype) && Object.getPrototypeOf(C.prototype).isBufferGeometry) C = Object.getPrototypeOf(C); BufGeo = C; }
      if (geo && !BufAttr) { var a = geo.attributes && geo.attributes.position; if (a && a.isBufferAttribute && !a.isInterleavedBufferAttribute) BufAttr = a.constructor; }
    });
    if (!Mesh || !Mat || !BufGeo || !BufAttr) { console.warn('[anim-outils] classes three introuvables'); return; }
    var hAt = window.__hAt || function () { return 0; };
    var UP = new V3(0, 1, 0);

    // ------------------------------------------------------------------
    // petites géométries (faites ici, indépendantes du jeu)
    // ------------------------------------------------------------------
    function geoFrom(pos) { var gg = new BufGeo(); gg.setAttribute('position', new BufAttr(new Float32Array(pos), 3)); gg.computeVertexNormals(); return gg; }
    function boxGeo(w, h, d) {
      var x = w / 2, y = h / 2, z = d / 2, P = [], q = function (a, b, c, e) { P.push.apply(P, a.concat(b, c, a, c, e)); };
      var v = [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z], [-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z]];
      q(v[0], v[1], v[2], v[3]); q(v[5], v[4], v[7], v[6]); q(v[4], v[0], v[3], v[7]); q(v[1], v[5], v[6], v[2]); q(v[3], v[2], v[6], v[7]); q(v[4], v[5], v[1], v[0]);
      return geoFrom(P);
    }
    function icoGeo(r) {   // icosaèdre irrégulier : caillou, motte de terre
      var t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
      V = V.map(function (p) { var l = Math.hypot(p[0], p[1], p[2]) / (r * (0.8 + Math.random() * 0.4)); return [p[0] / l, p[1] / l, p[2] / l]; });
      var F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], P = [];
      F.forEach(function (f) { P.push.apply(P, V[f[0]].concat(V[f[1]], V[f[2]])); });
      return geoFrom(P);
    }
    function cylGeo(r, h, n) {   // cylindre de 0 à h sur +Y (élastique, traînées)
      var P = [];
      for (var k = 0; k < n; k++) {
        var a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832, c0 = Math.cos(a0) * r, s0 = Math.sin(a0) * r, c1 = Math.cos(a1) * r, s1 = Math.sin(a1) * r;
        P.push(c0, 0, s0, c0, h, s0, c1, h, s1, c0, 0, s0, c1, h, s1, c1, 0, s1);
      }
      return geoFrom(P);
    }
    var GEO = { chip: boxGeo(1, 1, 1), lump: icoGeo(1), leaf: boxGeo(1, 0.12, 0.7), puff: icoGeo(1), band: cylGeo(1, 1, 6) };
    var MATS = {};
    function mat(color, opts) {
      var key = color + JSON.stringify(opts || {});
      if (!MATS[key]) { var o = { color: color, roughness: 0.9, flatShading: true }; for (var k in opts) o[k] = opts[k]; MATS[key] = new Mat(o); }
      return MATS[key];
    }
    function mesh(geo, material) { var m = new Mesh(geo, material); m.castShadow = false; m.receiveShadow = false; return m; }

    // ------------------------------------------------------------------
    // moteur : particules + interpolations, une seule boucle
    // ------------------------------------------------------------------
    var parts = [], tweens = [], hooks = [];
    function spawn(o) {   // o: {geo, mat, pos, vel, size, life, grav, bounce, spin, drag, flutter, fadeGrow}
      var m = mesh(o.geo, o.mat); m.position.copy(o.pos); var s = o.size;
      if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]);
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); g.scene.add(m);
      parts.push({ m: m, v: o.vel || new V3(), sp: o.spin || new V3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12), t: 0, life: o.life || 1.2, grav: o.grav == null ? 9.8 : o.grav, bounce: o.bounce == null ? 0.3 : o.bounce, drag: o.drag || 0, flutter: o.flutter || 0, grow: o.grow || 0, s0: m.scale.clone(), floor: o.floor, landed: 0 });
      return m;
    }
    function tween(dur, fn, done) { tweens.push({ t: 0, dur: dur, fn: fn, done: done }); }
    var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
    var ease = function (x) { x = clamp(x); return x * x * (3 - 2 * x); };
    var seg = function (t, a, b) { return ease((t - a) / (b - a)); };
    var last = performance.now();
    function frame() {
      var now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i], m = p.m; p.t += dt;
        p.v.y -= p.grav * dt; if (p.drag) p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt));
        if (p.flutter) { p.v.x += Math.sin(p.t * 7 + i) * p.flutter * dt; p.v.z += Math.cos(p.t * 5 + i) * p.flutter * dt; }
        m.position.addScaledVector(p.v, dt);
        m.rotation.x += p.sp.x * dt; m.rotation.y += p.sp.y * dt; m.rotation.z += p.sp.z * dt;
        var fy = p.floor != null ? p.floor : hAt(m.position.x, m.position.z), r = m.scale.y * 0.5;
        if (p.grav > 0 && m.position.y < fy + r) {
          m.position.y = fy + r;
          if (p.v.y < -0.6 && p.bounce > 0) { p.v.y = -p.v.y * p.bounce; p.v.x *= 0.55; p.v.z *= 0.55; p.sp.multiplyScalar(0.5); }
          else { p.v.set(0, 0, 0); p.sp.set(0, 0, 0); }
        }
        var k = p.t / p.life;
        if (p.grow) { m.scale.copy(p.s0).multiplyScalar(1 + p.grow * k); m.material.opacity = 0.55 * (1 - k); }
        else if (k > 0.7) m.scale.copy(p.s0).multiplyScalar(Math.max(0.001, 1 - (k - 0.7) / 0.3));
        if (p.t >= p.life) { g.scene.remove(m); if (p.grow) m.material.dispose(); parts.splice(i, 1); }
      }
      for (var j = tweens.length - 1; j >= 0; j--) {
        var tw = tweens[j]; tw.t += dt; var e = clamp(tw.t / tw.dur);
        try { tw.fn(e, tw.t); } catch (err) { console.error('[anim-outils]', err); e = 1; }
        if (e >= 1) { tweens.splice(j, 1); if (tw.done) try { tw.done(); } catch (err) { console.error('[anim-outils]', err); } }
      }
      for (var h = 0; h < hooks.length; h++) try { hooks[h](dt); } catch (err) { console.error('[anim-outils]', err); }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    // effets réutilisables -------------------------------------------------
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function burst(at, n, o) {   // éclats / mottes qui sautent
      for (var k = 0; k < n; k++) {
        var a = (o.dir != null ? o.dir : Math.random() * 6.28) + rnd(-(o.spread || 3.14), o.spread || 3.14), sp = rnd(o.sp0 || 0.8, o.sp1 || 2.2);
        spawn({ geo: o.geo || GEO.chip, mat: o.mats ? o.mats[k % o.mats.length] : o.mat, pos: at.clone().add(new V3(rnd(-0.08, 0.08), rnd(0, 0.08), rnd(-0.08, 0.08))),
          vel: new V3(Math.sin(a) * sp, rnd(o.up0 || 1.8, o.up1 || 3.4), Math.cos(a) * sp), size: typeof o.size === 'function' ? o.size() : o.size || rnd(0.04, 0.07), life: o.life || rnd(0.9, 1.4), bounce: o.bounce, grav: o.grav, floor: o.floor });
      }
    }
    function puff(at, n, color, size) {   // nuage de poussière qui gonfle et s'efface
      for (var k = 0; k < n; k++) {
        var m = new Mat({ color: color, roughness: 1, transparent: true, opacity: 0.55, depthWrite: false });
        var a = Math.random() * 6.28;
        spawn({ geo: GEO.puff, mat: m, pos: at.clone().add(new V3(Math.cos(a) * 0.12, rnd(0.02, 0.12), Math.sin(a) * 0.12)), vel: new V3(Math.cos(a) * rnd(0.2, 0.6), rnd(0.2, 0.6), Math.sin(a) * rnd(0.2, 0.6)), size: (size || 0.12) * rnd(0.7, 1.2), life: rnd(0.5, 0.8), grav: 0, drag: 2, grow: 2.2, spin: new V3() });
      }
    }
    function splash(at, n) {
      burst(at, n, { geo: GEO.lump, mat: mat(0xbfe6ff, { roughness: 0.1, flatShading: false }), size: function () { return rnd(0.025, 0.05); }, up0: 2.2, up1: 3.8, sp0: 0.3, sp1: 1.2, life: 0.7, bounce: 0, floor: at.y - 0.4 });
    }
    var SPARK = mat(0xfff1b0, { emissive: 0xffc040, emissiveIntensity: 1.2 });
    var DIRT = [mat(0x6b4a2e), mat(0x5a3d25), mat(0x8a6040)], STONE = [mat(0x9a9a96), mat(0x7d7c78), mat(0xb4b1a8)], WOOD = [mat(0xc89a62), mat(0xa87a46), mat(0xe0c08a)];
    var LEAF = [mat(0x5f9a3c, { side: 2 }), mat(0x77b04a, { side: 2 }), mat(0x4c8434, { side: 2 })], LEAF_AUT = [mat(0xd98a2b, { side: 2 }), mat(0xc0582a, { side: 2 }), mat(0xe6b640, { side: 2 })];
    function leaves(tree, n, toward) {
      var p = tree.mesh.position, season = g.island && g.island.season; if (season === 'hiver' || (tree.data && (tree.data.kind === 'stump' || tree.data.kind === 'bamboo'))) return;
      var M = season === 'automne' ? LEAF_AUT : LEAF;
      for (var k = 0; k < n; k++) {
        var a = Math.random() * 6.28, r = rnd(0.3, 1.1);
        spawn({ geo: GEO.leaf, mat: M[k % 3], pos: new V3(p.x + Math.cos(a) * r, p.y + rnd(1.8, 3.0), p.z + Math.sin(a) * r), vel: new V3(toward.x * 0.3, rnd(-0.2, 0.4), toward.z * 0.3), size: rnd(0.07, 0.11), life: rnd(1.8, 2.6), grav: 1.1, drag: 1.5, flutter: 4, bounce: 0, spin: new V3(rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)) });
      }
    }

    // ------------------------------------------------------------------
    // lecture du modèle tenu (indépendant du dessin de l'outil)
    // ------------------------------------------------------------------
    function toolModel(toy) { return toy.toolSlot.children[0] || null; }
    function localBox(root, ref) {   // boîte englobante de root, dans le repère de ref (par défaut root)
      var mn = new V3(1e9, 1e9, 1e9), mx = new V3(-1e9, -1e9, -1e9), v = new V3();
      (ref || root).updateMatrixWorld(true); root.updateMatrixWorld(true);
      var inv = (ref || root).matrixWorld.clone().invert();
      root.traverse(function (o) {
        if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
        var a = o.geometry.attributes.position, M = inv.clone().multiply(o.matrixWorld), step = Math.max(1, Math.floor(a.count / 300));
        for (var i = 0; i < a.count; i += step) { v.fromBufferAttribute(a, i).applyMatrix4(M); mn.min(v); mx.max(v); }
      });
      return { min: mn, max: mx };
    }
    function toolInfo(toy) {   // mis en cache par modèle
      var t = toolModel(toy); if (!t) return null;
      if (t.userData.__ao) return t.userData.__ao;
      var b = localBox(t), ud = t.userData, info = { box: b };
      // bout actif : userData.tip, sinon l'extrémité la plus éloignée de la main sur le grand axe
      if (ud.tip) info.tip = ud.tip.clone();
      else {
        var ext = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z], ax = ext.indexOf(Math.max.apply(null, ext)), key = 'xyz'[ax];
        var c = b.min.clone().add(b.max).multiplyScalar(0.5); var hi = c.clone(), lo = c.clone(); hi[key] = b.max[key]; lo[key] = b.min[key];
        info.tip = hi.length() >= lo.length() ? hi : lo;
      }
      if (ud.forks) info.forks = ud.forks.map(function (f) { return f.clone(); });
      else { var top = b.max.y, cz = (b.min.z + b.max.z) / 2; info.forks = [new V3(b.min.x * 0.9, top - 0.01, Math.max(cz, -0.01)), new V3(b.max.x * 0.9, top - 0.01, Math.max(cz, -0.01))]; }
      ud.__ao = info; return info;
    }
    function toolWorld(toy, local) { var t = toolModel(toy); return t ? t.localToWorld(local.clone()) : toy.hand.getWorldPosition(new V3()); }
    // main gauche posée sur le manche (à frac de la longueur, depuis la main droite) : prise à deux mains
    var _q = null;
    function reachLeft(toy, target, w) {
      toy.root.updateMatrixWorld(true);
      var par = toy.armL.parent, sh = par.localToWorld(toy.armL.position.clone()), d = target.clone().sub(sh);
      if (d.lengthSq() < 1e-6) return;
      var pq = par.getWorldQuaternion(new Quat()).invert(); d.normalize().applyQuaternion(pq);
      _q = _q || new Quat(); _q.setFromUnitVectors(new V3(0, -1, 0), d);
      toy.armL.quaternion.slerp(_q, clamp(w));
    }
    function gripLeft(toy, frac, w) {
      var info = toolInfo(toy); if (!info || !toolModel(toy) || !toy.toolSlot.visible) return;
      toy.root.updateMatrixWorld(true);
      // modèle tenu au milieu du manche (userData.carry) : la main gauche prend le bout du manche (poignée) ; sinon à frac de la longueur
      var cy = toolModel(toy).userData.carry;
      var loc = cy != null ? info.tip.clone().setLength(Math.max(0.02, cy * 0.15)) : info.tip.clone().multiplyScalar(frac);
      reachLeft(toy, toolWorld(toy, loc), w);
    }
    function predictTip(toy, name, t) {   // où sera le bout de l'outil à l'instant t du geste
      var keep = toy.__ao, act = toy.anim.action; toy.__ao = { name: name, t: t - 1e-4 }; toy.anim.action = '';
      PROTO.update.call(toy, 1e-4); toy.root.updateMatrixWorld(true);
      var info = toolInfo(toy), w = info ? toolWorld(toy, info.tip) : toy.hand.getWorldPosition(new V3());
      toy.__ao = keep; toy.anim.action = act; return w;
    }
    function leftHand(toy) { return toy.armL.localToWorld(new V3(-0.04, -0.21, 0.02)); }

    // ------------------------------------------------------------------
    // GESTES (poses clés) — appliqués après l'animation d'origine
    // ------------------------------------------------------------------
    // clés : [temps, {aR, aL, aRz, aLz, tool, toolZ, bx, by, bpy, lL, lR, hx}]
    function kf(keys, t) {
      if (t <= keys[0][0]) return keys[0][1];
      for (var i = 0; i < keys.length - 1; i++) {
        var A = keys[i], B = keys[i + 1]; if (t > B[0]) continue;
        var x = clamp((t - A[0]) / (B[0] - A[0])), e = B[2] === 'in' ? x * x * x : B[2] === 'out' ? 1 - (1 - x) * (1 - x) * (1 - x) : ease(x), o = {};   // 'in' : le coup accélère jusqu'au choc ; 'out' : part vite et se pose
        for (var k in A[1]) o[k] = A[1][k] + ((B[1][k] != null ? B[1][k] : A[1][k]) - A[1][k]) * e;
        for (var k2 in B[1]) if (o[k2] == null) o[k2] = B[1][k2] * e;
        return o;
      }
      return keys[keys.length - 1][1];
    }
    function applyPose(toy, o, w) {   // w = poids (fondu d'entrée/sortie)
      w = w == null ? 1 : w; var L = function (cur, v) { return v == null ? cur : cur + (v - cur) * w; };
      toy.armR.rotation.x = L(toy.armR.rotation.x, o.aR); toy.armL.rotation.x = L(toy.armL.rotation.x, o.aL);
      toy.armR.rotation.z = L(toy.armR.rotation.z, o.aRz); toy.armL.rotation.z = L(toy.armL.rotation.z, o.aLz);
      if (o.tool != null) toy.toolSlot.rotation.x = L(toy.toolSlot.rotation.x, designRest(toy) + o.tool);
      if (o.toolZ != null) toy.toolSlot.rotation.z = L(toy.toolSlot.rotation.z, String(toy.tool || '').indexOf('can') === 0 ? 0 : o.toolZ);
      toy.body.rotation.x = L(toy.body.rotation.x, o.bx); toy.body.rotation.y = L(toy.body.rotation.y, o.by);
      if (o.bpy != null) toy.body.position.y += o.bpy * w;
      toy.legL.rotation.x = L(toy.legL.rotation.x, o.lL); toy.legR.rotation.x = L(toy.legR.rotation.x, o.lR);
      toy.head.rotation.x = L(toy.head.rotation.x, o.hx);
    }
    // les gestes sont réglés pour ces angles de repos ; si un nouveau modèle change toolRest, le geste garde la même direction d'outil
    function designRest(toy) { var k = String(toy.tool || ''); return k.indexOf('can') === 0 ? 0.1 : k === 'ladder' || k === 'pole' ? 1.25 : 1.3; }
    var REST = { aR: -0.35, aL: 0, aRz: 0.04, aLz: -0.04, tool: 0, toolZ: -0.22, bx: 0, by: 0, bpy: 0, lL: 0, lR: 0, hx: 0 };
    function R(o) { var r = {}; for (var k in REST) r[k] = REST[k]; for (var k2 in o) r[k2] = o[k2]; return r; }

    var POSES = {
      // PELLE : on lève, on plante (pied sur la lame), on fait levier, on jette la terre de côté
      dig: { dur: 1.1, grip: 0.4, slide: 1, keys: [
        [0, R({})],
        [0.22, R({ aR: -1.25, aL: -1.0, aLz: -0.2, tool: 1.65, bx: -0.12, by: 0.15, hx: -0.12 })],   // on soulève la pelle, lame tournée vers le sol
        [0.36, R({ aR: -0.6, aL: -0.5, tool: 0.95, bx: 0.25, bpy: -0.05, lR: -0.55, hx: 0.2 }), 'in'],   // on la plante en biais
        [0.46, R({ aR: -0.5, aL: -0.42, tool: 1.05, bx: 0.3, bpy: -0.07, lR: -0.15, hx: 0.22 })],   // le pied appuie : elle s'enfonce
        [0.64, R({ aR: -0.38, aL: -0.32, tool: 0.75, bx: 0.1, by: 0.1, hx: 0.05 }), 'out'],   // levier : la motte sort
        [0.8, R({ aR: -0.95, aL: -0.8, tool: 0.85, bx: 0.05, by: 0.7, hx: 0 })],   // on jette sur le côté
        [1.1, R({})]] },
      // HACHE : balayage horizontal (lisible de haut, la caméra du jeu est presque au-dessus) : élan sur le côté, coup sec, rebond
      chop: { dur: 0.95, grip: 0.18, edge: 1.5708, keys: [
        [0, R({})],
        [0.1, R({ aR: -0.6, aL: -0.5, tool: 0.6, by: -0.15, bpy: -0.02 })],   // anticipation : on se tasse, on tourne un peu
        [0.3, R({ aR: -1.75, aL: -1.4, aRz: 0.55, aLz: 0.25, tool: 1.05, by: 1.05, bx: -0.05, hx: -0.05 }), 'out'],   // grand élan sur le côté, hache à l'horizontale derrière
        [0.34, R({ aR: -1.75, aL: -1.4, aRz: 0.55, aLz: 0.25, tool: 1.05, by: 1.12, bx: -0.05, hx: -0.05 })],
        [0.4, R({ aR: -1.45, aL: -1.3, aRz: 0, aLz: 0.35, tool: 1.6, by: -0.35, bx: 0.12, bpy: -0.03 }), 'in'],   // balayage : le fer frappe le tronc
        [0.47, R({ aR: -1.4, aL: -1.25, aRz: 0.05, aLz: 0.3, tool: 1.55, by: -0.2, bx: 0.08 })],
        [0.62, R({ aR: -1.3, aL: -1.1, tool: 1.3, by: -0.1 })],
        [0.95, R({})]] },
      // PELLE sur un sol posé : la lame racle le sol devant
      scrape: { dur: 0.8, grip: 0.4, slide: 1, keys: [
        [0, R({})],
        [0.16, R({ aR: -0.9, aL: -0.7, tool: -0.1, bx: -0.08, by: 0.2 }), 'out'],
        [0.3, R({ aR: -0.4, aL: -0.35, tool: 0.55, bx: 0.3, bpy: -0.04, hx: 0.2 }), 'in'],
        [0.42, R({ aR: -0.55, aL: -0.5, tool: 0.45, bx: 0.2, by: -0.15 })],
        [0.8, R({})]] },
      // PELLE contre un arbre ou un mur : petit élan, la lame cogne de face, rebond
      jab: { dur: 0.8, grip: 0.4, slide: 1, keys: [
        [0, R({})],
        [0.16, R({ aR: -0.95, aL: -0.75, tool: 1.1, by: 0.45, bx: -0.08, bpy: 0.01 }), 'out'],
        [0.3, R({ aR: -1.45, aL: -1.25, tool: 1.7, by: -0.15, bx: 0.18, bpy: -0.02 }), 'in'],
        [0.4, R({ aR: -1.15, aL: -1.0, tool: 1.35, by: 0.15, bx: -0.12, hx: -0.1 })],
        [0.8, R({})]] },
      // ROCHER (pelle ou hache) : coup puis recul, mains qui vibrent
      recoil: { dur: 0.5, grip: 0.3, keys: [
        [0, R({ aR: -0.7, aL: -0.55, tool: 0.3, bx: 0.3 })],
        [0.12, R({ aR: -1.1, aL: -0.8, tool: -0.1, bx: -0.25, bpy: 0.02, hx: -0.2 })],
        [0.5, R({})]] },
      // FILET : armé sur le côté, grand balayage, le filet suit et se retourne
      swing: { dur: 0.8, grip: 0.22, keys: [
        [0, R({})],
        [0.22, R({ aR: -1.9, aL: -1.4, aRz: 0.65, aLz: 0.1, tool: -0.35, bx: -0.08, by: 0.65, hx: -0.1 })],
        [0.36, R({ aR: -1.35, aL: -1.1, aRz: 0.05, aLz: 0.2, tool: 0.25, bx: 0.18, by: -0.25 }), 'in'],
        [0.48, R({ aR: -1.15, aL: -0.9, aRz: -0.35, aLz: 0.3, tool: 0.55, bx: 0.3, by: -0.7, bpy: -0.03 })],
        [0.6, R({ aR: -1.05, aL: -0.8, aRz: -0.3, tool: 0.5, bx: 0.25, by: -0.6 })],
        [0.8, R({})]] },
      // ARROSOIR : bras tendu, on incline doucement, on balaie un peu les fleurs
      water: { dur: 1.55, wave: 1, keys: [
        [0, R({})],
        [0.25, R({ aR: -1.45, aL: -0.4, tool: 0.35, bx: -0.02 }), 'out'],   // on soulève l'arrosoir devant soi
        [0.45, R({ aR: -1.35, aL: -0.4, tool: 1.2, bx: 0.06, hx: 0.25 })],    // puis on le penche : le bec reste au-dessus du sol
        [1.25, R({ aR: -1.3, aL: -0.4, tool: 1.25, bx: 0.06, hx: 0.25 })],
        [1.55, R({})]] },
      // CANNE : on arme au-dessus de l'épaule, coup de fouet vers l'avant, on garde la canne tendue
      cast: { dur: 0.7, grip: 0.12, keys: [
        [0, R({})],
        [0.28, R({ aR: -2.8, aL: -2.4, aRz: 0.15, tool: -0.7, bx: -0.2, by: 0.25, hx: -0.15 })],
        [0.4, R({ aR: -1.0, aL: -0.9, aRz: 0.05, tool: 0.25, bx: 0.18, by: -0.08 }), 'in'],
        [0.52, R({ aR: -0.75, aL: -0.65, tool: 0.05, bx: 0.1 })],
        [0.7, R({ aR: -0.8, aL: -0.6, tool: 0, bx: 0.04 })]] },
      // ÉCHELLE : on la pousse vers le haut contre la falaise
      ladderPush: { dur: 0.85, keys: [
        [0, R({})],
        [0.25, R({ aR: -1.3, aL: -1.3, aRz: 0.1, aLz: -0.1, bx: 0.1 })],
        [0.6, R({ aR: -2.4, aL: -2.4, aRz: 0.15, aLz: -0.15, bx: -0.1, hx: -0.3 })],
        [0.85, R({})]] },
      // ÉCHELLE : on la tire vers soi et on la reprend
      ladderPull: { dur: 0.8, keys: [
        [0, R({})],
        [0.2, R({ aR: -1.7, aL: -1.7, aRz: 0.1, aLz: -0.1, bx: 0.25 })],
        [0.55, R({ aR: -1.0, aL: -1.0, bx: -0.12, bpy: 0.02 })],
        [0.8, R({})]] },
      // LANCE-PIERRE : relâché (après le tir)
      shoot: { dur: 0.55, keys: [
        [0, R({ aR: -1.5, aL: -1.15, aLz: -0.25, tool: 1.5, toolZ: 0, bx: -0.08 })],
        [0.08, R({ aR: -1.55, aL: -0.55, aLz: -0.7, tool: 1.55, toolZ: 0, bx: 0.05 })],
        [0.55, R({})]] }
    };
    // poses continues (pilotées par une phase 0..1 ou par le temps)
    function climbPose(toy, t, w) {
      var s = Math.sin(t * 9);
      applyPose(toy, { aR: -2.55 + s * 0.45, aL: -2.55 - s * 0.45, aRz: 0.15, aLz: -0.15, lL: -0.5 - s * 0.45, lR: -0.5 + s * 0.45, bx: -0.05, hx: -0.25 }, w);
      toy.body.position.y += Math.abs(s) * 0.03 * w;
    }
    function vaultPose(toy, p) {   // p = avancement du saut 0..1
      var run = seg(p, 0, 0.2), sw = seg(p, 0.2, 0.55), over = seg(p, 0.55, 0.8), land = seg(p, 0.85, 1);
      var w = 1 - land, ph = p * 30;
      var o = {
        aR: -1.1 * run * (1 - sw) - 2.7 * sw * (1 - over) - 1.6 * over, aL: -0.9 * run * (1 - sw) - 2.5 * sw * (1 - over) - 1.4 * over,
        aRz: 0.15 * sw, aLz: -0.15 * sw,
        lL: run < 1 ? Math.sin(ph) * 0.7 : -1.2 * sw * (1 - over) - 0.3 * over, lR: run < 1 ? -Math.sin(ph) * 0.7 : -0.8 * sw * (1 - over) - 0.5 * over,
        bx: 0.2 * run * (1 - sw) - 0.45 * sw * (1 - over) + 0.25 * over, hx: -0.3 * sw * (1 - over)
      };
      applyPose(toy, o, w); toy.body.position.y += -0.1 * Math.sin(land * Math.PI);
    }
    function aimPose(toy, t, pitch) {   // tenir le lance-pierre à bout de bras, tirer l'élastique
      var pull = seg(t, 0.1, 0.55), lift = (pitch - 0.4) * 0.6, aR = Math.max(-2.85, -2.15 - lift);   // bras levés au-dessus de la tête : le lance-pierre se voit de dos (la grosse tête le cachait)
      applyPose(toy, { aR: aR, aL: aR + 0.35 + 0.3 * pull, aRz: 0.4, aLz: -0.15 - 0.2 * pull, bx: -0.05 - 0.1 * pull - lift * 0.15, by: -0.15 * pull, hx: -lift * 0.5 }, seg(t, 0, 0.15));
      toy.toolSlot.rotation.x = -aR; toy.toolSlot.rotation.z = 0;   // fourche droite vers le ciel quel que soit l'angle du bras
      var info = toolInfo(toy); if (!info) return;   // la main gauche tient la pochette et tire vers la poitrine
      toy.root.updateMatrixWorld(true);
      var f1 = toolWorld(toy, info.forks[0]), f2 = toolWorld(toy, info.forks[1]), mid = f1.add(f2).multiplyScalar(0.5);
      var back = new V3(0, 0, -1).applyQuaternion(toy.root.getWorldQuaternion(new Quat()));
      reachLeft(toy, mid.addScaledVector(back, 0.06 + 0.2 * pull).add(new V3(0, -0.02 * pull, 0)), seg(t, 0, 0.2));
    }

    // états par personnage : toy.__ao = { name, t, dur, loop }
    var PROTO = Toy.prototype, origAct = PROTO.act, origUpdate = PROTO.update;
    PROTO.act = function (a) {
      origAct.call(this, a);
      if (POSES[a]) this.__ao = { name: a, t: 0 };
      else if (a === 'raise' && this === g.player && g.aim) this.__ao = { name: 'aim', t: 0 };
      else if (a === 'climb' && this !== g.player) this.__ao = { name: 'climbR', t: 0 };    // l'autre joueur
      else if (a === 'vault' && this !== g.player) this.__ao = { name: 'vaultR', t: 0 };
      else if (a === 'climb' || a === 'vault') { /* piloté par le déplacement local */ }
      else this.__ao = null;
    };
    PROTO.update = function (dt) {
      origUpdate.call(this, dt);
      var Rz = this.__rise;
      if (Rz && this.held) {
        Rz.t += dt; var u = seg(Rz.t, 0, 0.5), to = new V3(0, this.held.position.y, 0.05);   // y : fixé chaque image par le geste « showoff »
        this.held.position.lerpVectors(Rz.from, to, u); this.held.position.y += Math.sin(u * Math.PI) * 0.45;
        this.held.scale.copy(Rz.s).multiplyScalar(0.35 + 0.65 * u); this.held.rotation.y += dt * 9 * (1 - u);
        if (Rz.t >= 0.5) { this.held.scale.copy(Rz.s); this.held.position.set(0, this.held.position.y, 0.05); this.__rise = null; }
      } else if (Rz) this.__rise = null;
      var S = this.__ao;
      if (!S) { var t0 = this.toolSlot && this.toolSlot.children[0]; if (t0 && t0.userData.carry && t0.position.y !== -t0.userData.carry) t0.position.y = -t0.userData.carry; return; }   // geste interrompu : la main revient au milieu du manche
      if (S.hold > 0) S.hold -= dt; else S.t += dt;   // petit arrêt au moment du choc (hitStop)
      try {
        if (S.name === 'aim') { if (this !== g.player || !g.aim) { this.__ao = null; return; } aimPose(this, S.t, g.aim.pitch); return; }
        if (S.name === 'climbL') { climbPose(this, S.t, S.w == null ? 1 : S.w); return; }
        if (S.name === 'vaultL') { vaultPose(this, S.p || 0); return; }
        if (S.name === 'climbR') { climbPose(this, S.t, 1 - seg(S.t, 1.0, 1.2)); if (S.t > 1.2) this.__ao = null; return; }
        if (S.name === 'vaultR') { vaultPose(this, clamp(S.t / 1.5)); if (S.t > 1.5) this.__ao = null; return; }
        var P = POSES[S.name]; if (!P) { this.__ao = null; return; }
        var tm = this.toolSlot.children[0], cy = tm && tm.userData.carry;
        if (S.t >= P.dur) { if (cy) tm.position.y = -cy; if (tm && tm.userData.spin != null) tm.rotation.y = tm.userData.spin; this.__ao = null; this.toolSlot.rotation.x = this.toolRest; this.toolSlot.rotation.z = (this.tool || '').indexOf('can') === 0 ? 0 : -0.22; return; }
        var w = Math.min(seg(S.t, 0, 0.09), 1 - seg(S.t, P.dur - 0.16, P.dur));   // fondu d'entrée et de sortie : aucun à-coup
        var pose = kf(P.keys, S.t);
        if (P.wave && S.t > 0.45 && S.t < 1.25) { var wk = Math.sin((S.t - 0.45) / 0.8 * Math.PI); pose = Object.assign({}, pose); pose.by = Math.sin((S.t - 0.45) * 7) * 0.22 * wk; pose.toolZ = Math.sin((S.t - 0.45) * 7) * 0.1 * wk; }
        applyPose(this, pose, w);
        if (cy && P.slide) tm.position.y = -cy * (1 - w);
        if (tm && tm.userData.spin != null && P.edge != null) tm.rotation.y = tm.userData.spin + ((window.__aoEdge != null ? window.__aoEdge : P.edge) - tm.userData.spin) * w;   // le tranchant mène pendant le coup   // la main glisse jusqu'à la poignée pendant le geste : la lame va plus loin devant
        if (P.grip) gripLeft(this, P.grip, w);
      } catch (e) { this.__ao = null; console.error('[anim-outils]', e); }
    };

    // ARROSOIR PORTÉ : avant-bras relevé, et le bras compense le rebond du corps pour que la main reste à ~40 cm du sol.
    // Posé en tout dernier (après l'animation des persos, qui fait rebondir le corps) : on enveloppe Toy.update une fois tout chargé.
    function canCarry(toy) {
      if (toy.__ao || String(toy.tool || '').indexOf('can') !== 0 || !toy.toolSlot || !toy.root.parent) return;
      toy.armR.rotation.x = -1.3;
      toy.root.updateMatrixWorld(true);
      var hw = toy.hand.getWorldPosition(new V3()), dy = 0.42 - (hw.y - hAt(hw.x, hw.z));
      toy.armR.rotation.x -= clamp(dy / 0.2, -0.3, 0.7);
      toy.toolSlot.rotation.x = toy.toolRest - toy.armR.rotation.x - 0.35;   // l'arrosoir garde son inclinaison
    }
    setTimeout(function () { var u = PROTO.update; PROTO.update = function (dt) { u.call(this, dt); try { canCarry(this); } catch (e) { } }; }, 1500);
    var GP = Object.getPrototypeOf(g), IP = Object.getPrototypeOf(g.island);
    var origShowOff = GP.showOff;
    if (origShowOff) GP.showOff = function () {
      var r = origShowOff.apply(this, arguments), F = this.__aoFind, P = this.player;
      if (F && performance.now() - F.t < 1500 && P && P.held) {   // l'objet déterré sort du trou en tournant et vole jusqu'aux mains
        this.__aoFind = null; P.root.updateMatrixWorld(true);
        P.__rise = { from: P.body.worldToLocal(F.at.clone()), t: 0, s: P.held.scale.clone() };
      }
      return r;
    };
    function setBusy(ms) { g.busy = true; clearTimeout(g.__aoBusy); g.__aoBusy = setTimeout(function () { g.busy = false; }, ms); }
    function sfx(n) { try { g.sfx.play(n); } catch (e) { } }

    // ------------------------------------------------------------------
    // « JUS » : petit arrêt au moment du choc, caméra qui tremble, sons riches
    // ------------------------------------------------------------------
    function hitStop(toy, s) { var S = toy && toy.__ao; if (S) S.hold = Math.max(S.hold || 0, s); }
    var shakeA = 0, shakeT = 0, shakeOff = null;
    function camShake(a) { if (a > shakeA * Math.exp(-shakeT * 9)) { shakeA = a; shakeT = 0; } }
    var origCam = GP.updateCamera;
    GP.updateCamera = function (dt) {
      var c = this.camera;
      if (shakeOff && c) { c.position.sub(shakeOff); shakeOff = null; }   // on enlève l'écart d'avant : la caméra ne dérive jamais
      var r = origCam.apply(this, arguments);
      if (shakeA > 0 && c && !this.aim) {
        shakeT += dt || 0.016; var k = shakeA * Math.exp(-shakeT * 9);
        if (shakeT > 0.6) shakeA = 0;
        else { shakeOff = new V3(Math.sin(shakeT * 61) * k, Math.sin(shakeT * 47 + 1) * k * 0.7, Math.cos(shakeT * 53) * k); c.position.add(shakeOff); }
      }
      return r;
    };
    // les bruitages d'origine joués trop tôt (au début du geste) sont remplacés par des sons calés sur le choc
    var muteUntil = {};
    function muteSfx(names, ms) { var t = performance.now() + ms; names.forEach(function (n) { muteUntil[n] = t; }); }
    try {
      var SP = Object.getPrototypeOf(g.sfx), origPlay = SP.play;
      SP.play = function (n) { if (muteUntil[n] && performance.now() < muteUntil[n]) return; return origPlay.apply(this, arguments); };
    } catch (e) { }
    var SND = (function () {
      function C() { var s = g.sfx; if (!s || !s.on) return null; var c = s.ensure && s.ensure(); return c && s.master ? c : null; }
      function env(gn, t, a, v, d) { gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(v, t + a); gn.gain.exponentialRampToValueAtTime(0.0005, t + d); }
      function osc(type, f, f2, d, v, delay) {
        var c = C(); if (!c) return; var t = c.currentTime + (delay || 0), o = c.createOscillator(), gn = c.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
        env(gn, t, 0.004, v, d); o.connect(gn).connect(g.sfx.master); o.start(t); o.stop(t + d + 0.05);
      }
      var nb = null;
      function nz(type, f, f2, q, d, v, delay, a) {
        var c = C(); if (!c) return; var t = c.currentTime + (delay || 0);
        if (!nb) { nb = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate); var A = nb.getChannelData(0); for (var i = 0; i < A.length; i++) A[i] = Math.random() * 2 - 1; }
        var s = c.createBufferSource(); s.buffer = nb; var fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q || 1;
        fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d);
        var gn = c.createGain(); env(gn, t, a || 0.003, v, d); s.connect(fl).connect(gn).connect(g.sfx.master); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
      }
      return {
        thock: function () { var p = rnd(0.92, 1.08); osc('sine', 190 * p, 95 * p, 0.18, 0.45); osc('triangle', 420 * p, 260 * p, 0.06, 0.18); nz('bandpass', 1800, 600, 1.2, 0.07, 0.35); nz('lowpass', 500, 200, 0.7, 0.12, 0.25, 0.01); },
        crunch: function () { nz('lowpass', 900, 250, 0.8, 0.22, 0.5); for (var k = 0; k < 5; k++) nz('bandpass', rnd(1500, 3500), null, 3, 0.03, 0.12, 0.02 + k * rnd(0.015, 0.03)); osc('sine', 110, 60, 0.12, 0.25); },
        clank: function () { var p = rnd(0.95, 1.05); osc('triangle', 1250 * p, 1150 * p, 0.25, 0.18); osc('sine', 1870 * p, null, 0.18, 0.12); osc('sine', 2760 * p, null, 0.1, 0.07); nz('highpass', 3000, null, 0.7, 0.05, 0.25); osc('sine', 160, 80, 0.1, 0.25); },
        swish: function (v, d) { nz('bandpass', 500, 3000, 1.4, d || 0.22, v || 0.22, 0, 0.08); },
        twang: function () { osc('sawtooth', 220, 110, 0.25, 0.07); osc('sine', 440, 200, 0.18, 0.12); nz('highpass', 2500, null, 1, 0.04, 0.2); },
        stretch: function () { osc('sawtooth', 80, 130, 0.45, 0.03); nz('bandpass', 900, 1400, 4, 0.45, 0.04); },
        pour: function (d) { nz('bandpass', 2600, 1800, 0.8, d, 0.12, 0, 0.15); for (var k = 0; k < 8; k++) osc('sine', rnd(700, 1300), rnd(1500, 2300), 0.05, 0.035, 0.15 + k * d / 9); },
        plop: function (i) { var f = 520 * Math.pow(1.122, (i || 0) % 8); osc('sine', f, f * 1.8, 0.09, 0.2); osc('triangle', f * 2, null, 0.05, 0.05, 0.03); },
        thud: function () { osc('sine', 90, 40, 0.45, 0.6); nz('lowpass', 400, 120, 0.7, 0.5, 0.4); },
        creak: function () { osc('sawtooth', 72, 52, 0.8, 0.05); nz('bandpass', 700, 450, 6, 0.8, 0.07); },
        splash: function () { nz('bandpass', 1200, 400, 0.8, 0.5, 0.4); for (var k = 0; k < 6; k++) osc('sine', rnd(500, 900), rnd(1200, 2000), 0.06, 0.05, 0.05 + k * 0.05); },
        knock: function () { osc('triangle', 300, 180, 0.08, 0.25); nz('bandpass', 1200, null, 2, 0.04, 0.2); },
        toc: function () { osc('sine', 180, 120, 0.09, 0.4); osc('triangle', 360, 240, 0.05, 0.12); nz('lowpass', 900, 400, 1, 0.06, 0.25); },
        scrape: function () { nz('bandpass', 1800, 900, 2.5, 0.22, 0.2, 0, 0.01); nz('highpass', 3500, null, 1, 0.12, 0.08, 0.03); },
        snowy: function () { nz('highpass', 3000, 2000, 0.8, 0.3, 0.16, 0, 0.03); nz('lowpass', 600, 300, 1, 0.1, 0.12); },
        nope: function () { osc('triangle', 440, null, 0.09, 0.12); osc('triangle', 330, null, 0.14, 0.12, 0.11); },
        sandy: function () { nz('highpass', 2200, 3200, 0.7, 0.28, 0.22, 0, 0.02); nz('bandpass', 700, 400, 1, 0.12, 0.15); for (var k = 0; k < 6; k++) nz('highpass', rnd(3000, 5000), null, 1, 0.02, 0.06, 0.04 + k * rnd(0.02, 0.04)); },
        rustle: function () { nz('highpass', 2500, 4000, 0.6, 0.35, 0.1, 0, 0.05); }
      };
    })();
    function snd(n, a, b) { try { (window.__aoSndLog = window.__aoSndLog || []).push({ n: n, t: performance.now() }); if (window.__aoSndLog.length > 200) window.__aoSndLog.shift(); SND[n](a, b); } catch (e) { } }   // __aoSndLog : les bots peuvent compter ces sons (ils ne passent pas par g.sfx)

    // ------------------------------------------------------------------
    // PELLE — le trou se creuse en deux pelletées
    // ------------------------------------------------------------------
    var holeAnim = {}, lastSurface = '';   // clé 'hole:i,j' → instant du coup de pelle qui l'a créé / rebouché
    var origDig = GP.dig;
    var SAND = [mat(0xe8d4a0), mat(0xd9c08a), mat(0xf2e2b8)], SNOW = [mat(0xffffff), mat(0xeef4fb), mat(0xdde8f2)], GRASS = [mat(0x7fb34f), mat(0x6a9e3e), mat(0x93c25e)];
    // ce que la lame va toucher : terre, sable, eau, souche, arbre, caillou ou mur (tout le reste : sol posé, bâtiment, muret…)
    function digSurface(me, fc) {
      var I = me.island, M = window.__map, k;
      if (me.nearest(['rock'], 1.5)) return 'rock';
      try { k = M.idx(fc.i, fc.j); } catch (e) { return 'dirt'; }
      var key = fc.i + ',' + fc.j, tr = I.things.get('tree:' + key), c = M.cell[k];
      if (tr && tr.data && tr.data.kind === 'stump') return 'stump';
      if (tr || (!I.things.get('hole:' + key) && me.nearest(['tree'], 0.75))) return 'tree';
      if (c === 'sea' || c === 'river' || c === 'pond' || c === 'water') return 'water';
      if (c === 'ramp') return 'dirt';
      var soft = c === 'sand' ? 'sand' : 'dirt';
      var snowy = I.season === 'hiver' || !!(I.theme && I.theme.ground === 'snow');   // même règle que le sol (terrain.ts)
      if (c === 'grass' && snowy) soft = 'snow';
      if (['dig:', 'money:', 'bush:', 'plant:', 'hole:'].some(function (p) { return I.things.get(p + key); })) return soft;
      if (I.things.get('path:' + key)) return 'path';
      if ((c === 'grass' || c === 'sand') && I.occ[k] === 0) return soft;
      return 'wall';
    }
    GP.dig = function () {
      if (this.interior) return origDig.apply(this, arguments);
      var fc = this.frontCell(1), surf = digSurface(this, fc), at = null, me = this;
      try { at = this.island.at(fc.i, fc.j).clone(); } catch (e) { }
      var key = 'hole:' + fc.i + ',' + fc.j; holeAnim[key] = performance.now();
      if (surf !== 'rock') muteSfx(['dig'], 900);
      if (at && this.island.things.get('dig:' + fc.i + ',' + fc.j)) {   // endroit à fossile : l'objet sort du trou (voir showOff)
        this.__aoFind = { at: at.clone(), t: performance.now() };
        var fa = at.clone(); fa.y = hAt(fa.x, fa.z) + 0.05;
        setTimeout(function () { burst(fa, 10, { mats: DIRT, geo: GEO.lump, size: function () { return rnd(0.03, 0.05); }, up0: 1.6, up1: 2.8, sp0: 0.4, sp1: 1.2 });
          for (var n = 0; n < 8; n++) spawn({ geo: GEO.chip, mat: SPARK, pos: fa.clone(), vel: new V3(rnd(-0.8, 0.8), rnd(1.2, 2.4), rnd(-0.8, 0.8)), size: 0.018, life: 0.5, grav: 2, bounce: 0 }); }, 520);
      }
      var r = origDig.apply(this, arguments);
      lastSurface = surf;
      if (surf === 'rock') return r;   // le rocher a ses propres effets (hitRock)
      var f = this.dir(), side = new V3(f.z, 0, -f.x);
      // ARBRE ou MUR : la lame cogne de face et rebondit (on ne creuse pas)
      if (surf === 'tree' || surf === 'wall' || surf === 'path') {
        this.player.act(surf === 'path' ? 'scrape' : 'jab'); setBusy(780);
        var tree = surf === 'tree' ? (this.island.things.get('tree:' + fc.i + ',' + fc.j) || this.nearest(['tree'], 0.9)) : null;
        var pathCol = null;
        if (surf === 'path') { try { var pm = me.island.things.get('path:' + fc.i + ',' + fc.j).mesh, mm = null; pm.traverse(function (o) { if (!mm && o.isMesh && o.material && o.material.color) mm = o.material; }); if (mm) pathCol = mat(mm.color.getHex()); } catch (e) { } }
        setTimeout(function () { snd('swish', 0.14, 0.12); }, 150);
        setTimeout(function () {
          var hit;
          if (tree) { var h = trunkHit(tree, me.pos); hit = h.at; hit.y = me.pos.y + 0.55; }
          else if (surf === 'path') { hit = at ? at.clone() : me.pos.clone().addScaledVector(f, 0.8); hit.y = hAt(hit.x, hit.z) + 0.03; }
          else { hit = me.pos.clone().addScaledVector(f, 0.62); hit.y = me.pos.y + 0.55; }
          var back = Math.atan2(-f.x, -f.z);
          if (tree) {
            snd('knock'); snd('thock');
            shakeTree(tree, me.pos, 0.06); leaves(tree, 6, f.clone().negate());
            burst(hit, 5, { mats: WOOD, size: function () { return rnd(0.02, 0.035); }, dir: back, spread: 1.2, sp0: 0.8, sp1: 1.6, up0: 0.8, up1: 1.8 });
          } else if (surf === 'path') {   // la lame racle le sol posé : petits éclats de sa couleur, raclement
            snd('scrape');
            burst(hit, 6, { mats: pathCol ? [pathCol] : STONE, size: function () { return rnd(0.012, 0.025); }, dir: back, spread: 1.4, sp0: 0.5, sp1: 1.2, up0: 0.5, up1: 1.2 });
          } else {   // mur : toc mat, petite poussière, aucune trace
            snd('toc');
            puff(hit, 3, 0xe2dccd, 0.07);
          }
          hitStop(me.player, 0.07); camShake(0.04);
        }, 300);
        return r;
      }
      if (surf === 'water') {   // eau : on ne creuse pas, petit « non » de la tête et son de refus
        this.player.act('no'); snd('nope'); setBusy(700); return r;
      }
      setBusy(1050);
      if (!at) return r;
      at.y = hAt(at.x, at.z) + 0.02;
      if (surf !== 'water') {
        // on se place à côté du trou pour que la lame tombe pile dedans (mesuré sur l'outil tenu, quel que soit son modèle)
        try {
          var tip = predictTip(this.player, 'dig', 0.42), off = new V3(at.x - tip.x, 0, at.z - tip.z), L = off.length();
          if (L > 0.05 && L < 1.2) {
            var p0 = this.pos.clone(), p1 = p0.clone().add(off); p1.y = hAt(p1.x, p1.z);
            if (Math.abs(p1.y - p0.y) < 0.3 && this.island.canStand(p1.x, p1.z, p1.y, false).ok)
              tween(0.3, function (e) { if (!me.busy) return; me.pos.lerpVectors(p0, p1, ease(e)); me.player.root.position.copy(me.pos); });
          }
        } catch (e) { }
      }
      var blade = function () { return me.player ? toolWorld(me.player, (toolInfo(me.player) || {}).tip || new V3()) : at; };
      var sand = surf === 'sand' || surf === 'snow', M3 = surf === 'snow' ? SNOW : sand ? SAND : DIRT;
      setTimeout(function () {
        if (surf === 'water') return;
        if (surf === 'sand') {   // le sable gicle en pluie fine, poussière claire, son doux
          burst(at, 14, { mats: SAND, geo: GEO.lump, size: function () { return rnd(0.018, 0.034); }, up0: 1.4, up1: 2.8, sp0: 0.4, sp1: 1.4, bounce: 0.05 });
          puff(at, 4, 0xf0e2bc, 0.12); snd('sandy'); hitStop(me.player, 0.03); camShake(0.012);
        } else if (surf === 'snow') {   // neige : poudre blanche, crissement doux
          burst(at, 12, { mats: SNOW, geo: GEO.lump, size: function () { return rnd(0.02, 0.04); }, up0: 1.2, up1: 2.4, sp0: 0.3, sp1: 1.2, bounce: 0 });
          puff(at, 5, 0xffffff, 0.13); snd('snowy'); hitStop(me.player, 0.03); camShake(0.012);
        } else {
          burst(at, 7, { mats: DIRT, geo: GEO.lump, size: function () { return rnd(0.035, 0.06); }, up0: 1.2, up1: 2.4, sp0: 0.3, sp1: 1.0 });
          burst(at, 5, { mats: GRASS, geo: GEO.leaf, size: function () { return rnd(0.03, 0.05); }, up0: 1.0, up1: 2.0, sp0: 0.3, sp1: 0.9, bounce: 0 });   // brins d'herbe
          puff(at, 3, 0xb89a74, 0.1); snd('crunch'); hitStop(me.player, 0.05); camShake(0.025);
          if (surf === 'stump') burst(at.clone().setY(at.y + 0.2), 6, { mats: WOOD, size: function () { return rnd(0.03, 0.05); }, up0: 1.4, up1: 2.4, sp0: 0.5, sp1: 1.3 });
        }
      }, 360);
      if (surf === 'water') return r;
      // motte (terre) ou poignée de sable sur la lame pendant le levier, puis lancée sur le tas
      var clod = null;
      setTimeout(function () { clod = mesh(GEO.lump, M3[0]); clod.scale.setScalar(sand ? 0.06 : 0.07); g.scene.add(clod); }, 470);
      tween(0.85, function () { if (clod && clod.parent) { clod.position.copy(blade()); clod.position.y += 0.05; } }, null);
      setTimeout(function () {
        if (!clod) return; g.scene.remove(clod); snd('swish', 0.12, 0.18);
        var v = side.clone().multiplyScalar(1.4).add(f.clone().multiplyScalar(0.3)); v.y = 2.4;
        if (sand) {   // le sable s'éparpille en filet au lieu d'une motte
          for (var k = 0; k < 12; k++) spawn({ geo: GEO.lump, mat: M3[k % 3], pos: blade(), vel: v.clone().multiplyScalar(rnd(0.6, 1.05)).add(new V3(rnd(-0.25, 0.25), rnd(-0.4, 0.2), rnd(-0.25, 0.25))), size: rnd(0.018, 0.03), life: 0.8, bounce: 0.05 });
          return;
        }
        spawn({ geo: GEO.lump, mat: DIRT[1], pos: blade(), vel: v, size: 0.08, life: 0.9, bounce: 0.15 });
        for (var k2 = 0; k2 < 4; k2++) spawn({ geo: GEO.lump, mat: DIRT[k2 % 3], pos: blade(), vel: v.clone().add(new V3(rnd(-0.4, 0.4), rnd(-0.3, 0.5), rnd(-0.4, 0.4))), size: rnd(0.03, 0.05), life: 0.9 });
      }, 800);
      return r;
    };
    // le trou apparaît petit puis grandit au rythme des pelletées (et se rebouche de même)
    var origApply = IP.applyEdit;
    // un trou creusé dans le sable est couleur sable (avant : terre marron sur la plage)
    var SANDC = null;
    function sandTint(isl, key) {
      var th = isl.things.get(key), M = window.__map; if (!th || !th.mesh || !M) return;
      var ij = key.slice(5).split(','), k = M.idx(+ij[0], +ij[1]), snowy = isl.season === 'hiver' || !!(isl.theme && isl.theme.ground === 'snow');
      var tint = M.cell[k] === 'sand' ? SAND[0].color : M.cell[k] === 'grass' && snowy ? SNOW[1].color : null;   // trou couleur sable, ou neige tassée en hiver
      if (!tint || th.mesh.userData.__aoSand) return;
      th.mesh.userData.__aoSand = 1; SANDC = tint.clone();
      th.mesh.traverse(function (o) {
        if (!o.isMesh || !o.material || !o.material.color) return;
        o.material = o.material.clone(); var c = o.material.color, l = (c.r + c.g + c.b) / 3;
        c.copy(SANDC).multiplyScalar(Math.min(1.1, 0.55 + l * 1.4));   // garde le relief (creux plus sombre), en couleur sable
      });
    }
    IP.applyEdit = function (key, val) {
      var isHole = typeof key === 'string' && key.indexOf('hole:') === 0;
      if (!isHole) return origApply.apply(this, arguments);
      var before = this.things.get(key), t0 = holeAnim[key] || 0, now = performance.now();
      var remoteDig = false;
      if (g.remotes && now - t0 > 1500) g.remotes.forEach(function (r) { var a = r.toy && r.toy.__ao; if (a && a.name === 'dig' && a.t < 0.6) remoteDig = true; });
      var live = now - t0 < 1500 || remoteDig; if (remoteDig) t0 = now;
      var res = origApply.apply(this, arguments);
      try { if (val) sandTint(this, key); } catch (e) { }
      if (!live || g.island !== this) return res;
      var el0 = (now - t0) / 1000;
      if (val && !before) {   // creuser
        var th = this.things.get(key); if (!th || !th.mesh) return res;
        var m = th.mesh, kids = m.children.slice(), s0 = kids.map(function (c) { return c.scale.clone(); });
        var f = function (e, t) {
          var T = el0 + t, a = 0.05 + 0.5 * seg(T, 0.36, 0.46) + 0.45 * seg(T, 0.6, 0.74), b = 0.02 + 0.4 * seg(T, 0.46, 0.6) + 0.58 * seg(T, 0.85, 1.0);
          kids.forEach(function (c, i) { var k = i === 0 || kids.length === 1 ? a : b; c.scale.set(s0[i].x * k, s0[i].y * Math.max(0.2, k), s0[i].z * k); });
        };
        f(0, 0); tween(Math.max(0.05, 1.05 - el0), f, function () { kids.forEach(function (c, i) { c.scale.copy(s0[i]); }); });
      } else if (!val && before && before.mesh) {   // reboucher : le tas retourne dans le trou
        var gm = before.mesh; g.scene.add(gm);
        var k2 = gm.children.slice(), z0 = k2.map(function (c) { return c.scale.clone(); }), pos = gm.position.clone();
        tween(Math.max(0.05, 1.0 - el0), function (e, t) {
          var T = el0 + t, a = 1 - 0.5 * seg(T, 0.34, 0.44) - 0.5 * seg(T, 0.62, 0.76), b = 1 - seg(T, 0.3, 0.6);
          k2.forEach(function (c, i) { var k = i === 0 || k2.length === 1 ? a : b; c.scale.set(z0[i].x * Math.max(0.001, k), z0[i].y * Math.max(0.001, k), z0[i].z * Math.max(0.001, k)); });
        }, function () { g.scene.remove(gm); k2.forEach(function (c, i) { c.scale.copy(z0[i]); }); });
        var closeM = gm.userData.__aoSand ? (window.__map && window.__map.cell[window.__map.idx(+key.slice(5).split(',')[0], +key.slice(5).split(',')[1])] === 'sand' ? SAND : SNOW) : DIRT;
        setTimeout(function () { burst(pos.clone().add(new V3(0, 0.05, 0)), 5, { mats: closeM, geo: GEO.lump, size: function () { return rnd(0.03, 0.05); }, up0: 0.8, up1: 1.4, sp0: 0.1, sp1: 0.4 }); }, Math.max(0, 640 - el0 * 1000));
      }
      return res;
    };

    // ------------------------------------------------------------------
    // HACHE — coup, tronc qui tremble, copeaux, bois qui tombe, arbre qui bascule
    // ------------------------------------------------------------------
    function shakeTree(tree, from, amp) {
      var m = tree.mesh; if (!m) return;
      if (m.userData.__aoQ) { m.quaternion.copy(m.userData.__aoQ); }
      var q0 = m.quaternion.clone(); m.userData.__aoQ = q0;
      var away = new V3(m.position.x - from.x, 0, m.position.z - from.z); if (away.lengthSq() < 1e-6) away.set(0, 0, 1); away.normalize();
      var axis = new V3(away.z, 0, -away.x), q = new Quat();
      tween(1.1, function (e, t) { var ang = (amp || 0.12) * Math.exp(-t * 3.8) * Math.sin(t * 17); q.setFromAxisAngle(axis, ang); m.quaternion.copy(q).multiply(q0); },
        function () { m.quaternion.copy(q0); delete m.userData.__aoQ; });
    }
    function trunkHit(tree, from) {   // point d'impact sur le tronc, côté joueur
      var p = tree.mesh.position, d = new V3(from.x - p.x, 0, from.z - p.z); if (d.lengthSq() < 1e-6) d.set(0, 0, 1); d.normalize();
      return { at: new V3(p.x + d.x * 0.18, p.y + 0.6, p.z + d.z * 0.18), out: d };
    }
    function dropFrom(item, from, near) {   // un vrai objet qui tombe et qu'on ramasse
      var to = new V3(near.x, 0, near.z); to.y = hAt(to.x, to.z) + 0.1;
      try { g.island.drop(item, from, to); var d = g.island.drops[g.island.drops.length - 1]; if (d && d.id === item) d.fall = 1; } catch (e) { g.give(item); }   // fall : chute verticale puis roule (si la gestion des chutes est présente)
    }
    function fellTree(tree, from) {   // copie de l'arbre qui bascule puis s'efface
      var src = tree.mesh; if (!src) return;
      var c = src.clone(true); if (src.userData.__aoQ) c.quaternion.copy(src.userData.__aoQ);
      g.scene.add(c);
      var away = new V3(src.position.x - from.x, 0, src.position.z - from.z); if (away.lengthSq() < 1e-6) away.set(0, 0, 1); away.normalize();
      var axis = new V3(away.z, 0, -away.x), q0 = c.quaternion.clone(), q = new Quat(), s0 = c.scale.clone(), base = c.position.clone();
      snd('creak'); setTimeout(function () { snd('rustle'); }, 600);
      tween(1.25, function (e) { var a = 1.5 * e * e * (1 + 0.04 * Math.sin(e * 3)); q.setFromAxisAngle(axis, a); c.quaternion.copy(q).multiply(q0); }, function () {
        snd('thud'); camShake(0.12);
        var land = base.clone().addScaledVector(away, 1.6); land.y = hAt(land.x, land.z) + 0.05;
        puff(land, 6, 0xc9b48e, 0.2); leaves(tree, 10, away);
        // petit rebond, puis l'arbre couché disparaît doucement dans un nuage
        tween(0.9, function (e) { var a = 1.5 - 0.06 * Math.sin(Math.min(1, e * 3) * Math.PI); q.setFromAxisAngle(axis, a); c.quaternion.copy(q).multiply(q0); var k = 1 - seg(e, 0.45, 1); c.scale.set(s0.x * Math.max(0.001, k), s0.y * Math.max(0.001, k), s0.z * Math.max(0.001, k)); },
          function () { g.scene.remove(c); });
        setTimeout(function () { puff(land, 5, 0xd8c8a8, 0.18); }, 500);
      });
      return function (k) { var p = base.clone().addScaledVector(away, 0.9 + k * 0.6); p.y += 0.3; return p; };
    }
    var origChop = GP.chop;
    GP.chop = function (soft) {
      if (this.interior) return origChop.apply(this, arguments);
      var me = this;
      var rk = this.nearest(['rock'], 1.5); if (rk) { this.player.act('chop'); return this.hitRock(rk); }
      var tree = this.nearest(['tree'], 1.4); this.player.act('chop'); setBusy(700);
      if (!tree) {   // pas d'arbre : la hache répond à ce qu'elle touche (mur, buisson, eau) ou fend l'air
        var fc = me.frontCell(1), surf = digSurface(me, fc), bush = me.nearest(['bush'], 1.0), f = me.dir();
        if (surf === 'water') { me.player.act('no'); snd('nope'); return; }
        setTimeout(function () { snd('swish', 0.25); }, 300);
        if (surf !== 'wall' && !bush) return;
        setTimeout(function () {
          var hit = me.pos.clone().addScaledVector(f, 0.62); hit.y = me.pos.y + 0.5;
          if (bush) {   // buisson : feuilles qui volent, froissement, le buisson frémit
            snd('rustle'); burst(hit, 8, { mats: GRASS, geo: GEO.leaf, size: function () { return rnd(0.035, 0.06); }, up0: 0.8, up1: 1.8, sp0: 0.4, sp1: 1.2, bounce: 0 });
            shakeTree(bush, me.pos, 0.08); return;
          }
          snd('toc'); puff(hit, 3, 0xe2dccd, 0.07); hitStop(me.player, 0.07); camShake(0.035);   // mur : toc mat, poussière, la hache rebondit
          if (me.player.__ao && me.player.__ao.name === 'chop') me.player.act('recoil');
        }, 400);
        return;
      }
      setTimeout(function () { snd('swish', 0.2, 0.12); }, 320);
      setTimeout(function () {
        snd('thock'); hitStop(me.player, 0.07); camShake(0.045);
        var from = me.pos.clone(), hit = trunkHit(tree, from);
        shakeTree(tree, from);
        var sideA = Math.atan2(hit.out.x, hit.out.z);
        burst(hit.at, 6, { mats: WOOD, size: function () { return rnd(0.03, 0.055); }, dir: sideA, spread: 0.9, sp0: 1.0, sp1: 2.0, up0: 1.2, up1: 2.4 });
        puff(hit.at, 2, 0xd9c7a0, 0.07);
        var kind = tree.data && tree.data.kind;
        if (kind === 'stump') return;
        leaves(tree, 8, hit.out);
        me.dropFruits(tree); me.wildHive(tree, 0.03);
        var crown = new V3(tree.mesh.position.x + hit.out.x * 0.35, tree.mesh.position.y + 1.6, tree.mesh.position.z + hit.out.z * 0.35);
        var nearP = function () { var a = sideA + (Math.random() < 0.5 ? -1 : 1) * rnd(0.9, 1.5), r = rnd(0.9, 1.2); return new V3(tree.mesh.position.x + Math.sin(a) * r, 0, tree.mesh.position.z + Math.cos(a) * r); };
        if (kind === 'bamboo') { if (me.dailyCount('bam' + tree.i + ',' + tree.j, 2)) dropFrom('bambou', crown, nearP(0.8)); return; }
        var k = 'wood' + tree.i + ',' + tree.j;
        if (me.dailyCount(k, 3)) dropFrom('bois', crown, nearP(0.9));
        else if (soft) me.ui.toast('La hache de pierre ne fait que récolter du bois : cet arbre reste debout. (Reviens demain pour plus de bois.)');
        else if (me.dailyCount('fell' + tree.i + ',' + tree.j, 1)) me.ui.toast('Encore un coup pour abattre l\'arbre…');
        else {
          var logAt = fellTree(tree, from);
          me.doEdit('tree:' + tree.i + ',' + tree.j, 'stump');
          me.ui.toast('L\'arbre est abattu ! (pelle sur la souche pour l\'enlever)'); me.player.setMood('surprised', 1);
          setTimeout(function () { for (var n = 0; n < 2; n++) { var p = logAt ? logAt(n) : crown; dropFrom('bois', p, new V3(p.x + rnd(-0.3, 0.3), 0, p.z + rnd(-0.3, 0.3))); } }, 1300);
        }
      }, 400);
    };

    // ------------------------------------------------------------------
    // ROCHER — éclats, poussière, l'objet jaillit du rocher
    // ------------------------------------------------------------------
    var rockPop = null;
    var origHit = GP.hitRock;
    GP.hitRock = function (rock) {
      muteSfx(['clink'], 400);
      var r = origHit.apply(this, arguments), me = this;
      rockPop = { rock: rock, until: performance.now() + 900 };
      setTimeout(function () {
        var p = rock.mesh.position, d = new V3(me.pos.x - p.x, 0, me.pos.z - p.z); if (d.lengthSq() < 1e-6) d.set(0, 0, 1); d.normalize();
        var at = new V3(p.x + d.x * 0.35, p.y + 0.35, p.z + d.z * 0.35);
        burst(at, 8, { mats: STONE, size: function () { return rnd(0.03, 0.06); }, dir: Math.atan2(d.x, d.z), spread: 1.3, sp0: 1.0, sp1: 2.4, up0: 1.4, up1: 2.8, bounce: 0.35 });
        puff(at, 3, 0xcfcac0, 0.09);
        snd('clank'); hitStop(me.player, 0.08); camShake(0.05);
        for (var sk = 0; sk < 6; sk++) spawn({ geo: GEO.chip, mat: SPARK, pos: at.clone(), vel: new V3(d.x * rnd(1, 2.5) + rnd(-1, 1), rnd(0.8, 2.2), d.z * rnd(1, 2.5) + rnd(-1, 1)), size: 0.018, life: rnd(0.18, 0.3), grav: 4, bounce: 0 });   // étincelles
        // le rocher s'écrase un peu sous le coup puis reprend sa forme
        var m = rock.mesh, s0 = m.userData.__aoS || m.scale.clone(); m.userData.__aoS = s0;
        tween(0.35, function (e) { var k = Math.sin(e * Math.PI) * Math.exp(-e * 2); m.scale.set(s0.x * (1 + 0.06 * k), s0.y * (1 - 0.08 * k), s0.z * (1 + 0.06 * k)); }, function () { m.scale.copy(s0); delete m.userData.__aoS; });
      }, 250);
      return r;
    };
    var origDrop = IP.drop;
    IP.drop = function (item, from, to) {
      var res = origDrop.apply(this, arguments);
      var d = this.drops && this.drops[this.drops.length - 1];
      if (d && rockPop && performance.now() < rockPop.until) {
        var rp = rockPop.rock.mesh.position;
        if (Math.hypot(from.x - rp.x, from.z - rp.z) < 0.5) {   // l'objet part du cœur du rocher et grossit en sortant
          rockPop = null;
          var start = new V3(rp.x, rp.y + 0.3, rp.z); if (d.from) d.from.copy(start); d.mesh.position.copy(start);
          var s1 = d.mesh.scale.clone(); d.mesh.scale.multiplyScalar(0.2);
          tween(0.25, function (e) { d.mesh.scale.copy(s1).multiplyScalar(0.2 + 0.8 * e); }, function () { d.mesh.scale.copy(s1); });
          sfx('pop');
        }
      }
      return res;
    };

    // ------------------------------------------------------------------
    // PERCHE — on court, on plante la perche dans l'eau, on passe par-dessus
    // ------------------------------------------------------------------
    function poleClone(toy) {   // copie du modèle tenu, alignée sur +Y, pied à l'origine
      var t = toolModel(toy); if (!t) return null;
      var c = t.clone(true), b = localBox(t), ext = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z], ax = ext.indexOf(Math.max.apply(null, ext));
      var inner = new Group(); inner.add(c);
      if (ax === 0) c.rotation.z = Math.PI / 2; else if (ax === 2) c.rotation.x = -Math.PI / 2;
      inner.updateMatrixWorld(true); var bb = localBox(inner);
      c.position.y -= bb.min.y; c.position.x -= (bb.min.x + bb.max.x) / 2; c.position.z -= (bb.min.z + bb.max.z) / 2;
      var s = new V3(); toy.toolSlot.getWorldScale(s); inner.scale.setScalar(s.y || 1);
      var holder = new Group(); holder.add(inner); holder.userData.len = (bb.max.y - bb.min.y) * (s.y || 1);
      return holder;
    }
    var origPole = GP.usePole;
    GP.usePole = function () {
      var r = origPole.apply(this, arguments), A = this.moveAnim;
      if (!A || A.arc !== 1.4) return r;   // pas de saut (refus) : rien à faire
      var from = A.from.clone(), to = A.to.clone(), dir = new V3(to.x - from.x, 0, to.z - from.z), dist = dir.length(); dir.normalize();
      var plant = from.clone().addScaledVector(dir, dist * 0.5); plant.y = Math.min(from.y, to.y) - 0.3;
      var me = this, pole = poleClone(this.player); if (pole) g.scene.add(pole);
      var HH = 1.15, HF = 0.18, splashed = false;   // hauteur / avance des mains par rapport aux pieds
      var start = from.clone().addScaledVector(dir, Math.min(0.35, dist * 0.15));
      var h0 = start.clone().addScaledVector(dir, HF); h0.y += HH; var h1 = to.clone().addScaledVector(dir, HF); h1.y += HH;
      var polar = function (h) { var d = new V3(h.x - plant.x, 0, h.z - plant.z), s = d.dot(dir) >= 0 ? 1 : -1; return { r: Math.hypot(d.length(), h.y - plant.y), a: Math.atan2(s * d.length(), h.y - plant.y) }; };
      var P0 = polar(h0), P1 = polar(h1);
      this.moveAnim = { from: from, to: to, t: 0, dur: 1.5, arc: 0, __ao: 'vault' };
      this.player.__ao = { name: 'vaultL', t: 0, p: 0 }; this.player.toolSlot.visible = !pole;
      A = this.moveAnim;
      A.step = function (p) {
        var run = seg(p, 0, 0.2), fly = clamp((p - 0.2) / 0.62), pos, hand;
        if (p < 0.2) { pos = from.clone().lerp(start, run); hand = pos.clone().addScaledVector(dir, HF); hand.y += HH; }
        else if (p < 0.82) {   // les mains tournent autour du point d'appui : le corps passe par-dessus la perche
          var u = ease(fly), ang = P0.a + (P1.a - P0.a) * u, r = P0.r + (P1.r - P0.r) * u;
          hand = plant.clone().addScaledVector(dir, Math.sin(ang) * r); hand.y = plant.y + Math.cos(ang) * r;
          pos = hand.clone().addScaledVector(dir, -HF); pos.y -= HH;
        } else { pos = to.clone(); hand = null; }
        me.pos.copy(pos); me.player.root.position.copy(pos); me.facing = Math.atan2(dir.x, dir.z); me.player.root.rotation.y = me.facing;
        me.player.__ao = { name: 'vaultL', t: 0, p: p };
        if (pole) {
          if (hand && p < 0.82) {
            var base = p < 0.2 ? hand.clone().addScaledVector(dir, 1.0).setY(hand.y - 0.6).lerp(plant, run) : plant;
            var v = hand.clone().sub(base), L = v.length() + 0.3; pole.position.copy(base); pole.quaternion.setFromUnitVectors(UP, v.normalize());
            pole.scale.set(1, Math.max(1, L / (pole.userData.len || 1.5)), 1); pole.visible = true;
          } else { pole.visible = false; me.player.toolSlot.visible = true; }   // à l'atterrissage la perche est déjà ramenée en main (avant : elle disparaissait un instant)
        }
        if (!splashed && p >= 0.2) { splashed = true; splash(plant.clone().setY(plant.y + 0.3), 10); snd('splash'); }
      };
      A.end = function () { if (pole) g.scene.remove(pole); me.player.toolSlot.visible = true; me.player.__ao = null; puff(to.clone().setY(to.y + 0.02), 3, 0xc8b894, 0.1); };
      return r;
    };

    // ------------------------------------------------------------------
    // ÉCHELLE — poser, grimper, reprendre
    // ------------------------------------------------------------------
    var origUseLadder = GP.useLadder;
    GP.useLadder = function () {
      var n0 = this.ladders.length, ui = this.ui, toast0 = ui && ui.toast, r;
      if (ui) ui.toast = function (m) { if (typeof m === 'string' && m.indexOf('chelle pos') >= 0) return; return toast0.apply(ui, arguments); };
      try { r = origUseLadder.apply(this, arguments); } finally { if (ui) ui.toast = toast0; }
      if (this.ladders.length <= n0) return r;
      var L = this.ladders[this.ladders.length - 1], m = L.mesh, lad = m.children[0], me = this;
      L.__aoPlaced = true;
      this.player.act('ladderPush'); setBusy(800);
      if (lad) {
        var fp = m.position.clone(), rx = lad.rotation.x, sy = lad.scale.y, sx = lad.scale.x, sz = lad.scale.z;
        var start = this.pos.clone().addScaledVector(this.dir(), 0.35); start.y = this.pos.y;
        tween(0.8, function (e) {
          var a = ease(e), bounce = e > 0.85 ? Math.sin((e - 0.85) / 0.15 * Math.PI) * 0.03 : 0;
          m.position.lerpVectors(start, fp, a);
          lad.rotation.x = -0.9 + (rx + 0.9) * Math.min(1, e / 0.85) + bounce;
          lad.scale.set(sx, sy * (0.45 + 0.55 * seg(e, 0.15, 0.8)), sz);
        }, function () { m.position.copy(fp); lad.rotation.x = rx; lad.scale.set(sx, sy, sz); snd('knock'); camShake(0.02); });
      }
      try { this.ui.toast('Échelle posée ! Espace pour grimper · X pour la reprendre.'); } catch (e) { }
      return r;
    };
    function takeAnim(me, L, done) {   // l'échelle quitte la paroi et revient dans les mains
      var m = L.mesh, lad = m.children[0];
      var i = me.ladders.indexOf(L); if (i >= 0) me.ladders.splice(i, 1);
      me.player.act('ladderPull'); sfx('rustle');
      var p0 = m.position.clone(), rx = lad ? lad.rotation.x : 0, s0 = lad ? lad.scale.clone() : null, q0 = m.quaternion.clone();
      tween(0.75, function (e) {
        var hand = me.pos.clone(); hand.y += 0.6;
        m.position.lerpVectors(p0, hand, ease(seg(e, 0.2, 1)));
        if (lad) { lad.rotation.x = rx - 1.0 * ease(e); lad.scale.set(s0.x * (1 - 0.6 * seg(e, 0.4, 1)), s0.y * (1 - 0.7 * seg(e, 0.1, 0.9)), s0.z * (1 - 0.6 * seg(e, 0.4, 1))); }
      }, function () { g.scene.remove(m); me.player.toolSlot.visible = true; sfx('pop'); if (done) done(); });
    }
    GP.takeLadder = function (L) {   // X près d'une échelle posée : on la reprend (lot 35 : elle reste posée sinon)
      var key = L && L.key35;
      takeAnim(this, L, function () { try { g.ui.toast('Tu as repris ton échelle.'); } catch (e) { } });
      if (key) try { this.net.edit(key, null); } catch (e) { }
    };
    var origClimb = GP.climbLadder;
    GP.climbLadder = function (L) {
      var r = origClimb.apply(this, arguments), A = this.moveAnim;
      if (!A) return r;
      var me = this, up = Math.abs(this.pos.y - L.b.y) >= 0.5;   // on part d'en bas ?
      var dirAB = new V3(L.b.x - L.a.x, 0, L.b.z - L.a.z).normalize(), foot = L.mesh.position.clone();
      var H = L.b.y - L.a.y, lean = 0.1 * H;
      var bottom = foot.clone().addScaledVector(dirAB, -0.28); bottom.y = L.a.y;
      var edge = foot.clone().addScaledVector(dirAB, lean - 0.05); edge.y = L.b.y + 0.02;
      var start = this.pos.clone(), end = (up ? L.b : L.a).clone();
      var pts = up ? [start, bottom, edge, end] : [start, edge, bottom, end];
      var durs = [0.25, Math.max(0.8, H * 0.55), 0.35], tot = durs[0] + durs[1] + durs[2];
      this.facing = Math.atan2(dirAB.x, dirAB.z); this.player.root.rotation.y = this.facing;   // toujours face à l'échelle
      this.moveAnim = { from: start, to: end, t: 0, dur: tot, arc: 0, __ao: 'climb' }; A = this.moveAnim;
      var mine = !!L.__aoPlaced || (this.save && String(this.save.tool || '').indexOf('ladder') === 0);
      A.step = function (p) {
        var t = p * tot, k = t < durs[0] ? 0 : t < durs[0] + durs[1] ? 1 : 2, t0 = k === 0 ? 0 : k === 1 ? durs[0] : durs[0] + durs[1], e = clamp((t - t0) / durs[k]);
        var a = pts[k], b = pts[k + 1], pos = a.clone().lerp(b, k === 1 ? e : ease(e));
        if (k === 2 && up) pos.y += Math.sin(e * Math.PI) * 0.12;   // on enjambe le bord
        me.pos.copy(pos); me.player.root.position.copy(pos);
        if (k === 1) me.player.__ao = { name: 'climbL', t: t, w: 1 }; else me.player.__ao = { name: 'climbL', t: t, w: k === 0 ? e : 1 - e };
        me.player.toolSlot.visible = false;
      };
      A.end = function () {
        me.player.__ao = null; me.player.toolSlot.visible = true;
        if (mine && me.ladders.indexOf(L) >= 0) { me.facing = up ? Math.atan2(-dirAB.x, -dirAB.z) : Math.atan2(dirAB.x, dirAB.z); me.player.root.rotation.y = me.facing; }   // lot 35 : l'échelle reste posée (X pour la reprendre)
      };
      return r;
    };

    // déplacement piloté (perche, échelle) : remplace l'interpolation simple d'origine
    var origMove = GP.movePlayer;
    GP.movePlayer = function (dt) {
      var A = this.moveAnim;
      if (A && A.__ao && A.step) {
        A.t += dt; var p = clamp(A.t / A.dur);
        try { A.step(p); } catch (e) { console.error('[anim-outils]', e); p = 1; }
        if (p >= 1) { this.moveAnim = null; this.pos.copy(A.to); this.player.root.position.copy(A.to); try { A.end && A.end(); } catch (e) { console.error(e); } }
        return;
      }
      return origMove.apply(this, arguments);
    };
    // échelle posée : elle n'est plus dans la main
    hooks.push(function () {
      var P = g.player; if (!P || g.moveAnim) return;
      var hasLadder = String(P.tool || '').indexOf('ladder') === 0;
      if (hasLadder) P.toolSlot.visible = !g.ladders.some(function (L) { return L.__aoPlaced; });
    });
    // texte d'aide cohérent avec le nouveau fonctionnement
    if (g.ui && g.ui.setHint && !g.ui.__aoHint) {
      var origHint = g.ui.setHint; g.ui.__aoHint = true;
      g.ui.setHint = function (h) { if (typeof h === 'string') h = h.replace('Espace : reprendre l\'échelle', 'Espace : grimper (tu reprends l\'échelle en arrivant)'); return origHint.call(this, h); };
    }

    // ------------------------------------------------------------------
    // LANCE-PIERRE — on tend l'élastique, la pierre part vite
    // ------------------------------------------------------------------
    var band = null;
    function makeBand() {
      var gb = new Group(), rm = mat(0xd8483f, { roughness: 0.6, flatShading: false });
      var b1 = mesh(GEO.band, rm), b2 = mesh(GEO.band, rm), pouch = mesh(GEO.lump, mat(0x6e4a2c)), stone = mesh(GEO.lump, mat(0x8a8a86));
      pouch.scale.set(0.035, 0.022, 0.03); stone.scale.setScalar(0.03);
      gb.add(b1, b2, pouch, stone); g.scene.add(gb);
      return { g: gb, b1: b1, b2: b2, pouch: pouch, stone: stone, hidden: [] };
    }
    function stretch(m, a, b, r) { var v = b.clone().sub(a), l = v.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(UP, v.normalize()); m.scale.set(r, Math.max(0.001, l), r); }
    function bandUpdate(pouchAt, withStone) {
      var P = g.player, info = toolInfo(P); if (!info) return false;
      if (!band) {
        band = makeBand(); var tm = toolModel(P);
        var hide = (tm.userData.band) || []; if (!tm.userData.band) tm.traverse(function (o) { if (o.isMesh && o !== tm) { var bx = localBox(o, tm); if ((bx.min.z + bx.max.z) / 2 < -0.02 && o.visible) hide.push(o); } });   // élastique et pochette d'origine (derrière la fourche)
        hide.forEach(function (o) { if (o.visible) { o.visible = false; band.hidden.push(o); } });
      }
      var f1 = toolWorld(P, info.forks[0]), f2 = toolWorld(P, info.forks[1]);
      var pc = pouchAt || f1.clone().add(f2).multiplyScalar(0.5);
      stretch(band.b1, f1, pc, 0.006); stretch(band.b2, f2, pc, 0.006);
      band.pouch.position.copy(pc); band.pouch.quaternion.copy(P.root.quaternion);
      band.stone.visible = !!withStone; band.stone.position.copy(pc);
      band.forkMid = f1.clone().add(f2).multiplyScalar(0.5);
      return true;
    }
    function bandRemove() { if (!band) return; g.scene.remove(band.g); band.hidden.forEach(function (o) { o.visible = true; }); band = null; }
    var releaseT = -1, releaseFrom = null;
    hooks.push(function (dt) {
      var P = g.player; if (!P) return;
      if (g.aim && String(P.tool || '').indexOf('slingshot') === 0) {
        var S = P.__ao, t = S && S.name === 'aim' ? S.t : 1, info = toolInfo(P); if (!info) return;
        var f1 = toolWorld(P, info.forks[0]), f2 = toolWorld(P, info.forks[1]), mid = f1.clone().add(f2).multiplyScalar(0.5);
        var back = mid.clone().lerp(leftHand(P), seg(t, 0.1, 0.55));
        bandUpdate(back, true); releaseT = -1;
        if (S && S.t < 0.6 && !S.__creak && S.t > 0.15) { S.__creak = true; snd('stretch'); }
        return;
      }
      if (releaseT >= 0) {   // l'élastique claque vers l'avant et vibre
        releaseT += dt; var info2 = toolInfo(P);
        if (!info2 || releaseT > 0.4) { releaseT = -1; bandRemove(); return; }
        var a = toolWorld(P, info2.forks[0]), b = toolWorld(P, info2.forks[1]), m2 = a.clone().add(b).multiplyScalar(0.5);
        var fwd = new V3(Math.sin(g.facing), 0, Math.cos(g.facing));
        var k = releaseT < 0.06 ? 1 - releaseT / 0.06 : 0, wob = releaseT >= 0.06 ? Math.sin((releaseT - 0.06) * 60) * 0.05 * Math.exp(-(releaseT - 0.06) * 10) : 0;
        var pc = releaseFrom ? m2.clone().lerp(releaseFrom, k) : m2.clone(); pc.addScaledVector(fwd, wob);
        bandUpdate(pc, false);
        return;
      }
      if (band) bandRemove();
    });
    var origShoot = GP.shoot;
    GP.shoot = function (dirv) {
      var P = this.player, kids = new Set(this.scene.children);
      releaseFrom = band ? band.pouch.position.clone() : null; var mid = band && band.forkMid ? band.forkMid.clone() : null;
      muteSfx(['whoosh', 'pop'], 250);
      var r = origShoot.apply(this, arguments);
      releaseT = 0; snd('twang'); snd('swish', 0.12, 0.15); hitStop(P, 0.04);
      var stone = this.scene.children.find(function (c) { return !kids.has(c); });
      if (stone) {
        if (releaseFrom) stone.position.copy(releaseFrom); else if (mid) stone.position.copy(mid);
        var me = this, lastP = stone.position.clone(), n = 0;
        tween(0.6, function () {   // traînée : petites bulles d'air qui s'effacent
          if (!stone.parent) return; n++;
          if (n % 1 === 0) {
            var m = new Mat({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.5, depthWrite: false });
            spawn({ geo: GEO.puff, mat: m, pos: stone.position.clone(), vel: new V3(), size: 0.035, life: 0.28, grav: 0, grow: 1.5, spin: new V3() });
          }
          lastP.copy(stone.position);
        });
      }
      return r;
    };

    // ------------------------------------------------------------------
    // RAMASSAGE — l'objet saute dans les bras au lieu de disparaître d'un coup
    // ------------------------------------------------------------------
    POSES.pickup = { dur: 0.55, keys: [
      [0, R({})],
      [0.17, R({ aR: -1.0, aL: -1.0, aRz: 0.22, aLz: -0.22, bx: 0.55, bpy: -0.08, hx: 0.3 }), 'out'],
      [0.28, R({ aR: -1.05, aL: -1.05, aRz: 0.2, aLz: -0.2, bx: 0.5, bpy: -0.07, hx: 0.25 })],
      [0.55, R({})]] };
    // ------------------------------------------------------------------
    // MAINS NUES : Action sans rien devant — une réponse par matière (au lieu d'un saut identique partout)
    // ------------------------------------------------------------------
    POSES.touch = { dur: 0.85, keys: [   // on plie les genoux (le corps descend nettement, lisible de dos), le bras sort sur le côté et tâte le sol deux fois
      [0, R({})],
      [0.22, R({ aR: -0.7, aL: -0.3, aRz: 0.75, aLz: -0.35, bx: 0.22, by: -0.2, bpy: -0.24, hx: 0.25, lL: 0.9, lR: -0.9 }), 'out'],
      [0.32, R({ aR: -0.45, aL: -0.3, aRz: 0.7, aLz: -0.35, bx: 0.28, by: -0.2, bpy: -0.27, hx: 0.3, lL: 0.95, lR: -0.95 }), 'in'],
      [0.42, R({ aR: -0.7, aL: -0.3, aRz: 0.75, aLz: -0.35, bx: 0.24, by: -0.18, bpy: -0.24, hx: 0.25, lL: 0.9, lR: -0.9 })],
      [0.52, R({ aR: -0.45, aL: -0.3, aRz: 0.7, aLz: -0.35, bx: 0.28, by: -0.18, bpy: -0.27, hx: 0.3, lL: 0.95, lR: -0.95 }), 'in'],
      [0.85, R({})]] };
    POSES.pat = { dur: 0.85, keys: [   // le bras sort sur le côté et la main tapote ce qui est devant (mur, rocher), deux petits coups
      [0, R({})],
      [0.18, R({ aR: -1.5, aRz: 0.7, aL: -0.3, bx: 0.15, by: -0.45, hx: 0.05 }), 'out'],
      [0.27, R({ aR: -1.7, aRz: 0.45, aL: -0.3, bx: 0.22, by: -0.25, hx: 0.08 }), 'in'],
      [0.36, R({ aR: -1.5, aRz: 0.7, aL: -0.3, bx: 0.15, by: -0.4 })],
      [0.45, R({ aR: -1.7, aRz: 0.45, aL: -0.3, bx: 0.22, by: -0.25 }), 'in'],
      [0.56, R({ aR: -1.5, aRz: 0.65, aL: -0.3, bx: 0.12, by: -0.35 })],
      [0.85, R({})]] };
    var DROPM = mat(0x9fd8f0, { transparent: true, opacity: 0.85 });
    GP.bareTouch = function () {
      var me = this, fc = me.frontCell(1), surf = digSurface(me, fc), f = me.dir(), P = me.player;
      if (surf === 'tree' || surf === 'stump') surf = 'wall';
      var high = surf === 'wall' || surf === 'rock';
      P.act(high ? 'pat' : 'touch'); setBusy(850);
      var hit = me.pos.clone().addScaledVector(f, high ? 0.5 : 0.42); hit.y = high ? me.pos.y + 0.55 : hAt(hit.x, hit.z) + 0.03;
      var hits = high ? [270, 450] : [320, 520];
      hits.forEach(function (ms, n) { setTimeout(function () {
        if (surf === 'wall') { snd('toc', 0.5); if (!n) puff(hit, 2, 0xe2dccd, 0.05); }
        else if (surf === 'rock') { snd('knock'); if (!n) burst(hit, 3, { mats: STONE, size: function () { return rnd(0.01, 0.018); }, up0: 0.3, up1: 0.8, sp0: 0.2, sp1: 0.6 }); }
        else if (surf === 'water') { snd('splash', 0.35); for (var i = 0; i < 6; i++) spawn({ geo: GEO.chip, mat: DROPM, pos: hit.clone(), vel: new V3(rnd(-0.5, 0.5), rnd(0.8, 1.6), rnd(-0.5, 0.5)), size: 0.02, life: 0.5, grav: 3, bounce: 0 }); }
        else if (surf === 'sand') { snd('sandy', 0.5); burst(hit, 5, { mats: SAND, geo: GEO.lump, size: function () { return rnd(0.01, 0.02); }, up0: 0.4, up1: 1.0, sp0: 0.2, sp1: 0.6, bounce: 0.05 }); }
        else if (surf === 'snow') { snd('snowy', 0.5); burst(hit, 5, { mats: SNOW, geo: GEO.lump, size: function () { return rnd(0.012, 0.022); }, up0: 0.4, up1: 1.0, sp0: 0.2, sp1: 0.6, bounce: 0 }); }
        else if (surf === 'path') { snd('toc', 0.3, 0.8); }
        else { snd('rustle', 0.45); burst(hit, 4, { mats: GRASS, geo: GEO.leaf, size: function () { return rnd(0.025, 0.04); }, up0: 0.4, up1: 1.0, sp0: 0.2, sp1: 0.5, bounce: 0 }); }
      }, ms); });
    };
    // CUEILLETTE (fleur, herbe, coquillage, objet spécial) : la plante ne disparaît plus d'un coup avant même qu'on se baisse ;
    // une copie reste en place, la main la prend au moment où le corps est penché, puis elle monte jusqu'aux mains en rapetissant
    var origPick = GP.pickUp;
    if (origPick) GP.pickUp = function (t) {
      var me = this, src = t && t.mesh, ghost = null;
      if (src && src.parent) { src.updateMatrixWorld(true); ghost = src.clone(true); src.matrixWorld.decompose(ghost.position, ghost.quaternion, ghost.scale); }
      var r = origPick.apply(this, arguments);
      if (!ghost) return r;
      var gone = !src.parent || !src.visible || !me.scene.getObjectById(src.id);
      if (!gone) return r;
      me.scene.add(ghost); var p0 = ghost.position.clone(), s0 = ghost.scale.clone(), q0 = ghost.quaternion.clone();
      var tug = t.type === 'flower' || t.type === 'weed';
      tween(0.62, function (e, T) {
        if (T < 0.17) { if (tug) { var k = T / 0.17; ghost.scale.set(s0.x, s0.y * (1 + 0.12 * Math.sin(k * Math.PI)), s0.z); } return; }   // la main arrive : la tige se tend un peu
        var u = ease(clamp((T - 0.17) / 0.4)), hw = me.player.hand.getWorldPosition(new V3());
        ghost.position.lerpVectors(p0, hw, u); ghost.position.y += Math.sin(u * Math.PI) * 0.18;
        ghost.scale.copy(s0).multiplyScalar(Math.max(0.05, 1 - 0.85 * u)); ghost.quaternion.copy(q0); ghost.rotateY(u * 2.5);
      }, function () { me.scene.remove(ghost); });
      if (tug) setTimeout(function () { burst(p0.clone().setY(p0.y + 0.04), 4, { mats: t.type === 'weed' ? GRASS : DIRT, geo: GEO.lump, size: function () { return rnd(0.01, 0.02); }, up0: 0.5, up1: 1.1, sp0: 0.2, sp1: 0.6 }); }, 190);
      return r;
    };
    var pickN = 0, pickT = 0, origCollect = GP.collectDrops;
    if (origCollect) GP.collectDrops = function () {
      var I = this.island, me = this; if (!I || !I.drops) return origCollect.apply(this, arguments);
      var near = I.drops.some(function (d) { return d.t >= 1 && Math.hypot(d.mesh.position.x - me.pos.x, d.mesh.position.z - me.pos.z) <= 0.8; });
      if (!near) return origCollect.apply(this, arguments);
      var before = I.drops.slice(); muteSfx(['pop'], 40);
      var r = origCollect.apply(this, arguments);
      var now = performance.now(); if (now - pickT > 1500) pickN = 0;
      before.forEach(function (d) {
        if (I.drops.indexOf(d) >= 0) return;
        pickT = now; var m = d.mesh, p0 = m.position.clone(), s0 = m.scale.clone(), i = pickN++, ry = m.rotation.y; I.scene.add(m);
        tween(0.5, function (e, t) {
          var u = seg(t, 0.1, 0.46), P = me.player ? me.player.root.position : p0, tgt = new V3(P.x, P.y + 0.72, P.z);
          m.position.lerpVectors(p0, tgt, u); m.position.y += Math.sin(u * Math.PI) * 0.35;
          var k = t < 0.1 ? 1 + 0.25 * Math.sin(t / 0.1 * Math.PI) : 1 - 0.85 * u;   // petit rebond sur place, puis il rapetisse en rentrant
          m.scale.set(s0.x * k, s0.y * k, s0.z * k); m.rotation.y = ry + u * 5;
        }, function () {
          I.scene.remove(m); m.scale.copy(s0); snd('plop', i);
          var at = me.player ? me.player.root.position.clone().add(new V3(0, 0.75, 0)) : p0;
          for (var n = 0; n < 5; n++) spawn({ geo: GEO.chip, mat: SPARK, pos: at.clone(), vel: new V3(rnd(-0.8, 0.8), rnd(0.6, 1.4), rnd(-0.8, 0.8)), size: 0.016, life: 0.3, grav: 1.5, bounce: 0 });
        });
      });
      return r;
    };

    // ------------------------------------------------------------------
    // FILET — le coup siffle au bon moment, l'insecte est cueilli par le filet
    // ------------------------------------------------------------------
    var origNet = GP.swingNet;
    if (origNet) GP.swingNet = function () {
      if (this.interior) return origNet.apply(this, arguments);
      var me = this, f = this.front(1.0), bugs = this.bugs || [];
      var bug = bugs.find(function (b) { return !b.flee && Math.hypot(b.mesh.position.x - f.x, b.mesh.position.z - f.z) < 1.3; });
      muteSfx(['net'], 60);
      var r = origNet.apply(this, arguments);
      setTimeout(function () { snd('swish', 0.24, 0.2); }, 230);
      if (bug && bugs.indexOf(bug) < 0) {
        var m = bug.mesh, p0 = null;
        tween(0.36, function (e, t) {
          if (!m.parent || t < 0.2 || !me.player) return; if (!p0) p0 = m.position.clone();
          var tip = toolWorld(me.player, (toolInfo(me.player) || {}).tip || new V3()); m.position.lerpVectors(p0, tip, seg(t, 0.2, 0.32));
        }, function () { snd('plop', 4); });
      }
      return r;
    };

    // ------------------------------------------------------------------
    // ARROSOIR — l'eau sort quand l'arrosoir est penché, bruit d'eau, sol mouillé
    // ------------------------------------------------------------------
    var DISC = (function () { var P = [], n = 18; for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; P.push(0, 0, 0, Math.sin(b), 0, Math.cos(b), Math.sin(a), 0, Math.cos(a)); } return geoFrom(P); })();
    function wetSpot(at) {
      var m = mesh(DISC, new Mat({ color: 0x3d2c1c, roughness: 0.35, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.position.copy(at); m.scale.setScalar(0.05); g.scene.add(m);
      tween(5.5, function (e, t) { var grow = seg(t, 0, 0.7); m.scale.set(0.05 + 0.4 * grow, 1, 0.05 + 0.32 * grow); m.material.opacity = 0.32 * grow * (1 - seg(t, 2.5, 5.5)); },
        function () { g.scene.remove(m); m.material.dispose(); });
    }
    var origSprinkle = GP.sprinkle;
    if (origSprinkle) GP.sprinkle = function () { var me = this, a = arguments; setTimeout(function () { origSprinkle.apply(me, a); }, 300); };   // le filet d'eau part quand le bec est baissé
    var origWater = GP.waterFlowers;
    if (origWater) GP.waterFlowers = function () {
      if (this.interior) return origWater.apply(this, arguments);
      var me = this; muteSfx(['water'], 60);
      var r = origWater.apply(this, arguments);
      setTimeout(function () { snd('pour', 0.8); }, 450);
      setTimeout(function () { var f = me.dir ? me.dir() : new V3(Math.sin(me.facing), 0, Math.cos(me.facing)); var at = me.pos.clone().addScaledVector(f, 0.95); at.y = hAt(at.x, at.z) + 0.015; wetSpot(at); }, 650);
      return r;
    };

    // ------------------------------------------------------------------
    // CANNE — le bouchon part du bout de la canne, vole en arc et plonge dans l'eau
    // ------------------------------------------------------------------
    function ripple(at) {   // rond dans l'eau qui s'agrandit et s'efface
      var m = mesh(DISC, new Mat({ color: 0xe8f6ff, roughness: 0.2, transparent: true, opacity: 0.6, depthWrite: false }));
      m.position.copy(at); m.position.y += 0.01; g.scene.add(m);
      tween(0.9, function (e) { var k = 0.05 + 0.5 * (1 - (1 - e) * (1 - e)); m.scale.set(k, 1, k); m.material.opacity = 0.55 * (1 - e); }, function () { g.scene.remove(m); m.material.dispose(); });
    }
    function rodTip(me) { var P = me.player, info = P && toolInfo(P); if (info && info.tip) return toolWorld(P, info.tip); var h = new V3(); if (P) P.hand.getWorldPosition(h); h.y += 0.7; return h; }
    var origCast = GP.cast;
    if (origCast) GP.cast = function () {
      var before = this.fishing, r = origCast.apply(this, arguments), F = this.fishing;
      if (F && F !== before && F.bob) { F.__fly = { t: 0 }; F.bob.visible = false; }
      return r;
    };
    var origFishUpd = GP.updateFishing;
    if (origFishUpd) GP.updateFishing = function (dt) {
      var r = origFishUpd.apply(this, arguments), F = this.fishing; if (!F || !F.bob) return r;
      try {
        var tip = rodTip(this);
        if (F.__fly) {
          var Fl = F.__fly; Fl.t += dt || 0.016;
          if (Fl.t < 0.36) { F.bob.visible = true; F.bob.position.copy(tip); }   // accroché au bout pendant l'élan
          else {
            if (!Fl.from) Fl.from = tip.clone();
            var u = clamp((Fl.t - 0.36) / 0.5), to = F.target, p = Fl.from.clone().lerp(to, u);
            p.y = Fl.from.y + (to.y - Fl.from.y) * u + Math.sin(u * Math.PI) * 0.9 - (u > 0.9 ? 0 : 0);
            F.bob.position.copy(p); F.bob.rotation.z = (1 - u) * 6;
            if (u >= 1) { F.__fly = null; F.bob.rotation.z = 0; F.bob.position.copy(to); splash(to.clone(), 6); ripple(to.clone()); snd('splash'); }
          }
        }
        F.line.geometry.setFromPoints([tip, F.bob.position]);   // la ligne part du bout de la canne
      } catch (e) { F.__fly = null; }
      return r;
    };

    // la silhouette « vue à travers le décor » ne doit pas dessiner l'outil quand sa lame entre dans le sol
    hooks.push(function () {
      var P = g.player; if (!P || !P.toolSlot) return;
      // pendant un geste (le corps se baisse, les pieds peuvent passer sous l'herbe) : pas de silhouette ; elle revient après
      var busy = !!(P.__ao && POSES[P.__ao.name]);
      if (busy === P.__aoSilOff && !busy) { P.toolSlot.traverse(function (o) { if (o.userData && o.userData.isSil && o.visible) o.visible = false; }); return; }
      P.__aoSilOff = busy;
      P.root.traverse(function (o) { if (o.userData && o.userData.isSil) o.visible = !busy; });
      P.toolSlot.traverse(function (o) { if (o.userData && o.userData.isSil) o.visible = false; });
    });

    window.__aoPoses = POSES; window.__aoR = R;   // pour les essais de poses (tests)
    console.log('[anim-outils] ' + VERSION + ' installé');
    window.__animOutilsReady = true;
  }
})();
