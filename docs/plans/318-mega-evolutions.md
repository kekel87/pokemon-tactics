# Plan 318 : les Méga-Évolutions en combat

> **Statut : in-progress** (codé, recette à faire) · Branche `combat-suite` · Suite du plan 314
> (formes prises en combat) · Décisions : `decision-1224` (seule mécanique extra du jeu), `decision-1281`
> (reportées à un lot dédié), `decision-1236` (pas de sprite de Pokémon fabriqué).
>
> **Hors périmètre** : Primo-Résurgence (Kyogre et Groudon), Aventure (aucun objet tenu n'y existe encore),
> builds et tirage au hasard avec une Méga-Gemme, toute image générée.

## Ce que tu verras à l'écran

- Dans le constructeur d'équipe, chaque espèce concernée trouve sa Méga-Gemme en tête du choix d'objet ; celles des
  autres espèces n'y figurent pas.
- En combat, à son tour, le menu du porteur propose « Méga-Évolution ». Une lumière l'enveloppe, puis il
  réapparaît transformé, avec une phrase au journal. Il lui reste tout son tour : se déplacer et attaquer.
- La fiche montre ses nouveaux types, talent et statistiques ; l'ordre des tours suit sa nouvelle Vitesse.
- Une seule Méga-Évolution par équipe et par combat ; elle dure jusqu'au K.O.
- 36 Méga ont leur vrai sprite. Les 56 autres gardent celui de leur espèce, agrandi et entouré d'une aura, avec leur
  propre portrait.

## Règles

Canon de la 7G et suivantes, données de Pokémon Champions quand elles existent.

1. **Condition** : tenir la Méga-Gemme de son espèce, être soi-même (pas une copie de Morphing), et que son
   équipe n'ait pas encore méga-évolué dans ce combat. À plusieurs camps, chaque équipe a la sienne.
2. **Moment** : pendant son tour, tant que le Pokémon n'a pas joué de capacité, avant ou après son déplacement.
   Ce n'est pas une action : elle ne coûte ni le tour ni de jauge.
3. **Effet** : types, statistiques, talent et poids de la Méga. PV actuels et maximum, crans, statut et objet
   restent. Le nouveau talent agit tout de suite, comme à l'entrée au combat (Sécheresse, Intimidation).
4. **Vitesse** : la nouvelle Vitesse compte dès le prochain remplissage de la jauge. Le déplacement restant suit
   aussi la nouvelle valeur.
5. **Durée** : jusqu'au K.O. Un Pokémon ranimé revient dans sa forme de base et ne peut plus méga-évoluer.
6. **Annuler** : la Méga-Évolution ne s'annule pas. Un déplacement fait avant elle devient définitif ; un
   déplacement fait après s'annule comme d'habitude.
7. **Gemme** : elle ne quitte jamais son porteur (Sabotage, Larcin, Tour de Magie, Passe-Passe, Dégommage), comme
   une Plaque d'Arceus. Tenue par une autre espèce, elle n'a pas d'effet et suit les règles normales.
8. **Information cachée** : avant la Méga-Évolution, l'adversaire ne voit pas la gemme ; après, objet et talent
   sont révélés.

## Sprites

- PMDCollab a changé depuis le constat de juin : une quarantaine de Méga ont désormais un sprite (relevé du
  24/12/2026). Critère d'entrée : le même que les formes du plan 314, avec les mêmes replis d'animation.
- **Aucune ligne de code par Méga** : si l'atlas de la Méga existe, le jeu le prend ; sinon il prend celui de
  l'espèce, agrandi, avec l'aura. Ajouter un vrai sprite revient à l'ajouter à `sprite-config.json` et à relancer
  l'extraction.
- L'agrandissement et l'aura sont deux constantes de rendu, nommées, dans le document de design. Un Pokémon
  agrandi ne change ni de case, ni de zone de clic, ni de hauteur de jauge de façon gênante.
- Auteurs crédités dans `CREDITS.md`, comme pour les autres sprites.

## Pilote : quatre Méga de bout en bout

| Méga | Gemme | Ce qu'elle éprouve | Sprite |
|---|---|---|---|
| Méga-Mysdibule | Mysdibulite | cas simple : statistiques et talent (Coloforce, déjà codé) | vrai, complet |
| Méga-Dracaufeu X | Dracaufite X | changement de types (Feu/Dragon), choix entre deux gemmes | vrai |
| Méga-Dracaufeu Y | Dracaufite Y | talent d'entrée déclenché en plein combat (Sécheresse) | provisoire, aura |
| Méga-Kangourex | Kangourexite | talent nouveau : Amour Filial, un second coup à un quart des dégâts | vrai |

Noms français à relire dans `packages/data/reference/items.json` et `abilities.json`, seules sources.

## Étapes

Étapes 1 à 5 et 7 codées ; reste la recette, pilote compris.

1. **Données** : chaque forme `mega` de `reference/pokemon.json` donne une définition jouable seulement comme
   forme de combat, jamais comme entrée du sélecteur ; table gemme → Méga dérivée des données, pas recopiée. Les
   quatre gemmes entrent dans les objets, avec nom et texte en trois langues.
   Critère : un test parcourt toutes les gemmes de la référence et retrouve pour chacune une espèce et sa forme.
2. **Moteur** : une action « méga-évoluer » dans les actions légales, sur `changeBattleForm` ; suivi « déjà fait »
   par équipe dans l'état du combat ; reprise de partie, rejeu et partie en ligne ; Amour Filial.
   Critère : un test par règle 1 à 8, plus Morphing, Clone, Échange, Suc Digestif, météo rivale.
3. **IA** : elle connaît l'action aux trois niveaux. Elle méga-évolue dès que c'est utile, compare X et Y par ce
   que rapporte la forme (`ai/form-value.ts`), et choisit quel porteur en profite si l'équipe en a plusieurs. Elle
   lit la gemme adverse selon les règles d'information cachée.
   Critère : combats complets sans blocage ; force mesurée contre la même équipe sans gemme.
4. **Interface** : entrée du menu à la souris, au clavier, à la manette et au doigt ; aperçu des nouveaux types,
   talent et statistiques avant de confirmer ; symbole Méga sur la fiche et la frise ; journal en trois langues ;
   grisée avec la raison quand l'équipe l'a déjà utilisée.
5. **Animation** : lumière, sprite qui bascule dans l'éclat, onde qui se dissipe, son pris dans les sources déjà
   créditées. Elle suit la vitesse de combat réglée, et l'IA comme l'adversaire en ligne la montrent aussi.
6. **Arrêt du pilote** : recette en chat et scénarios, avant toute la liste.
7. **Toute la liste** : 92 Méga jouables, 90 gemmes (`megaEvolutions` de `reference/items.json`, lu dans Showdown et
   confirmé par Champions ou Légendes Z-A), plus Rayquaza par Draco-Ascension. Neuf talents nouveaux
   (`docs/abilities-system.md`).
   - En attente de leur espèce : Méga-Némélios (et son talent Crinière de Feu), Méga-Hexadron.
   - Écartées : Crucibelle (création de fans de Showdown), Méga-Magearna Couleur du Passé et Méga-Nigirigon Affalé et
     Raide (apparences que le jeu n'a pas).
   - Sprites PMDCollab ébauchés, laissés de côté jusqu'à leur fin : Flagadoss, Jungko, Sharpedo, Éoko, Baggaïd,
     Brutalibré (`portraitOnly` dans `sprite-config.json`).

## Vérification

- Combats sans Méga-Gemme identiques à l'octet avec la branche de départ.
- `NETWORK_VERSION` : 24, jamais publiée ; à monter seulement si une version 24 sort avant.
- Équipes et parties sauvegardées : une ancienne sauvegarde s'ouvre telle quelle.
- Gate complet et e2e GitHub sur le pilote.

## Choix pris par défaut, à montrer en recette

1. La Méga-Évolution peut suivre un déplacement, tant qu'aucune capacité n'est jouée : dans les jeux elle se choisit
   avec la capacité, juste avant de frapper.
2. Une par équipe et par combat, même à douze joueurs.
3. L'aura marque un sprite provisoire. Une Méga qui a son vrai sprite n'en porte pas, sauf pendant la transformation.
4. Rayquaza garde son objet libre, règle des jeux. Son build déjà au tirage « Aléatoire » connaît Draco-Ascension :
   il peut donc méga-évoluer sans qu'aucune gemme n'y soit tirée.
5. Zygarde doit prendre sa Forme Parfaite (sous la moitié des PV) avant de méga-évoluer : rare en combat.
6. Transperceuse traverse les protections à 1/4 des dégâts. Poing Invisible reste à pleine puissance (jeux
   principaux) ; Champions le met aussi à 1/4.
7. Le choix d'objet cache les gemmes des autres espèces.
8. Textes espagnols des talents de Champions, et texte de Saveur Spéciale : écrits par nous, sans source officielle.
