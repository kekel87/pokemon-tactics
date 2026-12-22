# Plan 269 : 35 capacités à mécanique nouvelle (générations 2 à 4) et météos à l'entrée

**Statut** : dev fini, à valider par Michaël

**Ouvert le** : 2026-12-22, accord de Michaël en session (« vas-y », il revoit ensuite). Cartes TACHE-1 et TACHE-18.
**Bloque la release ?** : non. Règles de combat changées : `NETWORK_VERSION` à monter à l'intégration.
**Où** : worktree `capacites-c2`, depuis `main` e9a84a74. Les branches 5G à 9G seront à rebaser dessus.
**Hors périmètre** : lot E (formes à part), C2 des générations 5 à 9, Puissance Cachée (écartée, absente de
Champions, `decision-1265`).

## Ce que tu verras à l'écran

- Bekipan (Crachin) contre Chartor (Sécheresse) : le soleil gagne toujours, quel que soit le camp. Le journal
  annonce le duel des météos.
- Dans les capacités de Kanto à Sinnoh, 35 nouvelles : Tourmente, Représailles, Voile Aurore, Pico-Défense,
  Saisie, Reflet Magik, Cadeau…
- Voile Aurore sous la neige : une aura autour du lanceur, dégâts divisés par deux pour les alliés proches.
- Une cible sous Tourmente ne peut pas rejouer la capacité qu'elle vient d'utiliser : elle est absente de ses choix.
- Pico-Défense : bloque de face et de côté comme Abri, et blesse qui frappe au contact.

## Règle de choix

Effet officiel gardé tel quel quand la grille le permet. Sinon, le précédent du jeu le plus proche. « Ce tour »
devient « jusqu'au prochain tour du lanceur ». Un effet « tant que la cible reste au combat » dure jusqu'au K.O.

## Lot 1 : briques existantes

| Capacité | Portée | Effet retenu |
|---|---|---|
| Fil Toxique (toxic-thread) | 1 à 3 cases | Empoisonne et Vitesse -1 |
| Hyperceuse (hyper-drill) | 1 case | Puissance 120, traverse les protections sans les briser |
| Multitoxik (barb-barrage) | 1 à 3 cases | Puissance 60, 50 % de poison, doublée sur une cible empoisonnée |
| Extravaillance (take-heart) | soi | Soigne son statut, Atq. Spé +1, Déf. Spé +1 |
| Brume Capiteuse (aromatic-mist) | allié à 1 case | Déf. Spé +1 |
| Prière Lunaire (lunar-blessing) | soi et alliés, rayon 2 | Rend 25 % des PV et soigne le statut (comme Rosée de Vie et Aromathérapie) |
| Rayon Simple (simple-beam) | ennemi à 1 case | Talent remplacé par Simple (comme Soucigraine) |
| Trou Noir (dark-void) | zone rayon 2 | Sommeil, précision 50 ; réservé à Darkrai, comme l'officiel |
| Neigeux de Mots (chilly-reception) | téléportation 1 à 4 cases | Pose la neige 5 tours, puis se replie (changement de Pokémon = repli, comme Demi-Tour) |
| Représailles (payback) | 1 case | Puissance 50, doublée si la cible a agi depuis ta dernière action |
| Réveil Forcé (wake-up-slap) | 1 case | Puissance 70, doublée sur une cible endormie, qui se réveille |
| Séduction (captivate) | cône 1 à 2 | Atq. Spé -2 aux ennemis du sexe opposé ; Benêt immunise |
| Synchropeine (synchronoise) | zone rayon 2 | Puissance 120, ne touche que qui partage un type avec le lanceur |
| Fertilisation (rototiller) | zone rayon 3 | Atq. et Atq. Spé +1 aux types Plante au sol, tous camps |
| Garde Florale (flower-shield) | zone rayon 3 | Défense +1 aux types Plante, tous camps |
| Danse Lune (lunar-dance) | case à 3 | Même effet que Vœu Soin : le lanceur tombe, l'allié est relevé ou soigné |

## Lot 2 : états nouveaux

