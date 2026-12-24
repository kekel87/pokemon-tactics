# Plan 310 : Aventure, les rencontres sauvages visibles sur la route

**Réuni avec les plans 308, 309 et 311 sur la branche `aventure-lots`**, d'où se fait la recette.

**Statut : codé, recette à faire** · Branche `aventure-rencontres`, partie d'`aventure-pokedex` · Suite des plans
255 et 259 · Modèle : `idee-rencontres-volontaires-plutot-qu-aleatoires` (graphe).

## Ce que tu verras à l'écran

- Des Pokémon sauvages se tiennent à côté du rond de certaines étapes, avec leur sprite de combat au repos. Tu les
  vois de loin, avant d'y aller. Au survol ou au curseur, le nom de l'étape dit l'espèce : « Route 1 · Roucool ».
- Traverser leur étape ne déclenche rien : Red passe et le sauvage reste là.
- Traverser une étape vide peut surprendre Red : « Des Pokémon sauvages surgissent des hautes herbes ! », avec
  « Combattre » et « Fuir ». Dans les deux cas, le trajet s'arrête là, il faut le relancer.
- T'arrêter sur leur étape ouvre une boîte : « Pokémon sauvage en vue : Roucool, Rattata. Rien ne t'oblige à
  combattre. », avec « Combattre » et « Passer son chemin ».
- Le menu de l'étape, sur place ou à distance, propose « Combattre Roucool, Rattata », puis « Chercher des Pokémon »
  comme avant.
- Battu, capturé ou fui, le sauvage quitte l'étape.

## Choix par défaut

- **Le tirage à la traversée revient** (réponse de Michaël du 2026-12-24), en plus des sauvages visibles
  (interprétation, à valider en recette). Une étape sur vingt porte un sauvage visible, une traversée sur vingt
  surprend Red : réunies, pas plus que l'ancienne chance d'une sur dix. `SIGHTING_CHANCE` et `AMBUSH_CHANCE`, côte à
  côte dans `wild-sightings.ts`.
- **La limite de niveau** ne vaut que pour la surprise : aucune quand l'équipe dépasse la route de plus de 5 niveaux.
  Un sauvage visible n'impose rien, donc il s'affiche toujours.
- **Recharger ne retire pas au sort** une traversée : le tirage vient du nombre d'étapes traversées, gardé dans la
  sauvegarde (`wilds.crossings`). Recharger pendant la boîte équivaut à fuir.
- **Pas de surprise** sur une étape qui porte un sauvage visible, ni là où il n'y en a jamais (dresseur, rival,
  Ronflex, légendaire), ni avec une équipe toute K.O.
- **Renouvellement par les victoires** : chaque étape se retire toutes les 5 victoires (sauvages ou dresseurs), les
  étapes à tour de rôle. Marcher, fuir, perdre, se soigner ou recharger ne change pas le tirage.
- **Tirage des visibles sans hasard caché** : il se calcule depuis la date de création de la partie, l'étape et le nombre de
  victoires. La sauvegarde ne retient, dans un champ facultatif `wilds`, que les victoires et les étapes quittées.
- **Après une défaite**, le sauvage visible reste : tu peux y retourner.
- **« Passer son chemin »** le laisse aussi en place.
- **Le groupe affiché est celui du combat**. Le sprite montre le premier ; le nombre suit toujours la taille de
  l'équipe debout, le premier ne change pas.
- **Pas de sauvage visible** sur une étape tenue par un dresseur, le rival, un Ronflex endormi ou un légendaire qui
  attend (Artikodin aux Îles Écume, Sulfura à la Route Victoire), sur un lieu encore fermé, ni dans les six
  culs-de-sac (Centrale, Tour Pokémon, Parc Safari, Manoir Pokémon, Caverne Azurée, bout de la Route 25 chez Léo),
  que personne ne traverse : on y cherche comme avant.
