# Plan 326 : Aventure, Hoenn en solo

**Statut : tranches 1 à 3 codées, en attente de recette** · Branche `aventure-hoenn`, partie de `grande-reunion`, facile à jeter : Johto n'est pas encore
validé · Suite du plan 322, même méthode · Décisions relues : `decision-1211`, `1212`, `1217`, `1222`, `1228`, `1234`,
`idee-reprendre-les-regions-telles-quelles`, `question-ouverte-courbe-de-progression-multi-regions`,
`question-ouverte-trame-du-solo-quete-dialogues-starters`.

## Ce que tu verras à l'écran

- « Nouvelle partie » propose Hoenn : le Prof. Seko donne Arcko, Poussifeu ou Gobou, et tu pars de Bourg-en-Vol.
- La carte de Hoenn a le style de Kanto et de Johto. Elle est tournée d'un quart de tour, posée sur Kyūshū.
- Une partie qui a gagné une Ligue peut partir pour l'une ou l'autre des deux autres régions, et revenir.
- L'histoire est celle d'Émeraude : Flora, le Bois Clémenti, Roxanne, la Team Aqua au Tunnel Mérazon, le bateau de
  M. Marco, puis les Teams au Site Météore et au Mont Chimnée, le Centre Météo, et six Arènes jusqu'à Alizée. Un
  message dit ensuite que la suite n'est pas encore là.

## La carte, faisable avec le prototype P10

Le prototype P10 couvre Hoenn, relief, eau et forêts compris : même chaîne que Johto, sans image générée.

1. `scripts/world-map-hoenn.ts` range les étapes par route : une étape vaut une case de la carte d'Émeraude
   (`region_map_layout.h`), donc le numéro des routes se lit et ne se devine pas.
2. `pnpm build-world-map hoenn` écrit le graphe : 120 étapes, villes et lieux, 127 liaisons.
3. `fillLake` (`world-map-relief.ts`) comble les lacs que le prototype creuse sous cinq villes.

**Le nord d'Émeraude est à droite, son est en bas** : c'est le choix déjà vu par Michaël (P07b à P10), la carte du
monde suivant la vraie géographie. Les textes ne donnent donc aucun point cardinal.

## Ce qui est écrit

| Donnée | Nombre | Fichier (`packages/data/src/adventure/`) |
|---|---|---|
| Étapes, villes et lieux de la carte | 120, reliés par 127 liaisons | `hoenn-map.ts` (généré) |
| Étapes avec des sauvages | 100 | `hoenn-encounters.ts` (généré) |
| Dresseurs | 486 : 399 de route, d'Arène ou de lieu, 59 des Teams Aqua et Magma, 15 combats du rival (5 rencontres), 8 Champions, 5 de la Ligue | `hoenn-trainers.ts` (généré) |

## Sources

| Source | Version | Sert à |
|---|---|---|
| `pret/pokeemerald` | commit `d2e25d26` | carte, sauvages, dresseurs, équipes, primes, places, obéissance |
| PokeAPI (CSV) | relevé du 2026-12-25 | évolutions, noms des lieux |
| Bulbapedia (« Names » et tables de traduction) | relevé du 2026-12-25 | noms français et espagnols des personnages (champions, professeur, rivaux, chefs Aqua et Magma), des classes (Élève, Garçon à la Bouée, Famille Stratège), des objets et des lieux |
| Poképédia (pages Badge, Capitaine Poupe, Centre Météo, Sentier Sinuroc, Team Aqua) | relevé du 2026-12-25 | les huit badges en français, lieux, Arthur, Matthieu, Sarah |
| WikiDex (pages Hoenn, Medalla, une par personnage) | relevé du 2026-12-25 | les huit badges et les personnages en espagnol |

`pnpm build-hoenn-data --sources <clone de pokeemerald>` réécrit les sauvages et les dresseurs. Il partage
`scripts/region-data.ts` avec Johto.

## Tranches

