"""Corrections du 21/12 (collisions, chutes, objets flottants, notifications de ramassage).

S'applique directement aux deux HTML de référence (version la plus à jour du jeu).
Chaque remplacement vérifie que le texte d'origine existe exactement une fois ;
le script refuse de tourner deux fois (marqueur MARK).

Usage : python3 conception/retours/corrections34.py   (depuis la racine du dépôt)
"""
from pathlib import Path
import sys

MARK = '/*corr34*/'
import os
ROOT = Path(os.environ.get('ILE_DIR') or Path(__file__).resolve().parents[2])
HERE = Path(__file__).resolve().parent

# ---------------------------------------------------------------- remplacements JS
SUBS = []
def sub(old, new, count=1):
    SUBS.append((old, new, count))

# 0. rendre quelques fonctions internes accessibles au module de notifications
sub('window.__game=a,',
    'window.__game=a,' + MARK + 'window.__ilePick={thumb:Ls,fill:Ra,def:tt,icon:at,poufs:ti},')

# 1. NOTIFICATIONS DE RAMASSAGE ------------------------------------------------
# tout objet qui entre dans le sac s'affiche en bas à droite (icône, xN, nom)
sub('give(e,t=1){if(e==="sac_poufs")return this.save.money+=1e4*t,this.sfx.play("coin"),this.ui.toast("💰 +10 000 Poufs !"),this.ui.refresh(),!0;',
    'give(e,t=1){if(e==="sac_poufs")return this.save.money+=1e4*t,this.sfx.play("coin"),window.__ilePickup?.("__poufs",1e4*t),this.ui.refresh(),!0;')
sub('this.save.inv.push({id:e,n:t})}return this.ui.refresh(),this.persist(),!0}',
    'this.save.inv.push({id:e,n:t})}return window.__ilePickup?.(e,t),this.ui.refresh(),this.persist(),!0}')
# ramassage au sol : plus d'alerte en haut (la ligne en bas à droite suffit)
sub('this.save.money+=t.n,this.sfx.play("coin"),this.ui.toast(`+${t.n} Poufs`),this.ui.refresh();',
    'this.save.money+=t.n,this.sfx.play("coin"),window.__ilePickup?.("__poufs",t.n),this.ui.refresh();')
sub('this.sfx.play("pop"),this.ui.toast(`${tt(t.id).icon} ${tt(t.id).name}${t.n>1?" × "+t.n:""}`)}',
    'this.sfx.play("pop")}')
# récoltes : bois, bambou, fleurs, herbes, légumes, baies, souche
sub('(this.give("bambou"),this.ui.toast("🎋 Bambou !"))', '(this.give("bambou"))')
sub('(this.give("bois"),this.ui.toast("🪵 Bois !"))', '(this.give("bois"))')
sub(',this.ui.toast(`${tt(t).icon} ${tt(t).name} cueillie`);return}', ';return}')
sub(',this.ui.toast("🌱 Mauvaise herbe arrachée");return}', ';return}')
sub(',this.ui.toast(`Récolte : ${tt(s.data.veg).name} ×${o} 🧺`),this.persist();return}', ',this.persist();return}')
sub(',this.ui.toast(s.data.fruit==="fraise"?"🍓 3 fraises !":"🫐 3 framboises !");return}', ';return}')
sub('this.give("bois"),this.ui.toast("Souche retirée !");return}', 'this.give("bois");return}')
sub(',this.ui.toast("Buisson arraché : il est dans ton sac, tu peux le replanter ailleurs.");', ';')
sub(',this.ui.toast("Buisson arraché.");return}', ';return}')
# toutes les autres alertes : plus discrètes (sans émoji décoratif au début, pas de « grosse » alerte)
sub('toast(e,t=!1){const n=Jt("div","toast"+(t?" big":""));for(n.textContent=e,',
    'toast(e,t=!1){e=String(e).replace(/^(?:[\\u2600-\\u27BF\\u{1F000}-\\u{1FAFF}\\uFE0F\\u200D]+\\s*)+/u,"");const n=Jt("div","toast");for(n.textContent=e,')

