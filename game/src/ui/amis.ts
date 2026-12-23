import { appIcon } from './iconsIle';
/** Applis « Habitants » (fiches d'amitié, souvenirs, anniversaires) et « Courrier » du téléphone (feuille de route 6.11). */
import { STAFF, VILLAGERS, itemDef } from '../core/data';
import { AMIS, PALIERS } from '../core/amis';
import { dateCourte, type Lettre, type Souvenir } from '../game/amitie';
import { fillThumbs, lookThumb, thumb } from './thumbs';

const esc = (s: string) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const JOURS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const COEUR = 'M12 21C5 16 2 12.5 2 8.5 2 5.4 4.3 3 7.2 3 9.2 3 11 4.1 12 5.8 13 4.1 14.8 3 16.8 3 19.7 3 22 5.4 22 8.5 22 12.5 19 16 12 21z';
const coeurs = (n: number) => `<span class="am-coeurs" aria-label="${n} cœurs sur 5">${Array.from({ length: 5 }, (_, k) => `<svg viewBox="0 0 24 24" width="18" height="18"><path d="${COEUR}" fill="${k < n ? '#f07a8c' : '#ead9cf'}"/></svg>`).join('')}</span>`;
/** qui écrit : un habitant, ou Mme Brindille et Bastien */
const auteur = (id: string): any => VILLAGERS.find((x) => x.id === id) ?? (STAFF as any)[id];
const portrait = (id: string) => { const v = auteur(id); return v ? `<img src="${lookThumb({ species: v.species, outfit: v.outfit, acc: v.acc, hab: v.id }, true)}" alt="">` : ''; };
type Outils = { frame: (t: string, b: string) => void; paged: (c: any[], cols: number, rows: number) => { html: string; bind: () => void }; retour: () => void };

