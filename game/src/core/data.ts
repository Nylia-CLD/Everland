import { OBJECTS } from '../world/deco';
// Toutes les données du jeu au même endroit : espèces, habitants, poissons, insectes, objets, prix, améliorations.

export type Season = 'printemps' | 'ete' | 'automne' | 'hiver';
export function seasonOf(d = new Date()): Season {
  { const q = typeof location !== 'undefined' ? /[?&]saison=(printemps|ete|automne|hiver)/.exec(location.search) : null; if (q) return q[1] as Season; }
  const m = d.getMonth();
  return m >= 2 && m <= 4 ? 'printemps' : m >= 5 && m <= 7 ? 'ete' : m >= 8 && m <= 10 ? 'automne' : 'hiver';
}
export const SEASON_LABEL: Record<Season, string> = { printemps: 'Printemps', ete: 'Été', automne: 'Automne', hiver: 'Hiver' };

// ---------- espèces (style peluche-figurine) ----------
export interface Species {
  id: string; label: string; fur: number; belly: number; limbs?: number; bodyFur?: number;
  ear: 'round' | 'cat' | 'bunny' | 'none' | 'floppy' | 'koala' | 'mouse' | 'pig';
  earIn?: number; muzzle?: number; nose?: number; beak?: number; extra?: string;
}
export const SPECIES: Species[] = [
  { id: 'panda', label: 'Panda', fur: 0xfaf8f4, belly: 0xfcfaf6, limbs: 0x222024, ear: 'round', extra: 'panda' },
  { id: 'polarbear', label: 'Ours polaire', fur: 0xfaf4e8, belly: 0xfffaf2, ear: 'round', earIn: 0xffbec4, muzzle: 0xfffaf4 },
  { id: 'turtle', label: 'Tortue', fur: 0x96c46e, belly: 0xf6e6aa, ear: 'none', extra: 'shell' },
  { id: 'dolphin', label: 'Dauphin', fur: 0x60aaec, belly: 0xf6f8fc, ear: 'none', extra: 'dolphin' },
  { id: 'penguin', label: 'Pingouin', fur: 0x505460, belly: 0xfafaf8, ear: 'none', beak: 0xffaa3c, extra: 'penguin' },
  { id: 'kitten', label: 'Chaton', fur: 0xb0b2be, belly: 0xfaf8f6, ear: 'cat', earIn: 0xffbec8, muzzle: 0xfcfaf8, nose: 0xf08c96, extra: 'tail' },
  { id: 'bunny', label: 'Lapin', fur: 0xffeee6, belly: 0xfffaf6, ear: 'bunny', earIn: 0xffbec8, nose: 0xf08c96, extra: 'puff' },
  { id: 'fox', label: 'Renard', fur: 0xf49650, belly: 0xfff4e6, ear: 'cat', earIn: 0x46322c, muzzle: 0xfff4e6, extra: 'foxtail' },
  { id: 'hamster', label: 'Hamster', fur: 0xecba78, belly: 0xfff6e6, ear: 'round', earIn: 0xffc4c4, muzzle: 0xfff6e6, nose: 0xf08c96 },
  { id: 'duckling', label: 'Caneton', fur: 0xffdc5a, belly: 0xffec96, ear: 'none', beak: 0xff963c },
  { id: 'redpanda', label: 'Panda roux', fur: 0xce6438, belly: 0xfaf4ec, bodyFur: 0x783c28, limbs: 0x3c2622, ear: 'cat', earIn: 0xfaf4ec, muzzle: 0xfaf4ec, extra: 'foxtail' },
  { id: 'koala', label: 'Koala', fur: 0xa8acb6, belly: 0xeceaee, ear: 'koala', extra: 'koala' },
  { id: 'piglet', label: 'Cochon', fur: 0xffc4c8, belly: 0xffdee0, ear: 'pig', extra: 'pig' },
  { id: 'puppy', label: 'Chiot', fur: 0xd6a06c, belly: 0xfff4e4, ear: 'floppy', muzzle: 0xfff4e4 },
  { id: 'sheep', label: 'Mouton', fur: 0xfceee4, belly: 0xfff8f0, ear: 'floppy', nose: 0xf096a0, extra: 'wool' },
  { id: 'otter', label: 'Loutre', fur: 0x966c4e, belly: 0xecd6ba, ear: 'round', muzzle: 0xecd6ba },
  { id: 'frog', label: 'Grenouille', fur: 0x86ce70, belly: 0xe8f6c4, ear: 'none', extra: 'frog' },
  { id: 'hedgehog', label: 'Hérisson', fur: 0xecd2b4, belly: 0xfaeede, ear: 'round', earIn: 0xf0b4aa, extra: 'spines' },
  { id: 'fawn', label: 'Faon', fur: 0xc88c5c, belly: 0xfaecd6, ear: 'floppy', muzzle: 0xfaecd6, extra: 'fawn' },
  { id: 'mouse', label: 'Souris', fur: 0xcec8d2, belly: 0xfcf6f8, ear: 'mouse', earIn: 0xffbec8, nose: 0xf08c96 },
  { id: 'axolotl', label: 'Axolotl', fur: 0xffbace, belly: 0xffdce6, ear: 'none', extra: 'gills' },
  { id: 'badger', label: 'Blaireau', fur: 0x78788a, belly: 0xf0ece6, ear: 'round', extra: 'badger' },
  { id: 'beaver', label: 'Castor', fur: 0xa0704a, belly: 0xe8cca4, ear: 'round', muzzle: 0xe8cca4, extra: 'beaver' },
  { id: 'mole', label: 'Taupe', fur: 0x62566e, belly: 0xdeccd6, ear: 'none', nose: 0xff96aa, extra: 'glasses' },
  { id: 'deer', label: 'Biche', fur: 0xb47a4c, belly: 0xf6e4cc, ear: 'floppy', muzzle: 0xf6e4cc, extra: 'fawn' },
  { id: 'squirrel', label: 'Écureuil', fur: 0xc06a36, belly: 0xf8e6d0, ear: 'cat', earIn: 0xf8e6d0, muzzle: 0xf8e6d0, extra: 'foxtail' },
  { id: 'flamingo', label: 'Flamant', fur: 0xff9eb8, belly: 0xffc6d4, ear: 'none', beak: 0x46323c },
  { id: 'reindeer', label: 'Renne', fur: 0x9a6a4a, belly: 0xf0dcc4, ear: 'floppy', muzzle: 0xf0dcc4, nose: 0xe0404a, extra: 'antlers' },
];
export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
export const PLAYABLE = SPECIES.filter((s) => !['badger', 'beaver', 'mole', 'deer', 'flamingo', 'reindeer', 'squirrel'].includes(s.id));

