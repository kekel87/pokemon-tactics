# Plan 315 : un robot joue toute l'Aventure de Kanto

**Statut : en cours** · Branche `aventure-robot`, partie d'`aventure-lots` · TACHE-45

## Ce que la commande affiche

`pnpm adventure:robot` joue une partie par starter, sans écran, du labo à Mewtwo, et affiche un rapport par partie :

- jusqu'où elle va et, si elle s'arrête, pourquoi : lieu fermé, étape qui n'avance plus, trop de défaites, erreur ;
- une ligne par étape de la trame : combats de dresseurs, sauvages, d'entraînement, captures, défaites, niveaux de
  l'équipe, argent, combat le plus long ;
- contre qui elle a perdu, et combien de fois ;
- ce qui n'a jamais été donné ni croisé : badges, objets clés, dons, légendaires, dresseurs ;
- les constats : combat sans fin, action refusée à l'IA, sauvegarde qui se relit autrement, PV, argent ou capacités
  impossibles, texte vide, erreur en console.

Options : `--starters bulbasaur,squirtle`, `--seeds 1,2,3` (une partie par starter et par graine), `--max-battles`,
`--verbose` (journal des étapes et des défaites). La même graine rejoue la même partie.

## Ce qui est vrai, ce qui est simulé

Le robot ne connaît aucune règle. Il passe par ce que les écrans appellent : `AdventureDirector` (actions des lieux,
scènes, boutique), `story/journey.ts` (arrivée sur une étape, entrée en combat), `WorldMapTraveller` et les verrous de
la trame, le placement « Auto », le vrai moteur, `AfterBattle`, puis la sauvegarde écrite, relue et comparée à chaque
pas. Seuls les dialogues (réponses immédiates), la séquence d'évolution, `localStorage` et `fetch` sont doublés.

Les règles qui vivaient dans un écran en sont sorties, sans rien changer au jeu : `journey.ts`, `battleFormat`,
`drawAssistedPlacements`, `foeAiProfile`, `raiseInTeam`.

## Le joueur simulé (`testing/adventure-robot/robot-policy.ts`)

- **Combat** : l'IA « Difficile » joue ses Pokémon, l'adversaire garde l'IA du jeu. Le dresseur du joueur soigne sous
  45 % des PV et lance ses balls sur un sauvage affaibli.
- **Équipe** : jusqu'à 6 Pokémon, de familles différentes, au fil des badges ; les plus forts en tête.
- **Soins** : au Centre le plus proche dès qu'un Pokémon est K.O. ou que l'équipe passe sous les deux tiers des PV,
  y compris entre deux combats d'une Arène ou de la Ligue.
- **Achats** : 8 balls tant que l'équipe n'est pas complète, 8 soins, puis l'objet d'évolution utile.
- **Capacités** : il garde les plus puissantes, avec la précision et le bonus de type.
- **Défaite** : il s'entraîne contre des sauvages jusqu'à gagner 2 niveaux (moyenne des 3 plus forts), puis retente.

## Bornes

Un combat s'arrête à 1000 tours ou quand plus rien ne se joue ; une partie s'arrête à 12 défaites contre le même
adversaire, à 4 passages au même point sans changement, ou à la limite de combats (2500 par défaut).

## Limites connues

- Une IA n'est pas un humain : elle n'anticipe pas et ne choisit pas son équipe contre un champion. Les défaites et les
  niveaux servent à comparer des étapes ou deux versions du jeu, pas à dire qu'un combat est trop dur.
- Pas couverts : l'écran lui-même (clics, menus, animations), le placement à la main, la reprise d'un combat coupé, le
  PC, les revanches d'après la Ligue, l'import et l'export de fichier.
- `scripts/adventure-robot.ts` n'est qu'un lanceur : le reste est typé avec le paquet `app`.
