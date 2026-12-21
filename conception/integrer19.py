from pathlib import Path
import tempfile,sys
D=Path(tempfile.gettempdir())/'ile19qa'
for mode in ['TEST','jeu']:
 f=Path('Petite Ile a Deux - '+mode+'.html')
 src=D/f.name
 if not src.exists():src.write_bytes(f.read_bytes())
 s=src.read_text('utf8')
 def sub(x,y,count=1):
  global s
  assert s.count(x)==count,x
  s=s.replace(x,y)
 js=Path('conception/atelier19.js').read_text('utf-8-sig').replace('GRANITJSON',Path('blender/granit.json').read_text())
 sub(s[s.index('function Nh('):s.index('function ZM(',s.index('function Nh('))],js)
 sub('Bp(5,5933768)','atelierIle("rondins",3.17)',2)
 sub('l=ax(c)??r,h=bn(t,e)','l=r,h=bn(t,e)')
 sub('()=>mt("bench",{width:1.9})','()=>kt("G_banc_fer_noir")?_x(xn("G_banc_fer_noir"),2,1):Zx()')
 sub('()=>mt("bench_A",{width:1.7})','()=>atelierIle("rondins")')
 sub('const bo=a=>o0.find','''for(const [id,title,icon,w,col] of [
 ["banc_rondins","Banc en rondins et lin","🪑",2],["canape_diner","Banquette rétro cerise","🛋️",2,0xce3832],["commode","Commode chêne et fer","🗄️",2],["armoire","Armoire chêne et fer","🚪",1],["lanterne","Lanterne en papier","🏮",1],["champignon","Champignon d’automne","🍄",1,0xca5725],["livres","Livres reliés","📚",1],["table","Table chêne et fer","🪵",2],
 ["cadeaux","Cadeaux de fête","🎁",1],["ours","Ourson cannelle","🧸",1],["bambou","Clôture de bambou","🎋",2],["horloge","Horloge marine","🕰️",1],["tonneau","Tonneau du port","⚓",1],["bibliotheque","Bibliothèque","📚",2],["rug_tapissauge","Tapis botanique","🌿",2],["rug_tapispatch","Tapis patchwork","🧶",2],["ammonite","Ammonite sur socle","🐚",1],["retro","Table rétro cerise","🍒",2],["rug_tapismer","Tapis marin","🌊",2]
 ])o0.push(et("f_ile_"+id,title,icon,w*900,w,id.startsWith("rug")?2:1,()=>atelierIle(id.split("_").pop(),1.74,col),id.startsWith("rug")?"in":"both"));
 const bo=a=>o0.find''')
 sub(']],Kh=[','],["Lin bleu",0xc5dbe3,0xe5edf1,"stripes",600],["Boiserie noyer",0x78503b,0x966347,"stripes",800],["Pêche à pois",0xf4c6ae,0xffeed1,"dots",600],["Encre marine",0x263957,0x324766,"stripes",800],["Jade à pois",0x52847a,0x91bc9e,"dots",800]],Kh=[')
 sub(']];function iw(','''],["Parquet tressé miel",0xd2995b,0xad6a38,1000,"tresse"],["Parquet tressé fumé",0x795044,0x56352c,1000,"tresse"],["Parquet tressé blond",0xeac690,0xd3a16b,1000,"tresse"],["Ardoise",0x61676e,0x444c57,900,"carreaux"],["Damier terracotta",0xf2d6af,0xb46447,900,"damier"],["Moquette indigo",0x394975,0x2d375d,900,"moquette"]];function iw(''')
 sub('if(t==="damier")i.fillStyle','''if(t==="tresse"){
 i.fillStyle="#653825";i.fillRect(0,0,64,64)
 for(let x=0;x<2;x++)for(let y=0;y<2;y++){
 i.save();i.translate(16+32*x,16+32*y);if(x!==y)i.rotate(Math.PI/2)
 for(let z=0;z<4;z++){i.fillStyle=s((z+x+y)%3?a:e);i.fillRect(-16,z*8-16,31.5,7.5)
 i.fillStyle="#fff6d740";i.fillRect(-16,z*8-16,31,.85);i.fillStyle="#51251430";i.fillRect(-14+z,z*8-12,16+z,.65)}
 i.restore()}
 }else if(t==="damier")i.fillStyle''')
 sub('background:${v[4]==="damier"','background:${v[4]==="tresse"?\x60url(${Fm(v[1],v[2],v[4]).image.toDataURL()}) 0 0/36px 36px\x60:v[4]==="damier"')
 out=D/(mode+'.html')
 if 'publish' in sys.argv:
  assert f.read_bytes()==src.read_bytes()
  out=f
 else:sub('window.__game=a','window.check19={o0,Nh,hw,Fm,Kh,gl,vl,Zr,Wn,Ql,R,an,Ol,ct},window.__game=a')
 out.write_bytes(s.encode('utf8'))

