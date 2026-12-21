/* Liste des profils de bots (le code de chaque profil est dans navigateur/profils.js). */
/** profil → île utilisée par défaut (« neuve » = on crée une partie de zéro) */
export const PROFILS = {
  banal: { ile: 'neuve', dureeX: 2, but: 'Partie banale depuis zéro : suit l\'histoire et vit sa vie, avec des goûts différents à chaque partie' },
  bucheron: { ile: 'mix', but: 'Coupe du bois en boucle, vend, recommence' },
  fossiles: { ile: 'mix', but: 'Creuse les trous à fossiles et les apporte au musée' },
  pecheur: { ile: 'mix', but: 'Pêche en boucle avec des réflexes plus ou moins rapides' },
  insectes: { ile: 'mix', but: 'Chasse les insectes au filet' },
  perche: { ile: 'mix', but: 'Saute les rivières à la perche, grimpe à l\'échelle' },
  outils: { ile: 'test', but: 'Essaie chaque outil sur chaque chose et note ce qui ne réagit pas' },
  batiments: { ile: 'test', but: 'Entre dans chaque bâtiment, longe les murs, touche tout, ressort' },
  dialogues: { ile: 'test', but: 'Parle à tous les personnages et essaie tous les choix' },
  apparence: { ile: 'test', but: 'Change de tenue et d\'apparence, ouvre toutes les applis du téléphone' },
  economie: { ile: 'mix', but: 'Mesure ce que rapporte chaque activité et analyse les prix' },
  aleatoire: { ile: 'mix', but: 'Appuie sur n\'importe quelle touche, clique n\'importe où' },
  absurde: { ile: 'test', but: 'Fait exprès des choses bizarres (foncer dans les murs, spammer, entrer/sortir…)' },
};

