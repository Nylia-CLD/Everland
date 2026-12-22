// Petits dessins « île vivante » (21/12) qui remplacent les derniers emojis de l'interface
// (gestes, applis Paysage/Aménager, outils du mode Paysage). Trait brun doux, couleurs pleines.
const S = 'stroke="#5a4634" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const FACE = (inner: string, fill = '#ffd98a') => `<circle cx="24" cy="25" r="16" fill="${fill}" ${S}/><circle cx="15" cy="29" r="2.6" fill="#f4a08a"/><circle cx="33" cy="29" r="2.6" fill="#f4a08a"/>${inner}`;
const D: Record<string, string> = {
  coucou: `<path d="M17 38c-5-4-7-9-6-13l3-1 3 5V13a2.5 2.5 0 0 1 5 0v10-13a2.5 2.5 0 0 1 5 0v13-11a2.5 2.5 0 0 1 5 0v12-8a2.5 2.5 0 0 1 5 0v13c0 8-5 12-12 12-3 0-6-1-8-2z" fill="#ffe2c4" ${S}/><path d="M6 12c-2 2-2 5 0 7M42 8c2 2 3 5 1 8" fill="none" ${S}/>`,
  joie: FACE(`<path d="M17 21c1-2 3-2 4 0M27 21c1-2 3-2 4 0" fill="none" ${S}/><path d="M17 28c3 5 11 5 14 0z" fill="#c9644a" ${S}/>`),
  rire: FACE(`<path d="M15 20l5 2-5 2M33 20l-5 2 5 2" fill="none" ${S}/><path d="M15 27c2 8 16 8 18 0z" fill="#c9644a" ${S}/><path d="M9 20c-3 1-4 4-3 6M39 20c3 1 4 4 3 6" fill="none" stroke="#6fb9cc" stroke-width="2.6" stroke-linecap="round"/>`),
  amour: `<path d="M24 40C10 31 6 24 6 18c0-5 4-9 9-9 4 0 7 2 9 6 2-4 5-6 9-6 5 0 9 4 9 9 0 6-4 13-18 22z" fill="#ef8a6b" ${S}/><path d="M13 16c1-2 3-3 5-3" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M38 6c0-2 3-2 3 0 0-2 3-2 3 0 0 2-3 4-3 4s-3-2-3-4z" fill="#f7b7a3" stroke="#5a4634" stroke-width="1.4"/>`,
  surprise: FACE(`<circle cx="18" cy="21" r="2.2" fill="#5a4634"/><circle cx="30" cy="21" r="2.2" fill="#5a4634"/><ellipse cx="24" cy="31" rx="3.6" ry="4.4" fill="#c9644a" ${S}/>`),
  triste: FACE(`<path d="M16 22c1.5-1 3.5-1 5 0M27 22c1.5-1 3.5-1 5 0" fill="none" ${S}/><path d="M18 33c3-3 9-3 12 0" fill="none" ${S}/><path d="M16 25c-1 3-2 5 0 6s3-2 0-6z" fill="#8fd0e4" stroke="#3f8a9e" stroke-width="1.4"/>`, '#ffe3a8'),
  colere: FACE(`<path d="M15 18l6 3M33 18l-6 3" fill="none" ${S}/><circle cx="18" cy="23.5" r="1.8" fill="#5a4634"/><circle cx="30" cy="23.5" r="1.8" fill="#5a4634"/><path d="M18 33c3-2 9-2 12 0" fill="none" ${S}/><path d="M36 6l2 4 4-2-2 4 4 2-4 1" fill="none" stroke="#c9644a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`, '#ffbf8f'),
  dodo: FACE(`<path d="M16 23c1.5 1.5 3.5 1.5 5 0M27 23c1.5 1.5 3.5 1.5 5 0" fill="none" ${S}/><ellipse cx="24" cy="31" rx="2.4" ry="1.8" fill="#c9644a"/>`, '#ffe9b8') + `<path d="M33 5h6l-6 6h6M40 13h4l-4 4h4" fill="none" stroke="#6fb9cc" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  eau: `<path d="M24 6c-8 10-12 16-12 22a12 12 0 0 0 24 0c0-6-4-12-12-22z" fill="#8fd0e4" ${S}/><path d="M17 29c0 4 3 7 7 7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M4 42c4-3 8 3 12 0s8 3 12 0 8 3 12 0" fill="none" stroke="#3f8a9e" stroke-width="2.4" stroke-linecap="round"/>`,
  terre: `<path d="M8 36c-2-8 3-16 11-18 3-6 13-7 17-1 6 1 9 8 6 14-1 4-4 6-8 6H13c-3 0-5-0-5-1z" fill="#c9b49a" ${S}/><path d="M18 26c2-2 5-2 7 0M29 22c2-1 4 0 5 2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/><path d="M4 42h40" ${S}/>`,
  haut: `<path d="M4 40l14-24 7 10 5-7 14 21z" fill="#9fd07c" ${S}/><path d="M14 23l4-7 4 6-4-1z" fill="#fff" stroke="#5a4634" stroke-width="1.6" stroke-linejoin="round"/><path d="M38 6v10M34 10l4-4 4 4" fill="none" stroke="#c9644a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  bas: `<path d="M4 34c8-3 32-3 40 0v6H4z" fill="#c9a77a" ${S}/><path d="M24 33V22" ${S}/><path d="M24 25c-6 0-9-4-9-9 6 0 9 4 9 9zM24 22c0-6 4-9 10-9 0 6-4 9-10 9z" fill="#9fd07c" ${S}/><path d="M38 18v-10M34 14l4 4 4-4" fill="none" stroke="#3f8a9e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  rampe: `<path d="M4 40h40V18z" fill="#e6c48f" ${S}/><path d="M14 40v-5M24 40v-10M34 40v-15" stroke="#a8805a" stroke-width="2" stroke-linecap="round"/><path d="M10 8l10 10M20 8L10 18" stroke="#c9644a" stroke-width="3" stroke-linecap="round"/>`,
  annuler: `<path d="M16 12L8 19l8 7" fill="none" stroke="#5a4634" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 19h18a11 11 0 0 1 0 22H17" fill="none" stroke="#5a4634" stroke-width="3" stroke-linecap="round"/><circle cx="34" cy="10" r="3" fill="#f7d26b"/>`,
  relief: `<path d="M3 40l13-22 6 9 7-13 16 26z" fill="#9fd07c" ${S}/><path d="M25 21l4-7 4 7-4-2z" fill="#fff" stroke="#5a4634" stroke-width="1.6" stroke-linejoin="round"/><circle cx="38" cy="9" r="4" fill="#f7d26b" stroke="#d9a83b" stroke-width="1.6"/>`,
  chaise: `<path d="M14 6h20v18H14z" fill="#e0a070" ${S}/><path d="M18 10v10M24 10v10M30 10v10" stroke="#a8603a" stroke-width="2" stroke-linecap="round"/><path d="M10 24h28v6H10z" fill="#f4c08a" ${S}/><path d="M13 30v12M35 30v12M17 30v7M31 30v7" ${S}/>`,
};
export function ileIcon(name: string, size = 30) {
  return `<svg class="ico ile" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">${D[name] ?? D.joie}</svg>`;
}