| Capacité | Portée | Effet retenu |
|---|---|---|
| Allègement (autotomize) | soi | Vitesse +2, poids -100 kg (cumulable, minimum 0,1 kg) |
| Astuce Force (power-trick) | soi | Échange Attaque et Défense brutes ; relancer annule |
| Frénésie (rage) | 1 case | Puissance 20 ; Attaque +1 à chaque coup reçu jusqu'à sa prochaine action |
| Garde-à-Joues (stuff-cheeks) | soi | Mange sa Baie, Défense +2 ; non sélectionnable sans Baie |
| Échange Psy (psycho-shift) | ennemi à 1 case | Donne son statut majeur à la cible et en guérit ; échoue si elle en a déjà un |
| Ten-Danse (entrainment) | ennemi à 1 case | La cible prend le talent du lanceur ; échoue si c'est déjà le même, si l'un des deux est verrouillé ou est Absentéisme |
| Camouflage (camouflage) | soi | Prend le type du sol sous ses pieds (table de Force Nature), Normal sinon |
| Cadeau (present) | 1 à 3 cases | 40 % puissance 40, 30 % 80, 10 % 120, 20 % rend 25 % des PV à la cible |
| Tourmente (torment) | 1 à 3 cases | La cible ne peut pas choisir deux fois de suite la même capacité, jusqu'au K.O. ; un tour sans capacité la libère pour le suivant |
| Clairvoyance (foresight) | 1 à 3 cases | Normal et Combat touchent un Spectre, son Esquive positive est ignorée, jusqu'au K.O. |
| Lévikinésie (telekinesis) | 1 à 3 cases | 3 tours : la cible flotte (immunité Sol) mais tout la touche, sauf les K.O. en un coup |
| À la Queue (quash) | 1 à 3 cases | Chaque autre Pokémon vivant joue une fois avant la cible ; échoue si elle n'a pas rejoué depuis la dernière |
| Voile Aurore (aurora-veil) | aura rayon 3 | Sous la neige seulement : dégâts physiques et spéciaux divisés par deux, 5 tours (8 avec Lumargile), sans cumul avec Protection et Mur Lumière ; brisé par Casse-Brique |
| Tourniquet (water-sport) | zone rayon 3 fixe, 5 tours | Capacités Feu à un tiers de leur puissance si le lanceur ou la cible est dans la zone |
| Queulonage (shed-tail) | allié à 3 cases | Paie la moitié de ses PV et pose sur l'allié un Clone valant 25 % des PV du lanceur |

## Lot 3 : réactions

| Capacité | Portée | Effet retenu |
|---|---|---|
| Pico-Défense (spiky-shield) | soi | Abri directionnel ; un attaquant au contact bloqué perd 1/8 de ses PV max |
| Reflet Magik (magic-coat) | soi | Jusqu'à son prochain tour, renvoie les capacités de statut renvoyables (brique de Miroir Magik) |
| Saisie (snatch) | soi | Jusqu'à son prochain tour, vole la prochaine capacité de soutien « volable » d'un ennemi à 3 cases ou moins |
| Assistance (assist) | soi | Lance une capacité au hasard parmi celles des alliés, K.O. compris, sauf les exclues officielles |

## Doutes à te montrer à la recette (rien ne bloque)

1. Saisie limitée à 3 cases, alors que l'officiel vole n'importe où.
2. Queulonage donne le Clone à un allié, faute de changement de Pokémon.
3. Danse Lune fait la même chose que Vœu Soin.
4. Camouflage lit le terrain de la carte, pas seulement les champs.
5. Ten-Danse échoue avec Absentéisme : on ne peut pas passer ce talent à un ennemi.
6. Saisie ne vole que les ennemis, jamais un allié.
7. À la Queue ne marche pas deux fois de suite sur une cible qui n'a pas rejoué.
8. Deux poseurs de météo à égalité de Vitesse (Kyogre et Groudon) : le dernier de la liste des équipes l'emporte,
   donc toujours le même camp. L'officiel tire au sort.

## Critères de fin

- Un test d'intégration par capacité, plus `weather-battle-start.integration.test.ts` pour les météos.
- Aucun texte brut dans le journal : chaque événement nouveau a son message français, anglais et espagnol.
- `pnpm generation:inventory` relancé pour 2, 3 et 4 : seule Puissance Cachée reste non codée hors périmètre.
- `typecheck` vert, tests du core verts. Recette : scénarios bac à sable listés dans « Fait ».

## Fait

- Météos : `summon-weather.ts` partagé entre les capacités et l'entrée en combat ; le plus lent a le dernier mot.
- Les 35 capacités, un fichier de test par capacité dans `packages/core/src/battle/moves/`, sur le banc commun
  `packages/core/src/testing/play-move.ts`.
- Textes français, anglais et espagnol : journal, badges d'état, aura, zone, bulles d'aide.

Écart au plan : Vol Magnétik (magnet-rise) ne protégeait pas des capacités Sol, seulement du terrain. Corrigé avec
Lévikinésie, qui partage la même règle (`isLevitatedByMove`).

Non réglé : l'IA ne note pas encore les effets nouveaux.

Scénarios de recette (bac à sable) :

1. Bekipan (Crachin) contre Chartor (Sécheresse) : le soleil reste.
2. Voile Aurore sous la neige, puis sans neige : aura et dégâts divisés par deux, puis capacité grisée.
3. Tourmente sur un ennemi piloté : sa dernière capacité est bloquée au tour suivant, puis revient.
4. Pico-Défense, frappée au contact puis à distance : seul le contact blesse l'attaquant.
5. Saisie face à Danse Lames, puis Reflet Magik face à Rugissement.
6. Lévikinésie sur une cible, puis une capacité Sol et Fatal-Foudre.
7. À la Queue à trois Pokémon : la cible passe derrière tout le monde dans la frise.
8. Queulonage sur un allié : la poupée du Clone apparaît sur l'allié, le lanceur perd la moitié de ses PV.

