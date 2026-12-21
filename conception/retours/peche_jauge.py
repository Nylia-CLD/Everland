# Pêche à jauge (21/12) : remplace le simple « Ça mord ! ESPACE ! » par un mini-jeu.
# Quand le poisson mord et qu'on appuie sur Espace, une barre apparaît en bas au centre :
# une zone verte bouge (le poisson), on garde l'hameçon dedans en maintenant Espace
# (ou le doigt / la souris) pour aller à droite ; relâché, il revient à gauche.
# La jauge du dessous se remplit dans le vert et se vide dehors : pleine = poisson attrapé,
# vide = le poisson se décroche. Plus le poisson est gros ou rare, plus c'est dur.
#
# Usage : python3 conception/retours/peche_jauge.py   (depuis la racine du dépôt)
# Applique les remplacements aux 2 HTML. Ne fait rien si c'est déjà appliqué (marqueur pecheJauge).
import sys

FILES = ["Petite Ile a Deux - jeu.html", "Petite Ile a Deux - TEST.html"]

STYLE = (
    ".pecheJ{position:fixed;left:50%;bottom:64px;transform:translate(-50%);width:min(460px,88vw);z-index:60;pointer-events:none;"
    "background:#fdf6e8f5;color:#4a3320;border-radius:22px;padding:9px 16px 10px;box-shadow:0 0 0 2.5px #7a5332,0 0 0 5px #fff6e4,0 12px 24px -8px #3c230f80;"
    "font-weight:800;text-align:center;font-size:15px;user-select:none}"
    ".pecheJ .pj-t{margin-bottom:8px}"
    ".pecheJ .pj-bar{position:relative;height:42px;border-radius:14px;overflow:hidden;background:linear-gradient(#5fb7d6,#2f7fa6);box-shadow:inset 0 0 0 3px #7a5332,inset 0 6px 10px #00000030}"
    ".pecheJ .pj-zone{position:absolute;top:3px;bottom:3px;border-radius:10px;background:linear-gradient(#8fe07acc,#4fb04acc);box-shadow:inset 0 0 0 2px #2f7a2b}"
    ".pecheJ .pj-fish{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:20px;opacity:.75;filter:brightness(.35) saturate(0)}"
    ".pecheJ .pj-hook{position:absolute;top:-2px;width:26px;height:46px;transform:translate(-50%);transition:filter .15s}"
    ".pecheJ .pj-hook.in{filter:drop-shadow(0 0 5px #fff6a8)}"
    ".pecheJ .pj-g{margin-top:9px;height:12px;border-radius:8px;background:#e9dcc3;box-shadow:inset 0 0 0 2px #7a5332;overflow:hidden}"
    ".pecheJ .pj-g i{display:block;height:100%;width:35%;border-radius:8px;background:linear-gradient(90deg,#f2c14e,#6cc04a)}"
    ".pecheJ .pj-h{margin-top:7px;font-size:12.5px;font-weight:700;opacity:.85}"
    ".pecheJ kbd{background:#ffd35a;border-radius:6px;padding:1px 6px;box-shadow:inset 0 -2px 0 #d9a92c}"
    ".pecheJ.out .pj-bar{box-shadow:inset 0 0 0 3px #c0442f,inset 0 6px 10px #00000030}"
)

HOOK_SVG = (
    '<svg class="pj-hook" viewBox="0 0 26 46"><line x1="17" y1="0" x2="17" y2="10" stroke="#fff" stroke-width="1.5"/>'
    '<circle cx="17" cy="13" r="3" fill="none" stroke="#4b5560" stroke-width="2.6"/>'
    '<path d="M17 16 V31 A6.5 6.5 0 0 1 4 31 V26 L8 29.5" fill="none" stroke="#4b5560" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
    '<path d="M17 16 V31 A6.5 6.5 0 0 1 4 31 V26 L8 29.5" fill="none" stroke="#c9d3dc" stroke-width="1.2" stroke-linecap="round"/></svg>'
)

HTML = (
    '<style>' + STYLE + '</style><div class="pj-t">🎣 Ça tire ! Garde l\'hameçon dans la zone verte</div>'
    '<div class="pj-bar"><div class="pj-zone"><span class="pj-fish">🐟</span></div>' + HOOK_SVG + '</div>'
    '<div class="pj-g"><i></i></div>'
    '<div class="pj-h">Maintiens <kbd>Espace</kbd> (ou ton doigt) : l\'hameçon va à droite. Lâche : il revient.</div>'
)

