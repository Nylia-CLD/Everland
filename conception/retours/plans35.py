# Ajoute l'aperçu des plans de construction (plans35.js) dans les HTML du jeu.
# Usage : python3 conception/retours/plans35.py "Petite Ile a Deux - jeu.html" "Petite Ile a Deux - TEST.html"
# Sans effet si le HTML contient déjà planStep35. S'arrête si un morceau de code attendu a changé.
import sys,os
NEW=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'plans35.js'),encoding='utf-8').read()
SUBS=[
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
