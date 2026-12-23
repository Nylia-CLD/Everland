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
  + 'catch(e){console.error(e);document.body.insertAdjacentHTML("beforeend","<p style=\'font:20px sans-serif;padding:30px\'>Ce navigateur est trop ancien pour lancer le jeu. Essaie avec Chrome, Edge ou Firefox à jour.</p>");}})()</script>';
let page = h.replace('</body>', () => lanceur + '</body>');
const sets = ['nature', 'park', 'house', 'kitchen', 'furniture', 'stylized', 'isle_trees', 'isle_small', 'chars', 'anim', 'fossils', 'accs', 'bees', 'flowers', 'buildings', 'statues', 'garden', 'bridge', 'bushes', 'skel', 'habitants']; 
// 10.8 (22/12) : chaque modèle est compressé (gzip, sans perte) avant d'être mis dans la page : le fichier pèse ~40 % de moins.
// Le jeu le décompresse au chargement (models.ts, DecompressionStream).
const glb = '<script>window.__GLB={' + sets.map((s) => s + ':"data:application/gzip;base64,' + zlib.gzipSync(fs.readFileSync('dist/' + s + '.glb'), { level: 9 }).toString('base64') + '"').join(',') + '};</script>';
fs.mkdirSync(OUT,{recursive:true});
{ const d = new Date(); const V = 'version du ' + d.toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); page = page.replace('<title>Petite Île à Deux</title>', '<title>Petite Île à Deux · ' + V + '</title>').replace('<body>', '<body><script>window.__ILE_V__=' + JSON.stringify(V) + '</script>'); }
fs.writeFileSync(OUT + '/Petite Ile a Deux - jeu.html', page.replace('<body>', '<body>' + glb));
console.log(page.length, fs.statSync(OUT + '/Petite Ile a Deux - jeu.html').size);
// VERSION TEST : île terminée, sauvegarde séparée, solo
fs.writeFileSync(OUT + '/Petite Ile a Deux - TEST.html', page.replace('<body>', '<body><script>window.__ILE_TEST__=true</script>' + glb));