// ---------- applis du téléphone : pictogrammes à plat, gros et lisibles (22/12) ----------
const K = 'stroke="#4a3b2e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
const APP: Record<string, [string, string]> = {
  carte: ['#5cc0a8', `<path d="M7 13l11-4 12 4 11-4v26l-11 4-12-4-11 4z" fill="#fff" ${K}/><path d="M18 9v26M30 13v26" ${K}/><path d="M7 25c6-1 8 3 13 2s7-6 13-4 6 3 8 2" fill="none" stroke="#7fcf9a" stroke-width="3" stroke-linecap="round"/><path d="M33 6c-3 0-5 2-5 5 0 4 5 9 5 9s5-5 5-9c0-3-2-5-5-5z" fill="#ef6f5c" ${K}/><circle cx="33" cy="11" r="1.8" fill="#fff"/>`],
  demandes: ['#f6c43d', `<rect x="11" y="9" width="26" height="32" rx="5" fill="#fff" ${K}/><rect x="18" y="5" width="12" height="7" rx="3" fill="#a8d86e" ${K}/><path d="M16 21l3 3 5-6M16 32l3 3 5-6" fill="none" stroke="#4fae5a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 22h5M28 33h5" ${K}/>`],
  garde: ['#f48fb1', `<path d="M24 6a4 4 0 1 1 4 4c-2 0-4 1-4 3" fill="none" ${K}/><path d="M24 13L9 21l3 6 5-2v16h14V25l5 2 3-6z" fill="#fff" ${K}/><path d="M20 25h8" stroke="#f48fb1" stroke-width="3" stroke-linecap="round"/>`],
  encyclo: ['#6aa8ec', `<path d="M6 12c6-2 12-2 18 2 6-4 12-4 18-2v26c-6-2-12-2-18 2-6-4-12-4-18-2z" fill="#fff" ${K}/><path d="M24 14v26" ${K}/><path d="M11 22c2-4 7-5 9-3-1 4-6 6-9 3zM28 28c3-3 8-2 9 1-3 3-8 2-9-1z" fill="#8fd06e" stroke="#4a3b2e" stroke-width="1.8"/>`],
  musee: ['#a98ee6', `<path d="M6 18L24 7l18 11z" fill="#fff" ${K}/><path d="M9 18h30v3H9z" fill="#fff" ${K}/><path d="M12 22v13M20 22v13M28 22v13M36 22v13" stroke="#4a3b2e" stroke-width="3.4" stroke-linecap="round"/><path d="M7 36h34v5H7z" fill="#fff" ${K}/><circle cx="24" cy="14" r="2" fill="#f6c43d"/>`],
  projets: ['#f0975a', `<path d="M12 38l16-16" stroke="#4a3b2e" stroke-width="9" stroke-linecap="round"/><path d="M12 38l16-16" stroke="#e8c08a" stroke-width="4.6" stroke-linecap="round"/><rect x="19" y="9" width="24" height="12" rx="3.5" transform="rotate(45 31 15)" fill="#b8c2cc" ${K}/>`],
  courrier: ['#f49a5c', `<rect x="6" y="12" width="36" height="26" rx="4" fill="#fff" ${K}/><path d="M7 15l17 13 17-13" fill="none" ${K}/><path d="M24 37c-4-3-6-5-6-7.5 0-2 1.5-3 3-3s2.5.8 3 2c.5-1.2 1.5-2 3-2s3 1 3 3c0 2.5-2 4.500-6 7.5z" fill="#f28aa5" ${K}/>`],
  amis: ['#ef7b6a', `<path d="M8 23L24 9l16 14" fill="none" ${K}/><path d="M12 21v19h24V21" fill="#fff" ${K}/><path d="M6 24L24 8l18 16" fill="none" stroke="#c0503d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="20" y="28" width="8" height="12" rx="2" fill="#f6c43d" ${K}/><circle cx="24" cy="20" r="3" fill="#8fd0f0" ${K}/>`],
  joueurs: ['#4fc6c2', `<circle cx="17" cy="18" r="7" fill="#fff" ${K}/><circle cx="32" cy="20" r="6" fill="#ffe3a8" ${K}/><path d="M5 39c1-7 6-11 12-11s11 4 12 11z" fill="#fff" ${K}/><path d="M24 39c1-6 4-9 8-9s8 3 9 9z" fill="#ffe3a8" ${K}/>`],
  amenager: ['#8aa0c4', `<path d="M14 8h20v16H14z" fill="#fff" ${K}/><path d="M19 12v8M24 12v8M29 12v8" stroke="#8aa0c4" stroke-width="2.4" stroke-linecap="round"/><path d="M10 24h28v6H10z" fill="#f6c43d" ${K}/><path d="M13 30v11M35 30v11" ${K}/>`],
  catalogue: ['#f2789b', `<path d="M10 17h28l-2 23H12z" fill="#fff" ${K}/><path d="M17 20v-5a7 7 0 0 1 14 0v5" fill="none" ${K}/><path d="M18 29c2 3 10 3 12 0" fill="none" stroke="#f2789b" stroke-width="3" stroke-linecap="round"/>`],
  reglages: ['#b68b62', `<path d="M24 5l4 5 6-2 1 6 6 2-2 6 5 4-5 4 2 6-6 2-1 6-6-2-4 5-4-5-6 2-1-6-6-2 2-6-5-4 5-4-2-6 6-2 1-6 6 2z" fill="#fff" ${K}/><circle cx="24" cy="24" r="6" fill="#f6c43d" ${K}/>`],
  relief: ['#5aae7a', `<path d="M4 39l13-22 7 10 6-9 14 21z" fill="#fff" ${K}/><path d="M13 24l4-7 4 6" fill="none" ${K}/><path d="M11 39c5-5 9-3 13-6s9-2 13 6" fill="#a8d86e" ${K}/><circle cx="37" cy="10" r="4" fill="#f6c43d" ${K}/>`],
  pieces20: ['#a8774e', `<rect x="12" y="6" width="24" height="36" rx="3" fill="#fff" ${K}/><rect x="16" y="10" width="16" height="12" rx="2" fill="#f3d9b5" ${K}/><circle cx="31" cy="27" r="2" fill="#4a3b2e"/>`],
  sac: ['#7cc36a', `<path d="M14 18c0-7 4-11 10-11s10 4 10 11" fill="none" ${K}/><path d="M9 20c0-3 2-5 5-5h20c3 0 5 2 5 5v16c0 3-2 5-5 5H14c-3 0-5-2-5-5z" fill="#fff" ${K}/><path d="M15 26h18v8H15z" fill="#f6c43d" ${K}/><path d="M24 26v3" ${K}/>`],
  telephone: ['#4fc6c2', `<rect x="13" y="5" width="22" height="38" rx="6" fill="#fff" ${K}/><rect x="17" y="11" width="14" height="22" rx="3" fill="#ffe3a8"/><circle cx="24" cy="38" r="1.8" fill="#4a3b2e"/><path d="M21 22l2 2 4-4" fill="none" stroke="#4fae5a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`],
  objectifs: ['#e9a23b', `<rect x="7" y="9" width="34" height="30" rx="5" fill="#fff" ${K}/><circle cx="18" cy="21" r="6" fill="#f48fb1" ${K}/><circle cx="31" cy="27" r="6" fill="#6aa8ec" ${K}/><path d="M28 13l2 3 3-1-1 3 2 2-3 1v3l-3-2-3 2v-3l-3-1 2-2-1-3 3 1z" fill="#f6c43d" stroke="#4a3b2e" stroke-width="1.6" stroke-linejoin="round"/>`],
  catalogue22: ['#f0975a', `<rect x="9" y="7" width="30" height="34" rx="4" fill="#fff" ${K}/><path d="M9 14h30" ${K}/><rect x="14" y="19" width="8" height="8" rx="2" fill="#f48fb1"/><rect x="26" y="19" width="8" height="8" rx="2" fill="#6aa8ec"/><rect x="14" y="30" width="8" height="7" rx="2" fill="#a8d86e"/><rect x="26" y="30" width="8" height="7" rx="2" fill="#f6c43d"/>`],
  keys22: ['#9aa7b4', `<rect x="5" y="13" width="38" height="24" rx="5" fill="#fff" ${K}/><path d="M11 20h3M18 20h3M25 20h3M32 20h4M11 26h3M18 26h3M25 26h3M32 26h4M15 32h18" stroke="#4a3b2e" stroke-width="2.6" stroke-linecap="round"/>`],
};
export function appColor(key: string) { return APP[key]?.[0] ?? '#9aa7b4'; }
export function appIcon(key: string, size = 48) {
  const a = APP[key]; if (!a) return '';
  return `<svg class="ico app" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">${a[1]}</svg>`;
}