Les huit ont été joués dans le moteur le 2026-12-22 (journal français lu, sans navigateur) : résultats conformes.
Météores passe Pico-Défense comme il passe Abri (explosion sur la case) : règle déjà en place.

Configurations (à passer dans `?config=`) :

```
1-meteo {"seed":3,"mapUrl":"assets/maps/dev/sandbox-flat.tmj","teams":[{"control":"player","members":[{"pokemon":"pelipper","moves":["surf"],"position":{"x":1,"y":4},"direction":"east","ability":"drizzle"}]},{"control":"player","members":[{"pokemon":"torkoal","moves":["body-slam"],"position":{"x":4,"y":4},"direction":"west","ability":"drought"}]}]}
2-voile-aurore {"seed":3,"mapUrl":"assets/maps/dev/sandbox-flat.tmj","teams":[{"control":"player","members":[{"pokemon":"froslass","moves":["aurora-veil","ice-beam"],"position":{"x":1,"y":4},"direction":"east","ability":"cursed-body"},{"pokemon":"abomasnow","moves":["ice-beam"],"position":{"x":1,"y":1},"direction":"east"}]},{"control":"player","members":[{"pokemon":"snorlax","moves":["thunderbolt","body-slam"],"position":{"x":2,"y":4},"direction":"west"}]}],"weather":"snow","weatherTurns":5}
2b-voile-aurore-sans-neige {"seed":3,"mapUrl":"assets/maps/dev/sandbox-flat.tmj","teams":[{"control":"player","members":[{"pokemon":"froslass","moves":["aurora-veil","ice-beam"],"position":{"x":1,"y":4},"direction":"east","ability":"cursed-body"}]},{"control":"player","members":[{"pokemon":"snorlax","moves":["body-slam"],"position":{"x":2,"y":4},"direction":"west"}]}]}
3-tourmente {"seed":3,"mapUrl":"assets/maps/dev/sandbox-flat.tmj","teams":[{"control":"player","members":[{"pokemon":"houndoom","moves":["torment","bite"],"position":{"x":1,"y":4},"direction":"east"}]},{"control":"player","members":[{"pokemon":"snorlax","moves":["tackle","thunderbolt"],"position":{"x":2,"y":4},"direction":"west"}]}]}
4-pico-defense {"seed":3,"mapUrl":"assets/maps/dev/sandbox-flat.tmj","teams":[{"control":"player","members":[{"pokemon":"cacturne","moves":["spiky-shield"],"position":{"x":1,"y":4},"direction":"east"}]},{"control":"player","members":[{"pokemon":"snorlax","moves":["tackle","thunderbolt"],"position":{"x":2,"y":4},"direction":"west"}]}]}
5-saisie-reflet-magik {"seed":3,"mapUrl":"assets/maps/dev/sandbox-flat.tmj","teams":[{"control":"player","members":[{"pokemon":"kecleon","moves":["snatch","magic-coat"],"position":{"x":1,"y":4},"direction":"east"}]},{"control":"player","members":[{"pokemon":"venusaur","moves":["swords-dance","growl"],"position":{"x":2,"y":4},"direction":"west"}]}]}
6-levikinesie {"seed":3,"mapUrl":"assets/maps/dev/sandbox-flat.tmj","teams":[{"control":"player","members":[{"pokemon":"alakazam","moves":["telekinesis","earth-power","thunder"],"position":{"x":1,"y":4},"direction":"east"}]},{"control":"player","members":[{"pokemon":"snorlax","moves":["tackle"],"position":{"x":3,"y":4},"direction":"west"}]}]}
7-a-la-queue {"seed":3,"mapUrl":"assets/maps/dev/sandbox-flat.tmj","teams":[{"control":"player","members":[{"pokemon":"honchkrow","moves":["quash","wing-attack"],"position":{"x":1,"y":4},"direction":"east"},{"pokemon":"snorlax","moves":["tackle"],"position":{"x":1,"y":1},"direction":"east"}]},{"control":"player","members":[{"pokemon":"jolteon","moves":["thunderbolt"],"position":{"x":3,"y":4},"direction":"west"}]}]}
8-queulonage {"seed":3,"mapUrl":"assets/maps/dev/sandbox-flat.tmj","teams":[{"control":"player","members":[{"pokemon":"sceptile","moves":["shed-tail"],"position":{"x":1,"y":4},"direction":"east"},{"pokemon":"snorlax","moves":["tackle"],"position":{"x":2,"y":4},"direction":"east"}]},{"control":"player","members":[{"pokemon":"golem","moves":["tackle"],"position":{"x":3,"y":4},"direction":"west"}]}]}
```
