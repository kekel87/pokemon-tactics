# Plan 310 : Aventure, les rencontres sauvages visibles sur la route

**Statut : codé, recette à faire** · Branche `aventure-rencontres`, partie d'`aventure-pokedex` · Suite des plans
255 et 259 · Modèle : `idee-rencontres-volontaires-plutot-qu-aleatoires` (graphe).

## Ce que tu verras à l'écran

- Des Pokémon sauvages se tiennent à côté du rond de certaines étapes, avec leur sprite de combat au repos. Tu les
  vois de loin, avant d'y aller. Au survol ou au curseur, le nom de l'étape dit l'espèce : « Route 1 · Roucool ».
- Traverser leur étape ne déclenche plus rien : Red passe et le sauvage reste là.
- T'arrêter sur leur étape ouvre une boîte : « Pokémon sauvage en vue : Roucool, Rattata. Rien ne t'oblige à
  combattre. », avec « Combattre » et « Passer son chemin ».
- Le menu de l'étape, sur place ou à distance, propose « Combattre Roucool, Rattata », puis « Chercher des Pokémon »
  comme avant.
- Battu, capturé ou fui, le sauvage quitte l'étape.

## Choix par défaut

- **Plus de tirage à la traversée** : la rencontre visible le remplace, avec la même chance, une étape sur dix.
- **La limite de niveau disparaît** : avant, plus aucun sauvage ne surgissait quand l'équipe dépassait la route de
  plus de 5 niveaux, pour ne pas imposer un combat inutile. Un sauvage visible n'impose rien, donc il s'affiche
  toujours ; une équipe forte en voit davantage qu'avant.
- **Renouvellement par les victoires** : chaque étape se retire toutes les 5 victoires (sauvages ou dresseurs), les
  étapes à tour de rôle. Marcher, fuir, perdre, se soigner ou recharger ne change pas le tirage.
- **Tirage sans hasard caché** : il se calcule depuis la date de création de la partie, l'étape et le nombre de
  victoires. La sauvegarde ne retient, dans un champ facultatif `wilds`, que les victoires et les étapes quittées.
- **Après une défaite**, le sauvage visible reste : tu peux y retourner.
- **« Passer son chemin »** le laisse aussi en place.
- **Le groupe affiché est celui du combat**. Le sprite montre le premier ; le nombre suit toujours la taille de
  l'équipe debout, le premier ne change pas.
- **Pas de sauvage visible** sur une étape tenue par un dresseur, le rival ou un Ronflex endormi, sur un lieu encore
  fermé, ni dans les cinq lieux en cul-de-sac (Centrale, Tour Pokémon, Parc Safari, Manoir Pokémon, Caverne
  Azurée), que personne ne traverse : on y cherche comme avant.
- **Le Pokédex** ne compte comme vue qu'une espèce croisée en combat, pas un sauvage aperçu sur la carte.
- Dresseurs, rival, Ronflex et légendaires ne changent pas.

## Code

- `adventure/story/wild-sightings.ts` : tirage, arrêt, disparition, renouvellement (pur, sans navigateur).
- `adventure/world-map/resting-sprite.ts` : sprite de combat au repos, rogné, chargé à la première vue.
- `WORLD_MAP_SIGHTING_*` dans `world-map/constants.ts` : taille et place du sprite.

## Vérification

- Tests sans navigateur : `adventure/story/wild-sightings.test.ts` (même partie, mêmes sauvages ; environ une étape
  sur dix ; place laissée aux dresseurs et aux Ronflex ; passage sans arrêt ; proposition à l'arrêt ; départ après
  victoire, capture ou fuite ; maintien après défaite ; pas de nouveau tirage en marchant, en fuyant ou en
  rechargeant ; ancienne sauvegarde ouverte à l'identique) et `adventure/story/adventure-director.test.ts` (combattre
  le groupe affiché, passer son chemin, menu de l'étape).
- Navigateur sans fenêtre, sauvegarde `colis-livre` : traversée de la Route 1 à la souris sans arrêt, mêmes sauvages
  après rechargement, combat lancé depuis le menu à distance, combat abandonné puis sauvage parti (1920 × 1080) ;
  curseur, Tab et Entrée en anglais ; manette simulée en espagnol et doigt (toucher, appui long) en 568 × 320,
  boutons et lignes de menu de 30 px au doigt.
- Pas de gate complet ni d'e2e (consigne pour les lots Aventure).

## Laissé de côté

- Dresseurs, rival et Team Rocket en icônes sur la carte, et personnages mobiles : même modèle, autre carte.
- Niveaux des sauvages dans la boîte et le menu.
- Manette physique, téléphone réel et lisibilité 4K à l'œil.

## Recette

Serveur de dev du worktree (port 5200). Sauvegarde de test `colis-livre` : Red est à Bourg Palette, un Roucool attend
sur la première étape de la Route 1, un autre au nord de la Forêt de Jade.

1. **Passer à côté** (`?aventure=1&sauvegarde=colis-livre`) : repérer le Roucool, cliquer sur Jadielle. Red traverse
   l'étape sans s'arrêter ; revenir à Bourg Palette, le Roucool n'a pas bougé. Recharger par `?aventure=1` puis
   « Continuer » : toujours les mêmes.
2. **S'arrêter** (même sauvegarde) : cliquer sur le Roucool, choisir « Passer son chemin », puis ouvrir le menu de
   l'étape et choisir « Combattre ». Gagner, ou fuir par « Abandonner » : il a disparu, « Chercher des Pokémon » marche encore.
3. **À la manette, au clavier et au doigt** (même sauvegarde) : viser l'étape au curseur, le nom dit « Roucool » ;
   X, Tab ou appui long ouvre le menu ; A, Entrée ou un toucher y va.
