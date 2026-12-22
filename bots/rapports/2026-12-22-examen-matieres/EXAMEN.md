# Examen « comme un vrai joueur »

Jeu : `Petite Ile a Deux - TEST.html` (+ partie neuve `Petite Ile a Deux - jeu.html`), affiché en 960×540, clavier et souris réels.
Date : 2026-12-22 13:25 UTC. 34 constats.

Raccourcis honnêtes : pour gagner du temps, le bot se place directement à côté de chaque habitant, dans chaque pièce et sous chaque arbre (téléportation), et pose la caméra à la main pour les photos de près. Tout le reste (parler, choisir, avancer, Échap, T, I, marcher, tourner la caméra) passe par le vrai clavier et la vraie souris.

- 🟠 **Jeu figé 3 fois pendant « matieres » (jusqu'à 4468 ms, 4 fois plus qu'une image normale ou plus)**
  - durées : 4468 ; 2680 ; 2941
- 🟡 **Outil « mains nues » sur herbe : geste ou effet mais aucun son**
- 🟡 **Outil « mains nues » sur sable : geste ou effet mais aucun son**
- 🟡 **Outil « mains nues » sur eau (mer) : geste ou effet mais aucun son**
- 🟡 **Outil « mains nues » sur chemin posé : geste ou effet mais aucun son**
- 🟡 **Outil « mains nues » sur caillou : geste ou effet mais aucun son**
- 🟡 **Outil « mains nues » sur mur de bâtiment : geste ou effet mais aucun son**
- 🟡 **Outil « axe_pierre » sur herbe : geste ou effet mais aucun son**
- 🟡 **Outil « axe_pierre » sur sable : geste ou effet mais aucun son**
- 🟡 **Outil « axe_pierre » sur chemin posé : geste ou effet mais aucun son**
- 🟡 **Outil « axe_pierre » sur fleur : geste ou effet mais aucun son**
- 🟡 **Outil « axe » sur herbe : geste ou effet mais aucun son**
- 🟡 **Outil « axe » sur sable : geste ou effet mais aucun son**
- 🟡 **Outil « axe » sur chemin posé : geste ou effet mais aucun son**
- 🟡 **Outil « axe » sur fleur : geste ou effet mais aucun son**
- 🟡 **Outil « mains nues » : sable réagit exactement comme herbe (même son, même geste, même effet)**
- 🟡 **Outil « mains nues » : chemin posé réagit exactement comme herbe (même son, même geste, même effet)**
- 🟡 **Outil « mains nues » : caillou réagit exactement comme mur de bâtiment (même son, même geste, même effet)**
- 🟡 **Outil « shovel » : sable réagit exactement comme herbe (même son, même geste, même effet)**
- 🟡 **Outil « shovel » : chemin posé réagit exactement comme herbe (même son, même geste, même effet)**
- 🟡 **Outil « rod » : sable réagit exactement comme herbe (même son, même geste, même effet)**
- 🟡 **Outil « rod » : chemin posé réagit exactement comme herbe (même son, même geste, même effet)**
- 🟡 **Outil « rod » : caillou réagit exactement comme arbre (même son, même geste, même effet)**
- 🟡 **Outil « rod » : caillou réagit exactement comme mur de bâtiment (même son, même geste, même effet)**
- 🟡 **Outil « net » : chemin posé réagit exactement comme herbe (même son, même geste, même effet)**
- 🟡 **Outil « axe_pierre » : sable réagit exactement comme herbe (même son, même geste, même effet)**
- 🟡 **Outil « axe_pierre » : chemin posé réagit exactement comme herbe (même son, même geste, même effet)**
- 🟡 **Outil « axe » : sable réagit exactement comme herbe (même son, même geste, même effet)**
- 🟡 **Outil « axe » : chemin posé réagit exactement comme herbe (même son, même geste, même effet)**
- 🟡 **Outil « can » : caillou réagit exactement comme arbre (même son, même geste, même effet)**
- 🟡 **Outil « can » : caillou réagit exactement comme mur de bâtiment (même son, même geste, même effet)**
- 🟡 **Outil « slingshot » : sable réagit exactement comme herbe (même son, même geste, même effet)**
- 🟡 **Outil « slingshot » : chemin posé réagit exactement comme herbe (même son, même geste, même effet)**
- 🟡 **Outil « slingshot » : caillou réagit exactement comme arbre (même son, même geste, même effet)**