// ---------- habitants ----------
export interface Villager { id: string; name: string; species: string; trait: string; outfit?: [string, number, number?]; acc?: [string, number?][]; phrases: string[] }
export const VILLAGERS: Villager[] = [
  { id: 'mochi', name: 'Mochi', species: 'panda', trait: 'gourmand et câlin', outfit: ['tshirt', 0x78bef0], phrases: ['Tu as goûté les pêches de l\'île ? Miam !', 'Je ferais bien une sieste… après le goûter.', 'Un câlin ? Allez, juste un petit !'] },
  { id: 'balun', name: 'Balun', species: 'polarbear', trait: 'toujours un peu endormie', acc: [['scarf', 0x6e96dc]], phrases: ['Bâââille… oh, bonjour !', 'J\'ai rêvé d\'un gâteau en forme de nuage.', 'Il fait bon aujourd\'hui, non ?'] },
  { id: 'caramel', name: 'Caramel', species: 'fox', trait: 'farceur', outfit: ['overalls', 0xfffaf0, 0x5a82c8], phrases: ['Hé hé, devine ce que j\'ai caché sous ce rocher !', 'On fait la course jusqu\'au pont ?', 'Tu as vu ma nouvelle salopette ?'] },
  { id: 'praline', name: 'Praline', species: 'bunny', trait: 'pétillante', outfit: ['dress', 0xffaabe], acc: [['bow', 0xf05a78]], phrases: ['Coucou coucou !', 'J\'ai attrapé trois papillons ce matin !', 'Tu veux être mon amie pour toujours ?'] },
  { id: 'noisette', name: 'Noisette', species: 'hamster', trait: 'intello', outfit: ['sweater', 0x78be96, 0xfffaf0], acc: [['glasses', 0x3c322e]], phrases: ['Savais-tu que les fossiles ont des millions d\'années ?', 'Je lis un livre sur les étoiles.', 'Le musée a besoin de toi !'] },
  { id: 'rosalie', name: 'Rosalie', species: 'piglet', trait: 'romantique', outfit: ['dress', 0xfff0b4], acc: [['flowercrown']], phrases: ['Les fleurs sont si jolies au bord de la rivière…', 'Tu crois que Gaston m\'aime bien ?', 'Je rêve d\'une maison toute rose.'] },
  { id: 'gaston', name: 'Gaston', species: 'penguin', trait: 'chic et poli', phrases: ['Mes hommages, très cher.', 'Une belle journée pour une promenade digne de ce nom.', 'Avez-vous vu Rosalie ? Elle est… charmante.'] },
  { id: 'pistache', name: 'Pistache', species: 'turtle', trait: 'calme et sage', phrases: ['Rien ne sert de courir…', 'La mer est calme aujourd\'hui.', 'Prends le temps de regarder les nuages.'] },
  { id: 'oscar', name: 'Oscar', species: 'otter', trait: 'pêcheur', phrases: ['Les plus gros poissons sont à l\'embouchure !', 'Ma canne porte bonheur, regarde !', 'En été, la mer est pleine de surprises.'] },
  { id: 'paquerette', name: 'Pâquerette', species: 'frog', trait: 'jardinière', phrases: ['Arrose tes fleurs, elles te le rendront !', 'Croâ ! Oh pardon.', 'J\'ai planté des tulipes près de l\'étang.'] },
];
export const STAFF = {
  mairie: { name: 'Mme Brindille', species: 'badger' },
  boutique: { name: 'Bastien', species: 'beaver' },
  boutique2: { name: 'Lison', species: 'hedgehog' },
  musee: { name: 'Prof. Mottie', species: 'mole' },
};
// visiteurs du camping selon la saison
export const VISITORS: Record<Season, { name: string; species: string; hab: string; line: string }> = {
  printemps: { name: 'Églantine', species: 'deer', hab: 'eglantine', line: 'Je fais le tour des îles fleuries. La vôtre est ravissante !' },
  ete: { name: 'Flamenca', species: 'flamingo', hab: 'flamenca', line: 'Quelle chaleur ! Je suis venue bronzer sur votre plage.' },
  automne: { name: 'Noyer', species: 'squirrel', hab: 'noyer', line: 'Je cherche des glands… et des amis !' },
  hiver: { name: 'Sapinou', species: 'reindeer', hab: 'sapinou', line: 'Brrr ! Il fait meilleur ici que chez moi, au pôle.' },
};

