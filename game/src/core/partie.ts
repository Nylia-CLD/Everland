// Exporter / importer sa partie (22/12, feuille de route 10.5).
// La partie vit dans le navigateur (localStorage, clés « ile-… », préfixées « TEST: » pour le fichier TEST).
// On l'enregistre dans un petit fichier .json que la créatrice garde où elle veut, et on peut le recharger
// dans n'importe quelle version du jeu (nouveau fichier HTML, autre navigateur, autre ordinateur).
// 23/12 : copies de secours automatiques (avant chaque nouvelle version, avant un import), sauvegarde abîmée
// réparée au démarrage, import qui ne laisse jamais une partie à moitié écrite, alerte si le navigateur est plein.

/** identifiant technique : garde l'ancien nom du jeu, sinon les parties déjà exportées ne se rechargeraient plus */
const FORMAT = 'petite-ile-a-deux/partie';
/** clés jamais exportées : identité du navigateur et jeu à deux en cours (propres à cet ordinateur) */
const LOCALES = ['ile-moi', 'ile-heberge', 'ile-rejoindre', 'ile-version-jouee'];
/** copies de secours gardées dans le navigateur (jamais mises dans une autre copie, sinon elles s'emboîteraient) */
export const SECOURS = { import: 'ile-secours-avant-import', version: 'ile-secours-version', precedente: 'ile-secours-precedente' };
const estSecours = (b: string) => b.startsWith('ile-secours') || b.startsWith('ile-save-abimee');
/** clé qui fait partie de la partie : tout « ile-… » (sauf identité et copies), et les parties sur l'île d'une amie (« invite-… ») */
const dePartie = (b: string) => (b.startsWith('ile-') || b.startsWith('invite-')) && !LOCALES.includes(b) && !estSecours(b);

function rawKeys(): string[] { const ks: string[] = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k) ks.push(k); } } catch { /* */ } return ks; }
/** le jeu TEST range tout sous « TEST:… » (main.ts remplace getItem/setItem et garde les vraies fonctions) : on lit et écrit les vraies clés */
const prefix = (test: boolean) => (test ? 'TEST:' : '');
const W = window as any;
function realGet(k: string): string | null { try { return (W.__ileRawGet ?? Storage.prototype.getItem).call(localStorage, k); } catch { return null; } }
function realSet(k: string, v: string) { (W.__ileRawSet ?? Storage.prototype.setItem).call(localStorage, k, v); }
function realDel(k: string) { try { localStorage.removeItem(k); } catch { /* */ } }
/** clés (sans préfixe) de ce jeu-ci : normal ou TEST */
function mesCles(test: boolean) { const p = prefix(test), r: string[] = []; for (const k of rawKeys()) { if (!k.startsWith(p) || (!test && k.startsWith('TEST:'))) continue; r.push(k.slice(p.length)); } return r; }
const lisible = (s: string | null | undefined) => { if (!s) return false; try { const v = JSON.parse(s); return !!v && typeof v === 'object'; } catch { return false; } };

export interface Partie { format: string; v: number; date: string; test: boolean; version: string; cles: Record<string, string> }

/** toutes les données de la partie de ce navigateur (sans les clés propres à l'ordinateur ni les copies de secours) */
export function lirePartie(test: boolean): Partie {
  const p = prefix(test), cles: Record<string, string> = {};
  for (const b of mesCles(test)) { if (!dePartie(b)) continue; const v = realGet(p + b); if (v != null) cles[b] = v; }
  return { format: FORMAT, v: 1, date: new Date().toISOString(), test, version: String(W.__ILE_V__ ?? 'dev'), cles };
}