1. **De Bourg-en-Vol au badge Poing.** Carte et données de toute la région, trame jusqu'à Bastien.
2. **Jusqu'au badge Chaleur.** Poivressel, Voltère, Mont Chimnée, Adriane.
3. **Jusqu'au badge Plume.** Norman, Surf, Institut Météo, Alizée.
4. **Aqua et Magma.** Mont Mémoria, planques, Lévy et Tatia, Caverne Fondmer.
5. **La Ligue.** Groudon et Kyogre, Rayquaza, Juan, Route Victoire, Marc.

Chaque tranche se vérifie au robot, graines 1 et 2, trois starters ; Kanto et Johto rendent le même rapport.

## Choix pris par défaut, à relire en recette

- **Émeraude** plutôt que Rubis Oméga et Saphir Alpha : les remakes n'ont pas de décompilation. Rien au graphe ne dit
  l'inverse.
- **Le rival est Flora** : le joueur est Red, et Émeraude donne le rival de l'autre genre.
- **Le bateau de M. Marco** passe par les étapes des Routes 105 et 106. Leurs nageurs (niveau 26) et leurs sauvages
  (jusqu'au 35) attendent le Surf.
- **Perdre contre Flora fait avancer la trame**, comme pour le rival de Kanto ; dans Émeraude il faut la battre.
- **Red voyage sur sa monture de Surf** à bord du bateau : aucun sprite de bateau.
- **Chenipotte devient Armulys ou Blindalys** par un tirage fait à la capture et gardé dans la partie, comme la valeur
  de personnalité des jeux ; une partie d'avant garde Armulys. Coquiperl suit le même tirage au Fil de Liaison (Serpang
  ou Rosabyss), Barpau devient Milobellus au Fil.
- **Les nageurs et les sauvages** des Routes 105 à 109, et ceux de la Route 115, attendent le Surf ; les dresseurs de la
  plage de Poivressel sont un lieu facultatif de la ville.
- **Le désert** de la Route 111 tient sur une étape, et le téléphérique mène au Sentier Sinuroc, une action du Mont
  Chimnée. Le vol de la CS Vol n'existe pas : aucune région ne l'a.
- **Aucune Méga-Évolution**, Rayquaza compris : pas de décision pour l'Aventure.
- **Écartés** : Maison des Pièges après la première énigme, Marina, Zone de Combat, Île du Sud, Île Mirage.
- **Emprunts** : sprites de grille de personnages proches, musiques de combat en place.

## Résultat au robot, tranches 1 à 3

Trois starters, graines 1 et 2, jusqu'au badge Plume : six parties sur six, de 105 à 133 combats, aucun constat
(contrôles connus, non exhaustifs). Kanto (jusqu'à Mewtwo) et Johto (jusqu'à Lugia) rendent le même rapport qu'avant,
ligne pour ligne. Une sauvegarde de test par Arène : `hoenn-roxanne`, `-bastien`, `-voltere`, `-adriane`, `-norman`,
`-alizee`, et `hoenn-depart`.

| Badge | Niveaux de l'équipe | Plus haut niveau du Champion |
|---|---|---|
| Roche | 10 à 17 | 15 |
| Poing | 12 à 22 | 19 |
| Dynamo | 17 à 29 | 24 |
| Chaleur | 29 à 39 | 29 |
| Balancier | 33 à 42 | 31 |
| Plume | 42 à 50 | 33 |

L'équipe dépasse les Champions dès le badge Chaleur : les niveaux adverses sont ceux du jeu, l'écart vient de l'XP
partagée. À trancher avec la courbe de Kanto et Johto, pas ici.

Les élèves de Myokara suivent la règle commune des groupes : six élèves à un seul Pokémon remplissent d'un coup le
plafond (un adverse de plus que les Pokémon debout). Ni la règle ni leurs niveaux ne bougent. Les sbires d'Aqua et de
Magma, eux, se battaient toujours seuls : corrigé, ils se groupent comme ceux de la Team Rocket.

## Risques

- La carte tournée peut dérouter qui connaît Hoenn : à dire en recette, la changer demande de refaire le relief.
- Deux chefs-lieux d'archipel (Caverne Fondmer, Pacifiville) sont posés en pleine mer, comme dans le prototype.