// ---------- objets ----------
export type Kind = 'fish' | 'bug' | 'fruit' | 'shell' | 'fossil' | 'material' | 'tool' | 'misc' | 'furniture' | 'plan' | 'flower' | 'food';
export interface ItemDef { id: string; name: string; price: number; icon: string; kind: Kind; museum?: boolean; color?: number; plant?: 'tree' | 'palm' | 'flower' | 'bamboo' | 'veg' | 'bush' }
const I = (id: string, name: string, price: number, icon: string, kind: Kind, extra: Partial<ItemDef> = {}): ItemDef => ({ id, name, price, icon, kind, ...extra });
// cultures et plats (ajouts du 25-26/12 dans le HTML)
export const cultures25: Record<string, [string, number, string]> = { fraise: ['Fraise', 0xe53539, '🍓'], melon: ['Melon', 0xabb34e, '🍈'], pasteque: ['Pastèque', 0x428742, '🍉'], aubergine: ['Aubergine', 0x713579, '🍆'], poivron: ['Poivron', 0xeeaf20, '🫑'], radis: ['Radis', 0xe84969, '🌱'], betterave: ['Betterave', 0x962c50, '🌱'], courgette: ['Courgette', 0x377c35, '🥒'], ble: ['Blé', 0xe4b451, '🌾'], myrtille: ['Myrtille', 0x56569b, '🫐'] };
export const plats26: [string, string, string[]][] = [['Poêlée du jardin', '🥘', ['tomate', 'poivron']], ['Pain de campagne', '🍞', ['ble']], ['Confiture de fraises', '🍓', ['fraise', 'canne']], ['Ratatouille', '🍲', ['aubergine', 'tomate', 'courgette']], ['Tarte aux pommes', '🥧', ['pomme', 'ble']], ['Salade fraîche', '🥗', ['melon', 'pasteque']], ['Velouté de courge', '🍲', ['citrouille', 'carotte']], ['Pain au maïs', '🌽', ['mais', 'ble']], ['Tarte aux myrtilles', '🥧', ['myrtille', 'ble']], ['Coleslaw', '🥗', ['chou', 'carotte']], ['Poêlée de racines', '🥘', ['navet', 'betterave', 'radis']], ['Limonade', '🍋', ['citron', 'canne']], ['Sardines au citron', '🐟', ['sardine', 'citron']], ['Compote de poires', '🍐', ['poire', 'pomme']], ['Gâteau aux cerises', '🍒', ['cerise', 'ble', 'canne']], ['Soupe du soleil', '🥣', ['tomate', 'poivron', 'mais']], ['Tartines de fraises', '🍓', ['ble', 'fraise']], ['Gratin du verger', '🍎', ['pomme', 'poire', 'ble']]];
export const ITEMS: ItemDef[] = [
  ...plats26.map(([name, icon, ids], k) => I('plat26_' + k, name, 550 * ids.length, icon, 'food')), I('popcorn25', 'Pop-corn', 50, '🍿', 'food'), I('biscuit25', 'Biscuit', 50, '🍪', 'food'), I('citron', 'Citron', 180, '🍋', 'fruit', { color: 0xf9d43d, plant: 'tree' }), I('graine_chou', 'Graines de chou', 135, '🌱', 'misc', { plant: 'veg', color: 0x90ba63 }), I('chou', 'Chou', 245, '🥬', 'food', { color: 0x8ab35e }), I('graine_canne', 'Bouture de canne à sucre', 180, '🌱', 'misc', { plant: 'veg', color: 0xb1b946 }), I('canne', 'Canne à sucre', 260, '🌾', 'food', { color: 0xb2be48 }), I('grillade22', 'Brochette grillée', 450, '🍢', 'food'),
  I('peche', 'Pêche', 100, '🍑', 'fruit', { color: 0xff9a7a, plant: 'tree' }), I('pomme', 'Pomme', 100, '🍎', 'fruit', { color: 0xe84a4a, plant: 'tree' }), I('orange', 'Orange', 100, '🍊', 'fruit', { color: 0xffa040, plant: 'tree' }), I('fraise', 'Fraise', 40, '🍓', 'fruit', { color: 0xe8283a }), I('framboise', 'Framboise', 40, '🫐', 'fruit', { color: 0xd8305a }),
  I('cerise', 'Cerise', 250, '🍒', 'fruit', { color: 0xd8203a, plant: 'tree' }), I('coco', 'Noix de coco', 250, '🥥', 'fruit', { color: 0x8a5a36, plant: 'palm' }), I('banane', 'Banane', 250, '🍌', 'fruit', { color: 0xffe060 }),
  I('coquillage', 'Coquillage', 60, '🐚', 'shell', { color: 0xffd2d2 }), I('conque', 'Conque', 180, '🐚', 'shell', { color: 0xffd8c4 }), I('etoile', 'Étoile de mer', 120, '⭐', 'shell', { color: 0xff9a6a }), I('nacre', 'Nacre', 900, '🦪', 'shell', { color: 0xf0f0ff }),
  I('bois', 'Bois', 60, '🪵', 'material', { color: 0xb07a4a }), I('branche', 'Branche', 5, '🌿', 'material', { color: 0x9a6a44 }), I('pierre', 'Pierre', 75, '🪨', 'material', { color: 0xa8a8b2 }), I('pepite', 'Pépite d\'or', 1000, 'Poufs', 'material', { color: 0xffd040 }),
  I('herbe', 'Mauvaise herbe', 10, '🌱', 'material', { color: 0x6a9a3a }), I('buisson', 'Buisson', 120, '🌳', 'material', { color: 0x5eb04e, plant: 'bush' }), I('bambou', 'Bambou', 80, '🎋', 'material', { color: 0x8ac86a, plant: 'bamboo' }), I('pousse', 'Pousse de bambou', 250, '🌱', 'food', { color: 0xc8b46a }),
  I('cristal', 'Cristal de glace', 600, '💎', 'material', { color: 0xbfe8ff }), I('flocon', 'Flocon géant', 300, '❄️', 'material', { color: 0xffffff }),
  I('champi_rouge', 'Champignon rouge', 300, '🍄', 'food', { color: 0xe8443a }), I('champi_brun', 'Cèpe', 400, '🍄', 'food', { color: 0xa06a3a }), I('champi_rare', 'Champignon lumineux', 1500, '🍄', 'food', { color: 0x8af0ff }),
  I('rose_bleue', 'Rose bleue', 800, '🌹', 'flower', { color: 0x4a7af0, plant: 'flower' }), I('tulipe_noire', 'Tulipe noire', 700, '🌷', 'flower', { color: 0x3a2a4a, plant: 'flower' }), I('lys_dore', 'Lys doré', 900, '🌼', 'flower', { color: 0xffc830, plant: 'flower' }),
  I('fleur_rose', 'Fleur rose', 40, '🌸', 'flower', { color: 0xff7aa8, plant: 'flower' }), I('fleur_jaune', 'Fleur jaune', 40, '🌼', 'flower', { color: 0xfff07a, plant: 'flower' }), I('fleur_blanche', 'Fleur blanche', 40, '🤍', 'flower', { color: 0xffffff, plant: 'flower' }),
  I('fossile', 'Fossile mystère', 900, '🦴', 'fossil', { museum: true }), I('ammonite', 'Ammonite', 1100, '🐌', 'fossil', { museum: true }), I('dent', 'Dent de dino', 1500, '🦷', 'fossil', { museum: true }),
  I('trilobite', 'Trilobite', 1300, '🪲', 'fossil', { museum: true }), I('crane', 'Crâne de tricératops', 4000, '💀', 'fossil', { museum: true }), I('oeuf', 'Œufs de dino', 2500, '🥚', 'fossil', { museum: true }), I('plume', 'Griffe de raptor', 2000, '🦖', 'fossil', { museum: true }),
  I('argile', 'Argile', 100, '🟤', 'material', { color: 0xc8885a }), I('fer', 'Pépite de fer', 375, '⚙️', 'material', { color: 0x8a8a9a }), I('or', 'Pépite d\'or', 2500, '✨', 'material', { color: 0xffc830 }),
  I('miel', 'Pot de miel', 600, '🍯', 'food', { color: 0xf0a020 }), I('ruche_sauvage', 'Ruche sauvage', 1500, '🐝', 'material', { color: 0xe89a20 }), I('sac_poufs', 'Sac de Poufs', 10000, '💰', 'misc', { color: 0xd8b060 }), I('pousse_poufs', 'Pousse dorée', 0, '🌱', 'misc', { color: 0xffd040, plant: 'tree' }),
  I('pomme_pin', 'Pomme de pin', 30, '🌰', 'material', { color: 0x8a5a36 }), I('poire', 'Poire', 100, '🍐', 'fruit', { color: 0xd8e060, plant: 'tree' }),
  ...Object.entries(cultures25).flatMap(([k, [v, color, icon]]) => [I('graine_' + k, 'Semences · ' + v, 130, '🌱', 'misc', { plant: 'veg', color }), I(k, v, 235, icon, 'food', { color })]),
  I('graine_carotte', 'Graines de carotte', 120, '🥕', 'misc', { color: 0xf08a3a, plant: 'veg' as any }), I('graine_tomate', 'Graines de tomate', 160, '🍅', 'misc', { color: 0xe8443a, plant: 'veg' as any }), I('graine_citrouille', 'Graines de citrouille', 240, '🎃', 'misc', { color: 0xf0902a, plant: 'veg' as any }), I('graine_navet', 'Graines de navet', 140, '🥬', 'misc', { color: 0xf4eef4, plant: 'veg' as any }), I('graine_mais', 'Graines de maïs', 180, '🌽', 'misc', { color: 0xffd04a, plant: 'veg' as any }),
  I('carotte', 'Carotte', 180, '🥕', 'food', { color: 0xf08a3a }), I('tomate', 'Tomate', 220, '🍅', 'food', { color: 0xe8443a }), I('citrouille', 'Citrouille', 420, '🎃', 'food', { color: 0xf0902a }), I('navet', 'Navet', 200, '🥬', 'food', { color: 0xf4eef4 }), I('mais', 'Maïs', 250, '🌽', 'food', { color: 0xffd04a }),
  I('oeuf', 'Œuf tout doux', 200, '🥚', 'food', { color: 0xfff6e6 }), I('laine', 'Pelote de laine', 320, '🧶', 'material', { color: 0xfff0f4 }), I('truffe', 'Truffe', 650, '🍄', 'food', { color: 0x6a4a3a }), I('trefle', 'Trèfle à quatre feuilles', 180, '🍀', 'material', { color: 0x5cbc5a }), I('graine_tournesol', 'Graines de tournesol', 150, '🌻', 'food', { color: 0xffd04a }),
  I('oursin', 'Oursin', 900, '🟣', 'shell', { color: 0x6a3a8a }), I('poulpe', 'Petit poulpe', 2400, '🐙', 'shell', { color: 0xf07f72 }), I('saint_jacques', 'Coquille Saint-Jacques', 1200, '🐚', 'shell', { color: 0xffc8a8 }), I('hippocampe', 'Hippocampe', 3200, '🦄', 'shell', { color: 0xffb04a }), I('crevette', 'Crevette', 600, '🦐', 'shell', { color: 0xff9a8a }), I('concombre', 'Concombre de mer', 1500, '🥒', 'shell', { color: 0xc86a5a }),
  I('sac_pieces', 'Bourse de Poufs', 0, '💰', 'misc', { color: 0xffd040 }), I('pouf_piece', 'Pouf', 0, '⭐', 'misc'), I('pouf_pile', 'Pile de Poufs', 0, '⭐', 'misc'), I('pouf_bourse', 'Bourse de Poufs', 0, '💰', 'misc'), I('pouf_boite', 'Boîte de Poufs', 0, '🎁', 'misc'), I('pouf_coffret', 'Coffret de couple', 0, '💝', 'misc'),
  I('graine_rose', 'Graines de fleurs roses', 80, '🌱', 'flower', { color: 0xff7aa8, plant: 'flower' }), I('graine_jaune', 'Graines de fleurs jaunes', 80, '🌱', 'flower', { color: 0xfff07a, plant: 'flower' }),
  I('graine_blanche', 'Graines de fleurs blanches', 80, '🌱', 'flower', { color: 0xffffff, plant: 'flower' }), I('graine_orange', 'Graines de fleurs orange', 80, '🌱', 'flower', { color: 0xff9a5a, plant: 'flower' }), I('graine_violette', 'Graines de fleurs violettes', 80, '🌱', 'flower', { color: 0xc8a0f0, plant: 'flower' }),
  I('cadeau', 'Cadeau', 300, '🎁', 'misc'), I('ticket', 'Billet d\'avion', 800, '🎫', 'misc'),
  I('plan_mairie', 'Plan de la mairie', 0, '📜', 'plan'), I('plan_maison', 'Plan de ta maison', 0, '📜', 'plan'), I('plan_musee', 'Plan du musée', 0, '📜', 'plan'), I('plan_boutique', 'Plan de la boutique', 0, '📜', 'plan'),
  I('plan_parcelle', 'Kit de parcelle', 0, '📜', 'plan'), I('plan_camping', 'Plan du camping', 0, '📜', 'plan'), I('plan_pont', 'Kit de pont', 0, '📜', 'plan'),
  I('friandise_lion', 'Croquettes dorées', 6000, '✨', 'material', { color: 0xf0c040 }), I('friandise_panda', 'Bambou au miel', 4000, '✨', 'material', { color: 0x8ac84a }),
  I('friandise_renard', 'Baies des bois', 3000, '✨', 'material', { color: 0xc83a5a }), I('friandise_cerf', 'Mousse de la forêt', 3500, '✨', 'material', { color: 0x6aa83a }),
  I('friandise_chat', 'Bonbons au thon', 2500, '✨', 'material', { color: 0x8ab4e8 }), I('friandise_chien', 'Biscuit en os', 2500, '✨', 'material', { color: 0xe8c08a }),
  I('friandise_vache', 'Foin parfumé', 3000, '✨', 'material', { color: 0xe8d070 }), I('friandise_alpaga', 'Herbes des montagnes', 4500, '✨', 'material', { color: 0xa8d07a }),
  I('os', 'Os à mâcher', 150, '🦴', 'material', { color: 0xf4ead0 }), I('lait', 'Bouteille de lait', 300, '🥛', 'material', { color: 0xffffff }), I('plan_rampe', 'Kit de rampe', 0, '📜', 'plan'),
];
// meubles et objets de déco (modèles libres) : posables dans la maison et/ou sur l'île
export const FURNITURE: ItemDef[] = OBJECTS.map((o) => I(o.id, o.name, o.price, o.icon, 'furniture'));
ITEMS.push(...FURNITURE);
// fleurs : 8 espèces, chacune en plusieurs couleurs (les couleurs de base poussent toutes seules, les autres s'obtiennent en les croisant / à la boutique)
export const FLOWER_COLORS: Record<string, [string, number]> = { rouge: ['rouge', 0xe0303a], blanche: ['blanche', 0xfbf8f0], jaune: ['jaune', 0xffd23a], rose: ['rose', 0xff8ab4], orange: ['orange', 0xff8a2a], violette: ['violette', 0x8a52d0], bleue: ['bleue', 0x4a72e8], noire: ['noire', 0x3a1e2e], verte: ['verte', 0xa6dc52] };
export const FLOWER_SPECIES: { id: string; name: string; icon: string; colors: string[]; base: string[] }[] = [
  { id: 'tulipe', name: 'Tulipe', icon: '🌷', colors: ['rouge', 'blanche', 'jaune', 'rose', 'orange', 'violette', 'noire'], base: ['rouge', 'blanche', 'jaune'] },
  { id: 'rose', name: 'Rose', icon: '🌹', colors: ['rouge', 'blanche', 'jaune', 'rose', 'orange', 'violette', 'bleue', 'noire'], base: ['rouge', 'blanche', 'jaune'] },
  { id: 'cosmos', name: 'Cosmos', icon: '🌼', colors: ['rouge', 'blanche', 'jaune', 'rose', 'orange', 'noire'], base: ['rouge', 'blanche', 'jaune'] },
  { id: 'pensee', name: 'Pensée', icon: '🌸', colors: ['rouge', 'blanche', 'jaune', 'violette', 'bleue', 'orange'], base: ['rouge', 'blanche', 'jaune'] },
  { id: 'anemone', name: 'Anémone', icon: '🌺', colors: ['rouge', 'blanche', 'orange', 'rose', 'bleue', 'violette'], base: ['rouge', 'blanche', 'orange'] },
  { id: 'lys', name: 'Lys', icon: '⚜️', colors: ['rouge', 'blanche', 'jaune', 'rose', 'orange', 'noire'], base: ['rouge', 'blanche', 'jaune'] },
  { id: 'jacinthe', name: 'Jacinthe', icon: '💐', colors: ['rouge', 'blanche', 'jaune', 'rose', 'orange', 'bleue', 'violette'], base: ['rouge', 'blanche', 'jaune'] },
  { id: 'chrysantheme', name: 'Chrysanthème', icon: '🏵️', colors: ['rouge', 'blanche', 'jaune', 'rose', 'violette', 'verte'], base: ['rouge', 'blanche', 'jaune'] },
];
for (const sp of FLOWER_SPECIES) for (const c of sp.colors) ITEMS.push(I('fl_' + sp.id + '_' + c, sp.name + ' ' + FLOWER_COLORS[c][0], sp.base.includes(c) ? 80 : 240, sp.icon, 'flower', { color: FLOWER_COLORS[c][1], plant: 'flower' }));
export const flowerSpecies = (item?: string) => item?.startsWith('fl_') ? item.split('_')[1] : item === 'rose_bleue' ? 'rose' : item === 'tulipe_noire' ? 'tulipe' : item === 'lys_dore' ? 'lys' : undefined;