METHODS = (
    # Espace pendant la pêche : lance la jauge quand ça mord, ne fait rien pendant la jauge, sinon ramène.
    'pecheAction(){const f=this.fishing;if(f.state==="fight")return;if(f.state==="bite"&&f.sh)return this.pecheJauge(f);this.reel()}'
    'pecheJauge(f){const c=f.sh.c||{},d=Math.max(0,Math.min(1,((c.size??1)-1)*.25+(c.rare?(1-c.rare)*.55:0)));'
    'f.state="fight";const g=f.fg={d,zone:.5,zv:0,zt:.5,zT:.4,w:.3-.13*d,hook:.5,hv:0,p:.35,hold:!1,t:0,was:!0};'
    'const el=document.createElement("div");el.className="pecheJ";el.innerHTML=PECHEJ_HTML;'
    'document.body.append(el);g.el=el;g.zoneEl=el.querySelector(".pj-zone");g.hookEl=el.querySelector(".pj-hook");g.gEl=el.querySelector(".pj-g i");'
    'const dn=v=>{if(v.target?.closest?.(".win,.dialog,.dock,.tel22,.joy,.wheel"))return;g.hold=!0},up=()=>{g.hold=!1};'
    'addEventListener("pointerdown",dn,!0);addEventListener("pointerup",up,!0);addEventListener("pointercancel",up,!0);'
    'g.off=()=>{removeEventListener("pointerdown",dn,!0);removeEventListener("pointerup",up,!0);removeEventListener("pointercancel",up,!0);el.remove()};'
    'this.ui.setHint("");this.sfx.play("splash");this.player.setMood("surprised",.9);this.pecheDraw(g,!0)}'
    'pecheDraw(g,i){g.zoneEl.style.left=(g.zone-g.w/2)*100+"%";g.zoneEl.style.width=g.w*100+"%";g.hookEl.style.left=g.hook*100+"%";'
    'g.gEl.style.width=Math.max(0,Math.min(1,g.p))*100+"%";g.hookEl.classList.toggle("in",i);g.el.classList.toggle("out",!i)}'
    'pecheTick(f,dt){const g=f.fg;if(!g||this.ui.blocking())return;dt=Math.min(dt,.05);g.t+=dt;const k=this.keys,hold=g.hold||k.has(" ")||k.has("e");'
    # le poisson (zone verte) choisit une nouvelle cible de temps en temps et s'y déplace avec un peu d'élan
    'if(g.zT-=dt,g.zT<=0){g.zT=(.45+Math.random()*1.1)*(1-.35*g.d);g.zt=g.w/2+Math.random()*(1-g.w);Math.random()<.25*g.d&&(g.zv+=(Math.random()-.5)*2.2*g.d)}'
    'g.zv+=((g.zt-g.zone)*(3+6*g.d)-g.zv*(2.4-.9*g.d))*dt;g.zone+=g.zv*dt;'
    'g.zone<g.w/2&&(g.zone=g.w/2,g.zv=0);g.zone>1-g.w/2&&(g.zone=1-g.w/2,g.zv=0);'
    # l'hameçon : maintenu = accélère vers la droite, lâché = retombe vers la gauche, rebond léger aux bords
    'g.hv+=(hold?2.6:-2.6)*dt;g.hv*=1-dt*.8;g.hook+=g.hv*dt;g.hook<0&&(g.hook=0,g.hv=-g.hv*.3);g.hook>1&&(g.hook=1,g.hv=-g.hv*.3);'
    'const i=Math.abs(g.hook-g.zone)<=g.w/2;g.p+=i?(.3-.08*g.d)*dt:-(.17+.12*g.d)*dt;i&&!g.was&&this.sfx.play("pop");g.was=i;this.pecheDraw(g,i);'
    # le bouchon s'agite dans l'eau, le poisson tire
    'f.bob.position.y=f.target.y-.1+Math.sin(g.t*(i?14:24))*(i?.025:.05);'
    'const s=f.sh.mesh.position;s.x+=(f.target.x+(g.zone-.5)*.9-s.x)*Math.min(1,dt*6);s.z+=(f.target.z+Math.sin(g.t*3)*.25-s.z)*Math.min(1,dt*6);'
    'if(g.p>=1){f.state="bite";this.reel()}else if(g.p<=0){f.state="escaped";this.reel()}}'
)