export function appAmis(ui: any, app: string, sub: string, o: Outils) {
  const g = ui.g, s = g.save, A = g.amitie, P: HTMLElement = ui.panel, vu = sub === 'x';
  if (!vu) { ui.amiVu = null; ui.lettreVue = null; }
  const q = <T extends HTMLElement>(c: string) => P.querySelector<T>(c), clic = (c: string, f: (e: HTMLElement) => void) => P.querySelectorAll<HTMLElement>(c).forEach((b) => (b.onclick = () => { g.sfx.play('blip'); f(b); }));

  if (app === 'courrier') {
    const L: Lettre[] = s.lettres ?? []; ui.pageCount = 1;
    const k = ui.lettreVue as number | null, l = k !== null && k !== undefined ? L[k] : null;
    if (l) {
      l.lu = true; g.persist(); const v = auteur(l.de);
      o.frame('Courrier', `<button class="am-retour">‹ Toutes les lettres</button><div class="am-lettre"><time>${dateCourte(l.j)}</time><p>${esc(l.t).replace(/\n/g, '<br>')}</p><div class="am-signe">${portrait(l.de)}<b>${esc(v?.name ?? '')}</b></div></div>${l.don ? `<div class="am-don">${thumb(l.don)}<span>${esc(itemDef(l.don).name)}</span>${l.pris ? '<small>déjà dans ton sac</small>' : '<button class="btn am-prendre">Prendre le cadeau</button>'}</div>` : ''}`);
      fillThumbs(P); clic('.am-retour', () => { ui.lettreVue = null; o.retour(); }); clic('.am-prendre', () => { if (A.prendre(k!)) o.retour(); }); return;
    }
    if (!L.length) { o.frame('Courrier', '<div class="am-vide"><i class="am-vide-ic">' + appIcon('courrier', 84) + '</i><b>Pas encore de lettre.</b><p>Quand tu deviens proche des habitants, ils t\'écrivent. Parle-leur, rends-leur service, offre-leur un cadeau.</p></div>'); return; }
    const p = o.paged(L.map((x, i) => ({ cls: 'am-env' + (x.lu ? ' lu' : ''), html: `<div class="am-l" data-l="${i}">${portrait(x.de)}<div><b>${esc(auteur(x.de)?.name ?? '')}</b><small>${dateCourte(x.j)}</small></div>${x.don && !x.pris ? '<i class="am-paquet" title="Un cadeau t\'attend"></i>' : ''}</div>` })), 1, 5);
    o.frame('Courrier', p.html); p.bind(); clic('[data-l]', (b) => { ui.lettreVue = +b.dataset.l!; o.retour(); }); return;
  }

  const id = ui.amiVu as string | null;
  if (id) {
    const v = VILLAGERS.find((x) => x.id === id)!, F = AMIS[id], n = A.niveau(id), pts = A.points(id), suiv = PALIERS[n + 1], ici = g.villagersIn().includes(id);
    const S = (s.souvenirs ?? []).filter((x: Souvenir) => x.de === id).slice().reverse(), gouts: string[] = s.amis?.[id]?.gouts ?? [], e = A.etat(id); ui.pageCount = 1;
    o.frame(v.name, `<button class="am-retour">‹ Tous les habitants</button><div class="am-tete">${portrait(id)}<div>${coeurs(n)}<b>${PALIERS[n][1]}</b><div class="am-barre"><i style="width:${suiv ? Math.round(((pts - PALIERS[n][0]) / (suiv[0] - PALIERS[n][0])) * 100) : 100}%"></i></div><small>Anniversaire : ${F.anniv[1]} ${MOIS[F.anniv[0] - 1]}</small></div></div>
      ${ici ? (e === 1 || e === 2 ? `<p class="am-note">${e === 2 ? 'Tu as retrouvé son objet : va le lui rendre.' : 'Tu lui as promis un petit service.'}</p>` : '') : '<p class="am-note">N\'habite pas encore sur ton île.</p>'}
      <h4>Ce qu'on lui a offert de mieux</h4>${gouts.length ? `<div class="am-gouts">${gouts.slice(-5).map((x) => `<span>${thumb(x)}<small>${esc(itemDef(x).name)}</small></span>`).join('')}</div>` : '<p class="am-gris">Offre-lui des cadeaux pour découvrir ses goûts.</p>'}
      <h4>Souvenirs</h4>${S.length ? `<ul class="am-souv">${S.map((x: Souvenir) => `<li><time>${dateCourte(x.j)}</time>${esc(x.t)}</li>`).join('')}</ul>` : '<p class="am-gris">Votre histoire commence.</p>'}`);
    fillThumbs(P); clic('.am-retour', () => { ui.amiVu = null; o.retour(); }); return;
  }
  const [mm, jj] = String(s.anniv ?? '').split('-').map(Number), ici = new Set(g.villagersIn());
  const p = o.paged([...VILLAGERS].sort((a, b) => +ici.has(b.id) - +ici.has(a.id)).map((v) => ({ cls: 'hab', html: `<div class="am-c${ici.has(v.id) ? '' : ' loin'}" data-a="${v.id}">${portrait(v.id)}<div class="ctitle">${esc(v.name)}</div>${coeurs(A.niveau(v.id))}<small>${esc(ici.has(v.id) ? PALIERS[A.niveau(v.id)][1] : v.trait)}</small></div>` })), 2, 2);
  o.frame('Habitants', `${p.html}<div class="am-moi"><span>Mon anniversaire</span><select class="am-j" aria-label="Jour"><option value="">jour</option>${Array.from({ length: mm ? JOURS[mm - 1] : 31 }, (_, k) => `<option${k + 1 === jj ? ' selected' : ''}>${k + 1}</option>`).join('')}</select><select class="am-m" aria-label="Mois"><option value="">mois</option>${MOIS.map((m, k) => `<option value="${k + 1}"${k + 1 === mm ? ' selected' : ''}>${m}</option>`).join('')}</select></div>`);
  p.bind(); clic('[data-a]', (b) => { ui.amiVu = b.dataset.a; o.retour(); });
  const J = q<HTMLSelectElement>('.am-j')!, M = q<HTMLSelectElement>('.am-m')!;
  J.onchange = M.onchange = () => { if (!J.value || !M.value) return; s.anniv = `${M.value}-${Math.min(+J.value, JOURS[+M.value - 1])}`; g.persist(); g.ui.toast('C\'est noté, les habitants s\'en souviendront.'); o.retour(); };
}
