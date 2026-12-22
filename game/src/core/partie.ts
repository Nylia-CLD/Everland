// Exporter / importer sa partie (22/12, feuille de route 10.5).
// La partie vit dans le navigateur (localStorage, clés « ile-… », préfixées « TEST: » pour le fichier TEST).
// On l'enregistre dans un petit fichier .json que la créatrice garde où elle veut, et on peut le recharger
// dans n'importe quelle version du jeu (nouveau fichier HTML, autre navigateur, autre ordinateur).

const FORMAT = 'petite-ile-a-deux/partie';
/** clés jamais exportées : identité du navigateur et jeu à deux en cours (propres à cet ordinateur) */
const LOCALES = ['ile-moi', 'ile-heberge', 'ile-rejoindre'];

function rawKeys(): string[] { const ks: string[] = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k) ks.push(k); } } catch { /* */ } return ks; }
/** le jeu TEST range tout sous « TEST:… » (main.ts remplace getItem/setItem et garde les vraies fonctions) : on lit et écrit les vraies clés */
const prefix = (test: boolean) => (test ? 'TEST:' : '');
const W = window as any;
function realGet(k: string): string | null { try { return (W.__ileRawGet ?? Storage.prototype.getItem).call(localStorage, k); } catch { return null; } }
function realSet(k: string, v: string) { (W.__ileRawSet ?? Storage.prototype.setItem).call(localStorage, k, v); }
function realDel(k: string) { localStorage.removeItem(k); }

export interface Partie { format: string; v: number; date: string; test: boolean; version: string; cles: Record<string, string> }

/** toutes les données de la partie de ce navigateur (sans les clés propres à l'ordinateur) */
export function lirePartie(test: boolean): Partie {
  const p = prefix(test), cles: Record<string, string> = {};
  for (const k of rawKeys()) {
    if (!k.startsWith(p)) continue; const b = k.slice(p.length);
    if (!test && k.startsWith('TEST:')) continue;
    if (!b.startsWith('ile-') || LOCALES.includes(b)) continue;
    const v = realGet(k); if (v != null) cles[b] = v;
  }
  return { format: FORMAT, v: 1, date: new Date().toISOString(), test, version: String((window as any).__ILE_V__ ?? 'dev'), cles };
}

/** télécharge la partie dans un fichier « ma-petite-ile-AAAA-MM-JJ-HHhMM.json » */
export function exporterPartie(test: boolean) {
  const P = lirePartie(test), d = new Date(), z = (n: number) => String(n).padStart(2, '0');
  const nom = `ma-petite-ile${test ? '-TEST' : ''}-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}h${z(d.getMinutes())}.json`;
  const url = URL.createObjectURL(new Blob([JSON.stringify(P)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = nom; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return { nom, n: Object.keys(P.cles).length };
}

/** vérifie un fichier de partie ; renvoie un message d'erreur simple ou la partie */
export function lireFichier(texte: string): Partie | string {
  let P: any; try { P = JSON.parse(texte); } catch { return 'Ce fichier n\'est pas une partie du jeu (il est illisible).'; }
  if (!P || P.format !== FORMAT || typeof P.cles !== 'object') return 'Ce fichier n\'est pas une partie de Petite Île à Deux.';
  if (!P.cles['ile-save']) return 'Ce fichier ne contient pas de personnage : il est peut-être vide.';
  try { JSON.parse(P.cles['ile-save']); } catch { return 'La partie dans ce fichier est abîmée.'; }
  return P as Partie;
}

/** remplace la partie de ce navigateur par celle du fichier (les réglages du fichier aussi). Garde d'abord une copie de secours. */
export function importerPartie(P: Partie, test: boolean) {
  const p = prefix(test);
  try { realSet(p + 'ile-secours-avant-import', JSON.stringify(lirePartie(test))); } catch { /* place insuffisante : tant pis pour la copie */ }
  for (const k of rawKeys()) {
    if (!k.startsWith(p)) continue; const b = k.slice(p.length);
    if (!test && k.startsWith('TEST:')) continue;
    if (b.startsWith('ile-') && !LOCALES.includes(b) && b !== 'ile-secours-avant-import') realDel(k);
  }
  for (const [b, v] of Object.entries(P.cles)) if (b.startsWith('ile-') && !LOCALES.includes(b)) realSet(p + b, v);
}