/** Petites vignettes plates des projets de la mairie et articles de la boutique (22/12). */
export function upIcon(id: string, size = 64): string {
  const S = '#4a3b2e';
  const bg = (c: string) => `<rect x="2" y="2" width="60" height="60" rx="20" fill="${c}"/>`;
  const draw: Record<string, string> = {
    chemins: bg('#cfe8c0') + `<path d="M22 62 C26 44 38 38 34 22 C32 14 36 8 40 2 H50 C46 10 44 16 46 24 C50 40 40 48 42 62Z" fill="#c99a62" stroke="${S}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="38" cy="44" r="2" fill="#a87a48"/><circle cx="42" cy="28" r="1.8" fill="#a87a48"/><circle cx="36" cy="54" r="1.6" fill="#a87a48"/>`,
    paves: bg('#e3ecf2') + [[8, 10], [32, 10], [20, 26], [44, 26], [8, 42], [32, 42]].map(([x, y]) => `<rect x="${x}" y="${y}" width="22" height="14" rx="6" fill="#b9c2c9" stroke="${S}" stroke-width="2.5"/>`).join(''),
    briques: bg('#fbe3e3') + [[6, 10, 24], [32, 10, 26], [6, 26, 12], [20, 26, 24], [46, 26, 12], [6, 42, 24], [32, 42, 26]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="13" rx="4" fill="#e89a9a" stroke="${S}" stroke-width="2.5"/>`).join(''),
    dalles: bg('#f6ead2') + [10, 24, 38].map((y) => `<rect x="8" y="${y}" width="48" height="12" rx="4" fill="#d9a865" stroke="${S}" stroke-width="2.5"/><line x1="${y + 6}" y1="${y + 2}" x2="${y + 6}" y2="${y + 10}" stroke="${S}" stroke-width="2"/>`).join(''),
    clotures: bg('#d9efd0') + `<rect x="6" y="26" width="52" height="7" rx="3" fill="#d9a865" stroke="${S}" stroke-width="2.5"/><rect x="6" y="40" width="52" height="7" rx="3" fill="#d9a865" stroke="${S}" stroke-width="2.5"/>` + [12, 28, 44].map((x) => `<path d="M${x} 56 V18 L${x + 4} 12 L${x + 8} 18 V56Z" fill="#e8bd7e" stroke="${S}" stroke-width="2.5" stroke-linejoin="round"/>`).join(''),
    agrandir: bg('#fde9c4') + `<path d="M10 32 L28 16 L46 32 V54 H10Z" fill="#f4c77e" stroke="${S}" stroke-width="2.5" stroke-linejoin="round"/><rect x="23" y="38" width="10" height="16" rx="3" fill="#a86f3c" stroke="${S}" stroke-width="2.2"/><circle cx="48" cy="18" r="10" fill="#7cc576" stroke="${S}" stroke-width="2.5"/><path d="M48 12 V24 M42 18 H54" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    pieces20: bg('#e6e0f7') + `<path d="M12 26 L32 10 L52 26 V56 H12Z" fill="#c9b8ef" stroke="${S}" stroke-width="2.5" stroke-linejoin="round"/><line x1="12" y1="40" x2="52" y2="40" stroke="${S}" stroke-width="2.2"/><rect x="18" y="28" width="9" height="8" rx="2" fill="#fff"/><rect x="37" y="28" width="9" height="8" rx="2" fill="#fff"/><rect x="27" y="44" width="10" height="12" rx="3" fill="#8a6cc4" stroke="${S}" stroke-width="2"/>`,
    combi: bg('#d6eef6') + `<rect x="8" y="22" width="48" height="22" rx="11" fill="#6fb9cc" stroke="${S}" stroke-width="2.5"/><rect x="14" y="27" width="15" height="12" rx="6" fill="#e6f6fb"/><rect x="35" y="27" width="15" height="12" rx="6" fill="#e6f6fb"/><path d="M54 26 C62 28 60 40 54 44 V56" fill="none" stroke="#ef8a6b" stroke-width="4" stroke-linecap="round"/>`,
    sac30: bg('#fde3d6') + `<path d="M16 26 H48 L52 54 Q52 58 48 58 H16 Q12 58 12 54Z" fill="#f2a07c" stroke="${S}" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 26 V20 Q32 10 40 20 V26" fill="none" stroke="${S}" stroke-width="2.5"/><rect x="24" y="36" width="16" height="8" rx="4" fill="#fff3ea"/>`,
    sac40: bg('#fbd9e6') + `<path d="M10 24 H54 L58 56 Q58 60 54 60 H10 Q6 60 6 56Z" fill="#ec8fb3" stroke="${S}" stroke-width="2.5" stroke-linejoin="round"/><path d="M22 24 V17 Q32 6 42 17 V24" fill="none" stroke="${S}" stroke-width="2.5"/><path d="M32 34 l3 6 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1Z" fill="#fff4c6" stroke="${S}" stroke-width="1.8" stroke-linejoin="round"/>`,
  };
  return `<svg class="upico" viewBox="0 0 64 64" width="${size}" height="${size}">${draw[id] ?? bg('#f1e6d2') + `<circle cx="32" cy="32" r="12" fill="#f4c77e" stroke="${S}" stroke-width="2.5"/>`}</svg>`;
}

/** Pictogrammes plats des onglets des réglages (22/12). */
export function setIcon(k: string, size = 26): string {
  const S = '#4a3b2e', w = 'stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  const d: Record<string, string> = {
    son: `<path d="M8 19 H15 L25 10 V38 L15 29 H8Z" fill="#f6c453" stroke="${S}" ${w}/><path d="M31 17 Q36 24 31 31 M36 12 Q44 24 36 36" fill="none" stroke="${S}" ${w}/>`,
    graph: `<rect x="6" y="14" width="36" height="24" rx="8" fill="#8cc7e8" stroke="${S}" ${w}/><circle cx="24" cy="26" r="7" fill="#fff" stroke="${S}" ${w}/><rect x="16" y="9" width="12" height="6" rx="2" fill="#8cc7e8" stroke="${S}" ${w}/>`,
    jeu: `<circle cx="24" cy="24" r="9" fill="#f6c453" stroke="${S}" ${w}/>` + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = (a * Math.PI) / 180; return `<line x1="${24 + Math.cos(r) * 14}" y1="${24 + Math.sin(r) * 14}" x2="${24 + Math.cos(r) * 19}" y2="${24 + Math.sin(r) * 19}" stroke="${S}" ${w}/>`; }).join(''),
    commandes: `<path d="M12 16 H36 Q44 16 44 28 Q44 38 38 38 Q34 38 31 32 H17 Q14 38 10 38 Q4 38 4 28 Q4 16 12 16Z" fill="#b9a6ea" stroke="${S}" ${w}/><path d="M14 22 V30 M10 26 H18" stroke="${S}" ${w}/><circle cx="32" cy="24" r="2" fill="${S}"/><circle cx="36" cy="28" r="2" fill="${S}"/>`,
    partie: `<path d="M8 22 L24 9 L40 22 V40 H8Z" fill="#f29a7a" stroke="${S}" ${w}/><rect x="19" y="27" width="10" height="13" rx="3" fill="#fff" stroke="${S}" ${w}/>`,
  };
  return `<svg class="setico" viewBox="0 0 48 48" width="${size}" height="${size}">${d[k] ?? ''}</svg>`;
}