- **Le clic** va d'abord à l'icône ou au nom d'un lieu, puis au rond le plus proche dans son rayon, puis au sprite du
  sauvage : un sprite qui déborde sur l'étape voisine ne lui prend jamais son clic. Il se tient à droite du rond, ou à
  gauche si elle est plus dégagée (une icône compte double d'un rond).
- **Cliquer l'étape que Red rejoint** l'y arrête, par le rond, par le sauvage ou par « Combattre » dans le menu.
- **Le Pokédex** ne compte comme vue qu'une espèce croisée en combat, pas un sauvage aperçu sur la carte.
- Dresseurs, rival, Ronflex et légendaires ne changent pas.

## Fréquence mesurée

Par trajet, 1 500 parties simulées, dresseurs battus. « Surprises » : combats proposés en chemin ; « visibles » :
sauvages croisés, qui n'arrêtent pas Red.

| Trajet, équipe au niveau de la route | Avant ce plan | Visibles seuls | Réglage actuel |
|---|---|---|---|
| Bourg Palette → Jadielle | 0,21 surprise | 0,19 visible | 0,09 surprise + 0,10 visible |
| Argenta → Azuria | 1,23 | 1,27 | 0,57 + 0,63 |
| Jadielle → Plateau Indigo | 0,69 | 0,71 | 0,32 + 0,34 |

Les équipes des sauvegardes de test dépassent toutes la limite de niveau : aucune surprise avant ni maintenant, et
seulement les visibles (0,10, 0,63 et 0,34 par trajet). Elles ont la même date de création : elles montrent les mêmes
sauvages, pas un échantillon de parties.

## À l'intégration sur main

Depuis `06172c85`, main charge les sprites par génération et `getResolvedAtlas(id)` jette une erreur si celle de
l'espèce manque. Ajouter `await loadSprites([espèce])` avant `getResolvedAtlas`, dans
`adventure/world-map/resting-sprite.ts` (`loadRestingSprite`) et dans `adventure/world-map/pokemon-stills.ts`
(`pokemonStills`, avec toutes les espèces demandées). Sans cela, le sauvage reste invisible : l'erreur est tracée dans
la console et le chargement retenté toutes les 5 secondes. Vérifier ensuite sur `azuria` que Nosferapti s'affiche.

## Code

- `adventure/story/wild-sightings.ts` : tirage visible et en chemin, arrêt, disparition, renouvellement (pur, sans navigateur).
- `adventure/world-map/resting-sprite.ts` : sprite de combat au repos, rogné, chargé à la première vue.
- `adventure/world-map/world-map-picking.ts` : priorité du clic et côté du sprite (pur, sans navigateur).
- `WorldMapTraveller.redirect` : nouveau trajet, ou arrêt à l'étape que Red rejoint.
- `WORLD_MAP_SIGHTING_*` dans `world-map/constants.ts` : taille et place du sprite.

## Vérification

- Tests sans navigateur : `adventure/story/wild-sightings.test.ts` (même partie, mêmes sauvages ; environ une étape
  sur vingt ; place laissée aux dresseurs et aux Ronflex ; passage sans arrêt ; proposition à l'arrêt ; départ après
  victoire, capture ou fuite ; maintien après défaite ; pas de nouveau tirage en marchant, en fuyant ou en
  rechargeant ; ancienne sauvegarde ouverte à l'identique) et `adventure/story/adventure-director.test.ts` (combattre
  le groupe affiché, passer son chemin, menu de l'étape) ; dans `adventure/world-map/`, `world-map-picking.test.ts`
  (priorité du clic, côté du sprite), `world-map-traveller.test.ts` (arrêt en marche) et `resting-sprite.test.ts`
  (échec tracé, retenté plus tard).
- Navigateur sans fenêtre, sauvegarde `azuria` en 1280 × 720, souris et doigt : aux zooms ×1 et ×2, le centre du rond
  à l'ouest du Mont Sélénite mène à la Route 4 et le sprite de Nosferapti ouvre sa boîte. À ×0,5, le centre de ce rond
  touche l'icône du Mont Sélénite, qui passe devant ; 3 pixels à l'ouest, le clic va à la Route 4 (souris).
- Navigateur, sauvegarde `colis-livre` : Red en marche vers Jadielle, un clic sur Roucool l'arrête sur son étape et
  ouvre la boîte ; « Combattre » choisi à distance en marche lance le combat.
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
sur la première étape de la Route 1.

1. **Passer à côté** (`?aventure=1&sauvegarde=colis-livre`) : repérer le Roucool, cliquer sur Jadielle. Red traverse
   l'étape sans s'arrêter ; revenir à Bourg Palette, le Roucool n'a pas bougé. Recharger par `?aventure=1` puis
   « Continuer » : toujours les mêmes.
2. **S'arrêter** (même sauvegarde) : cliquer sur le Roucool, choisir « Passer son chemin », puis ouvrir le menu de
   l'étape et choisir « Combattre ». Gagner, ou fuir par « Abandonner » : il a disparu, « Chercher des Pokémon » marche encore.
3. **À la manette, au clavier et au doigt** (même sauvegarde) : viser l'étape au curseur, le nom dit « Roucool » ;
   X, Tab ou appui long ouvre le menu ; A, Entrée ou un toucher y va.
4. **Le clic près d'un sauvage** (`?aventure=1&sauvegarde=azuria`, Red au bord de la Route 4) : à l'ouest du Mont
   Sélénite, un Nosferapti couvre le rond voisin de la Route 4. Cliquer ce rond : Red traverse le Mont Sélénite et
   s'arrête sur la Route 4, sans boîte. Cliquer ensuite Nosferapti : Red y va et la boîte s'ouvre. Refaire en zoom ×2.
5. **Changer d'avis en marche** (`colis-livre`) : cliquer Jadielle, puis Roucool pendant que Red marche vers lui : Red
   s'arrête à son étape et la boîte s'ouvre.
6. **Être surpris en chemin** : les sauvegardes de test ont des équipes trop fortes pour la limite de niveau. Commencer
   une partie, et faire des allers-retours entre Bourg Palette et Jadielle avec le starter jusqu'à la boîte « Des
   Pokémon sauvages surgissent des hautes herbes ! ». « Fuir », puis relancer le trajet.
