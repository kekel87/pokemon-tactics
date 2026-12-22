# Plan 270 : pièges au sol interdits sur les liquides

**Statut** : dev fini, à valider par Michaël

**Ouvert le** : 2026-12-22, carte TACHE-21. Branche `pieges-liquides`, depuis `main` e9a84a74.
Règle de combat changée : `NETWORK_VERSION` à monter à l'intégration.

## Ce que tu verras à l'écran

- Picots, Pics Toxik ou Toile Gluante visés sur de l'eau, de l'eau profonde, un marécage ou de la lave : aucun piège,
  « Le piège coule ! » au-dessus du lanceur, et « Picots coule au fond : le piège n'est pas posé ! » au journal.
- Piège de Roc flotte : il se pose sur ces mêmes cases.
- L'infobulle de ces trois capacités prévient : « Coule dans un liquide ».
- L'IA ne vise plus un liquide avec un piège qui coule.

## Choix pris par défaut (avis `game-designer`)

1. Liquides : ceux que le rendu dessine liquides. Le magma se marche dessus et se dessine en sol : pas un liquide.
2. La case reste ciblable, la capacité échoue et le tour est consommé, comme Flamme Ultime ou Relâche.
3. Un piège posé par une attaque ou un talent (Vagues à Lames, Débris Toxiques), pas encore dans le jeu, devra passer
   par `sinksInLiquid` sans annoncer d'échec : le coup, lui, a touché.

## Vérifié

- `entry-hazard-liquid.integration.test.ts` : 3 capacités sur 4 liquides, Piège de Roc sur les 4, Picots sur magma,
  glace et sable.
- `tiled-map.test.ts` : la liste du rendu et celle des règles restent d'accord.

## À tester

Bac à sable sur `assets/maps/dev/sandbox-flat.tmj` (marécage en (2,2), eau en (4,2)) :
lancer Picots sur l'eau, puis Piège de Roc au même endroit, puis Picots sur l'herbe.

```
{"seed":1,"mapUrl":"assets/maps/dev/sandbox-flat.tmj","teams":[{"control":"player","members":[{"pokemon":"omastar","moves":["spikes","toxic-spikes","stealth-rock"],"position":{"x":3,"y":4},"direction":"north"}]},{"control":"passive","members":[{"pokemon":"snorlax","position":{"x":0,"y":0},"direction":"south"}]}]}
```