/** Vignette d'un motif de sol (couleurs réelles du chemin), pour l'appli Construire (22/12). */
export function pathIcon(c1: number, c2: number, pat = 0, size = 72): string {
  const S = '#4a3b2e', a = '#' + c1.toString(16).padStart(6, '0'), b = '#' + c2.toString(16).padStart(6, '0');
  let inner = '';
  if (pat === 1) inner = [[10, 12], [30, 10], [18, 28], [38, 28], [10, 44], [30, 44]].map(([x, y]) => `<rect x="${x}" y="${y}" width="17" height="13" rx="6" fill="${a}" stroke="${b}" stroke-width="2.5"/>`).join('');
  else if (pat === 2 || pat === 6) inner = [[8, 10, 22], [32, 10, 24], [8, 26, 10], [20, 26, 22], [44, 26, 12], [8, 42, 22], [32, 42, 24]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="13" rx="3" fill="${a}" stroke="${b}" stroke-width="2.5"/>`).join('');
  else if (pat === 4) inner = [10, 25, 40].map((y) => `<rect x="8" y="${y}" width="48" height="13" rx="4" fill="${a}" stroke="${b}" stroke-width="2.5"/><line x1="${y + 4}" y1="${y + 3}" x2="${y + 4}" y2="${y + 10}" stroke="${b}" stroke-width="2"/>`).join('');
  else if (pat === 3 || pat === 7) inner = [[8, 8, 22, 22], [32, 8, 24, 16], [32, 26, 24, 30], [8, 32, 22, 24]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${a}" stroke="${b}" stroke-width="2.5"/>`).join('');
  else inner = `<rect x="8" y="8" width="48" height="48" rx="14" fill="${a}"/>` + [[18, 18], [40, 16], [28, 30], [16, 42], [44, 40], [34, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${b}"/>`).join('');
  return `<svg class="upico" viewBox="0 0 64 64" width="${size}" height="${size}"><rect x="2" y="2" width="60" height="60" rx="20" fill="#fff" stroke="${S}" stroke-width="2.5"/>${inner}</svg>`;
}