export type Shape = 'fish' | 'long' | 'flat' | 'round' | 'octo' | 'crab' | 'eel' | 'horse' | 'jelly';
export interface Critter { cond?: 'secoue' | 'rocher' | 'souche'; id: string; name: string; price: number; where: string; seasons: Season[]; night?: boolean; size?: number; icon: string; look: { shape?: Shape | string; c: number; c2?: number; c3?: number }; only?: string; rare?: number; hours?: [number, number] }
const ALL: Season[] = ['printemps', 'ete', 'automne', 'hiver'];
export const FISH: Critter[] = [
  { id: 'sardine', name: 'Sardine', price: 120, where: 'mer', seasons: ALL, size: 1, icon: '🐟', look: { shape: 'fish', c: 0x8ab4d8, c2: 0xe8f0f8 } },
  { id: 'bar', name: 'Bar', price: 400, where: 'mer', seasons: ALL, size: 2, icon: '🐟', look: { shape: 'fish', c: 0x6a8aa0, c2: 0xdce4ea } },
  { id: 'maquereau', name: 'Maquereau', price: 200, where: 'mer', seasons: ['printemps', 'ete'], size: 1, icon: '🐟', look: { shape: 'fish', c: 0x3a7a8a, c2: 0xf0f4f0, c3: 0x1a3a4a } },
  { rare: 0.15, id: 'poissonlune', name: 'Poisson-lune', price: 3800, where: 'mer', seasons: ['ete'], size: 3, icon: '🐡', look: { shape: 'round', c: 0x9aa8b4, c2: 0xd8dee4 } },
  { id: 'raie', name: 'Raie', price: 3000, where: 'mer', seasons: ['ete', 'automne'], size: 3, icon: '🐟', look: { shape: 'flat', c: 0x8a7a6a, c2: 0xf0e8e0 } },
  { rare: 0.2, id: 'thon', name: 'Thon', price: 7000, where: 'mer', seasons: ['hiver'], size: 3, icon: '🐟', look: { shape: 'fish', c: 0x2a3a6a, c2: 0xc8d0dc, c3: 0xffd040 } },
  { id: 'poulpe', name: 'Poulpe', price: 1200, where: 'mer', seasons: ['automne', 'hiver'], size: 2, icon: '🐙', look: { shape: 'octo', c: 0xe86a5a, c2: 0xffb4a8 } },
  { rare: 0.4, id: 'hippocampe', name: 'Hippocampe', price: 1100, where: 'mer', seasons: ['printemps', 'ete'], size: 1, icon: '🐴', look: { shape: 'horse', c: 0xffb44a, c2: 0xffe0a0 } },
  { id: 'meduse', name: 'Méduse', price: 300, where: 'mer', seasons: ['ete'], size: 1, icon: '🪼', look: { shape: 'jelly', c: 0xe8c8ff, c2: 0xffffff } },
  { id: 'carpe', name: 'Carpe', price: 300, where: 'etang', seasons: ALL, size: 2, icon: '🐟', look: { shape: 'fish', c: 0x8a7a4a, c2: 0xd8c890 } },
  { rare: 0.3, id: 'koi', name: 'Carpe koï', price: 4000, where: 'etang', seasons: ['printemps', 'ete', 'automne'], size: 2, icon: '🐠', look: { shape: 'fish', c: 0xffffff, c2: 0xf05a3a, c3: 0x222222 } },
  { id: 'poissonrouge', name: 'Poisson rouge', price: 1300, where: 'etang', seasons: ALL, size: 1, icon: '🐠', look: { shape: 'fish', c: 0xff7a2a, c2: 0xffc890 } },
  { id: 'poissonchat', name: 'Poisson-chat', price: 800, where: 'etang', seasons: ['ete', 'automne'], night: true, size: 2, icon: '🐟', look: { shape: 'long', c: 0x5a5040, c2: 0xb4a888 } },
  { id: 'truite', name: 'Truite', price: 800, where: 'riviere', seasons: ['printemps', 'automne', 'hiver'], size: 2, icon: '🐟', look: { shape: 'fish', c: 0x7a9a6a, c2: 0xf0b4b4, c3: 0x3a4a3a } },
  { rare: 0.4, id: 'brochet', name: 'Brochet', price: 1800, where: 'riviere', seasons: ['automne', 'hiver'], size: 3, icon: '🐟', look: { shape: 'long', c: 0x6a8a4a, c2: 0xe0e8c0 } },
  { id: 'saumon', name: 'Saumon', price: 700, where: 'riviere', seasons: ['automne'], size: 3, icon: '🐟', look: { shape: 'fish', c: 0xc0584a, c2: 0xf0c0a8 } },
  { id: 'ecrevisse', name: 'Écrevisse', price: 200, where: 'riviere', seasons: ['printemps', 'ete'], size: 1, icon: '🦞', look: { shape: 'crab', c: 0xd8483a, c2: 0xff9a7a } },
  { id: 'perche', name: 'Perche', price: 400, where: 'riviere', seasons: ALL, size: 1, icon: '🐟', look: { shape: 'fish', c: 0x9ab04a, c2: 0xff9a4a, c3: 0x3a4a2a } },
  { rare: 0.4, id: 'anguille', name: 'Anguille', price: 2000, where: 'riviere', seasons: ['ete', 'automne'], size: 2, icon: '🐍', look: { shape: 'eel', c: 0x4a5a3a, c2: 0x9aa070 } },
  // seulement sur les îles à thème
  { id: 'clown', name: 'Poisson-clown', price: 650, where: 'mer', seasons: ALL, size: 1, icon: '🐠', look: { shape: 'fish', c: 0xff8a2a, c2: 0xffffff, c3: 0x222222 }, only: 'tropicale' },
  { id: 'papillonmer', name: 'Poisson-papillon', price: 1000, where: 'mer', seasons: ALL, size: 1, icon: '🐠', look: { shape: 'fish', c: 0xffe040, c2: 0xffffff, c3: 0x222222 }, only: 'tropicale' },
  { id: 'medaka', name: 'Médaka', price: 600, where: 'etang', seasons: ALL, size: 1, icon: '🐟', look: { shape: 'fish', c: 0xf0d8a0, c2: 0xffffff }, only: 'bambou' },
  { id: 'omble', name: 'Omble arctique', price: 2400, where: 'riviere', seasons: ALL, size: 2, icon: '🐟', look: { shape: 'fish', c: 0x5a7a9a, c2: 0xff8a6a }, only: 'givree' },
  { rare: 0.15, id: 'esturgeon', name: 'Esturgeon', price: 10000, where: 'riviere', seasons: ALL, size: 3, icon: '🐟', look: { shape: 'long', c: 0x6a6a7a, c2: 0xd0d0d8 }, only: 'fossiles' },
  { id: 'arcenciel', name: 'Truite arc-en-ciel', price: 1800, where: 'riviere', seasons: ALL, size: 2, icon: '🌈', look: { shape: 'fish', c: 0x8ab4a0, c2: 0xff8ab4, c3: 0x6a8aff }, only: 'fleurs' },
  // — nouveaux poissons : communs, rares et « collectors » —
  { id: 'dorade', name: 'Dorade royale', price: 350, where: 'mer', seasons: ['printemps', 'ete', 'automne'], size: 2, icon: '🐟', look: { shape: 'fish', c: 0x9aaab8, c2: 0xf4f0e6, c3: 0xf0c040 } },
  { id: 'rouget', name: 'Rouget', price: 280, where: 'mer', seasons: ['ete', 'automne'], size: 1, icon: '🐟', look: { shape: 'fish', c: 0xe8604a, c2: 0xffd8c8 } },
  { rare: 0.3, id: 'globe', name: 'Poisson-globe', price: 1200, where: 'mer', seasons: ['ete', 'automne'], size: 1, icon: '🐡', look: { shape: 'round', c: 0xe8c860, c2: 0xfff6dc, c3: 0x8a6a3a } },
  { rare: 0.25, id: 'lune', name: 'Lampris', price: 3500, where: 'mer', seasons: ['ete'], size: 4, icon: '🐟', look: { shape: 'round', c: 0x6a7aa8, c2: 0xd88a98 } },
  { rare: 0.15, id: 'espadon', name: 'Espadon', price: 6000, where: 'mer', seasons: ['ete', 'automne'], size: 4, icon: '🐟', look: { shape: 'long', c: 0x3a5a8a, c2: 0xdce6f0 } },
  { rare: 0.06, id: 'coelacanthe', name: 'Cœlacanthe', price: 15000, where: 'mer', seasons: ALL, night: true, size: 4, icon: '🐟', look: { shape: 'fish', c: 0x3a4a6a, c2: 0x6a7a9a, c3: 0xe8e8f0 } },
  { id: 'gardon', name: 'Gardon', price: 150, where: 'riviere', seasons: ALL, size: 1, icon: '🐟', look: { shape: 'fish', c: 0x9aa8b0, c2: 0xf4f4f0, c3: 0xe86a4a } },
  { rare: 0.07, id: 'axolotl', name: 'Axolotl', price: 12000, where: 'etang', seasons: ['printemps', 'hiver'], night: true, size: 1, icon: '🦎', look: { shape: 'eel', c: 0xffb0c8, c2: 0xfff0f4 } },
  { rare: 0.3, id: 'neon', name: 'Tétra néon', price: 1500, where: 'etang', seasons: ['ete'], size: 1, icon: '🐟', look: { shape: 'fish', c: 0x3a8ae0, c2: 0xe83a4a, c3: 0x4af0f0 } },
];
export const BUGS: Critter[] = [
  { id: 'pieride', name: 'Piéride blanche', price: 160, where: 'air', seasons: ['printemps', 'ete'], icon: '🦋', look: { shape: 'butterfly', c: 0xffffff, c2: 0x2a2a2a } },
  { id: 'papillon_citron', name: 'Citron', price: 200, where: 'air', seasons: ['printemps', 'ete', 'automne'], icon: '🦋', look: { shape: 'butterfly', c: 0xfff060, c2: 0xffa040 } },
  { id: 'paon', name: 'Paon du jour', price: 400, where: 'air', seasons: ['ete', 'automne'], icon: '🦋', look: { shape: 'butterfly', c: 0xc8402a, c2: 0x3a5aa0, c3: 0xffe060 } },
  { rare: 0.4, id: 'machaon', name: 'Machaon', price: 600, where: 'air', seasons: ['printemps', 'ete'], icon: '🦋', look: { shape: 'swallowtail', c: 0xffe070, c2: 0x2a2a2a, c3: 0x4a8af0 } },
  { id: 'monarque', name: 'Monarque', price: 300, where: 'air', seasons: ['ete', 'automne'], icon: '🦋', look: { shape: 'butterfly', c: 0xff8a2a, c2: 0x2a1a10 } },
  { id: 'noctuelle', name: 'Papillon de nuit', price: 130, where: 'air', seasons: ALL, night: true, icon: '🦋', look: { shape: 'moth', c: 0xc8b8a0, c2: 0x8a7a68 } },
  { id: 'abeille', name: 'Abeille', price: 250, where: 'fleur', seasons: ['printemps', 'ete'], icon: '🐝', look: { shape: 'bee', c: 0xffc830, c2: 0x2a2a2a } },
  { id: 'coccinelle', name: 'Coccinelle', price: 200, where: 'fleur', seasons: ['printemps', 'ete'], icon: '🐞', look: { shape: 'ladybug', c: 0xe8302a, c2: 0x1a1a1a } },
  { rare: 0.5, id: 'mante', name: 'Mante religieuse', price: 430, where: 'fleur', seasons: ['ete', 'automne'], icon: '🦗', look: { shape: 'mantis', c: 0x7ad05a, c2: 0x5aa040 } },
  { id: 'libellule', name: 'Libellule rouge', price: 180, where: 'eau', seasons: ['ete', 'automne'], icon: '🪰', look: { shape: 'dragonfly', c: 0xe0402a, c2: 0xd8eaff } },
  { rare: 0.5, id: 'anax', name: 'Anax bleu', price: 400, where: 'eau', seasons: ['printemps', 'ete'], icon: '🪰', look: { shape: 'dragonfly', c: 0x3a8af0, c2: 0xd8eaff } },
  { id: 'gerris', name: 'Gerris', price: 130, where: 'eau', seasons: ['printemps', 'ete', 'automne'], icon: '🕷️', look: { shape: 'strider', c: 0x3a3a3a, c2: 0x6a6a6a } },
  { id: 'luciole', name: 'Luciole', price: 300, where: 'eau', seasons: ['printemps', 'ete'], night: true, icon: '✨', look: { shape: 'firefly', c: 0x3a3a2a, c2: 0xfff060 } },
  { rare: 0.3, id: 'scarabee', name: 'Scarabée rhinocéros', price: 1000, where: 'arbre', seasons: ['ete'], icon: '🪲', look: { shape: 'beetle', c: 0x5a3020, c2: 0x2a1810 } },
  { rare: 0.25, id: 'lucane', name: 'Lucane cerf-volant', price: 1500, where: 'arbre', seasons: ['ete', 'automne'], icon: '🪲', look: { shape: 'stag', c: 0x3a2018, c2: 0x8a4020 } },
  { id: 'cigale', name: 'Cigale', price: 300, where: 'arbre', seasons: ['ete'], icon: '🦗', look: { shape: 'cicada', c: 0x6a7a4a, c2: 0xd8eaff } },
  { id: 'sauterelle', name: 'Sauterelle', price: 160, where: 'sol', seasons: ['ete', 'automne'], icon: '🦗', look: { shape: 'grasshopper', c: 0x8ac84a, c2: 0x5a8a30 } },
  { id: 'fourmi', name: 'Fourmi', price: 80, where: 'sol', seasons: ALL, icon: '🐜', look: { shape: 'ant', c: 0x2a1a1a, c2: 0x3a2a2a } },
  { id: 'crabe', name: 'Crabe vert', price: 150, where: 'plage', seasons: ALL, icon: '🦀', look: { shape: 'crab', c: 0x6a9a4a, c2: 0xa8c870 } },
  { id: 'crabe_rouge', name: 'Crabe rouge', price: 400, where: 'plage', seasons: ['ete', 'automne'], icon: '🦀', look: { shape: 'crab', c: 0xe0483a, c2: 0xff9a7a } },
  { id: 'bernard', name: 'Bernard-l\'ermite', price: 1000, where: 'plage', seasons: ALL, icon: '🐚', look: { shape: 'hermit', c: 0xffc8a0, c2: 0xe86a4a }, rare: 0.3 },
  { id: 'escargot', name: 'Escargot', price: 250, where: 'rocher', seasons: ['printemps', 'automne'], icon: '🐌', look: { shape: 'snail', c: 0xc8905a, c2: 0xd8c8a8 } },
  { id: 'cloporte', name: 'Cloporte', price: 250, where: 'rocher', seasons: ['hiver', 'automne'], icon: '🐛', look: { shape: 'pillbug', c: 0x6a6a7a, c2: 0x8a8a9a } },
  { id: 'vulcain', name: 'Vulcain', price: 350, where: 'air', seasons: ALL, icon: '🦋', look: { shape: 'butterfly', c: 0x2a1a18, c2: 0xe8402a, c3: 0xffffff } },
  { id: 'phalene', name: 'Phalène d\'hiver', price: 220, where: 'air', seasons: ['hiver', 'automne'], night: true, icon: '🦋', look: { shape: 'moth', c: 0xe6e0d0, c2: 0xa89a80 } },
  { rare: 0.15, id: 'sphinx', name: 'Sphinx du laurier', price: 3000, where: 'air', seasons: ['ete', 'automne'], night: true, size: 1.5, icon: '🦋', look: { shape: 'moth', c: 0x7a8a5a, c2: 0xe87aa8 } },
  { id: 'bourdon', name: 'Bourdon', price: 220, where: 'fleur', seasons: ['printemps', 'ete', 'automne'], icon: '🐝', look: { shape: 'bee', c: 0x2a2a2a, c2: 0xffd040 } },
  { rare: 0.4, id: 'xylocope', name: 'Abeille charpentière', price: 900, where: 'fleur', seasons: ['printemps', 'ete'], icon: '🐝', look: { shape: 'bee', c: 0x3a2a6a, c2: 0x1a1a2a } },
  { id: 'coccinelle22', name: 'Coccinelle à 22 points', price: 300, where: 'fleur', seasons: ['printemps', 'ete'], icon: '🐞', look: { shape: 'ladybug', c: 0xffd020, c2: 0x1a1a1a } },
  { rare: 0.4, id: 'cetoine', name: 'Cétoine dorée', price: 1100, where: 'fleur', seasons: ['ete'], icon: '🪲', look: { shape: 'beetle', c: 0x3ac86a, c2: 0x2a9a50 } },
  { id: 'gendarme', name: 'Gendarme', price: 180, where: 'sol', seasons: ALL, icon: '🐞', look: { shape: 'ladybug', c: 0xd8302a, c2: 0x1a1a1a } },
  { id: 'araignee', name: 'Épeire des jardins', price: 240, where: 'sol', seasons: ALL, icon: '🕷️', look: { shape: 'spider', c: 0x6a4a2a, c2: 0xb8864a } },
  { rare: 0.35, id: 'carabe', name: 'Carabe doré', price: 1400, where: 'sol', seasons: ['hiver', 'automne', 'printemps'], icon: '🪲', look: { shape: 'beetle', c: 0x9ac83a, c2: 0x5a8a2a } },
  { id: 'chenille', name: 'Chenille du chou', price: 150, where: 'arbre', seasons: ['printemps', 'ete'], icon: '🐛', look: { shape: 'caterpillar', c: 0x8ac84a, c2: 0x6aa83a } },
  { id: 'perceoreille', name: 'Perce-oreille', price: 200, where: 'rocher', seasons: ALL, icon: '🪲', look: { shape: 'earwig', c: 0x6a3a22, c2: 0xc8905a } },
  { rare: 0.2, id: 'tarentule', name: 'Mygale des rochers', price: 5000, where: 'rocher', seasons: ['ete', 'automne', 'hiver'], night: true, size: 1.6, icon: '🕷️', look: { shape: 'spider', c: 0x3a2a22, c2: 0x5a3a28 } },
  // — nouveaux insectes : de saison, de nuit, rares, « collectors » et à dénicher —
  { id: 'azure', name: 'Azuré commun', price: 260, where: 'fleur', seasons: ['printemps', 'ete'], icon: '🦋', look: { shape: 'butterfly', c: 0x8ab4ff, c2: 0x4a6ad0 } },
  { id: 'aurore', name: 'Aurore', price: 300, where: 'fleur', seasons: ['printemps'], icon: '🦋', look: { shape: 'butterfly', c: 0xffffff, c2: 0x2a2a2a, c3: 0xff8a3a } },
  { rare: 0.3, id: 'flambe', name: 'Flambé', price: 1300, where: 'air', seasons: ['ete'], icon: '🦋', look: { shape: 'swallowtail', c: 0xfff6dc, c2: 0x3a3a3a, c3: 0x6a9ae0 } },
  { rare: 0.07, id: 'apollon', name: 'Apollon', price: 9000, where: 'air', seasons: ['ete'], icon: '🦋', look: { shape: 'butterfly', c: 0xfffaf0, c2: 0x5a5a5a, c3: 0xe83a3a } },
  { id: 'sphinxcolibri', name: 'Moro-sphinx', price: 700, where: 'fleur', seasons: ['ete', 'automne'], icon: '🦋', look: { shape: 'moth', c: 0x8a7a5a, c2: 0xf08a3a } },
  { id: 'guepe', name: 'Guêpe', price: 350, where: 'fleur', seasons: ['ete', 'automne'], icon: '🐝', look: { shape: 'bee', c: 0xffd020, c2: 0x1a1a1a } },
  { rare: 0.35, id: 'frelon', name: 'Frelon', price: 1800, where: 'arbre', seasons: ['ete', 'automne'], icon: '🐝', look: { shape: 'bee', c: 0xd88a2a, c2: 0x5a2a1a } },
  { rare: 0.3, id: 'mante_orchidee', name: 'Mante orchidée', price: 4000, where: 'fleur', seasons: ['ete'], icon: '🦗', look: { shape: 'mantis', c: 0xffd0e8, c2: 0xffffff } },
  { id: 'grillon', name: 'Grillon', price: 220, where: 'sol', seasons: ['ete', 'automne'], night: true, icon: '🦗', look: { shape: 'grasshopper', c: 0x3a2a1a, c2: 0x6a4a2a } },
  { id: 'criquet', name: 'Criquet', price: 180, where: 'sol', seasons: ['ete', 'automne'], icon: '🦗', look: { shape: 'grasshopper', c: 0xa8a050, c2: 0x7a7a3a } },
  { id: 'demoiselle', name: 'Demoiselle bleue', price: 400, where: 'eau', seasons: ['printemps', 'ete'], icon: '🪰', look: { shape: 'dragonfly', c: 0x3a6ae0, c2: 0x8ad0ff } },
  { rare: 0.3, id: 'aeschne', name: 'Grande aeschne', price: 2500, where: 'eau', seasons: ['ete'], size: 1.4, icon: '🪰', look: { shape: 'dragonfly', c: 0x4ab04a, c2: 0x2a5ae0 } },
  { rare: 0.25, id: 'rhinoceros', name: 'Dynaste Hercule', price: 5000, where: 'arbre', seasons: ['ete'], night: true, size: 1.3, icon: '🪲', look: { shape: 'stag', c: 0xb8a050, c2: 0x1a1a10 } },
  { id: 'bousier', name: 'Bousier', price: 300, where: 'sol', seasons: ['printemps', 'ete'], icon: '🪲', look: { shape: 'beetle', c: 0x2a2a3a, c2: 0x4a4a6a } },
  { id: 'cicindele', name: 'Cicindèle', price: 650, where: 'plage', seasons: ['printemps', 'ete'], icon: '🪲', look: { shape: 'beetle', c: 0x3ac86a, c2: 0xe8e080 } },
  { id: 'crabe_violon', name: 'Crabe violoniste', price: 700, where: 'plage', seasons: ['ete', 'automne'], icon: '🦀', look: { shape: 'crab', c: 0x5ab4e8, c2: 0xffd040 } },
  { rare: 0.3, id: 'tourteau', name: 'Tourteau', price: 2200, where: 'plage', seasons: ['automne', 'hiver'], size: 1.4, icon: '🦀', look: { shape: 'crab', c: 0xc86a3a, c2: 0x3a2a1a } },
  { id: 'bernard_rose', name: 'Bernard-l\'ermite rose', price: 600, where: 'plage', seasons: ALL, night: true, icon: '🐚', look: { shape: 'hermit', c: 0xffb0c8, c2: 0xf07f72 } },
  // à dénicher : en secouant les arbres, en frappant les rochers, sur les souches
  { cond: 'secoue', id: 'lucane_geant', name: 'Lucane géant', price: 4000, where: 'sol', seasons: ['ete'], size: 1.3, icon: '🪲', look: { shape: 'stag', c: 0x5a2a1a, c2: 0xa84a2a } },
  { cond: 'secoue', rare: 0.5, id: 'phasme_geant', name: 'Phasme géant', price: 3000, where: 'sol', seasons: ['ete', 'automne'], size: 1.4, icon: '🦗', look: { shape: 'phasme', c: 0x8a9a4a, c2: 0x6a7a3a } },
  { cond: 'rocher', id: 'scolopendre', name: 'Scutigère', price: 900, where: 'sol', seasons: ALL, icon: '🐛', look: { shape: 'earwig', c: 0xc8a070, c2: 0x6a4a2a } },
  { cond: 'rocher', rare: 0.3, id: 'scorpion', name: 'Scorpion doré', price: 6000, where: 'sol', seasons: ['ete', 'automne'], night: true, icon: '🦂', look: { shape: 'earwig', c: 0xe8b040, c2: 0xa8701a } },
  { cond: 'souche', id: 'capricorne', name: 'Grand capricorne', price: 2000, where: 'souche', seasons: ['printemps', 'ete'], icon: '🪲', look: { shape: 'beetle', c: 0x3a2a1a, c2: 0x8a5a3a } },
  { cond: 'souche', rare: 0.3, id: 'rosalie_alpes', name: 'Rosalie des Alpes', price: 7000, where: 'souche', seasons: ['ete'], icon: '🪲', look: { shape: 'beetle', c: 0x8ab4e8, c2: 0x1a1a2a } },
  // îles à thème
  { rare: 0.2, id: 'morpho', name: 'Morpho bleu', price: 4000, where: 'air', seasons: ALL, icon: '🦋', look: { shape: 'butterfly', c: 0x2a8aff, c2: 0x0a1a3a, c3: 0x8ad8ff }, only: 'fleurs' },
  { id: 'ornithoptere', name: 'Ornithoptère', price: 2500, where: 'air', seasons: ALL, icon: '🦋', look: { shape: 'swallowtail', c: 0x2ad07a, c2: 0x1a1a1a, c3: 0xffe040 }, only: 'tropicale' },
  { rare: 0.12, id: 'scarabeedore', name: 'Scarabée doré', price: 8000, where: 'arbre', seasons: ALL, icon: '🪲', look: { shape: 'beetle', c: 0xffd040, c2: 0xc89020 }, only: 'tropicale' },
  { id: 'phasme', name: 'Phasme', price: 600, where: 'arbre', seasons: ALL, icon: '🥢', look: { shape: 'phasme', c: 0x9ab06a, c2: 0x7a8a4a }, only: 'bambou' },
  { rare: 0.3, id: 'luciolebleue', name: 'Luciole bleue', price: 1800, where: 'air', seasons: ALL, icon: '✨', look: { shape: 'firefly', c: 0x2a3a4a, c2: 0x8af0ff }, only: 'champignons' },
  { id: 'papillonneige', name: 'Papillon des neiges', price: 1600, where: 'air', seasons: ALL, icon: '🦋', look: { shape: 'butterfly', c: 0xeaf6ff, c2: 0x8ab4e0 }, only: 'givree' },
];
// 9.4 (22/12) : heures de sortie (heure du jeu, de h0 à h1, peut passer minuit) — des raretés selon le moment de la journée
const HOURS40: Record<string, [number, number]> = {
  thon: [4, 10], espadon: [16, 22], coelacanthe: [19, 5], anguille: [18, 6], poissonchat: [17, 6], esturgeon: [5, 11], koi: [9, 18], meduse: [12, 23],
  papillonmer: [8, 17], clown: [8, 17], neon: [9, 18], axolotl: [19, 7], dorade: [6, 14], brochet: [15, 22], omble: [5, 12],
  pieride: [6, 19], papillon_citron: [6, 19], paon: [6, 19], machaon: [7, 18], monarque: [7, 18], vulcain: [6, 19], azure: [7, 18], aurore: [7, 17], flambe: [8, 17], apollon: [9, 16], morpho: [8, 16], ornithoptere: [8, 16],
  abeille: [7, 18], bourdon: [6, 19], xylocope: [8, 17], cigale: [9, 18], libellule: [8, 18], anax: [8, 18], demoiselle: [7, 19], aeschne: [9, 17], sphinxcolibri: [7, 12], cicindele: [10, 16], cetoine: [9, 17],
  scarabeedore: [16, 22], luciolebleue: [20, 4], papillonneige: [10, 15],
};
for (const c of [...FISH, ...BUGS]) if (HOURS40[c.id] && !c.only) c.hours = HOURS40[c.id];   // 9.8 : sur leur île de voyage, les bestioles exclusives sont là à toute heure
/** la bestiole sort-elle à cette heure du jeu ? */
export function hourOk(c: Critter, h: number) { if (!c.hours) return true; const [a, b] = c.hours; return a <= b ? h >= a && h < b : h >= a || h < b; }
/** « 6 h – 19 h » pour l'encyclopédie */
export function hoursLabel(c: Critter) { return c.hours ? `${c.hours[0]} h – ${c.hours[1]} h` : ''; }
export const ALL_CRITTERS = [...FISH, ...BUGS];
for (const c of BUGS) (c.look as any).id = c.id;   // le modèle se choisit par espèce : piéride et aurore avaient le même look, donc le même modèle
export const rarity = (c: { rare?: number }) => (c.rare ?? 1) <= 0.08 ? 'Collector' : (c.rare ?? 1) <= 0.2 ? 'Très rare' : (c.rare ?? 1) <= 0.4 ? 'Rare' : (c.rare ?? 1) < 1 ? 'Peu commun' : 'Commun';
export const MUSEUM_IDS = [...FISH, ...BUGS].map((c) => c.id).concat(ITEMS.filter((i) => i.kind === 'fossil').map((i) => i.id));
export function itemDef(id: string): ItemDef {
  const it = ITEMS.find((i) => i.id === id);
  if (it) return it;
  const c = ALL_CRITTERS.find((x) => x.id === id);
  if (c) return { id: c.id, name: c.name, price: c.price, icon: c.icon, kind: FISH.includes(c) ? 'fish' : 'bug', museum: true, color: c.look.c };
  return { id, name: id, price: 0, icon: '❔', kind: 'misc' };
}

