/**
 * Paroles des habitants (feuille de route 6.10). Une phrase par ligne : « conditions | texte ».
 * Conditions (toutes doivent être vraies, séparées par des virgules ; vide = toujours possible) :
 *   moment : matin midi aprem soir nuit    temps : pluie neige beau arc    saison : printemps ete automne hiver
 *   =jardin, =peche, =lire… : ce que l'habitant est en train de faire (occupations de vieHabitants.ts)
 *   +peche +bois +pierre +fleurs +insecte +fossile +musee +argent +cuisine : ce que la personne qui joue a fait aujourd'hui
 *   ami : on se connaît déjà bien    @gaston : cet habitant vit aussi sur l'île
 *   cava / secret : réponse à « Comment ça va ? » / « Raconte-moi un secret »
 * {nom} = prénom de la personne qui joue. Pas d'accord au masculin ou au féminin pour elle, pas d'émoji.
 * On n'enlève pas de ligne au milieu : le numéro de la ligne sert à ne pas la redire le même jour.
 */
export const PAROLES: Record<string, string> = {
  mochi: `
| Tu as goûté les pêches de l'île ? Miam !
| Je ferais bien une sieste… après le goûter.
| Un câlin ? Allez, juste un petit !
| J'ai trois tiroirs dans ma cuisine. Les trois sont pour les biscuits.
| Quand je serai grand, je serai goûteur de tartes. C'est un vrai métier, j'ai vérifié.
| Mon ventre fait un bruit de tambour. C'est qu'il est bientôt l'heure de manger. Il est toujours bientôt l'heure.
| J'ai rangé ma maison ! Enfin, j'ai mis les miettes toutes ensemble.
| Si tu as un creux, viens me voir. Si tu n'as pas de creux, viens quand même.
| Les bambous, c'est bon, mais avec de la confiture c'est mieux.
| Je connais le nom de tous les gâteaux. Celui des étoiles, un peu moins.
| J'essaie de marcher sans penser à manger. J'ai tenu jusqu'au pont.
matin | Bonjour {nom} ! J'ai pris deux petits déjeuners, comme ça le premier n'était pas tout seul.
matin | Ça sent le pain chaud, non ? Ou alors c'est moi qui y pense très fort.
midi | Il est midi ! Mon heure préférée, avec celle du goûter et celle du dîner.
midi | Ce midi, c'est soupe. Et après la soupe, encore un peu de soupe.
aprem | Tu crois que quatre heures, c'est trop tôt pour le goûter de quatre heures et demie ?
aprem | L'herbe est toute tiède. Parfait pour s'asseoir et ne rien faire du tout.
soir | Le soir, je me fais un lait chaud au miel. Tu devrais essayer.
soir | J'ai gardé une part de tarte pour demain. On verra si elle tient jusque-là.
nuit | Chut… je cherchais juste un petit quelque chose à grignoter.
pluie | La pluie sur le toit, ça fait comme du riz qui tombe. Ça donne faim.
pluie | Sous la pluie, mes oreilles deviennent toutes plates. Regarde !
neige | J'ai goûté la neige. Il manque du sirop.
beau | Avec ce beau temps, on pourrait pique-niquer. J'apporte tout, sauf l'eau, j'oublie toujours l'eau.
arc | Un arc-en-ciel ! Le violet, c'est myrtille. Le orange, c'est abricot. J'ai fini l'arc-en-ciel.
printemps | Les fleurs des arbres, ce sont des fruits qui s'entraînent.
ete | L'été, je dors la fenêtre ouverte, au cas où une odeur de gaufre passerait.
automne | Les champignons sont de sortie ! Moi, je les reconnais surtout dans l'assiette.
hiver | L'hiver, je mets deux couvertures. Une sur moi, une sur la soupière.
=gouter | Tu tombes bien, je goûtais mon goûter. Il est très réussi.
=gouter | Je mange doucement pour que ça dure. Voilà, c'est fini.
=sieste | Mmh ? Je ne dormais pas, je digérais avec les yeux fermés.
=banc | Ce banc est très bien. Il ne lui manque qu'une petite table avec quelque chose dessus.
=jardin | J'arrose. Comme ça elles grandissent, et moi aussi, un peu.
=discute | On parlait de recettes. Enfin, moi je parlais de recettes.
+peche | Tu as pêché aujourd'hui ? Avec un peu de citron et de persil, oh là là…
+cuisine | Tu as cuisiné ! Je l'ai senti depuis chez moi. Je n'exagère pas.
+bois | C'est toi qui coupais du bois ? Avec ça on ferait un beau four à pain.
+fleurs | Tes fleurs ont bien bu aujourd'hui. Moi aussi, un chocolat.
+argent | Tu as gagné des Poufs aujourd'hui ? Je connais des biscuits très bien pour les dépenser.
ami | Si un jour il ne reste qu'un biscuit, {nom}, je le coupe en deux. C'est dire.
ami | J'ai mis une deuxième tasse sur l'étagère. C'est la tienne.
@balun | Balun et moi, on a inventé la sieste à deux. On se réveille plus reposés, c'est prouvé.
@rosalie | Rosalie met des fleurs dans ses salades ! J'ai mangé une violette. C'était joli à l'intérieur.
cava | Très bien ! J'ai mangé, je vais manger, tout est en ordre.
cava | Un peu rouillé. J'ai fait dix pas de gymnastique, et puis j'ai trouvé un biscuit.
cava | Ça va doucement, comme j'aime.
cava | Super, puisque tu passes me voir !
secret | Chut… la boîte marquée « clous » dans ma cuisine, c'est du chocolat.
secret | Une fois, j'ai mangé le gâteau d'anniversaire avant l'anniversaire. J'ai refait le même dans la nuit.
secret | Je donne des prénoms à mes pommes de terre. Après, c'est plus difficile.
`,
  balun: `
| Bâââille… oh, bonjour !
| J'ai rêvé d'un gâteau en forme de nuage.
| Il fait bon aujourd'hui, non ?
| Je suis réveillée. Presque. Mes yeux sont en avance sur le reste.
| Mon écharpe est si douce que je m'endors dedans, même debout.
| Je compte les moutons à l'envers pour ne pas m'endormir. Ça marche moins bien que prévu.
| Tu parles doucement. J'aime bien les gens qui parlent doucement.
| J'ai un oreiller pour chaque jour de la semaine. Celui du mardi est le meilleur.
| Je voulais te dire quelque chose… attends… ah non, c'était dans un rêve.
| Marcher lentement, c'est comme se bercer, mais en allant quelque part.
| J'aime les choses rondes. Les oreillers, les galets, la lune.
matin | C'est déjà le matin ? On est sûrs ?
matin | J'ai mis mon écharpe à l'envers. C'est le signe d'une journée tranquille.
midi | À midi je me réveille pour de bon. Enfin, d'habitude.
midi | Je mange une soupe tiède. Si elle est trop chaude, ça me réveille.
aprem | L'après-midi est faite pour s'allonger. Regarde les ombres, elles s'allongent aussi.
aprem | Il y a un arbre, là-bas, dont l'ombre est très moelleuse.
soir | Ah, le soir ! Je vais enfin pouvoir continuer ma sieste.
soir | Bonne nuit, {nom}. C'est un peu tôt, mais je préfère le dire tant que je suis là.
nuit | La nuit, je ne dors pas toujours. Je regarde la lune, elle ne dort pas non plus.
pluie | La pluie, c'est la berceuse la plus longue du monde.
pluie | J'ai laissé la fenêtre entrouverte pour entendre la pluie. Et j'ai un pied mouillé.
neige | De la neige ! C'est comme si l'île avait mis sa couette.
neige | Je fonds un peu de bonheur quand il neige. Pas trop, hein.
beau | Ce soleil… il chauffe juste là, sur le nez. Je crois que je vais m'asseoir.
arc | Oh, un arc-en-ciel. Je croyais que je rêvais encore.
printemps | Au printemps, tout se réveille. Moi, j'attends de voir.
ete | L'été, je cherche l'ombre. J'ai une carte, dans ma tête, avec toutes les ombres de l'île.
automne | Les feuilles tombent en silence. Elles sont bien élevées.
hiver | L'hiver, c'est ma saison. Personne ne me demande pourquoi je suis sous une couverture.
=sieste | Mmmh… encore cinq minutes, {nom}…
=sieste | J'étais dans un très joli rêve. Tu y étais, tu portais une théière.
=banc | Viens t'asseoir. On n'est pas obligés de parler.
=etoiles | J'essaie de voir l'ours dans les étoiles. Il paraît qu'on se ressemble.
=lire | Je lis toujours la même page. Je m'endors juste avant la fin.
=gouter | Je grignote pour rester éveillée. Miam… bâille… miam.
+peche | Pêcher, c'est attendre assis au bord de l'eau ? Pourquoi personne ne m'a rien dit !
+bois | J'ai entendu « toc, toc, toc » dans mon rêve. C'était toi, avec ta hache ?
+pierre | Tu as cassé des cailloux aujourd'hui ? Garde-moi un galet bien rond, pour la main.
+insecte | Tu as couru après des insectes ? Rien que d'y penser, je suis fatiguée.
+fleurs | Tu as arrosé les fleurs. J'ai entendu, ça faisait un tout petit bruit de pluie.
ami | Avec toi je bâille moins, {nom}. C'est un grand compliment.
ami | J'ai brodé un petit nuage sur un mouchoir. Je pensais à toi. Et à un nuage.
@pistache | Pistache marche encore plus lentement que moi. On met une heure à se dire bonjour, c'est délicieux.
@caramel | Caramel a crié « bouh » derrière moi. Je me suis réveillée deux jours plus tard.
cava | Reposée. À peu près. À refaire.
cava | Tout doux, tout va bien.
cava | Je flotte un peu. C'est agréable.
cava | J'ai dormi onze heures, je me sens presque prête à faire une sieste.
secret | Je fais semblant de dormir quand il faut porter des choses lourdes. Pas toujours semblant.
secret | Mon écharpe, c'est ma grand-mère qui l'a tricotée. Quand je suis triste, je compte les mailles.
secret | Une nuit, j'ai vu les lucioles danser autour de la fontaine. Je n'ai réveillé personne. C'était pour moi, et maintenant pour toi.
`,
  caramel: `
| Hé hé, devine ce que j'ai caché sous ce rocher !
| On fait la course jusqu'au pont ? Prêt, feu… j'ai gagné !
| Tu as vu mon joli pull rayé ? Les rayures, ça fait courir plus vite.
| Tu as un truc, là… non, là… Ha ! Ça marche à tous les coups !
| J'ai un plan. Il est très bon. Je ne peux rien te dire, sauf qu'il y a une ficelle et un seau vide.
| Mon sac à dos contient tout ce qu'il faut pour l'aventure : une corde, une loupe, et mon doudou. Oublie le doudou.
| Je m'entraîne à marcher sans bruit. Tu ne m'avais pas entendu, avoue !
| J'ai trouvé un raccourci. Il est plus long, mais beaucoup plus amusant.
| Pile je gagne, face tu perds. On joue ?
| Aujourd'hui je suis très sage. C'est louche, non ?
| Une bonne blague, ça ne fait rire personne de travers. C'est ma règle.
matin | Debout depuis longtemps ! J'ai déjà fait deux bêtises et j'en ai réparé une.
matin | Le matin, il y a des traces partout dans l'herbe. Je les suis toutes.
midi | J'ai échangé mon sandwich contre deux demi-sandwichs. Bonne affaire !
midi | Pause ! Même les grands aventuriers mangent des tartines.
aprem | L'après-midi, c'est l'heure des explorations. Tu viens ou tu as peur ?
aprem | J'ai compté : il y a exactement beaucoup d'arbres sur cette île.
soir | Le soir, les ombres sont immenses. Regarde la mienne, on dirait un géant avec des oreilles !
soir | Je ne suis pas fatigué. Bâille… c'était une ruse.
nuit | Tu n'as rien vu. Je n'étais pas là. Et cette lanterne non plus.
nuit | La nuit, l'île a une autre voix. Écoute, on dirait qu'elle chuchote des blagues.
pluie | Une flaque ! Compte jusqu'à trois et recule.
pluie | Je ne suis pas mouillé, je suis déguisé en poisson.
neige | Attention derrière toi… une boule de neige ! Non ? Dommage, je n'ai pas eu le temps de la faire.
beau | Il fait trop beau pour rester sage.
arc | Vite, au pied de l'arc-en-ciel ! Je suis sûr qu'il y a un trésor, ou au moins une bonne histoire.
printemps | Au printemps les papillons font n'importe quoi. Je les admire beaucoup.
ete | L'été, je cours pieds nus. Enfin, comme d'habitude, mais en été ça compte plus.
automne | Je me suis caché dans un tas de feuilles pendant une heure. Personne ne passait. Belle sieste.
hiver | En hiver, mes traces me trahissent. Alors je marche à reculons.
=filet | Chut ! Il est juste là… raté. Il est fort, celui-là.
=balade | Je patrouille. Tout est normal, c'est très suspect.
=peche | J'ai mis une chaussette au bout de l'hameçon. On ne sait jamais, elle retrouvera peut-être l'autre.
=discute | On ne complotait pas du tout. Pourquoi, on avait l'air de comploter ?
=etoiles | Celle-là, je l'appelle Caramel. Et celle-là aussi. C'est mon coin du ciel.
+fossile | Tu as déterré un os géant ? J'ai essayé d'en enterrer un faux, mais il était en pain.
+peche | Tu as pêché quelque chose de gros ? Grand comme ça ? Plus grand ? Tu exagères aussi bien que moi !
+insecte | Tu as attrapé des insectes aujourd'hui ? Relâche-les près de chez Gaston, pour voir sa tête. Mais non, je plaisante.
+pierre | C'est toi qui tapes sur les rochers ? Moi je leur raconte des blagues. Ils restent de marbre.
+argent | Tu as les poches qui tintent ! Je joue à pile ou face ? Sans tricher. Presque sans tricher.
ami | Je ne fais plus de blagues à tout le monde. Seulement aux gens que j'aime. Tiens, tu as un papillon sur la tête. Non !
ami | {nom}, si je fonde une bande secrète, tu es dedans. On est deux. Le mot de passe, c'est « tartine ».
@gaston | J'ai dit à Gaston que sa casquette était à l'envers. Il l'a tournée quatre fois.
@noisette | Noisette sait tout sur tout, sauf que j'ai mis un caillou peint dans sa collection.
cava | En pleine forme ! Tu veux voir une roulade ? Non ? Tant pis, je la fais dans ma tête.
cava | Ça va, ça vient, ça repart. Surtout ça repart.
cava | Très bien. Pourquoi, on t'a dit quelque chose ?
cava | Tellement bien que j'en ai oublié ma bêtise du jour.
secret | Il paraît qu'il y a des Poufs cachés là où le sol brille. Moi, je n'ai rien dit.
secret | J'ai un peu peur du noir. C'est pour ça que j'y vais : pour qu'il s'habitue à moi.
secret | Sous le rocher, il n'y a rien. Mais tu y as pensé toute la journée, pas vrai ?
`,
  praline: `
| Coucou coucou !
| Tu veux qu'on soit inséparables pour toujours ? J'ai déjà dit oui pour nous deux.
| J'ai trois chansons dans la tête et elles veulent toutes sortir en même temps !
| J'ai sauté par-dessus sept pâquerettes d'affilée. Un record !
| Mon nœud est bien droit ? Il a son petit caractère.
| De loin j'ai reconnu ta façon de marcher, et j'ai fait coucou tout de suite !
| J'adore les lundis ! Et les mardis ! Et le reste !
| Si on marche sur la pointe des pieds, on grandit plus vite. Je crois. J'essaie.
| J'ai inventé une danse. Elle s'appelle « le lapin qui a vu une carotte ».
| Qu'est-ce qu'on fait ? Qu'est-ce qu'on fait ? Dis, dis !
| J'ai rangé mes rubans par couleur, puis par humeur. Aujourd'hui c'est rouge content.
matin | Bonjouuur ! Le soleil et moi, on s'est levés en même temps.
matin | J'ai attrapé trois papillons ce matin ! Je les ai laissés repartir, ils avaient rendez-vous.
midi | J'ai mangé si vite que je peux déjà retourner jouer !
midi | Des carottes râpées ! On dirait des petits rubans.
aprem | On a encore tout l'après-midi, c'est énorme !
aprem | Je cherche quelqu'un pour jouer à chat. Toi, tu as une tête à courir vite.
soir | Le ciel est rose comme ma robe ! Ou alors c'est ma robe qui est couleur du soir.
soir | Oh non, déjà le soir ? Vite, encore une chose amusante !
nuit | Je devrais dormir, mais il y a tellement d'étoiles à qui dire bonne nuit.
pluie | Plic, ploc, plic ! La pluie connaît ma chanson !
pluie | Mes oreilles font parapluie. Enfin, surtout pour les autres.
neige | De la neige ! De la neige ! On fait un lapin de neige ? Avec un vrai nœud !
beau | Il fait beau partout, même dans mes poches !
arc | Un arc-en-ciel ! Fais un vœu, vite ! Moi j'en ai fait douze.
printemps | C'est le printemps, tout le monde a mis des fleurs. Même les arbres !
ete | L'été, je mets les pieds dans l'eau et je compte les vagues. J'arrive toujours à « beaucoup ».
automne | Les feuilles dansent avant de tomber. Je leur ai montré deux pas.
hiver | Quand il fait froid, je saute sur place. Quand il fait chaud aussi, remarque.
=filet | Chuuut, il y en a un bleu ! Regarde, juste là !
=filet | Celui-ci s'est posé sur mon nez. Je n'ai pas bougé pendant au moins deux secondes.
=chante | La la laaa ! Tu tombes pile au refrain !
=chante | Je répète pour un concert. Je ne sais pas encore quand, ni où, ni si quelqu'un viendra. Toi, tu viendras ?
=jardin | Je raconte ma journée aux fleurs. Elles poussent pour mieux entendre.
=discute | On rigolait tellement qu'on a oublié pourquoi !
=balade | Je marche une fois sur deux en sautillant. L'autre fois aussi.
+insecte | Toi aussi tu as chassé les papillons ! On compare ? Le plus joli gagne, et ils sont tous les plus jolis.
+fleurs | Tu as arrosé des fleurs aujourd'hui ! Elles m'ont tout raconté.
+musee | Tu as donné quelque chose au musée ? J'irai lui dire bonjour dans sa vitrine.
+peche | Un poisson ! Il s'appelait comment ? Tu ne lui as pas demandé ?
+bois | Avec tout ce bois, on pourrait construire une cabane ! Avec un étage ! Et un toboggan !
ami | J'ai fait un bracelet avec ton nom, {nom}. J'ai mis trop de perles, il fait aussi ceinture.
ami | Quand je te vois, j'ai les oreilles toutes droites. C'est le signe des vrais amis.
@rosalie | Avec Rosalie, on a échangé nos rubans. On était très élégantes toutes les deux, mais autrement.
@oscar | Oscar m'a dit de ne pas faire peur aux poissons. Alors j'ai chanté tout bas. Très longtemps.
cava | Super bien ! Et toi ? Et ta maison ? Et ton sac, il va bien ?
cava | Je suis de bonne humeur jusqu'au bout des oreilles, et c'est loin !
cava | J'ai couru après un papillon toute la matinée ! Il a gagné, je l'ai félicité.
cava | Comme un ressort !
secret | J'ai une cachette à rubans dans mon oreiller. Du coup il gratte, mais il est très joli dedans.
secret | Mme Brindille fredonne quand elle croit que personne ne l'écoute. C'est moi qui lui ai appris l'air.
secret | Des fois je suis un peu triste, alors je fais coucou à mon reflet. Il répond toujours.
`,
  noisette: `
| Savais-tu que les fossiles ont des millions d'années ? Et ils ne se plaignent jamais.
| Je lis un livre sur les étoiles. J'en suis à la troisième. Il en reste pas mal.
| Le musée a besoin de toi ! Et de tes poches bien remplies.
| J'ai cherché mes lunettes partout. Elles étaient sur mon nez. Fait vérifié.
| Un hamster range la nourriture dans ses joues. Moi, j'y range mes marque-pages.
| Question : si on nettoie une éponge, est-ce qu'on doit laver la saleté ?
| J'écris tout dans un carnet. Page douze : « {nom} dit bonjour gentiment ».
| Il existe des coquillages qui tournent à gauche. J'en cherche un depuis deux ans.
| J'aime les questions. Les réponses aussi, mais elles durent moins longtemps.
| J'ai classé mes livres par taille, puis par couleur, puis par terre. Il me faut une étagère.
| Statistiquement, on se croise souvent. Ça me plaît bien.
matin | Le matin, l'air est plus dense, on entend mieux les oiseaux. C'est de la physique et c'est joli.
matin | Rosée sur l'herbe, ciel clair. J'ai tout noté.
midi | Le soleil est au plus haut : regarde, ton ombre s'est cachée sous toi.
midi | Il paraît qu'on réfléchit mieux après manger. J'attends, j'attends.
aprem | L'après-midi, je lis. Le matin aussi. Le soir également. C'est un emploi du temps cohérent.
aprem | J'ai mesuré la vitesse d'un escargot. Il a refusé de recommencer.
soir | Quand le soleil se couche, sa lumière traverse plus d'air. C'est pour ça qu'elle devient orange.
soir | Ce soir le ciel devrait être intéressant. Il l'est toujours, remarque.
nuit | Tu vois ces trois étoiles alignées ? Je leur dis bonsoir dans l'ordre.
nuit | La lumière de certaines étoiles est partie avant notre naissance. Elle arrive juste pour nous ce soir.
pluie | Une goutte de pluie tombe à peu près à la vitesse d'un vélo. Elles freinent mal.
pluie | La pluie fait remonter l'odeur de la terre. Il y a un mot pour ça, je l'ai entouré dans le dictionnaire.
neige | Chaque flocon a six branches. J'ai vérifié sur quarante-deux, puis mes lunettes ont givré.
beau | Ciel dégagé, vent léger. Conditions idéales pour à peu près tout.
arc | Un arc-en-ciel est en fait un cercle entier. Le sol nous cache la moitié du spectacle.
printemps | Au printemps, les abeilles dansent pour indiquer les fleurs. Une carte dansée, tu te rends compte ?
ete | Les cigales chantent plus vite quand il fait chaud. J'ai essayé de compter, j'ai eu chaud aussi.
automne | Les feuilles ne deviennent pas orange, elles l'étaient déjà. C'est le vert qui s'en va.
hiver | Certaines graines ont besoin du froid pour germer. L'hiver sert à quelque chose, tu vois.
=lire | Attends, je finis ma phrase… voilà. Elle était très bien.
=lire | C'est l'histoire d'un phare qui a peur du noir. Je ne te raconte pas la fin.
=etoiles | Assieds-toi. La Grande Ourse vient de passer au-dessus du toit.
=filet | J'observe, je dessine, je relâche. C'est la méthode.
=banc | Je pose mes yeux. Façon de parler, ne t'inquiète pas.
+fossile | Tu as trouvé un fossile ? Fais voir ! Ne souffle pas dessus ! Enfin, un petit peu.
+musee | Merci pour le musée ! Prof. Mottie a fait une étiquette toute neuve, bien droite.
+insecte | Combien de pattes, ton insecte ? Six ? Parfait. Huit ? Alors c'est une araignée, on reste polis.
+pierre | Les rochers que tu as frappés aujourd'hui sont plus vieux que la mairie. Et plus calmes.
+peche | On peut lire l'âge d'un poisson sur ses écailles, comme sur un tronc. Tu as compté les tiennes ? Pardon, les siennes.
ami | J'ai commencé un livre sur l'île. Tu es au premier chapitre, {nom}.
ami | Je prête rarement mes livres. Tu peux en prendre deux.
@mochi | Mochi m'a demandé un livre de cuisine. Il l'a rendu avec des miettes page par page.
@caramel | Quelqu'un a glissé un caillou peint dans ma collection. J'ai mis une étiquette : « Caramel, époque récente ».
cava | Rythme cardiaque normal, moral excellent.
cava | J'ai appris onze choses aujourd'hui. Donc oui, très bien.
cava | Un peu mal au cou, j'ai lu les étoiles trop longtemps.
cava | Bien, à une vache près. C'est une expression, je l'ai vérifiée aussi.
secret | Quand je ne sais pas, je dis « c'est complexe ». Ça marche neuf fois sur dix.
secret | Des ballons cadeaux passent parfois au-dessus de l'île. J'essaie de calculer leur horaire.
secret | J'ai relu douze fois le même roman d'amour. Pour la science.
`,
  rosalie: `
| Les fleurs sont si jolies au bord de la rivière…
| Je rêve d'une maison toute rose. Même la cheminée. Surtout la cheminée.
| J'écris des poèmes. Celui d'hier rimait avec « pivoine ». Ce n'était pas facile.
| Ma couronne se fane un peu… il faudra en cueillir d'autres. Quel dommage, quelle joie !
| As-tu remarqué comme l'herbe chuchote quand il y a un peu de vent ?
| Une lettre écrite à la main, il n'y a rien de plus beau. Même pour une liste de courses.
| J'ai pleuré devant un coucher de soleil. Et devant un gâteau, mais c'était un oignon.
| Je garde un pétale entre deux pages pour chaque belle journée. Mon livre ne ferme plus.
| J'aime les gens qui s'arrêtent pour regarder. Toi, tu t'arrêtes.
| Mon thé préféré ? À la rose. Avec beaucoup de miel et un peu de silence.
| Une bougie, un bon livre, et la mer pas loin : voilà une vie réussie.
matin | La rosée du matin, on dirait que les fleurs ont mis leurs bijoux.
matin | Bonjour, {nom}. Tu as une lumière très douce sur le visage, ce matin.
midi | Je déjeune dehors. Les bourdons aussi, on partage la nappe.
midi | À midi les fleurs s'ouvrent toutes grandes. Elles n'ont rien à cacher.
aprem | J'ai passé l'après-midi à choisir un ruban. J'ai pris les deux.
aprem | Cette lumière dorée, vers la fin d'après-midi… il faudrait la mettre en pot.
soir | Le soir est la plus belle heure pour se dire des choses gentilles.
soir | Regarde ce ciel ! On dirait qu'il rougit parce qu'on le regarde.
nuit | Les nuits comme celle-ci, j'ai envie d'écrire à la lune.
pluie | La pluie, c'est le ciel qui a beaucoup à dire.
pluie | Je n'ai pas de parapluie. J'attends que quelqu'un me propose le sien, comme dans les romans.
neige | Tout est blanc, comme une feuille où l'on n'a encore rien écrit.
beau | Quelle journée ! On devrait l'encadrer.
arc | Un arc-en-ciel… quelqu'un, quelque part, vient de dire oui.
printemps | Au printemps, je tombe amoureuse de tout. Hier c'était d'une jonquille.
ete | Les soirs d'été, l'air sent le sel et le jasmin. Respire bien fort.
automne | L'automne est un adieu, mais avec des couleurs magnifiques.
hiver | En hiver, on se rapproche du feu, et un peu des gens aussi.
=jardin | Je donne à boire aux timides d'abord. Les roses savent réclamer.
=jardin | Celle-ci n'a pas encore fleuri. Je lui lis des vers tous les jours, elle hésite.
=mer | J'attends une bouteille à la mer. Ou bien j'en lance une, je n'ai pas décidé.
=mer | Écoute… chaque vague finit sa phrase et une autre commence.
=chante | Oh ! Tu m'as entendue ? C'était une chanson triste, mais je la chante contente.
=lire | Il lui écrit, elle ne reçoit pas la lettre… je n'en peux plus. Encore un chapitre.
+fleurs | Tu as arrosé les fleurs. On reconnaît un grand cœur à son arrosoir.
+peche | As-tu regardé la mer, en pêchant ? Pas seulement le bouchon, la mer ?
+bois | Quand tu coupes un arbre, pense à en replanter un. Il portera ton nom, en secret.
+musee | Tu as fait un don au musée… Quel geste élégant.
+insecte | J'espère que les papillons que tu as attrapés avaient bien envie de voyager.
ami | J'ai écrit un poème sur notre amitié, {nom}. Il fait quatre lignes. J'ai mis trois semaines.
ami | Avec toi, même le silence est bien coiffé.
@gaston | Tu crois que Gaston m'aime bien ? Il a soulevé sa casquette deux fois. Deux !
@paquerette | Pâquerette m'a donné une bouture. Je l'ai appelée Pâquerette, et maintenant on s'emmêle.
cava | Mon cœur est léger comme un pétale. Et mes chaussures un peu serrées.
cava | Je suis rêveuse aujourd'hui. Comme hier. Comme demain.
cava | Oh, très bien. J'ai vu une hirondelle, ça m'a fait la journée.
cava | Mieux, depuis que tu me le demandes.
secret | Je m'envoie parfois une lettre à moi-même. J'aime trop le bruit de la boîte.
secret | Il y a quelqu'un sur cette île qui me fait rougir. Déjà que je suis rose, ça ne se voit pas.
secret | J'ai gravé un petit cœur sous un banc. Je ne te dirai pas lequel. Ni avec quelles initiales.
`,
  gaston: `
| Mes hommages, {nom}.
| Une belle journée pour une promenade digne de ce nom.
| Je brosse ma casquette chaque matin. On ne plaisante pas avec le feutre.
| On ne court pas, on presse le pas avec élégance.
| Un nœud papillon ? J'en ai quatorze. C'est peu, j'en conviens.
| Auriez-vous l'heure ? Non, gardez-la, je voulais simplement engager la conversation.
| La politesse ne coûte rien, et elle va avec toutes les tenues.
| J'ai appris à marcher droit. Pour un manchot, croyez-moi, c'est tout un travail.
| Je fais mon courrier le mardi, mes politesses toute la semaine.
| Permettez-moi de vous dire que vous avez fière allure aujourd'hui.
| J'ai écrit à la mairie au sujet des bancs. Pour les féliciter.
matin | Bien le bonjour. Le café est servi, si vous passez par chez moi. Dans de vraies tasses.
matin | Je fais mon tour de l'île avant neuf heures. L'air y est encore tout repassé.
midi | On ne parle pas la bouche pleine. Aussi vous répondrai-je dans un instant. Voilà.
midi | Déjeuner léger : trois sardines, une serviette pliée en cygne.
aprem | L'après-midi réclame un banc, un journal, et personne pour chiffonner le journal.
aprem | Je m'accorde un thé à dix-sept heures. À dix-sept heures une, il est trop tard.
soir | Bonsoir. J'ai ciré mes palmes pour la soirée.
soir | Un coucher de soleil se regarde debout, par respect.
nuit | Je prends l'air avant le coucher. Vous aussi, je vois. Les grands esprits se promènent.
pluie | Un manchot sous la pluie ? Rien de plus habituel. Mais mon feutre, lui, proteste.
pluie | Je vous abriterais volontiers, si j'avais autre chose que ma casquette.
neige | Ah, la neige. Un petit air de chez moi. Permettez que je soupire.
beau | Quel temps ! On jurerait que quelqu'un l'a commandé.
arc | Un arc-en-ciel. Un peu voyant, mais admirablement coupé.
printemps | Au printemps, je me permets une boutonnière. Une pâquerette, rien d'extravagant.
ete | L'été en plumes noires, voilà une épreuve de caractère.
automne | Les feuilles mortes s'accordent à merveille avec ma casquette. L'automne a du goût.
hiver | Enfin une température convenable.
=balade | Je fais les cent pas. J'en suis à quatre-vingt-sept.
=balade | Marchons un peu ensemble, si vous le voulez bien. Je vous laisse le côté de la mer.
=mer | J'ai grandi face à un horizon comme celui-ci. En plus frais.
=lire | Un traité sur l'art de plier les serviettes. Haletant.
=banc | Prenez place, je vous en prie. J'ai épousseté.
=discute | Nous devisions. C'est comme bavarder, mais avec un col.
+musee | Un don au musée ! Voilà ce que j'appelle de la distinction.
+peche | Vous avez pêché ? Je connais très bien ce monde-là. Mes cousins en parlent à table.
+argent | On m'a dit que vos affaires marchaient bien aujourd'hui. Mes compliments.
+pierre | C'était vous, ce vacarme de pioche ? Très bien rythmé, je dois dire.
+cuisine | On me rapporte que vous cuisinez. Si d'aventure il restait une assiette…
ami | Je ne tutoie personne, {nom}. Mais si je devais commencer, ce serait par vous.
ami | Je vous ai gardé une place à ma table. Le carton est écrit à la plume.
@rosalie | Avez-vous vu Rosalie ? Elle est… charmante. Oubliez, je n'ai rien dit. Enfin, un peu.
@caramel | Le jeune Caramel m'a serré la main avec du miel dessus. J'ai salué l'effort.
cava | On ne peut mieux, je vous remercie de votre sollicitude.
cava | Le moral est au beau fixe et le pli du pantalon aussi. Enfin, si j'en portais un.
cava | Fort bien. Et vous-même ? Et la famille ? Et le potager ?
cava | Une légère raideur dans le col. C'est l'amidon.
secret | Je répète mes compliments devant la glace. Celui sur votre allure, tout à l'heure, était au point depuis lundi.
secret | Un jour, j'ai mangé une glace avec les doigts. Que cela reste entre nous.
secret | J'ai fait glisser mon ventre sur la pente enneigée, une nuit. C'était… splendide.
`,
  pistache: `
| Rien ne sert de courir…
| Prends le temps de regarder les nuages.
| J'ai mis la matinée à traverser le pré. J'ai tout vu, tu sais.
| Ma carapace n'est pas lourde. C'est ma maison, et ma maison me porte autant que je la porte.
| Une graine n'est jamais en retard.
| Quand on va lentement, on ne se perd pas. On n'en a pas le temps.
| J'ai connu cette île quand le grand arbre n'était qu'une brindille.
| Écouter, c'est déjà répondre un peu.
| Un pas. Puis un autre. Tu vois, on y est presque.
| Le caillou ne se presse pas, et il est toujours là.
| Si tu as un souci, pose-le à côté de toi. Souvent, il s'endort.
matin | Le jour se lève. Il ne fait pas de bruit, lui non plus.
matin | J'ai salué chaque marche de ma maison en sortant. Il n'y en a qu'une, mais elle est très agréable.
midi | Le soleil fait une pause au milieu du ciel. Faisons comme lui.
midi | Une feuille de salade, bien mâchée, vaut un festin.
aprem | L'après-midi coule comme un ruisseau. N'y mets pas de barrage.
aprem | Un nuage m'a tenu compagnie deux heures. Il est parti sans dire où.
soir | Le soir range les couleurs une par une. Regarde, il garde le orange pour la fin.
soir | Une bonne journée, c'est une journée dont on se souvient d'une seule petite chose.
nuit | La lune aussi porte sa carapace. Elle rentre dedans, tous les mois.
pluie | La pluie joue sur ma carapace. Aujourd'hui, c'est une valse.
pluie | Tout le monde court quand il pleut. L'eau, elle, prend son temps pour tomber.
neige | La neige apprend à tout le monde à marcher lentement.
beau | Le ciel n'a rien à ajouter aujourd'hui.
arc | L'arc-en-ciel n'attend pas. C'est bien le seul pour qui je lève la tête vite.
printemps | Le printemps ne pousse pas les fleurs. Il leur ouvre la porte.
ete | L'été, la mer est tiède dès le matin. J'y trempe un orteil, puis j'y réfléchis.
automne | L'arbre laisse partir ses feuilles sans en faire une histoire.
hiver | L'hiver, c'est la terre qui respire en dedans.
=mer | La mer est calme aujourd'hui. Moi aussi. On s'est mis d'accord.
=mer | J'ai vu passer cette vague hier. Ou sa sœur.
=banc | Assieds-toi. On va écouter le temps passer, il a une jolie démarche.
=jardin | Je n'arrose pas les fleurs. Je leur offre à boire. Ce n'est pas pareil.
=peche | Je pêche sans me demander si ça mord. C'est là que ça mord.
=sieste | Je ne dormais pas. J'étais simplement rentré à la maison.
+peche | Tu as pêché aujourd'hui. L'important n'est pas le poisson, c'est le bouchon.
+bois | Tu as coupé du bois. Remercie l'arbre, il entend tard, mais il entend.
+fossile | Un fossile ? Peut-être un vieil ami à moi. Fais-lui mes amitiés.
+pierre | Tu casses des pierres. Moi, je m'assieds dessus. Il faut de tout.
+fleurs | Les fleurs que tu as arrosées se tiennent plus droites ce soir. Toi aussi.
ami | Il y a des gens qu'on connaît longtemps en peu de jours. Toi, par exemple.
ami | {nom}, si tu vas trop vite un jour, viens marcher avec moi. On ralentira à deux.
@praline | Praline m'a demandé une course. J'ai dit oui. Elle a déjà gagné trois fois, je n'ai pas encore commencé.
@oscar | Oscar parle beaucoup de poissons. Les poissons, eux, ne parlent jamais d'Oscar. C'est leur délicatesse.
cava | Ça va comme ça va, et c'est très bien ainsi.
cava | Mes genoux grincent un peu. Je leur réponds.
cava | Paisible. Comme un étang qui n'attend personne.
cava | Je te dirai ça en arrivant au bout de ma phrase… oui, ça va.
secret | Une fois, j'ai couru. C'était il y a longtemps. C'était pour une fraise.
secret | Au fond de ma carapace, je garde une photo de ma mère et un bonbon à la menthe.
secret | L'eau de la fontaine n'a jamais le même goût le soir. Je crois qu'elle écoute nos conversations.
`,
  oscar: `
| Les plus gros poissons sont à l'embouchure !
| Ma canne porte bonheur, regarde ! Elle a sa petite entaille pour chaque prise.
| Un bon ciré, de bonnes bottes, et on peut affronter n'importe quelle flaque.
| Le secret de la pêche ? Se taire. C'est dur, j'adore parler de pêche.
| Hier j'ai eu une touche énorme. C'était un bout de ponton. Un gros bout, quand même.
| Regarde les ombres dans l'eau : petite ombre, petit poisson. Grande ombre, tu m'appelles.
| Je connais chaque courant de la rivière par son petit nom.
| Une loutre qui n'aime pas l'eau, ça n'existe pas. J'ai un cousin qui préfère le thé, mais bon.
| Ne tire pas dès que le bouchon frémit. Attends qu'il plonge pour de bon !
| J'ai réparé mon filet avec du fil à broder. Il est plus joli qu'avant, je suis bien embêté.
| Un poisson raté, c'est un poisson qui grandira. Voilà ce que je me dis. Très souvent.
matin | Levé avant les mouettes ! C'est là que ça mord le mieux.
matin | Brume sur l'eau ce matin. Les poissons croient qu'on ne les voit pas.
midi | Je casse la croûte. Sardines à l'huile. Celles-là, je ne les ai pas pêchées, chut.
midi | À midi, le poisson fait la sieste au fond. Fais pareil.
aprem | L'après-midi, je refais mes nœuds. Demi-clé, tour mort, et hop, je me suis attaché à la chaise.
aprem | Le vent tourne. Ça va mordre côté mer.
soir | Le coucher de soleil, c'est le deuxième service. Ça remonte à la surface !
soir | Je range les bottes à gauche, la canne à droite, et moi au milieu, dans le lit.
nuit | La nuit, il y a des poissons qu'on ne voit jamais le jour. Des timides.
pluie | Il pleut ! Formidable ! Les poissons adorent ça et moi aussi.
pluie | Tu entends ? C'est le bruit d'une très bonne pêche.
neige | Neige ou pas, le ciré ne quitte pas le crochet longtemps.
beau | Trop beau temps, mer trop claire. Ils te voient arriver, avec ton ombre toute bavarde.
arc | Arc-en-ciel le soir, pêche en espoir. Bon, je viens de l'inventer.
printemps | Au printemps ça remonte la rivière. On dirait les gens les jours de marché.
ete | En été, la mer est pleine de surprises. Hier, une méduse m'a dit bonjour. Aïe.
automne | L'automne, c'est la saison des saumons. Je mets ma belle casquette pour eux.
hiver | L'hiver il faut des mitaines. Et de la patience. Et une deuxième paire de mitaines.
=peche | Chuuut… ça vient… ça vient… ah, tu l'as fait rire, il est reparti.
=peche | Mets-toi là, et regarde le bouchon. C'est mieux que le théâtre.
=peche | Celui d'avant faisait au moins ça. Non, un peu plus. Allez, ça.
=mer | Je surveille la marée. Elle est à l'heure, comme toujours.
=balade | Je repère les bons coins pour demain. Tu n'as rien vu, hein.
=gouter | Un fruit et l'air du large, y a pas mieux.
+peche | Alors, cette pêche ? Raconte tout ! La touche, le combat, la photo !
+peche | J'ai vu tes ronds dans l'eau, {nom}. Beau lancer !
+bois | Avec ce bois-là, tu pourrais faire un joli petit ponton. Je dis ça, je ne dis rien. Un ponton !
+insecte | Tes insectes, là… certains font d'excellents appâts. Oh, pardon ! Je n'ai rien dit.
+musee | Tu as donné un poisson au musée ? J'irai lui tenir la nageoire.
ami | Je ne montre mon meilleur coin à personne. Viens, {nom}, je te montre.
ami | Si je pêche une étoile de mer, elle est pour toi.
@gaston | Gaston m'a demandé une sardine « bien présentée ». J'ai mis un brin d'aneth. Il a versé une larme.
@paquerette | Pâquerette et moi, on aime tous les deux l'eau. Mais elle, elle la met dans des pots !
cava | Ça mord, donc ça va !
cava | Les bottes au sec et le cœur aussi !
cava | J'ai le dos un peu coincé, j'ai voulu remonter un poisson qui était un rocher.
cava | Comme une loutre dans l'eau. Forcément.
secret | Le plus gros poisson de ma vie, je l'ai relâché. Il avait l'air pressé de rentrer.
secret | Je parle aux poissons avant de lancer. Je leur demande si c'est un bon moment.
secret | Dans les bulles, au large, il y a parfois des choses brillantes. Avec une tenue de plongée, moi j'irais voir.
`,
  paquerette: `
| Arrose tes fleurs, elles te le rendront !
| Croâ ! Oh pardon.
| J'ai planté des tulipes près de l'étang. Enfin, je crois. J'ai perdu l'étiquette.
| J'ai de la terre jusque derrière les oreilles. Et je n'ai pas d'oreilles, c'est te dire.
| Un jardin, c'est des amis qui ne bougent pas. Très pratique pour les retrouver.
| Les vers de terre sont mes collègues. Ils font l'équipe de nuit.
| Je mets de l'engrais sur tout ce qui pousse. J'ai essayé sur mes bottes, rien.
| Deux graines par trou : une pour toi, une pour la surprise.
| Les mauvaises herbes ne sont pas mauvaises, elles sont mal rangées.
| J'ai fait un épouvantail si gentil que les oiseaux lui font la conversation.
| Sauter dans une flaque, ça détend tout le bas du dos.
matin | Le matin, il faut arroser avant que le soleil tape. Au travail, les arrosoirs !
matin | J'ai déjà les mains vertes. D'accord, je triche un peu.
midi | Pas d'arrosage à midi, ça brûle les feuilles ! On mange, plutôt.
midi | Salade du jardin ! Je connaissais bien cette laitue. Elle aurait voulu ça.
aprem | L'après-midi, je désherbe en chantant. Les herbes partent d'elles-mêmes.
aprem | Tes tomates rougissent quand tu les regardes, c'est bon signe.
soir | Le soir, je fais le tour des plates-bandes pour dire bonne nuit. Ça prend un moment.
soir | Tu entends mes cousines, près de l'étang ? Elles chantent faux, mais avec le cœur. Croâ.
nuit | La nuit, les courges poussent en cachette. J'ai mis l'oreille dessus, ça travaille là-dedans.
pluie | Il pleut, il pleut ! Pas besoin d'arroser, et moi je suis toute hydratée !
pluie | Sous la pluie j'ai dix ans. Croâ, croâ, croâ !
neige | La neige fait un manteau aux semis. Il ne faut pas les réveiller.
beau | Avec ce soleil, les tournesols ne savent plus où donner de la tête.
arc | Un arc-en-ciel ! Rouge, orange, jaune… il a fait un massif bien ordonné, lui.
printemps | Le printemps ! Je n'ai pas dormi, j'ai trop de graines à planter !
ete | L'été, il faut arroser deux fois. Et se tremper une fois soi-même.
automne | On rentre les courges, on ramasse les graines. L'automne, c'est ma rentrée.
hiver | L'hiver, je dessine mon jardin de l'an prochain. Il fait déjà trois fois la taille de l'île.
=jardin | Attention où tu mets les pieds, celle-ci vient de sortir !
=jardin | Je lui donne juste un petit verre. Trop d'eau, ça la rend molle.
=jardin | Celle-là était toute raplapla ce matin. Regarde-la maintenant, une vraie princesse !
=filet | Je n'attrape que les pucerons. Je leur explique, puis je les dépose plus loin.
=mer | L'eau salée, pour les plantes, c'est non. Pour mes pieds, c'est oui.
=discute | On échangeait des boutures. C'est comme des timbres, mais ça pousse.
+fleurs | C'est toi qui as arrosé aujourd'hui ? Ah, on forme une belle équipe !
+fleurs | Les fleurs brillaient de partout, tout à l'heure. J'ai reconnu ton coup d'arrosoir.
+bois | Tu as coupé un arbre ? Garde le noyau du fruit, on en replante un tout de suite.
+insecte | N'attrape pas trop d'abeilles, hein ? Elles ont du travail chez moi.
+cuisine | Tu as cuisiné des légumes ? Des légumes d'ici ? Oh, je suis fière d'eux.
ami | J'ai croisé deux fleurs pour en faire une nouvelle, {nom}. Je lui ai donné ton prénom.
ami | Je t'ai mis des graines de côté. Les bonnes, celles que je ne montre pas.
@mochi | Mochi vient m'aider au potager. Il aide surtout les fraises à disparaître.
@noisette | Noisette connaît le nom latin de mes fleurs. Moi, je les appelle toutes « ma belle ».
cava | Bien plantée sur mes deux pattes !
cava | Je pousse, je pousse !
cava | Courbatue comme un vieux saule, mais contente comme un jeune.
cava | Un peu sèche. Tu n'aurais pas un arrosoir ?
secret | Je parle aux orties aussi. Si on est poli, elles piquent moins. Un peu moins.
secret | J'ai planté une graine sans savoir ce que c'est. Je n'ai rien dit à personne. J'attends.
secret | Je n'aime pas les roses. Enfin si. Mais elles se croient tellement.
`,
};

export interface Parole { n: number; si: string[]; texte: string }
const lu = new Map<string, Parole[]>();
export function parolesDe(id: string): Parole[] {
  let L = lu.get(id);
  if (!L) {
    L = (PAROLES[id] ?? '').split('\n').filter((l) => l.includes('|')).map((l, n) => { const k = l.indexOf('|'); return { n, si: l.slice(0, k).split(',').map((s) => s.trim()).filter(Boolean), texte: l.slice(k + 1).trim() }; });
    lu.set(id, L);
  }
  return L;
}
