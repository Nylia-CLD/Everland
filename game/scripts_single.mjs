import fs from 'fs';
import zlib from 'zlib';
// Produit les 2 HTML autonomes. Dossier de sortie : variable OUT (par défaut ../ = racine du dépôt).
const OUT = process.env.OUT || '..';
let h = fs.readFileSync('dist/index.html','utf8');
h = h.replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+)"><\/script>/, ()=>'');
h = h.replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+)">/, (m,f)=>"<style>"+fs.readFileSync("dist/"+f,"utf8")+"</style>");
const js = fs.readdirSync('dist/assets').find(f=>f.endsWith('.js'));
// 10.8 (23/12) : le code du jeu est lui aussi compressé (gzip, sans perte) : 3,3 Mo → 1,9 Mo dans la page.
// Un petit lanceur le décompresse (DecompressionStream, déjà utilisé pour les modèles) puis l'exécute tel quel, comme avant.
const code = fs.readFileSync('dist/assets/'+js,'utf8');
const gz = zlib.gzipSync(Buffer.from(code, 'utf8'), { level: 9 }).toString('base64');
const lanceur = '<script>(async()=>{try{const b=Uint8Array.from(atob("' + gz + '"),(c)=>c.charCodeAt(0));'
  + 'const t=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).text();'
  + 'const s=document.createElement("script");s.type="module";s.textContent=t;document.body.appendChild(s);}'
  + 'catch(e){console.error(e);document.getElementById("chargement").remove();document.body.insertAdjacentHTML("beforeend","<p style=\'font:20px sans-serif;padding:30px\'>Ce navigateur est trop ancien pour lancer le jeu. Essaie avec Chrome, Edge ou Firefox à jour.</p>");}})()</script>';
let page = h.replace('</body>', () => lanceur + '</body>');
const sets = ['nature', 'park', 'house', 'kitchen', 'furniture', 'stylized', 'isle_trees', 'isle_small', 'chars', 'anim', 'fossils', 'accs', 'bees', 'flowers', 'buildings', 'statues', 'garden', 'bridge', 'bushes', 'skel', 'habitants']; 
// 10.8 (22/12) : chaque modèle est compressé (gzip, sans perte) avant d'être mis dans la page : le fichier pèse ~40 % de moins.
// Le jeu le décompresse au chargement (models.ts, DecompressionStream).
const glb = '<script>window.__GLB={' + sets.map((s) => s + ':"data:application/gzip;base64,' + zlib.gzipSync(fs.readFileSync('dist/' + s + '.glb'), { level: 9 }).toString('base64') + '"').join(',') + '};</script>';
// images de l'écran de chargement : au tout début de la page ; les modèles (20 Mo) viennent après cet écran, qui s'affiche donc sans attendre
const images = '<script>window.__CHARGEMENT={' + ['printemps', 'ete', 'automne', 'hiver', 'avion'].map((n) => n + ':"data:image/webp;base64,' + fs.readFileSync('dist/chargement/' + n + '.webp').toString('base64') + '"').join(',') + '};</script>';
if (!page.includes('<!--modeles-->')) throw new Error('repère <!--modeles--> absent de index.html');
page = page.replace('<body>', () => '<body>' + images).replace('<!--modeles-->', () => glb);
fs.mkdirSync(OUT,{recursive:true});
{ const d = new Date(); const V = 'version du ' + d.toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); page = page.replace('<title>Everland</title>', '<title>Everland · ' + V + '</title>').replace('<body>', '<body><script>window.__ILE_V__=' + JSON.stringify(V) + '</script>'); }
fs.writeFileSync(OUT + '/Everland - jeu.html', page);
console.log(page.length, fs.statSync(OUT + '/Everland - jeu.html').size);
// VERSION TEST : île terminée, sauvegarde séparée, solo
fs.writeFileSync(OUT + '/Everland - TEST.html', page.replace('<body>', '<body><script>window.__ILE_TEST__=true</script>'));