// ---------- outils ----------
export const TOOLS = [
  { id: 'none', name: 'Mains', icon: '✋' },
  { id: 'shovel', name: 'Pelle', icon: '⛏️' },
  { id: 'rod', name: 'Canne à pêche', icon: '🎣' },
  { id: 'net', name: 'Filet', icon: '🦋' },
  { id: 'axe_pierre', name: 'Hache de pierre (coupe du bois sans abattre)', icon: '🪨' },
  { id: 'axe', name: 'Hache (peut abattre les arbres)', icon: '🪓' },
  { id: 'can', name: 'Arrosoir', icon: '🚿' },
  { id: 'ladder', name: 'Échelle', icon: '🪜' },
  { id: 'pole', name: 'Perche', icon: '🎋' },
  { id: 'slingshot', name: 'Lance-pierre', icon: '🎯' },
];

// ---------- tenues ----------
export const OUTFITS: { id: string; name: string; price: number }[] = [
  { id: 'tshirt', name: 'T-shirt', price: 0 }, { id: 'dress', name: 'Robe', price: 0 }, { id: 'overalls', name: 'Salopette', price: 0 }, { id: 'sweater', name: 'Pull', price: 0 },
  { id: 'hoodie', name: 'Sweat à capuche', price: 1200 }, { id: 'hawaii', name: 'Chemise à fleurs', price: 1400 }, { id: 'kimono', name: 'Yukata', price: 2400 },
  { id: 'coat', name: 'Manteau d\'hiver', price: 2600 }, { id: 'raincoat', name: 'Ciré', price: 1600 }, { id: 'shirt', name: 'Chemise à col', price: 1300 }, { id: 'skirtset', name: 'Haut et jupe plissée', price: 1500 }, { id: 'none', name: 'Rien', price: 0 },
];
export const ACCS: { id: string; name: string; price: number }[] = [
  { id: 'strawhat', name: 'Chapeau de paille', price: 900 }, { id: 'cap', name: 'Casquette', price: 700 }, { id: 'beanie', name: 'Bonnet', price: 800 }, { id: 'bow', name: 'Nœud', price: 500 }, { id: 'beret', name: 'Béret', price: 1100 }, { id: 'bucket', name: 'Bob', price: 1000 }, { id: 'sunhat', name: 'Capeline', price: 1700 },
  { id: 'glasses', name: 'Lunettes rondes', price: 1200 }, { id: 'glasses_sq', name: 'Lunettes carrées', price: 1200 }, { id: 'glasses_cat', name: 'Lunettes papillon', price: 1500 }, { id: 'glasses_heart', name: 'Lunettes cœur', price: 1600 }, { id: 'sunglasses', name: 'Lunettes de soleil', price: 1800 }, { id: 'flowercrown', name: 'Couronne de fleurs', price: 1500 }, { id: 'scarf', name: 'Écharpe', price: 1000 },
];
export const PATTERNS: [string, string][] = [['uni', 'Uni'], ['rayures', 'Rayures'], ['pois', 'Pois'], ['vichy', 'Vichy'], ['fleurs', 'Fleurs'], ['coeurs', 'Cœurs']];