# Le poisson sort de l'eau : gerbe d'eau, saut en arc jusqu'à la main en frétillant, gouttes qui tombent, puis la pose « montrer ».
LEAP = (
    'pecheSaut(f,c){const o=s0(c.id,tt(c.id),c.look,c.size);o.scale.multiplyScalar(1.25);this.scene.add(o);'
    'const a=f.target.clone();a.y-=.15;const h=new R;this.player.hand.getWorldPosition(h);h.y+=.35;'
    'const top=Math.max(a.y,h.y)+1.5+.25*(c.size??1),D=.95,geo=new nt(.035,6,5),mat=new Qe({color:9425151,emissive:2779802,emissiveIntensity:.35,roughness:.15,transparent:!0,opacity:.85}),dr=[];'
    'const drop=(p,n,up)=>{for(let k=0;k<n;k++){const m=new O(geo,mat);m.position.copy(p);this.scene.add(m);const an=Math.random()*6.283,sp=.6+Math.random()*1.4;'
    'dr.push({m,v:new R(Math.cos(an)*sp,up*(1.2+Math.random()*2.2),Math.sin(an)*sp),t:0})}};'
    'drop(a,18,1.6);this.sfx.play("splash");this.busy=!0;this.player.act("raise");this.player.setMood("happy",1.5);'
    'this.facing=Math.atan2(a.x-this.pos.x,a.z-this.pos.z);'
    'const t0=performance.now();let last=t0,fin=!1;const step=()=>{const now=performance.now(),dt=Math.min(.05,(now-last)/1e3);last=now;const u=Math.min(1,(now-t0)/1e3/D);'
    'if(!fin){const e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;this.player.hand.getWorldPosition(h);h.y+=.35;'
    'o.position.set(a.x+(h.x-a.x)*e,a.y+(h.y-a.y)*e+(4*u*(1-u))*(top-Math.max(a.y,h.y)),a.z+(h.z-a.z)*e);'
    'o.rotation.set(Math.sin(now/45)*.35,Math.atan2(h.x-a.x,h.z-a.z)+Math.PI/2+Math.sin(now/70)*.6,Math.PI/2-(u-.5)*2.4);'
    'Math.random()<.35&&drop(o.position,1,.2);'
    'if(u>=1){fin=!0;this.scene.remove(o);this.busy=!1;this.catchCritter(c)}}'
    'for(const d of dr){d.t+=dt,d.v.y-=7*dt,d.m.position.addScaledVector(d.v,dt);const k=Math.max(.2,1-d.t*.9);d.m.scale.set(k*.8,k*1.4,k*.8)}'
    'for(let k=dr.length-1;k>=0;k--)(dr[k].t>1.1||dr[k].m.position.y<a.y-.3)&&(this.scene.remove(dr[k].m),dr.splice(k,1));'
    'if(!fin||dr.length)requestAnimationFrame(step);else geo.dispose(),mat.dispose()};requestAnimationFrame(step)}'
)

REPL = [
    ('if(this.fishing)return this.reel();', 'if(this.fishing)return this.pecheAction();'),
    ('reel(){const e=this.fishing;', 'reel(){const e=this.fishing;e.fg?.off?.(),e.fg=null;'),
    ('this.ui.toast(e.state==="gone"?"Trop tard, il s\'est enfui !":"Trop tôt… le poisson a eu peur.")',
     'this.ui.toast(e.state==="gone"?"Trop tard, il s\'est enfui !":e.state==="escaped"?"Oh non… le poisson s\'est décroché !":"Trop tôt… le poisson a eu peur.")'),
    ('t.line.geometry.setFromPoints([n,t.bob.position]);', 't.line.geometry.setFromPoints([n,t.bob.position]);if(t.state==="fight"){this.pecheTick(t,e);return}'),
    ('ladderNear(){', '/*pecheJauge*/' + METHODS + LEAP + 'ladderNear(){'),
    ('this.catchCritter(e.sh.c)', 'this.pecheSaut(e,e.sh.c)'),
]


def js_str(s):
    import json
    return json.dumps(s, ensure_ascii=False)


def main():
    for f in FILES:
        s = open(f, encoding="utf-8").read()
        if "/*pecheJauge*/" in s:
            print(f, ": déjà appliqué")
            continue
        for a, b in REPL:
            n = s.count(a)
            if n != 1:
                sys.exit(f"{f}: motif trouvé {n} fois : {a[:60]}")
            s = s.replace(a, b.replace("PECHEJ_HTML", js_str(HTML)))
        open(f, "w", encoding="utf-8").write(s)
        print(f, ": pêche à jauge appliquée")


if __name__ == "__main__":
    main()
