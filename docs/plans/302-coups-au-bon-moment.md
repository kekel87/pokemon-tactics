# Plan 302 : l'écran montre chaque coup au bon moment

Statut : codé, recette à faire. Branche `coups-au-bon-moment`, partie de `petits-ecarts`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Après une ruée (Éclair Fou, Draco-Charge…), la cible perd ses PV, tombe K.O. ou recule quand le coup la touche. Avant,
  elle le faisait dès l'arrivée du lanceur, et la poussée de Draco-Charge n'était pas animée.
- Une attaque de zone qui met K.O. un premier Pokémon ne vide plus la barre des suivants avant leur propre coup.
- En fin de tour, les PV baissent au moment des dégâts (poison, terrain), pas à l'annonce du statut.
- Au tour de l'IA, l'icône d'un statut, la barre d'un soin et la case du lanceur changent à leur moment, pas d'un bloc.
- Un piège déclenché sans déplacement (Anti-Air, Interversion) montre ses dégâts.
- Une IA ne reste plus bloquée à avancer puis annuler son déplacement sans fin. Ce blocage figeait le combat ; il
  venait d'`ia-marais`, pas de `main`.
- Une IA à qui le jeu refuse une action ne la retente pas, et finit toujours son tour. Dans `main`, une IA confuse qui
  joue Mimique peut encore se bloquer ainsi (1 combat simulé sur 299 en Difficile).
- Une ruée touche de nouveau un Pokémon volant posé sur un obstacle au ras du sol (régression du plan 301).

## Comment

- Le moteur a une action d'avance sur l'écran, un tour entier quand l'IA joue. `event-playback.ts` dit ce que chaque
  événement montre : `hpShownAfter` avance les barres de PV, `pendingDisplay` liste ce qu'il reste à montrer. `syncBoard`,
  appelé en cours d'animation, n'y touche pas. Le recalage complet en fin d'action ne change pas.
- L'IA ne choisit plus « annuler le déplacement » : le filet anti-boucle, qui lui fait jouer autre chose que son
  habitude, tombait dessus à chaque fois.

## Vérification

- `random-clicks.integration.test.ts` : des combats entiers joués par des clics au hasard sur le vrai moteur, à 2 et 3
  camps, contre un second joueur ou l'IA. Aucun clic refusé, aperçu égal aux cases touchées, chaque PV, statut, chute et
  case montré ni avant ni après son événement, aucun événement oublié ni répété. La moitié des combats force les capacités
  les plus délicates à montrer (Tout ou Rien, Queulonage, Vol, Tunnel, Anti-Air, Picots…).
- IA contre IA : 6 combats figés sur 150 en Moyenne avant, 0 sur 449 après.
- Les montants des événements redonnent les PV du moteur sur 47 791 actions, hors K.O. et partage de PV, traités à part.

## Laissé de côté

- L'aperçu des ruées n'est pas comparé (il montre le trajet, pas seulement la case frappée).
- Un type Spectre s'arrête devant un obstacle en ruée, alors qu'il le traverse en marchant.
- Rares : un corps K.O. affiché sur une autre case que la sienne (Tunnel ou Rebond, puis Lien du Destin).
- La caméra, les sons et les vraies durées ne sont pas couverts : à juger à l'œil.