// ---------- îles à thème (voyages en hydravion) ----------
export interface Theme { id: string; name: string; icon: string; desc: string; trees: string[]; ground?: 'snow' | 'dark' | 'normal' | 'tropical' | 'foret'; hill: boolean; pond: boolean; river: boolean; specials: [string, number][]; dig: string[] }
export const THEMES: Theme[] = [
  { id: 'bambou', name: 'L\'île aux bambous', icon: '🎋', desc: 'Des forêts de bambous, des pousses à déterrer et des phasmes.', trees: ['bamboo', 'bamboo', 'round'], hill: true, pond: true, river: false, specials: [['bamboo', 40], ['shoot', 10]], dig: ['pousse', 'pousse', 'fossile'] },
  { id: 'tropicale', name: 'L\'île tropicale', icon: '🌴', desc: 'Cocotiers, bananes, poissons-clowns et scarabées dorés.', trees: ['palm', 'palm', 'banana'], ground: 'tropical', hill: false, pond: false, river: true, specials: [['coconut', 8]], dig: ['nacre', 'cadeau'] },
  { id: 'fleurs', name: 'L\'île aux fleurs', icon: '🌹', desc: 'Des fleurs rares de toutes les couleurs et des morphos bleus.', trees: ['cherry', 'cherry', 'round'], hill: false, pond: true, river: true, specials: [['rareflower', 50]], dig: ['fossile'] },
  { id: 'fossiles', name: 'L\'île aux fossiles', icon: '🦕', desc: 'Des étoiles partout : crânes, œufs et griffes de dinosaures.', trees: ['pine', 'round'], ground: 'dark', hill: true, pond: false, river: true, specials: [['rock', 10]], dig: ['crane', 'oeuf', 'plume', 'trilobite', 'ammonite', 'dent', 'fossile'] },
  { id: 'champignons', name: 'L\'île aux champignons', icon: '🍄', desc: 'Une forêt mystérieuse pleine de champignons et de lucioles bleues.', trees: ['pine', 'round', 'pine'], ground: 'foret', hill: true, pond: true, river: false, specials: [['mushroom', 30]], dig: ['fossile', 'champi_rare'] },
  { id: 'givree', name: 'L\'île givrée', icon: '❄️', desc: 'Neige toute l\'année, cristaux de glace et ombles arctiques.', trees: ['pine', 'pine'], ground: 'snow', hill: true, pond: false, river: true, specials: [['crystal', 16], ['snowflake', 10]], dig: ['cristal', 'fossile'] },
];

