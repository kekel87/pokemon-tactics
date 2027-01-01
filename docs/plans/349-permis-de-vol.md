# Plan 349 : Permis de Vol et planisphère

> **Statut : en cours** · TACHE-69 · branche `permis-de-vol` (au-dessus de `niveaux`), à faire essayer à Michaël

## Ce que tu verras à l'écran

- Un badge de chaque région donne son Permis de Vol : le menu d'une ville déjà visitée propose « Voler jusqu'ici ».
- Red part sur un Pokémon, en ligne droite, au-dessus des nuages.
- La première Ligue gagnée donne le Permis de Vol international : un bouton « Monde » ouvre le planisphère.
- Le planisphère montre les neuf régions, les badges de chacune, et un clic y emmène Red.
- Un départ pour une autre région se voit : Red s'envole et sort de l'écran avant que la nouvelle carte s'ouvre.
- En Europe, Red vole aussi d'une région à sa voisine, vers les villes où il est déjà allé.

## Choix

- Deux sortes de permis, et pas d'aéroport (Michaël, `decision-1402`, `decision-1403`).
- Permis de région au badge qui autorise Vol dans les jeux (`vol-dans-les-jeux-2027-01-01`) ; là où aucun badge ne le
  fait, le plus proche dans la trame (`RegionStory.flight`).
- Les permis se déduisent des badges et des Ligues : rien de nouveau dans la sauvegarde, et une partie déjà avancée les a.
- On ne s'envole ni en marchant ni sous terre, comme dans les jeux. Le planisphère remplace les départs « Partir pour X ».
- Porteurs (`FLIGHT_BEARERS`), à valider : Dracolosse, Airmure, Latios, Étouraptor, Gueriaigle, Flambusard, Dracaufeu,
  Corvaillus, Lestombaile (Tapatoès, le taxi de Paldea, n'est pas dans le jeu).

## Vérification

- Tests : `flight.test.ts`, `world-map-traveller.test.ts`, `adventure-panels.test.ts`, `adventure-director.test.ts` ;
  parcours « Permis de Vol » d'`adventure-map.spec.ts`.
- À l'écran : 568×320, 667×375, 1024×768, 1920×1080 et 3840×2160, planisphère au clavier ; vol de Kalos à Paldea.
- Robot : Kanto fini, puis départ pour Johto jusqu'au Badge Zéphyr.
