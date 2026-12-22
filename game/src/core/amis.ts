/**
 * Amitié (feuille de route 6.11) : anniversaires, goûts, petites demandes, cadeaux et lettres de chaque habitant.
 * Tous les textes sont ici ; le fonctionnement est dans game/amitie.ts.
 * {nom} = prénom de la personne qui joue, {ami} = un autre habitant de l'île. Pas d'accord pour elle, pas d'émoji.
 */
export interface Demande { id: string; n: number; texte: string; merci: string }
export interface Fiche {
  /** mois, jour */
  anniv: [number, number];
  /** ids d'objets préférés, ou « #fish », « #bug », « #plat » (plat cuisiné), « #graine » */
  adore: string[];
  /** sortes d'objets qui font plaisir */
  aime: string[];
  /** ce qu'il ou elle offre */
  dons: string[];
  demandes: Demande[];
  /** objet égaré : nom avec article, et ce qu'on en dit */
  perdu: { nom: string; texte: string; merci: string };
  /** mot à porter à {ami} */
  mot: string;
  /** ce qu'il ou elle répond quand on lui porte un mot ({ami} = qui l'envoie) */
  recu: string;
  cadeau: { adore: string; aime: string; bof: string };
  fete: string;
  lettres: string[];
}

export const AMIS: Record<string, Fiche> = {
  mochi: {
    anniv: [2, 14], adore: ['miel', 'biscuit25', 'citrouille', '#plat'], aime: ['food', 'fruit'], dons: ['biscuit25', 'peche', 'popcorn25', 'cerise', 'miel'],
    demandes: [
      { id: 'pomme', n: 3, texte: 'Je voudrais faire une tarte aux pommes. Il me manque… les pommes. Trois, ce serait parfait.', merci: 'Trois belles pommes ! La première part est pour toi. La deuxième aussi. Bon, la troisième est pour moi.' },
      { id: 'champi_brun', n: 1, texte: 'J\'ai rêvé d\'une omelette aux cèpes. Tu crois que tu pourrais m\'en trouver un ?', merci: 'Oh, ce parfum ! Je vais le regarder cinq minutes avant de le cuisiner. Deux minutes.' },
      { id: 'fraise', n: 3, texte: 'Trois fraises, et mon goûter serait complet. C\'est un gros goûter, mais il est sensible.', merci: 'Des fraises ! Tu as sauvé un goûter aujourd\'hui, {nom}.' },
    ],
    perdu: { nom: 'la cuillère en bois de Mochi', texte: 'J\'ai perdu ma cuillère en bois ! La grande, celle pour goûter. Sans elle je goûte avec les doigts.', merci: 'Ma cuillère ! Elle sent encore la confiture. Merci, merci, merci !' },
    mot: 'Tu peux dire à {ami} que je garde une part de gâteau ? Mais qu\'il faut venir vite, parce que je la surveille de très près.',
    recu: 'Un mot de {ami} ? Oh, ça réchauffe comme une soupe. Dis-lui merci !',
    cadeau: { adore: 'Pour moi ? Oh là là… Je vais m\'asseoir. C\'est la plus belle chose que j\'aie vue depuis le petit déjeuner !', aime: 'Miam ! Tu sais parler à mon ventre.', bof: 'Ça se mange ? Non ? C\'est très gentil quand même, je le mettrai près des biscuits.' },
    fete: 'C\'est mon anniversaire ! J\'ai fait un gâteau, et un deuxième pour patienter avant le premier.',
    lettres: [
      'Bonjour {nom},\nj\'ai testé une nouvelle recette. Ce n\'était pas bon. J\'en ai repris deux fois pour être sûr.\nViens goûter la prochaine.',
      '{nom},\nje t\'écris avec les doigts pleins de confiture, désolé pour les taches. Celle du coin est à la framboise.\nTu peux la garder.',
      'Coucou {nom},\nj\'ai pensé à toi en mangeant. Je mange souvent, donc je pense souvent à toi.',
      'Bonjour {nom},\naujourd\'hui j\'ai partagé mon goûter. En deux parts presque égales. Je progresse.',
    ],
  },
  balun: {
    anniv: [1, 21], adore: ['laine', 'lait', 'flocon'], aime: ['food', 'flower'], dons: ['laine', 'lait', 'poire', 'fleur_blanche', 'coquillage'],
    demandes: [
      { id: 'fleur_blanche', n: 2, texte: 'Il me faudrait deux fleurs blanches, pour mettre sous mon oreiller. Ça parfume les rêves.', merci: 'Mmmh, elles sentent le sommeil. Je dormirai pour nous deux.' },
      { id: 'poire', n: 2, texte: 'J\'ai envie de poires au four… mais le poirier est si loin. Au moins vingt pas.', merci: 'Deux poires, et je n\'ai même pas eu à me lever. Tu es un nuage, {nom}.' },
      { id: 'herbe', n: 6, texte: 'J\'aimerais rembourrer mon coussin avec de l\'herbe. Six bonnes poignées. Oui, de la mauvaise, elle est très douce.', merci: 'Tout moelleux ! Essaie… ah, je crois que je m\'endors dess… zzz.' },
    ],
    perdu: { nom: 'le petit oreiller de Balun', texte: 'Mon petit oreiller de promenade a disparu. J\'ai dû m\'endormir quelque part et repartir sans lui.', merci: 'Oh, te voilà, toi ! Il est un peu froid. Merci, {nom}. On va rattraper le temps perdu, lui et moi.' },
    mot: 'Tu veux bien souhaiter une bonne nuit à {ami} de ma part ? Même s\'il fait jour. C\'est pour plus tard.',
    recu: '{ami} pense à moi ? Bâille… c\'est le bâillement de quand je suis émue.',
    cadeau: { adore: 'C\'est si doux… Je vais dormir avec. Ne ris pas, je vais vraiment dormir avec.', aime: 'Oh, comme c\'est gentil. Je suis presque complètement réveillée !', bof: 'Pour moi ? Merci… je vais y réfléchir les yeux fermés.' },
    fete: 'On m\'a dit que c\'était mon anniversaire. J\'ai soufflé mes bougies en bâillant, ça marche très bien.',
    lettres: [
      'Bonjour {nom},\nje commence cette lettre lundi. Nous sommes jeudi, je me suis endormie dessus.\nTout va bien.',
      '{nom},\nj\'ai rêvé que l\'île flottait un peu plus loin pendant la nuit. Ce matin j\'ai vérifié.\nElle est revenue à sa place.',
      'Bonsoir {nom},\nil y a une étoile juste au-dessus de ta maison. Je lui ai demandé de rester allumée.',
      'Bonjour {nom},\nma maman dit qu\'une bonne sieste se partage. Je t\'envoie la moitié de la mienne.\nServir tiède.',
    ],
  },
  caramel: {
    anniv: [4, 1], adore: ['trefle', 'framboise', 'popcorn25', 'crane'], aime: ['fruit', 'fossil', 'shell', 'food'], dons: ['trefle', 'framboise', 'etoile', 'popcorn25', 'pomme_pin'],
    demandes: [
      { id: 'branche', n: 5, texte: 'J\'ai besoin de cinq branches. Pour rien du tout. Une cabane secrète. Zut, je l\'ai dit.', merci: 'Parfait ! Le toit tient presque. Tu n\'as rien vu, surtout pas la cabane.' },
      { id: 'pomme_pin', n: 3, texte: 'Trois pommes de pin, et je te montre un tour. Enfin, je te le montre sans que tu t\'en rendes compte.', merci: 'Merci ! Voilà, le tour est fait. Tu n\'as rien remarqué ? C\'est qu\'il est réussi !' },
      { id: 'coquillage', n: 2, texte: 'Ramène-moi deux coquillages ! Je veux fabriquer un téléphone de plage. Une oreille chacun.', merci: 'Allô ? Allô, {nom} ? Ça marche ! Bon, tu es juste devant moi, mais ça marche !' },
    ],
    perdu: { nom: 'la loupe de Caramel', texte: 'Ma loupe d\'explorateur a disparu ! Je l\'ai cachée si bien que je ne la retrouve plus.', merci: 'Ma loupe ! Attends que je te regarde… oui, c\'est bien toi, en très gros !' },
    mot: 'Dis à {ami} de vérifier sous son chapeau. Il n\'y a rien, mais dis-le avec un air grave.',
    recu: '{ami} m\'envoie un mot ? C\'est une ruse. Bien jouée. Dis-lui que j\'adore.',
    cadeau: { adore: 'Non ? NON ? Tu me fais une blague ? Pas de blague ? C\'est le plus beau jour de ma semaine !', aime: 'Ha ! Je sais déjà où je vais le cacher.', bof: 'Oh, un… truc ! J\'adore les trucs. Je lui trouverai une mission.' },
    fete: 'C\'est mon anniversaire et c\'est même pas une blague ! Le premier avril, personne ne me croit jamais.',
    lettres: [
      '{nom},\ncette lettre s\'autodétruira dans trois secondes.\nUn. Deux. Bon, elle est mouillée, elle ne prend pas feu.',
      'Message secret pour {nom} :\nle canard porte des bottes. Je répète, le canard porte des bottes.\nTu sauras quoi faire. Moi pas.',
      'Bonjour {nom},\nj\'ai gagné une course contre mon ombre. Elle dit qu\'on est arrivés ensemble. Mauvaise perdante.',
      '{nom},\nretourne cette lettre.\nTu l\'as fait ? Je t\'ai fait retourner une lettre ! Bisou.',
    ],
  },
  praline: {
    anniv: [5, 5], adore: ['fleur_rose', 'trefle', 'cerise', 'carotte'], aime: ['flower', 'bug', 'fruit'], dons: ['fleur_rose', 'cerise', 'carotte', 'fraise', 'graine_rose'],
    demandes: [
      { id: 'fleur_rose', n: 2, texte: 'Il me faut deux fleurs roses pour ma danse ! Une pour chaque oreille !', merci: 'Regarde, je tourne ! Elles tiennent ! Enfin, une tient ! Merci, merci !' },
      { id: 'carotte', n: 2, texte: 'Deux carottes, s\'il te plaît ! Une pour manger, une pour faire micro !', merci: 'Un, deux, un, deux… test ! Ce micro est délicieux !' },
      { id: 'trefle', n: 1, texte: 'Je cherche un trèfle à quatre feuilles pour porter chance à tout le monde en même temps !', merci: 'Quatre feuilles ! Une pour toi, une pour moi, une pour l\'île, et une pour demain !' },
    ],
    perdu: { nom: 'le ruban rouge de Praline', texte: 'Mon ruban de secours s\'est envolé ! Il a fait un grand signe et hop, plus de ruban !', merci: 'Mon ruban ! Il s\'est bien amusé ? Il est tout ébouriffé, comme moi !' },
    mot: 'Tu peux faire coucou à {ami} pour moi ? Un grand coucou, avec tout le bras !',
    recu: 'Un coucou de {ami} ? Je lui en renvoie deux, non, dix ! Attends, je fais coucou tout de suite !',
    cadeau: { adore: 'Iiiih ! C\'est pour moi ? Pour moi moi ? Je saute partout, ne bouge pas, je reviens, je saute !', aime: 'Oh, merci ! Je vais lui trouver un petit nom !', bof: 'Oh, c\'est… surprenant ! J\'adore les surprises, donc j\'adore !' },
    fete: 'C\'est mon anniversaiiire ! J\'ai déjà soufflé mes bougies trois fois, juste pour le plaisir !',
    lettres: [
      'COUCOU {nom} !\nJ\'avais juste envie d\'écrire coucou.\nCoucou !',
      'Bonjour, bonjour {nom},\nj\'ai fait une liste des choses que j\'aime : les papillons, la pluie, les rubans, toi.\nPas dans l\'ordre !',
      '{nom} !\nJe t\'ai inventé une chanson. Voici les paroles : la, la, la, {nom}, la.\nL\'air, je te le chanterai.',
      'Bonjour {nom},\nun papillon s\'est posé sur cette lettre pendant que j\'écrivais. Il te dit bonjour aussi.',
    ],
  },
  noisette: {
    anniv: [11, 8], adore: ['ammonite', 'trilobite', 'dent', 'fossile', 'champi_rare'], aime: ['fossil', 'bug', 'shell'], dons: ['ammonite', 'conque', 'pomme', 'graine_tournesol', 'argile'],
    demandes: [
      { id: 'coquillage', n: 2, texte: 'J\'étudie les spirales. Pourrais-tu me rapporter deux coquillages ? Ne les trie pas, ça fausserait tout.', merci: 'Un tourne à droite, l\'autre… à droite aussi. La recherche avance.' },
      { id: 'argile', n: 1, texte: 'J\'aurais besoin d\'un peu d\'argile pour mouler une empreinte de pas. Il y a un mystère près de chez moi.', merci: 'Merci ! Voyons l\'empreinte… ah. C\'est la mienne. Mystère résolu.' },
      { id: 'pierre', n: 3, texte: 'Je compare des pierres. Il m\'en faudrait trois, de caractères différents.', merci: 'Celle-ci est timide, celle-ci est têtue, et celle-là… je vais prendre des notes.' },
    ],
    perdu: { nom: 'le carnet de Noisette', texte: 'J\'ai égaré mon carnet d\'observations. Il contient quarante pages sur les escargots. C\'est irremplaçable.', merci: 'Mon carnet ! Tu n\'as pas lu la page des poèmes ? Il n\'y a pas de page de poèmes. Merci.' },
    mot: 'Peux-tu dire à {ami} que la réponse à sa question est « environ quatre mille » ? Tout le reste du message, c\'est « bonne journée ».',
    recu: 'Un message de {ami} ? Bien reçu, noté, daté, et rangé avec les choses qui font plaisir.',
    cadeau: { adore: 'C\'est… attends, mes lunettes… c\'est un spécimen magnifique ! Je n\'ai plus de mots, et j\'en connais beaucoup.', aime: 'Très intéressant. Très, très intéressant. Merci !', bof: 'Merci ! Je vais ouvrir une nouvelle catégorie rien que pour ça.' },
    fete: 'D\'après mes calculs, c\'est mon anniversaire. Je les ai refaits, le résultat est toujours joyeux.',
    lettres: [
      'Bonjour {nom},\nobservation du jour : quand tu passes, les gens sourient en moyenne douze secondes de plus.\nJe poursuis l\'étude.',
      '{nom},\nsavais-tu qu\'un timbre collé de travers met autant de temps à arriver qu\'un timbre droit ?\nTu viens de participer à l\'expérience.',
      'Bonjour {nom},\nj\'ai trouvé un mot que je ne connaissais pas : « ripopée ». Je te laisse le chercher.\nOn en parle bientôt.',
      '{nom},\nce soir, regarde au nord vers dix heures. Il n\'y aura rien de particulier, mais c\'est très beau.',
    ],
  },
  rosalie: {
    anniv: [6, 21], adore: ['rose_bleue', 'tulipe_noire', 'fleur_rose', 'nacre'], aime: ['flower', 'shell', 'fruit'], dons: ['fleur_rose', 'graine_rose', 'conque', 'cerise', 'graine_violette'],
    demandes: [
      { id: 'fleur_jaune', n: 2, texte: 'Mon bouquet manque de soleil. Deux fleurs jaunes, et il serait consolé.', merci: 'Regarde comme il sourit, maintenant ! Un bouquet, c\'est une conversation.' },
      { id: 'conque', n: 1, texte: 'J\'aimerais une conque, pour écouter la mer les soirs où je n\'ose pas sortir.', merci: 'Chut… écoute. Elle dit ton prénom. Enfin, à peu près.' },
      { id: 'fleur_blanche', n: 2, texte: 'Pour ma nouvelle couronne, il me manque deux fleurs blanches. Tu les choisiras bien, je le sais.', merci: 'Elles sont exactement comme je les imaginais. Tu as l\'œil d\'un poète.' },
    ],
    perdu: { nom: 'le médaillon de Rosalie', texte: 'J\'ai perdu mon médaillon… Il y a dedans un pétale tout sec, et un très grand souvenir.', merci: 'Mon médaillon ! Le pétale est toujours là. Je ne sais pas comment te remercier, alors je vais juste le dire : merci.' },
    mot: 'Voudrais-tu dire à {ami} que la lumière de ce soir sera belle ? Il comprendra. Ou elle comprendra. Quelqu\'un comprendra.',
    recu: '{ami} a pensé à moi… Je vais l\'écrire dans mon journal, avec la date et la couleur du ciel.',
    cadeau: { adore: 'Oh… oh, {nom}. Je vais pleurer un tout petit peu, ne fais pas attention, c\'est de la joie.', aime: 'Quelle délicatesse ! Je lui trouverai une place près de la fenêtre.', bof: 'C\'est l\'intention qui fleurit, n\'est-ce pas ? Merci de tout cœur.' },
    fete: 'Je suis née le jour le plus long de l\'année. Il fallait bien ça pour admirer tout ce soleil.',
    lettres: [
      'Bien le bonjour, {nom},\nla rivière chantait ce matin. J\'ai essayé de noter la mélodie, mais elle a changé d\'avis.\nBien à toi.',
      '{nom},\nje glisse ici un peu de parfum. S\'il s\'est envolé en route, imagine une rose, un soir de juin.',
      'Bonjour {nom},\nj\'ai vu deux papillons se croiser, hésiter, et repartir ensemble.\nVoilà, c\'est tout. C\'est déjà beaucoup.',
      '{nom},\nune amitié, c\'est un jardin où l\'on se croise sans rendez-vous.\nMerci de passer si souvent.',
    ],
  },
  gaston: {
    anniv: [12, 3], adore: ['lys_dore', 'nacre', '#fish'], aime: ['flower', 'shell', 'food'], dons: ['poire', 'nacre', 'fleur_blanche', 'miel', 'graine_blanche'],
    demandes: [
      { id: 'fleur_blanche', n: 1, texte: 'Il me faudrait une fleur blanche, pour ma boutonnière. J\'ai une promenade importante. Toutes le sont.', merci: 'Impeccable. Je me sens tout à fait présentable. Je suis votre obligé.' },
      { id: 'poire', n: 2, texte: 'Puis-je vous charger d\'une course ? Deux poires, bien mûres. Je reçois.', merci: 'Parfaites. Mes invités seront ravis. Enfin, mon invité. Enfin, vous, si vous êtes libre.' },
      { id: 'bois', n: 2, texte: 'Un pied de ma chaise a rendu l\'âme. Deux morceaux de bois lui rendraient sa dignité.', merci: 'Me voilà de nouveau assis droit. Vous avez sauvé mon maintien, {nom}.' },
    ],
    perdu: { nom: 'le bouton doré de Gaston', texte: 'C\'est fort embarrassant : j\'ai perdu un bouton. Le doré. Je tiens ma veste avec la nageoire depuis ce matin.', merci: 'Mon bouton ! Vous n\'imaginez pas mon soulagement. Je respire. Pas trop fort, il n\'est pas encore recousu.' },
    mot: 'Auriez-vous la bonté de présenter mes respects à {ami} ? Avec une légère inclinaison de la tête, si possible.',
    recu: '{ami} me fait porter un mot ? Quelle attention. Je répondrai sur mon beau papier.',
    cadeau: { adore: 'Je… permettez que j\'ôte ma casquette. C\'est d\'un goût exquis. Vraiment. Exquis.', aime: 'Voilà un présent choisi avec soin. Je vous en remercie vivement.', bof: 'Comme c\'est… original. Je saurai lui trouver une étagère. Merci infiniment.' },
    fete: 'On fête aujourd\'hui mon anniversaire. En toute simplicité, bien sûr. J\'ai seulement mis deux nœuds papillon.',
    lettres: [
      'Bonjour {nom},\nj\'ai l\'honneur de vous informer que tout va bien.\nVeuillez agréer mes salutations les plus emplumées.\nGaston',
      '{nom},\nj\'ai recommencé cette lettre six fois. Les cinq premières avaient une rature.\nCelle-ci n\'a rien à dire, mais elle est propre.',
      'Bonjour {nom},\nvotre compagnie est de celles que l\'on recherche sans avoir l\'air de la chercher.\nVoilà. J\'ai l\'air.',
      '{nom},\nje donne un thé un de ces jours. Tenue correcte appréciée, tenue incorrecte pardonnée.',
    ],
  },
  pistache: {
    anniv: [8, 30], adore: ['fraise', 'chou', 'conque', 'champi_rare'], aime: ['fruit', 'food', 'shell', 'flower'], dons: ['chou', 'conque', 'fraise', 'graine_chou', 'coquillage'],
    demandes: [
      { id: 'fraise', n: 2, texte: 'J\'aimerais deux fraises. J\'irais bien les cueillir, mais elles seraient des confitures avant que j\'arrive.', merci: 'Merci. La première, je la mange aujourd\'hui. La deuxième, je l\'attends.' },
      { id: 'pierre', n: 1, texte: 'Une pierre plate me rendrait service. Pour s\'asseoir à côté de quelqu\'un, il faut deux sièges.', merci: 'Bien plate, bien tiède. La place est à toi quand tu veux.' },
      { id: 'coquillage', n: 1, texte: 'Si tu vois un coquillage vide, apporte-le-moi. Entre maisons sur le dos, on se comprend.', merci: 'Bonjour, toi. Tu vois, {nom}, il n\'est pas vide. Il est calme.' },
    ],
    perdu: { nom: 'le bonnet de nuit de Pistache', texte: 'Mon bonnet de nuit s\'est égaré. Il est sans doute parti plus vite que moi, ce n\'est pas difficile.', merci: 'Il est revenu. Tout revient. Mais plus vite quand tu t\'en mêles.' },
    mot: 'Quand tu verras {ami}, dis-lui bonjour. Prends ton temps. Un bonjour ne se périme pas.',
    recu: 'Un mot de {ami}… Je vais l\'écouter encore un peu dans ma tête. Voilà. C\'est doux.',
    cadeau: { adore: 'Laisse-moi regarder… encore un instant… Oui. C\'est un très grand cadeau, et il tient dans la main.', aime: 'Merci. Je sens déjà qu\'on va bien vieillir ensemble, lui et moi.', bof: 'Chaque chose a sa place. Je lui laisserai le temps de trouver la sienne.' },
    fete: 'Un an de plus. Je ne les compte plus, je les salue.',
    lettres: [
      'Bonjour {nom},\nquand tu liras cette lettre, le nuage dont je voulais te parler sera parti.\nUn autre aura pris sa place. Regarde celui-là.',
      '{nom},\nj\'ai avancé de trois pages dans mon livre et de trois pas dans le pré.\nUne excellente journée.',
      'Bonjour {nom},\nun ami, c\'est quelqu\'un avec qui on peut marcher lentement sans s\'excuser.',
      '{nom},\nla mer m\'a apporté une idée ce matin, puis elle l\'a reprise.\nJe la reverrai à la prochaine marée.',
    ],
  },
  oscar: {
    anniv: [7, 17], adore: ['#fish', 'conque', 'crevette', 'etoile'], aime: ['shell', 'bug', 'food'], dons: ['etoile', 'conque', 'coquillage', 'orange', 'crevette'],
    demandes: [
      { id: 'branche', n: 3, texte: 'Ma canne de secours a craqué ! Trois bonnes branches, et je la répare.', merci: 'Solides, bien droites ! Avec ça je pourrais remonter une baleine. Une petite.' },
      { id: 'fer', n: 1, texte: 'Je veux forger un hameçon porte-bonheur. Il me faudrait une pépite de fer.', merci: 'Ça va faire un hameçon du tonnerre ! Je l\'appellerai {nom}. Ça ne te dérange pas ?' },
      { id: 'orange', n: 2, texte: 'Deux oranges pour mon panier de pêche, tu aurais ça ? Le citron, les poissons se vexent.', merci: 'Parfait ! Une pour moi, une pour la mouette. Sinon elle prend les deux.' },
    ],
    perdu: { nom: 'la boîte à mouches d\'Oscar', texte: 'Catastrophe ! Ma boîte d\'hameçons a glissé de ma poche. J\'ai retourné mes bottes, il n\'y avait que de l\'eau.', merci: 'Ma boîte ! Tout y est, même le bouton de Gaston. Ah tiens. Il faudra que je lui en parle.' },
    mot: 'Si tu croises {ami}, dis que ça mord du tonnerre ce soir ! Et qu\'il y a une place à côté de moi.',
    recu: 'Un message de {ami} ? Ha, ça me fait frétiller ! Dis-lui que je passe après la marée !',
    cadeau: { adore: 'Mille sardines ! Mais il est superbe ! Tu l\'as eu où ? Non, ne dis rien, garde ton coin secret !', aime: 'Oh, chouette ! Ça ira dans ma boîte à trésors, celle qui flotte.', bof: 'Merci, {nom} ! Je ne sais pas encore si ça flotte, je te dirai !' },
    fete: 'C\'est mon anniversaire, et la mer m\'a offert des vagues ! Elle offre toujours la même chose, mais j\'adore.',
    lettres: [
      'Salut {nom} !\nPris aujourd\'hui : deux bars, une botte, et un coup de soleil.\nLa botte est à ma taille, il m\'en manque une.',
      '{nom},\nle vent tourne à l\'ouest. Si tu pêches, mets-toi dos au vieux ponton.\nEt mange cette lettre après lecture. Non, ne la mange pas.',
      'Bonjour {nom},\nj\'ai raconté ton dernier lancer à une mouette. Elle n\'a pas répondu, mais elle était impressionnée.',
      'Salut {nom},\nsi tu trouves une bouteille à la mer, c\'est peut-être moi. J\'en envoie, c\'est plus rapide que la poste.',
    ],
  },
  paquerette: {
    anniv: [3, 20], adore: ['#graine', 'fleur_jaune', 'tomate', 'lys_dore'], aime: ['flower', 'food', 'fruit'], dons: ['graine_tomate', 'graine_jaune', 'tomate', 'graine_carotte', 'fleur_jaune'],
    demandes: [
      { id: 'herbe', n: 5, texte: 'Je prépare un compost cinq étoiles ! Apporte-moi cinq mauvaises herbes, elles vont devenir très bonnes.', merci: 'Hop, au compost ! Dans un mois, ce sera de l\'or. De l\'or qui sent, mais de l\'or.' },
      { id: 'argile', n: 1, texte: 'Je voudrais modeler un pot pour ma bouture. Un peu d\'argile, et le tour est joué.', merci: 'Il sera un peu tordu, mais ma bouture aussi. Ils vont s\'adorer. Croâ !' },
      { id: 'tomate', n: 1, texte: 'Je compare les tomates de toute l\'île. Il m\'en faudrait une que tu trouves belle.', merci: 'Oh, quelle peau ! Quel port ! Je lui mets un dix sur dix, et un petit bisou.' },
    ],
    perdu: { nom: 'le petit plantoir de Pâquerette', texte: 'Mon plantoir ! Je l\'ai planté quelque part, et je crois que cette fois ça ne poussera pas.', merci: 'Mon plantoir ! Il n\'a pas fait de racines, ouf ! Merci mille fois !' },
    mot: 'Tu peux dire à {ami} que sa bouture a pris ? Dis-le en souriant, c\'est une naissance quand même !',
    recu: 'Un mot de {ami} ! Croâ ! Pardon, c\'est sorti tout seul, je suis contente !',
    cadeau: { adore: 'Croâââ ! Mais c\'est merveilleux ! Je la plante ? Je l\'encadre ? Je fais les deux !', aime: 'Oh, merci ! Ça va égayer ma serre !', bof: 'Tiens, ça ne pousse pas ? Pas grave, je l\'arroserai quand même, on ne sait jamais.' },
    fete: 'C\'est mon anniversaire et c\'est le printemps ! Les fleurs se sont mises sur leur trente-et-un !',
    lettres: [
      'Bonjour {nom},\nune de mes graines a germé pendant la nuit. J\'ai passé la matinée à la féliciter.',
      '{nom},\nattention, il y a de la terre dans l\'enveloppe. Ce n\'est pas une erreur, c\'est un échantillon.',
      'Croâ, {nom},\nj\'ai compté mes tulipes : quarante. Hier il y en avait trente-neuf.\nSoit elles poussent, soit je compte mieux.',
      'Bonjour {nom},\nsi un jour tu as le cœur gros, viens désherber avec moi. On arrache, on respire, et on mange une tomate.',
    ],
  },
};

/** paliers d'amitié (points) et leur nom */
export const PALIERS: [number, string][] = [[0, 'On se découvre'], [3, 'On se salue'], [8, 'On s\'apprécie'], [16, 'On s\'entend bien'], [28, 'Grande complicité'], [45, 'Comme la famille']];
export const niveauDe = (pts: number) => { let k = 0; while (k + 1 < PALIERS.length && pts >= PALIERS[k + 1][0]) k++; return k; };
