# Ajoute l'aperçu des plans de construction (plans35.js) dans les HTML du jeu.
# Usage : python3 conception/retours/plans35.py "Petite Ile a Deux - jeu.html" "Petite Ile a Deux - TEST.html"
# Sans effet si le HTML contient déjà planStep35. S'arrête si un morceau de code attendu a changé.
import sys,os
NEW=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'plans35.js'),encoding='utf-8').read()
DECO=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'rampe35.js'),encoding='utf-8').read()
SUBS=[
 ('function g6(a,e="normal"){', DECO+'function g6(a,e="normal"){'),
 ('for(const n of wl()){const i=n.u1-n.u0,s=n.v1-n.v0,o=Math.hypot(i,s),r=Math.max(3,Math.round(o/.55)),c=Math.atan2(i,-s);for(let l=0;l<r;l++){const h=(l+.5)/r,u=n.u0+i*h,d=n.v0+s*h,f=bn(u-.5,d-.5),g=_e(f.x,f.z),A=_(t[l%3],f.x,g-.06,f.z,n.w*.92,.1,o/r*.82,.05);A.rotation.y=c,A.receiveShadow=!0,e.add(A)}}',
  'for(const n of wl())e.add(rampDeco35(n));'),
 ('g=Lu("ladder");g.scale.set(1.3,(d+.45)/.85,1.3),g.position.y=.02*g.scale.y,f.add(g)','g=ladder35(d+.45);f.add(g)'),
 ('this.ladders.push({mesh:f,a:h,b:u}),this.player.act("raise"),this.sfx.play("rustle"),this.ui.toast("Échelle posée ! Espace pour grimper.")','this.ladders.forEach(x=>this.scene.remove(x.mesh)),this.ladders.length=0,this.ladders.push({mesh:f,a:h,b:u}),this.player.act("raise"),this.sfx.play("rustle"),this.ui.toast("Échelle posée ! Espace pour grimper. (Tu n\'as qu\'une échelle : la poser ailleurs la déplace.)")'),
 ('t==="r"&&this.carry&&(e.preventDefault(),','t==="r"&&this.placing?.kind==="plan35"&&!e.repeat&&this.rotPlan35(e.shiftKey),t==="r"&&this.carry&&(e.preventDefault(),'),
 ('useLadder(){const e=this.dir(),t=this.pos;for(const n of[1.2,1.5,1.8]){','useLadder(){const g35=this.grid35(),e=g35.dir,t=g35.at;for(const n of[1,2,3]){'),
 ('if(t.id==="plan_pont")return this.placeBridge(e);if(t.id==="plan_rampe")return this.placeRamp(e);',
  'if(t.id==="plan_pont"||t.id==="plan_rampe")return this.startPlan35(t.id);'),
 ('place(){const e=this.placing;if(e.kind==="build"){const s=this.buildTarget();if(s.why){this.ui.toast(s.why),this.sfx.play("clink");return}',
  'place(){const e=this.placing;if(e.kind==="plan35")return this.planPlace35();if(e.wait35)return;if(e.kind==="build"){const s=this.buildTarget();if(s.why){if(e.item)return this.refuse(s.why);this.ui.toast(s.why),this.sfx.play("clink");return}if(e.item&&!e.ok35)return this.planConfirm35({build:s});'),
 ('updateGhost(){if(this.placing.kind==="build")','updateGhost(){if(this.planStep35())return;if(this.placing.kind==="build")'),
 ('cancelPlacing(){','cancelPlacing(){this.real35&&(this.scene.remove(this.real35),this.real35=null),this.uncarve35?.(),'),
 ('c.position.copy(this.island.at(s.i0,s.j0,s.w,s.h)),this.scene.add(c),this.ghost=c,this.ghostKey=o,this.ui.setHint(s.why?"✋ "+s.why:"✅ Emplacement possible — Espace pour construire · Échap pour annuler")',
  'c.position.copy(this.island.at(s.i0,s.j0,s.w,s.h)),this.scene.add(c),this.ghost=c,this.ghostKey=o,this.ui.setHint(s.why?"✋ "+s.why:"✅ Emplacement possible — Espace pour construire · Échap pour annuler"),this.planLook35(c,s)'),
]
ANCHOR=':"Séjour")\n}\n'
for f in sys.argv[1:]:
    s=open(f,encoding='utf-8').read()
    if 'planStep35' in s: print(f,'déjà patché'); continue
    for a,b in SUBS:
        assert s.count(a)==1,(f,a[:60],s.count(a)); s=s.replace(a,b)
    assert s.count(ANCHOR)==1,'anchor'
    s=s.replace(ANCHOR,ANCHOR+NEW)
    open(f,'w',encoding='utf-8').write(s); print(f,'ok')
