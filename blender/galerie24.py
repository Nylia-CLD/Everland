from pathlib import Path
import sys
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
import skel as sk
from skel import *
sk.supports=lambda *a:None
original=sk.spine
def vertebrae(pts,n,size,*args,**kwargs):
 chain=original(pts,n,size,*args,**kwargs)
 for (a,u,r),(b,v,s) in zip(chain,chain[1:]):
  rod(a,b,r*.64,s*.64,BONE2())
 return chain
sk.spine=vertebrae
sk.tube0=sk.tube
def relief(pts,r0,r1,*args,**kw):
 if kw.get("ring")==5:r0*=2.1;r1*=1.98
 return sk.tube0(pts,r0,r1,*args,**kw)
sk.tube=relief
finish0=sk.finish
def finish22(name):
 if name=='SKEL_cerf':
  for d in (-1,1):
   bone((-.98,0,1.62),(-1.1,d*.2,1.55),.077)
   bone((.7,d*.22,1.78),(.85,d*.24,1.45),.06)
   bone((.8,d*.29,.85),(.91,d*.26,.4),.031)
   bone((-.85,d*.26,1),(-1.05,d*.27,.54),.036)
   tube([(1.82,d*.09,2.48),(1.92,d*.08,2.3),(2.29,d*.05,2.32)],.037,.018)
   for k in range(6):ell((2+.033*k,d*.064,2.35),(.021,.017,.03),BONE2(),sub=1)
   for k in range(5):
    a=k*.37
    p=Vector((1.57-.54*math.sin(a),d*(1.27+.45*math.cos(a)),3.31+.3*math.cos(a)))
    rod(p,p+Vector((-.18-.08*k,d*.14,.38-.04*k)),.042,.006,BONE2())
  bone((-.22,0,.96),(.66,0,1.03),.045)
 if name=='SKEL_mammouth':
  for d in (-1,1):
   bone((1.25,d*.52,2.73),(1.4,d*.66,2.2),.16)
   bone((1.45,d*.8,1.2),(1.53,d*.76,.36),.105)
   bone((-1.4,d*.7,1.35),(-1.67,d*.65,.35),.095)
   bone((1.25,0,3.05),(1.15,d*.6,2.74),.12)
   tube([(2.3,d*.23,2.88),(2.35,d*.24,2.32),(2.8,d*.16,2.18),(2.95,0,2.26)],.084,.065)
   for j in range(4):ell((2.46+j*.08,d*.19,2.33),(.055,.058,.08),BONE2())
  bone((1.75,0,2.85),(2.32,0,3),.19)
  ell((2.75,0,2.98),(.07,.18,.17),DARK())
 return finish0(name)
sk.finish=finish22
def girdle(x,y,h):
 def pt(a,b):return (x+a,y,h+b)
 if x<0:
  tube([pt(-.85,.13),pt(-.4,.28),pt(.14,.28),pt(.71,.09)],.12,.17)
  tube([pt(-.54,.21),pt(-.38,-.14),pt(-.72,-.67),pt(-.2,-.55),pt(.41,-.26),pt(.48,.16)],.155,.083)
  bone(pt(-.33,.16),pt(.14,-.26),.125)
 else:
  tube([pt(-.95,.44),pt(-.57,.31),pt(0,-.08),pt(.23,-.33),(x+.15,y*.42,h-.61)],.17,.094)
  tube([pt(-.95,.44),pt(-.83,.77),pt(-.36,.41),pt(.08,-.05)],.13,.14)
  bone(pt(-.82,.54),pt(-.29,.29),.14)
 for k in range(-2,3):
  bone((x,k*.092+y,.34),(x+.24-.033*k*k,k*.12+y,.055),.091)
def diplo():
 vertebrae([(-10,0,.55),(-7,0,1.32),(-4,0,2.21),(-1.6,0,3.32),(.2,0,3.44),(2,0,3.02),(4,0,3.25),(6,0,4.23),(8,0,4.8)],86,lambda u:.037+.19*math.sin(u*math.pi),lambda u:.35+1.6*math.sin(u*math.pi),ribs=(.38,.63,lambda v:.52+1.14*math.sin(math.pi*v),.82))
 sk.skull((8.3,0,4.8),.67,.39,.39)
 for d in (-1,1):
  for x,y,z in [(-1.5,.65,3.3),(1.65,.62,3.05)]:
   bone((x,0,z),(x,d*y,z-.48),.24)
   girdle(x,d*y,z-.47)
   leg([(x,d*y,z-.56),(x+.18,d*y,1.53),(x-.08,d*y,.47),(x,d*y,.13)],.21,toes=4,toe_len=.25,claw=False,side=d)
 return finish0('SKEL_diplo')