## Mesures

```
{
 "matières trouvées": [
  "herbe",
  "sable",
  "eau (mer)",
  "chemin posé",
  "arbre",
  "caillou",
  "fleur",
  "mur de bâtiment"
 ],
 "matières (son / geste / message)": {
  "none → herbe": "sons — (0 sons joués) · geste jump · effets 0 · tombés 0 · ",
  "none → sable": "sons — (0 sons joués) · geste jump · effets 0 · tombés 0 · ",
  "none → eau (mer)": "sons — (0 sons joués) · geste jump · effets 0 · tombés 0 · ",
  "none → chemin posé": "sons — (0 sons joués) · geste jump · effets 0 · tombés 0 · ",
  "none → arbre": "sons rustle (0 sons joués) · geste shake · effets 0 · tombés 0 · ",
  "none → caillou": "sons — (0 sons joués) · geste jump · effets 0 · tombés 0 · ",
  "none → fleur": "sons pop (1 sons joués) · geste pickup · effets 0 · tombés 0 · ",
  "none → mur de bâtiment": "sons — (0 sons joués) · geste jump · effets 0 · tombés 0 · ",
  "shovel → herbe": "sons dig (0 sons joués) · geste dig · effets 29 · tombés 0 · ",
  "shovel → sable": "sons dig (0 sons joués) · geste dig · effets 27 · tombés 0 · ",
  "shovel → eau (mer)": "sons — (2 sons joués) · geste dig,no · effets 0 · tombés 0 · On ne creuse pas dans l'eau !",
  "shovel → chemin posé": "sons dig (0 sons joués) · geste dig · effets 23 · tombés 0 · ",
  "shovel → arbre": "sons — (3 sons joués) · geste dig,jab · effets 1 · tombés 0 · La pelle ne sert à rien sur un arbre : secoue-le les mains vides, ou prends la hache.",
  "shovel → caillou": "sons clink (5 sons joués) · geste dig,recoil · effets 0 · tombés 1 · ",
  "shovel → fleur": "sons dig (0 sons joués) · geste dig · effets 23 · tombés 0 · ",
  "shovel → mur de bâtiment": "sons dig (2 sons joués) · geste dig,jab · effets 0 · tombés 0 · Impossible de creuser ici.",
  "rod → herbe": "sons cast,nope (8 sons joués) · geste cast,no · effets 0 · tombés 0 · Mets-toi face à l'eau pour lancer.",
  "rod → sable": "sons cast,nope (8 sons joués) · geste cast,no · effets 0 · tombés 0 · Mets-toi face à l'eau pour lancer.",
  "rod → eau (mer)": "sons cast,nope (8 sons joués) · geste cast,no · effets 0 · tombés 0 · Mets-toi face à l'eau pour lancer.",
  "rod → chemin posé": "sons cast,nope (8 sons joués) · geste cast,no · effets 0 · tombés 0 · Mets-toi face à l'eau pour lancer.",
  "rod → arbre": "sons cast,nope (8 sons joués) · geste cast,no · effets 0 · tombés 0 · Mets-toi face à l'eau pour lancer.",
  "rod → caillou": "sons cast,nope (8 sons joués) · geste cast,no · effets 0 · tombés 0 · Mets-toi face à l'eau pour lancer.",
  "rod → fleur": "sons cast,nope (8 sons joués) · geste cast,no · effets 3 · tombés 0 · Mets-toi face à l'eau pour lancer.",
  "rod → mur de bâtiment": "sons cast,nope (8 sons joués) · geste cast,no · effets 0 · tombés 0 · Mets-toi face à l'eau pour lancer.",
  "net → herbe": "sons net (0 sons joués) · geste swing · effets 3 · tombés 0 · ",
  "net → sable": "sons net (0 sons joués) · geste swing · effets 0 · tombés 0 · ",
  "net → eau (mer)": "sons net (0 sons joués) · geste swing · effets 0 · tombés 0 · ",
  "net → chemin posé": "sons net (0 sons joués) · geste swing · effets 3 · tombés 0 · ",
  "net → arbre": "sons net (0 sons joués) · geste swing · effets 1 · tombés 0 · ",
  "net → caillou": "sons net (0 sons joués) · geste swing · effets 0 · tombés 0 · ",
  "net → fleur": "sons net (0 sons joués) · geste swing · effets 1 · tombés 0 · ",
  "net → mur de bâtiment": "sons net (0 sons joués) · geste swing · effets 10 · tombés 0 · ",
  "axe_pierre → herbe": "sons — (0 sons joués) · geste chop · effets 0 · tombés 0 · ",
  "axe_pierre → sable": "sons — (0 sons joués) · geste chop · effets 0 · tombés 0 · ",
  "axe_pierre → eau (mer)": "sons — (2 sons joués) · geste chop,no · effets 0 · tombés 0 · ",
  "axe_pierre → chemin posé": "sons — (0 sons joués) · geste chop · effets 0 · tombés 0 · ",
  "axe_pierre → arbre": "sons — (2 sons joués) · geste chop · effets 4 · tombés 1 · ",
  "axe_pierre → caillou": "sons clink (5 sons joués) · geste chop,recoil · effets 9 · tombés 1 · ",
  "axe_pierre → fleur": "sons — (0 sons joués) · geste chop · effets 0 · tombés 0 · ",
  "axe_pierre → mur de bâtiment": "sons — (2 sons joués) · geste chop · effets 0 · tombés 0 · ",
  "axe → herbe": "sons — (0 sons joués) · geste chop · effets 0 · tombés 0 · ",
  "axe → sable": "sons — (0 sons joués) · geste chop · effets 0 · tombés 0 · ",
  "axe → eau (mer)": "sons — (2 sons joués) · geste chop,no · effets 0 · tombés 0 · ",
  "axe → chemin posé": "sons — (0 sons joués) · geste chop · effets 0 · tombés 0 · ",
  "axe → arbre": "sons — (2 sons joués) · geste chop · effets 8 · tombés 1 · ",
  "axe → caillou": "sons clink (5 sons joués) · geste chop,recoil · effets 29 · tombés 1 · Oh ! Quelque chose est sorti de sous le rocher…",
  "axe → fleur": "sons — (0 sons joués) · geste chop · effets 0 · tombés 0 · ",
  "axe → mur de bâtiment": "sons — (2 sons joués) · geste chop · effets 0 · tombés 0 · ",
  "can → herbe": "sons water (8 sons joués) · geste water · effets 0 · tombés 0 · ",
  "can → sable": "sons water (8 sons joués) · geste water · effets 1 · tombés 0 · ",
  "can → eau (mer)": "sons water (8 sons joués) · geste water · effets 1 · tombés 0 · ",
  "can → chemin posé": "sons water (8 sons joués) · geste water · effets 7 · tombés 0 · ",
  "can → arbre": "sons water (8 sons joués) · geste water · effets 0 · tombés 0 · ",
  "can → caillou": "sons water (8 sons joués) · geste water · effets 0 · tombés 0 · ",
  "can → fleur": "sons water (8 sons joués) · geste water · effets 5 · tombés 0 · ",
  "can → mur de bâtiment": "sons water (8 sons joués) · geste water · effets 0 · tombés 0 · ",
  "slingshot → herbe": "sons whoosh (2 sons joués) · geste shoot · effets 13 · tombés 0 · ",
  "slingshot → sable": "sons whoosh (2 sons joués) · geste shoot · effets 3 · tombés 0 · ",
  "slingshot → eau (mer)": "sons whoosh (2 sons joués) · geste shoot · effets 2 · tombés 0 · ",
  "slingshot → chemin posé": "sons whoosh (2 sons joués) · geste shoot · effets 2 · tombés 0 · ",
  "slingshot → arbre": "sons whoosh (2 sons joués) · geste shoot · effets 5 · tombés 0 · ",
  "slingshot → caillou": "sons whoosh (2 sons joués) · geste shoot · effets 1 · tombés 0 · ",
  "slingshot → fleur": "sons whoosh (2 sons joués) · geste shoot · effets 4 · tombés 0 · ",
  "slingshot → mur de bâtiment": "sons whoosh (2 sons joués) · geste shoot · effets 0 · tombés 0 · "
 }
}
```

Toutes les tailles d'objets : `tailles-objets.json`. Photos : dossier `photos/`.
