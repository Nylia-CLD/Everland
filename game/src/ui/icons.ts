import { appIcon } from './iconsIle';
// Icônes dessinées pour le jeu (traits ronds, style carnet). currentColor = couleur du texte.
const P: Record<string, string> = {
  coin: '<path d="M12.00 1.50 L13.76 7.75 L14.55 9.45 L16.25 10.24 L22.50 12.00 L16.25 13.76 L14.55 14.55 L13.76 16.25 L12.00 22.50 L10.24 16.25 L9.45 14.55 L7.75 13.76 L1.50 12.00 L7.75 10.24 L9.45 9.45 L10.24 7.75Z" fill="#ffcf4a" stroke="#c98a12" stroke-width="1.3" stroke-linejoin="round"/><path d="M12.00 6.00 L12.88 9.08 L13.27 9.93 L14.12 10.32 L17.20 11.20 L14.12 12.08 L13.27 12.47 L12.88 13.32 L12.00 16.40 L11.12 13.32 L10.73 12.47 L9.88 12.08 L6.80 11.20 L9.88 10.32 L10.73 9.93 L11.12 9.08Z" fill="#fff3b8"/>',
  bag: '<path d="M6 9h12l-1 10.5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19.5z" fill="#f6b26b"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/><path d="M9.5 13.5h5"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="3" fill="#bfe3f0"/><path d="M10.5 18.5h3"/><rect x="9" y="5.5" width="6" height="9" rx="1" fill="#fff"/>',
  hammer: '<path d="M13 5.5l5.5 5.5-2 2L11 7.5z" fill="#b0b8c8"/><path d="M12 9.5l-7 7a1.6 1.6 0 0 0 2.3 2.3l7-7" fill="#e0a86a"/>',
  smile: '<circle cx="12" cy="12" r="9" fill="#ffe08a"/><path d="M8.5 14c1 1.4 2.2 2 3.5 2s2.5-.6 3.5-2"/><path d="M9 9.5v.5M15 9.5v.5" stroke-width="2.4"/>',
  gear: '<path d="M12 3.5l1.6 1.9 2.4-.6.6 2.4 2.4.8-.6 2.4L20 12l-1.6 1.6.6 2.4-2.4.8-.6 2.4-2.4-.6L12 20.5l-1.6-1.9-2.4.6-.6-2.4-2.4-.8.6-2.4L4 12l1.6-1.6L5 8l2.4-.8.6-2.4 2.4.6z" fill="#cfd8e6"/><circle cx="12" cy="12" r="2.8" fill="#fff"/>',
  close: '<path d="M7 7l10 10M17 7L7 17"/>',
  left: '<path d="M14.5 6l-6 6 6 6"/>', right: '<path d="M9.5 6l6 6-6 6"/>', up: '<path d="M6 14.5l6-6 6 6"/>', down: '<path d="M6 9.5l6 6 6-6"/>',
  map: '<path d="M3.5 6.5l5-2 7 2 5-2v13l-5 2-7-2-5 2z" fill="#bfe8b0"/><path d="M8.5 4.5v13M15.5 6.5v13"/>',
  list: '<rect x="5" y="3.5" width="14" height="17" rx="2" fill="#fff4d6"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>',
  shirt: '<path d="M8.5 4l-4.5 3 2 3.5 2-1V20h8V9.5l2 1 2-3.5-4.5-3c-.5 1.4-1.8 2.2-3.5 2.2S9 5.4 8.5 4z" fill="#ff9ab8"/>',
  book: '<path d="M4 5.5c3-1 5.5-1 8 .8 2.5-1.8 5-1.8 8-.8v13c-3-1-5.5-1-8 .8-2.5-1.8-5-1.8-8-.8z" fill="#c8e0ff"/><path d="M12 6.3v13"/>',
  museum: '<path d="M3.5 9L12 4l8.5 5z" fill="#c8b4f0"/><path d="M5 9v8M9 9v8M15 9v8M19 9v8M3.5 19.5h17"/>',
  users: '<circle cx="9" cy="8.5" r="3" fill="#ffd0a8"/><circle cx="16.5" cy="9.5" r="2.4" fill="#c8e8b0"/><path d="M3.5 19c.6-3.3 2.7-5 5.5-5s4.9 1.7 5.5 5M14 14.3c.8-.4 1.6-.6 2.5-.6 2.3 0 3.8 1.5 4.2 4.3"/>',
  heart: '<path d="M12 19.5s-7.5-4.3-7.5-9.4A4 4 0 0 1 12 7.6a4 4 0 0 1 7.5 2.5c0 5.1-7.5 9.4-7.5 9.4z" fill="#ff8aa8"/>',
  path: '<path d="M6 20.5c2-5 1-9 4-12s7-2.5 8-5" stroke-width="5" stroke="#d8b080"/><path d="M6 20.5c2-5 1-9 4-12s7-2.5 8-5" stroke-dasharray="1.5 3"/>',
  moon: '<path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.6A7 7 0 0 1 15.5 3.5z" fill="#fff1b8" stroke="#c9a24a"/><circle cx="11" cy="14" r="1.1" fill="#e8d290" stroke="none"/><circle cx="8.5" cy="10" r=".8" fill="#e8d290" stroke="none"/>',
  sunset: '<path d="M5 15a7 7 0 0 1 14 0z" fill="#ffb05a" stroke="#d87a2a"/><path d="M2.5 18.5h19M6 21h12M12 3.5v3M4.6 6.6l2 2M19.4 6.6l-2 2" stroke="#d87a2a"/>',
  sun: '<circle cx="12" cy="12" r="4" fill="#ffd34a"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  flower: '<circle cx="12" cy="8" r="3" fill="#ff9ab8"/><circle cx="8.2" cy="11" r="3" fill="#ff9ab8"/><circle cx="15.8" cy="11" r="3" fill="#ff9ab8"/><circle cx="9.6" cy="15" r="3" fill="#ff9ab8"/><circle cx="14.4" cy="15" r="3" fill="#ff9ab8"/><circle cx="12" cy="12" r="2.2" fill="#ffe060"/>',
  leaf: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z" fill="#f0a050"/><path d="M5 19l8-8"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>',
  hand: '<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11V5a1.5 1.5 0 0 1 3 0v6V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 6.5-6 6.5-2.6 0-4-1.2-5.5-3.5L4 13.8a1.5 1.5 0 0 1 2.5-1.6L8 14" fill="#ffe0c0"/>',
  shovel: '<path d="M14 10l5-5M17.5 3.5l3 3" stroke-width="2.4"/><path d="M14.5 9.5l-1.2-1.2c-1.5-1.5-4.5-.6-6.8 1.7s-3.2 5.8-1.7 7.3l2 2c1.5 1.5 5 .6 7.3-1.7s3.2-5.3 1.7-6.8z" fill="#b8c4d4"/>',
  rod: '<path d="M4 20L18 4" stroke-width="2.2"/><path d="M18 4c1.5 4 1.5 8 0 12" stroke="#7aa8d8" stroke-width="1.2"/><circle cx="18" cy="17.5" r="1.6" fill="#f05a5a"/><circle cx="7" cy="17" r="1.6" fill="#f05a5a"/>',
  net: '<path d="M4 20l7-7" stroke-width="2.4"/><circle cx="15" cy="9" r="5.5" fill="#e8f4ff"/><path d="M11.5 5.5l7 7M18.5 5.5l-7 7M15 3.5v11M9.5 9h11" stroke-width="0.9"/>',
  axe: '<path d="M6 21L15 8" stroke-width="2.4"/><path d="M13 4.5c3 0 6 2 7 5l-4.5 2.5L11.5 7z" fill="#b8c4d4"/>',
  can: '<path d="M6 9h9v9.5a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 6 18.5z" fill="#7cc8ec"/><path d="M15 12l5-4M19 6.5l2 2.5M8 9V7.5a2.5 2.5 0 0 1 5 0V9"/>',
  ladder: '<path d="M8 3v18M16 3v18M8 7h8M8 11h8M8 15h8M8 19h8" />',
  pole: '<path d="M5 21L19 3" stroke-width="2.6" stroke="#c8925a"/><path d="M5 21L19 3"/>',
  slingshot: '<path d="M12 21v-8M12 13L7 5M12 13l5-8" stroke-width="2.4"/><path d="M7 5c2 2.5 8 2.5 10 0" stroke="#f05a5a"/>',
  play: '<path d="M8 5.5v13l10-6.5z" fill="currentColor"/>', music: '<path d="M9 17.5V6l10-2v11.5"/><circle cx="7" cy="17.5" r="2.4" fill="currentColor"/><circle cx="17" cy="15.5" r="2.4" fill="currentColor"/>',
  volume: '<path d="M4 10v4h3.5L12 18V6L7.5 10z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
  key: '<rect x="3" y="7" width="18" height="11" rx="2.5"/><path d="M7 11h.01M11 11h.01M15 11h.01M8 14.5h8"/>',
  person: '<circle cx="12" cy="8" r="3.5" fill="#ffd0a8"/><path d="M5 20c.8-4 3.5-6 7-6s6.2 2 7 6"/>',
  door: '<path d="M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21" fill="#e0a86a"/><circle cx="15" cy="12.5" r="1" fill="currentColor"/><path d="M3.5 21h17"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  camera: '<path d="M4 8.5h3l1.5-2.5h7L17 8.5h3v10H4z"/><circle cx="12" cy="13.5" r="3.2"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z" fill="#ffd34a"/>',
  plane: '<path d="M3 13.5l18-7-5 14-3.5-5.5z" fill="#cfe8ff"/><path d="M12.5 15L21 6.5"/>',
  people: '<circle cx="12" cy="8" r="3.5" fill="#c8e8b0"/><path d="M5 20c.8-4 3.5-6 7-6s6.2 2 7 6"/>',
};
import { ART } from './art';
const ALIAS: Record<string, string> = { hammer: 'build', smile: 'profile', list: 'tasks', shirt: 'wardrobe', book: 'encyclo', users: 'friends', people: 'friends', person: 'profile', flower: 'spring', leaf: 'autumn', slingshot: 'sling', check: 'ok', close: 'no', volume: 'speaker', door: 'house', heart: 'friends', key: 'pad', path: 'build' };
export function artUrl(name: string): string | undefined { return ART[ALIAS[name] ?? name]; }
// pictogrammes à plat (22/12, références de la créatrice) à la place des icônes peintes, là où il en existe un
const FLAT: Record<string, string> = { gear: 'reglages', bag: 'sac', phone: 'telephone', museum: 'musee', hammer: 'projets', users: 'joueurs', people: 'joueurs', shirt: 'garde', book: 'encyclo', list: 'demandes', map: 'carte' };
export function icon(name: string, size = 24, cls = '') {
  if (FLAT[name]) return appIcon(FLAT[name], Math.round(size * 1.15)).replace('class="ico app"', `class="ico app flat ${cls}"`);
  const a = artUrl(name);
  if (a) return `<img class="ico art ${cls}" src="${a}" width="${Math.round(size * 1.18)}" height="${Math.round(size * 1.18)}" alt="" draggable="false">`;
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="#5a4632" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] ?? P.star}</svg>`;
}
export const TOOL_ICON: Record<string, string> = { none: 'hand', shovel: 'shovel', rod: 'rod', net: 'net', axe: 'axe', axe_pierre: 'axe', can: 'can', ladder: 'ladder', pole: 'pole', slingshot: 'slingshot' };