def ajoure(c,L,H,W,teeth=True,beak=False):
 c=Vector(c)
 for d in (-1,1):
  def p(x,y,z):return c+Vector((L*x,W*y*d,H*z))
  def os(points,r1,r2):tube([p(*a) for a in points],H*r1,H*r2,n=15,ring=7)
  os([(-.31,.2,-.18),(-.26,.38,.24),(-.08,.32,.41),(.2,.25,.3),(.48,.22,.13),(.65,.12,.04),(.65,.06,-.18)],.132,.063)
  os([(-.28,.25,-.19),(-.1,.38,-.11),(.17,.33,-.18),(.51,.21,-.19),(.65,.04,-.16)],.089,.061)
  os([(-.23,.38,.26),(-.15,.42,.04),(-.1,.38,-.16)],.074,.042)
  os([(.15,.32,.28),(.09,.4,-.01),(.17,.33,-.18)],.075,.07)
  os([(.39,.24,.18),(.47,.23,-.03),(.4,.26,-.17)],.065,.044)
  os([(-.22,.28,-.16),(-.11,.34,-.39),(.32,.23,-.49),(.61,.055,-.42)],.09,.043)
  for k in range(10):
   u=.13+.05*k
   rod(p(u,.35-.39*u,-.19),p(u-.014,.35-.39*u,-.31+.03*math.sin(k)),H*.026,.002,BONE2())
 for x,y,z in [(-.29,.21,-.09),(-.1,.33,.41),(.22,.27,.25),(.645,.13,-.14),(.61,.065,-.43)]:
  rod(p(x,-y,z),p(x,y,z),H*.065)
sk.skull=ajoure
def brachio():
 chain=vertebrae([(-6.3,0,1.6),(-4.2,0,2.4),(-2.2,0,3.21),(-.9,0,3.72),(1.2,0,4.14),(2.3,0,4.35),(3.1,0,5.08),(3.55,0,6.42),(3.82,0,7.77),(4.25,0,8.35),(4.75,0,8.31)],62,lambda u:.06+.21*math.sin(u*math.pi),lambda u:.46+1.52*math.sin(u*math.pi),ribs=(.305,.56,lambda v:.55+1.6*math.sin(v*math.pi),1.01))
 for k,(a,u,r) in enumerate(chain[:-1]):
  if u<.55:continue
  b=chain[k+1][0]
  for d in [-1,1]:
   tube([a,a+Vector((-.06,d*r*1.3,-.08)),b+Vector((-.09,d*r*1.14,-.06)),b],r*.27,r*.19,n=8)
 ajoure((5.04,0,8.27),1.07,.72,.56)
 for d in [-1,1]:
  for x,h in [(-1.39,3.45),(1.87,4.17)]:
   y=d*.74
   bone((x,0,h),(x,y,h-.61),.3)
   girdle(x,y,h-.62)
   leg([(x,y,h-.64),(x+.12,y,h*.49),(x-.08,y,.53),(x+.1,y,.14)],.235,toes=4,toe_len=.29,claw=False,side=d)
   bone((x+.05,y+.2*d,h*.49),(x+.09,y+.19*d,.52),.12)
  tips=[]
  for p,u,r in chain:
   if .385<u<.526:
    length=.55+1.6*math.sin(math.pi*(u-.305)/.255)
    tips.append(p+Vector((-.12*length,d*.5555,-.95*length)))
  tube(tips,.042,.083)
  for p in tips[1:-1:2]:
   tube([p,p+Vector((.12,-d*.32,-.12)),p+Vector((.15,-d*.56,-.14))],.046,.032)
 return finish0("SKEL_brachio")
reset()
roots=[f() for f in (trex,tricera,stego,mammouth,cerf,diplo,brachio)]
sel(roots)
bpy.ops.export_scene.gltf(filepath=str(root/'galerie24.glb'),export_format='GLB',use_selection=True,export_apply=True)