# 2. CHUTE DES FRUITS -----------------------------------------------------------
# les fruits qui pendent dans l'arbre tombent eux-mêmes (plus de fruits qui apparaissent au centre de l'arbre)
sub('const i=e.data.fruit,s=i==="pousse_poufs",o=s?"sac_poufs":i,r=3;this.doEdit(t,s?"fini":_t());for(let c=0;c<r;c++){const l=this.facing+Math.PI+(c-1)*.8,h=e.mesh.position.clone().add(new R(0,2.2,0)),u=new R(e.mesh.position.x+Math.sin(l)*1,0,e.mesh.position.z+Math.cos(l)*1);u.y=_e(u.x,u.z)+.1,setTimeout(()=>this.island.drop(o,h,u),250+c*120)}',
    'const i=e.data.fruit,s=i==="pousse_poufs",o=s?"sac_poufs":i;const FG=e.mesh.getObjectByName("fruits"),FL=[];if(FG){e.mesh.updateMatrixWorld(!0);for(const q of [...FG.children]){const P=q.getWorldPosition(new R);FL.push({m:q,p:P})}FG.name="fruits_tombent"}const r=s?3:Math.max(3,Math.min(8,FL.length));this.doEdit(t,s?"fini":_t());'
    'for(let c=0;c<r;c++){const F=FL[c%Math.max(1,FL.length)],l=this.facing+Math.PI+(c-1)*.8,h=F&&c<FL.length?F.p.clone():e.mesh.position.clone().add(new R(Math.sin(l)*.7,2.2,Math.cos(l)*.7)),u=new R(h.x+(h.x-e.mesh.position.x)*.35,0,h.z+(h.z-e.mesh.position.z)*.35);u.y=_e(u.x,u.z)+.1;'
    'setTimeout(()=>{F&&c<FL.length&&F.m.removeFromParent();this.island.drop(o,h,u);const D=this.island.drops[this.island.drops.length-1];D&&(D.fall=1,F&&c<FL.length&&D.mesh.scale.copy(F.m.getWorldScale(new R)))},180+c*170+Math.random()*90)}'
    'if(FG)setTimeout(()=>{for(const q of FL.slice(r))q.m.removeFromParent();FG.children.length||FG.removeFromParent()},180+r*170+200);')
# la modification « secoué » (aussi reçue par l'autre joueur) fait tomber les fruits restants au lieu de les effacer
sub('this.things.get(this.key("tree",o,r))?.mesh.getObjectByName("fruits")?.removeFromParent()',
    'window.__ileFruitFall?.(this,this.things.get(this.key("tree",o,r))?.mesh.getObjectByName("fruits"))')
# vraie gravité pour tout ce qui tombe : chute, rebonds amortis, petit roulé jusqu'à l'endroit où l'objet se pose
sub('updateDrops(e){for(const t of this.drops){if(t.t>=1)continue;t.t=Math.min(1,t.t+e*(t.slow?.61:1.6));',
    'updateDrops(e){for(const t of this.drops){if(t.t>=1)continue;if(!t.slow&&window.__ileDropStep){window.__ileDropStep(t,e,_e);continue}t.t=Math.min(1,t.t+e*(t.slow?.61:1.6));')


# 3. COLLISIONS -------------------------------------------------------------------
# dehors : le corps ne rentre plus dans les murs, murets, piliers, étals… (carte de collisions, voir corrections34.js)
# on refuse un pas qui entre dans une zone pleine ; si on y est déjà (objet posé sur soi), on peut toujours en sortir
sub('return w.ok&&M.ok?(this.pos.x=y,this.pos.z=x,',
    'return w.ok&&M.ok&&!(window.__ileBlk&&window.__ileBlk(y,x)&&!window.__ileBlk(this.pos.x,this.pos.z))?(this.pos.x=y,this.pos.z=x,')
# buissons à baies : on ne passe plus au travers
sub('for(const[A,p]of[["tree",.75],["rock",.62],["bush",.55]])', 'for(const[A,p]of[["tree",.75],["rock",.62],["bush",.55],["berry",.5]])')
# objets posés : marge du corps un peu plus large (on ne rentre plus dans le bord des meubles et de la déco)
sub('if(Math.hypot(Math.max(0,b.min.x-x,x-b.max.x),Math.max(0,b.min.z-z,z-b.max.z))>.23)continue',
    'if(Math.hypot(Math.max(0,b.min.x-x,x-b.max.x),Math.max(0,b.min.z-z,z-b.max.z))>.28)continue')
# intérieurs : même marge du corps autour des meubles
sub('p.solids.some(w=>x>w.x0-.22&&x<w.x1+.22&&M>w.z0-.22&&M<w.z1+.22)',
    'p.solids.some(w=>x>w.x0-.27&&x<w.x1+.27&&M>w.z0-.27&&M<w.z1+.27)')

# ---------------------------------------------------------------- module ajouté
EXTRA = (HERE / 'corrections34.js').read_text(encoding='utf8')
CSS = (HERE / 'corrections34.css').read_text(encoding='utf8')


def patch(path: Path):
    s = path.read_text(encoding='utf8')
    if MARK in s:
        print(path.name, ': déjà corrigé, rien à faire'); return
    for old, new, count in SUBS:
        n = s.count(old)
        if n != count:
            sys.exit(f'{path.name} : texte trouvé {n} fois au lieu de {count} :\n  {old[:110]}')
        s = s.replace(old, new)
    # module JS + CSS juste avant le module principal du jeu
    anchor = '<div id="app"></div><script type="module">'
    assert s.count(anchor) == 1, 'ancre du module introuvable'
    s = s.replace(anchor, f'<style>{CSS}</style><script>{MARK}\n{EXTRA}\n</script>' + anchor)
    path.write_text(s, encoding='utf8')
    print(path.name, ': corrigé')


if __name__ == '__main__':
    for mode in ['jeu', 'TEST']:
        patch(ROOT / f'Petite Ile a Deux - {mode}.html')
