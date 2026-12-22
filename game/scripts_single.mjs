import fs from 'fs';
// Produit les 2 HTML autonomes. Dossier de sortie : variable OUT (par défaut ../ = racine du dépôt).
const OUT = process.env.OUT || '..';
let h = fs.readFileSync('dist/index.html','utf8');
h = h.replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+)"><\/script>/, ()=>'');
h = h.replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+)">/, (m,f)=>"<style>"+fs.readFileSync("dist/"+f,"utf8")+"</style>");
const js = fs.readdirSync('dist/assets').find(f=>f.endsWith('.js'));
const code = fs.readFileSync('dist/assets/'+js,'utf8').split('</script').join('<\\/script');
let page = h.replace('</body>', () => '<script type="module">' + code + '</script></body>');
const sets = ['nature', 'park', 'house', 'kitchen', 'furniture', 'stylized', 'isle_trees', 'isle_small', 'chars', 'anim', 'fossils', 'accs', 'bees', 'flowers', 'buildings', 'statues', 'garden', 'bridge', 'bushes', 'skel', 'habitants']; 
const glb = '<script>window.__GLB={' + sets.map((s) => s + ':"data:model/gltf-binary;base64,' + fs.readFileSync('dist/' + s + '.glb').toString('base64') + '"').join(',') + '};</script>';
fs.mkdirSync(OUT,{recursive:true});
{ const d = new Date(); const V = 'version du ' + d.toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); page = page.replace('<title>Petite Île à Deux</title>', '<title>Petite Île à Deux · ' + V + '</title>').replace('<body>', '<body><script>window.__ILE_V__=' + JSON.stringify(V) + '</script>'); }
fs.writeFileSync(OUT + '/Petite Ile a Deux - jeu.html', page.replace('<body>', '<body>' + glb));
console.log(page.length, fs.statSync(OUT + '/Petite Ile a Deux - jeu.html').size);
// VERSION TEST : île terminée, sauvegarde séparée, solo
fs.writeFileSync(OUT + '/Petite Ile a Deux - TEST.html', page.replace('<body>', '<body><script>window.__ILE_TEST__=true</script>' + glb));