/** télécharge la partie dans un fichier « everland-partie-AAAA-MM-JJ-HHhMM.json » */
export function exporterPartie(test: boolean) {
  const P = lirePartie(test), d = new Date(), z = (n: number) => String(n).padStart(2, '0');
  const nom = `everland-partie${test ? '-TEST' : ''}-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}h${z(d.getMinutes())}.json`;
  const url = URL.createObjectURL(new Blob([JSON.stringify(P)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = nom; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return { nom, n: Object.keys(P.cles).length };
}

/** vérifie un fichier de partie ; renvoie un message d'erreur simple ou la partie */
export function lireFichier(texte: string): Partie | string {
  let P: any; try { P = JSON.parse(texte); } catch { return 'Ce fichier n\'est pas une partie du jeu (il est illisible ou coupé). Ta partie actuelle n\'a pas été touchée.'; }
  if (!P || P.format !== FORMAT || !P.cles || typeof P.cles !== 'object') return 'Ce fichier n\'est pas une partie de Everland. Ta partie actuelle n\'a pas été touchée.';
  if (!P.cles['ile-save']) return 'Ce fichier ne contient pas de personnage : il est peut-être vide. Ta partie actuelle n\'a pas été touchée.';
  if (!lisible(P.cles['ile-save'])) return 'La partie dans ce fichier est abîmée. Ta partie actuelle n\'a pas été touchée.';
  // toutes les valeurs doivent être du texte (un fichier modifié à la main peut contenir n'importe quoi)
  for (const [b, v] of Object.entries(P.cles)) if (typeof v !== 'string' || !dePartie(b) && !LOCALES.includes(b)) delete P.cles[b];
  return P as Partie;
}

/** écrit la partie P à la place de celle de ce navigateur ; si une écriture échoue, remet exactement l'ancienne */
function ecrire(P: Partie, test: boolean, avant: Partie) {
  const p = prefix(test);
  const vider = () => { for (const b of mesCles(test)) if (dePartie(b)) realDel(p + b); };
  try { vider(); for (const [b, v] of Object.entries(P.cles)) if (dePartie(b)) realSet(p + b, v); }
  catch (e) { vider(); for (const [b, v] of Object.entries(avant.cles)) { try { realSet(p + b, v); } catch { /* */ } } throw e; }
}

/** remplace la partie de ce navigateur par celle du fichier. Garde d'abord une copie de secours ; en cas d'échec, rien n'est changé. */
export function importerPartie(P: Partie, test: boolean) {
  const avant = lirePartie(test);
  if (avant.cles['ile-save']) garder(SECOURS.import, avant, test);
  ecrire(P, test, avant);
}

/** range une copie ; si la place manque, on sacrifie d'abord la plus vieille copie */
function garder(cle: string, P: Partie, test: boolean) {
  const p = prefix(test), s = JSON.stringify(P);
  try { realSet(p + cle, s); return true; } catch { /* plein */ }
  realDel(p + SECOURS.precedente);
  try { realSet(p + cle, s); return true; } catch { return false; }
}

export interface Copie { cle: string; titre: string; P: Partie; nom: string; poufs: number | null }
/** copies de secours disponibles (pour « Revenir à une copie » dans Paramètres → Ma partie) */
export function copiesDeSecours(test: boolean): Copie[] {
  const p = prefix(test), out: Copie[] = [];
  const ajoute = (cle: string, titre: string, P: any) => {
    if (!P || typeof P !== 'object' || !P.cles || !lisible(P.cles['ile-save'])) return;
    const sv = JSON.parse(P.cles['ile-save']); out.push({ cle, titre, P: { format: FORMAT, v: 1, test, version: '', date: new Date().toISOString(), ...P }, nom: String(sv.name ?? ''), poufs: typeof sv.money === 'number' ? sv.money : null });
  };
  const lit = (k: string) => { try { return JSON.parse(realGet(k) || 'null'); } catch { return null; } };
  ajoute(SECOURS.import, 'Avant le dernier import', lit(p + SECOURS.import));
  ajoute(SECOURS.version, 'Avant la dernière nouvelle version du jeu', lit(p + SECOURS.version));
  ajoute(SECOURS.precedente, 'Avant l\'avant-dernière nouvelle version', lit(p + SECOURS.precedente));
  if (test) { const o = lit('TEST:__secours'); if (o && typeof o === 'object') ajoute('__secours', 'Ancienne partie TEST mise de côté', { date: '', cles: o }); }
  return out;
}

/** au lancement, AVANT de lire la partie :
 *  - sauvegarde illisible (coupure pendant l'écriture, navigateur fermé brutalement…) : gardée à part et remplacée par la dernière copie lisible ;
 *  - nouvelle version du jeu : copie de toute la partie avant que la nouvelle version n'y touche.
 *  Renvoie un message pour la joueuse, ou '' si tout va bien. */
export function gardeAuDemarrage(test: boolean): string {
  const p = prefix(test); let msg = '';
  try {
    const brut = realGet(p + 'ile-save');
    if (brut != null && !lisible(brut)) {
      try { realSet(p + 'ile-save-abimee', brut); } catch { /* */ }
      // la copie la plus récente ; on ne reprend que le personnage (sac, Poufs…) : l'île, elle, n'est pas abîmée et reste comme elle est
      const bonne = copiesDeSecours(test).sort((a, b) => String(b.P.date).localeCompare(String(a.P.date)))[0];
      if (bonne) { realSet(p + 'ile-save', bonne.P.cles['ile-save']); msg = 'Ta sauvegarde était abîmée : ton personnage a été repris depuis la dernière copie de secours.'; }
      else msg = 'Ta sauvegarde était abîmée et aucune copie n\'existait. Elle est gardée à part ; si tu as un fichier de partie, charge-le dans Paramètres → Ma partie.';
    }
    const V = String(W.__ILE_V__ ?? 'dev'), deja = realGet(p + 'ile-version-jouee');
    if (deja !== V && lisible(realGet(p + 'ile-save'))) {
      const anc = realGet(p + SECOURS.version);
      if (anc) { try { realSet(p + SECOURS.precedente, anc); } catch { realDel(p + SECOURS.precedente); } }
      garder(SECOURS.version, lirePartie(test), test);
    }
    realSet(p + 'ile-version-jouee', V);
  } catch { /* le jeu doit démarrer quoi qu'il arrive */ }
  return msg;
}

/** la sauvegarde n'a pas pu s'écrire (navigateur plein) : on libère les copies de secours, et on prévient si ça ne suffit pas */
export function placeLiberee(): boolean {
  let fait = false;
  for (const k of rawKeys()) if (/^(TEST:)?ile-(secours-precedente|save-abimee)/.test(k)) { realDel(k); fait = true; }
  if (!fait) for (const k of rawKeys()) if (/^(TEST:)?ile-secours/.test(k) || k === 'TEST:__secours') { realDel(k); fait = true; }
  return fait;
}
export function signalerEchec() { try { window.dispatchEvent(new CustomEvent('ile-sauvegarde-ko')); } catch { /* */ } }