// ---------- améliorations (débloquées en jouant, à la mairie ou à la boutique) ----------
export interface Upgrade { id: string; name: string; desc: string; cost: number; where: 'mairie' | 'boutique'; needs?: string[] }
export const UPGRADES: Upgrade[] = [
  { id: 'combi', name: 'Combinaison et masque', desc: 'Nager et plonger dans la mer.', cost: 3000, where: 'boutique' },
  { id: 'sac30', name: 'Grand sac', desc: 'Inventaire de 30 cases.', cost: 5000, where: 'boutique' },
  { id: 'sac40', name: 'Sac géant', desc: 'Inventaire de 40 cases.', cost: 15000, where: 'boutique', needs: ['sac30'] },
  { id: 'chemins', name: 'Permis de chemins', desc: 'Poser des chemins de terre.', cost: 5000, where: 'mairie' },
  { id: 'paves', name: 'Pavés de pierre', desc: 'Nouveau motif : pavés gris.', cost: 3000, where: 'mairie', needs: ['chemins'] },
  { id: 'briques', name: 'Briques roses', desc: 'Nouveau motif : briques.', cost: 4000, where: 'mairie', needs: ['chemins'] },
  { id: 'dalles', name: 'Dalles en bois', desc: 'Nouveau motif : planches de bois.', cost: 4000, where: 'mairie', needs: ['chemins'] },
  { id: 'clotures', name: 'Clôtures en bois', desc: 'Poser des clôtures.', cost: 4000, where: 'mairie', needs: ['chemins'] },
  { id: 'agrandir', name: 'Agrandir ma maison', desc: 'Une pièce bien plus grande.', cost: 15000, where: 'mairie' },
  { id: 'pieces20', name: 'Atelier et étage', desc: 'Deux pièces à meubler. Chez toi, ouvre le téléphone puis Pièces.', cost: 24000, where: 'mairie', needs: ['agrandir'] },
];
export const PRICES = { sellRatio: 1 };

/** animaux en peluche à apprivoiser avec leur nourriture préférée */
export const ANIMALS = [
  { id: 'lapin', name: 'Lapinou', species: 'bunny', food: 'carotte', gift: 'trefle', label: 'un lapin en peluche' },
  { id: 'canard', name: 'Coin-Coin', species: 'duckling', food: 'mais', gift: 'oeuf', label: 'un caneton en peluche' },
  { id: 'mouton', name: 'Nuage', species: 'sheep', food: 'navet', gift: 'laine', label: 'un mouton en peluche' },
  { id: 'cochon', name: 'Truffon', species: 'piglet', food: 'citrouille', gift: 'truffe', label: 'un cochon en peluche' },
  { id: 'hamster', name: 'Grignote', species: 'hamster', food: 'tomate', gift: 'graine_tournesol', label: 'un hamster en peluche' },
  // animaux « magiques » : ils ne viennent que si on pose leur friandise (rare) sur l'île
  { id: 'lion', name: 'Crinou', species: 'lion', food: 'thon', gift: 'pouf_bourse', label: 'un petit lion tout doux', lure: 'friandise_lion' },
  { id: 'panda', name: 'Bambou', species: 'panda', food: 'pousse', gift: 'bambou', label: 'un panda câlin', lure: 'friandise_panda' },
  { id: 'renard', name: 'Roussette', species: 'fox', food: 'pomme', gift: 'champi_brun', label: 'un renardeau malicieux', lure: 'friandise_renard' },
  { id: 'cerf', name: 'Sylvain', species: 'deer', food: 'poire', gift: 'branche', label: 'un faon des bois', lure: 'friandise_cerf' },
  { id: 'chat', name: 'Minouche', species: 'cat', food: 'sardine', gift: 'laine', label: 'un chaton tigré', lure: 'friandise_chat' },
  { id: 'chien', name: 'Biscotte', species: 'dog', food: 'carotte', gift: 'os', label: 'un chiot joueur', lure: 'friandise_chien' },
  { id: 'vache', name: 'Marguerite', species: 'cow', food: 'navet', gift: 'lait', label: 'une petite vache', lure: 'friandise_vache' },
  { id: 'alpaga', name: 'Pompon', species: 'alpaca', food: 'mais', gift: 'laine', label: 'un alpaga tout frisé', lure: 'friandise_alpaga' },
] as { id: string; name: string; species: string; food: string; gift: string; label: string; lure?: string }[];
