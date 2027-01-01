# Plan 315 : un robot joue toute l'Aventure de Kanto

**Statut : dev fini, 9 parties jouées, recette à faire** · Branche `aventure-robot`, partie d'`aventure-lots` · TACHE-45

## Ce que la commande affiche

`pnpm adventure:robot` joue une partie par starter, sans écran, du labo à Mewtwo, et affiche un rapport par partie :

- jusqu'où elle va et, si elle s'arrête, pourquoi : lieu fermé, étape qui n'avance plus, trop de défaites, erreur ;
- une ligne par étape de la trame : combats de dresseurs, sauvages, d'entraînement, captures, défaites, niveaux de
  l'équipe, argent, combat le plus long ;
- contre qui elle a perdu, et combien de fois ;
- ce qui n'a jamais été donné ni croisé : badges, objets clés, objets ni vendus ni donnés, dons,
  légendaires, dresseurs (dont le rival du starter choisi) ;
- les constats : combat sans fin, combat fini sans que le moteur l'annonce, action refusée à l'IA,
  sauvegarde qui se relit autrement, PV, argent ou capacités impossibles, texte vide, erreur en console.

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

Un combat s'arrête à 1000 tours ou quand plus rien ne se joue : le robot le quitte, ce qui compte comme une défaite
contre un dresseur, pas contre un sauvage. Une partie s'arrête à 12 défaites contre le même adversaire, à 20 pas de
suite sans combat ni changement de la partie (les trajets ne comptent pas), à une scène qui ne finit pas ou qui lève une
erreur, ou à la limite de combats (2500 par défaut). Une partie arrêtée après Mewtwo reste « Kanto terminé », et ce qui
manque est listé ; les parties suivantes sont jouées.

## Limites connues

- Une IA n'est pas un humain : elle n'anticipe pas et ne choisit pas son équipe contre un champion. Les défaites et les
  niveaux servent à comparer des étapes ou deux versions du jeu, pas à dire qu'un combat est trop dur.
- Pas couverts : l'écran lui-même (clics, menus, animations), le placement à la main, la reprise d'un combat coupé, le
  PC, les revanches d'après la Ligue, l'import et l'export de fichier.
- `scripts/adventure-robot.ts` n'est qu'un lanceur : le reste est typé avec le paquet `app`.

## Résultats du 2026-12-23

3 starters, graines 1 à 3 : 9 parties sur 9 vont jusqu'à Mewtwo, en 315 à 452 combats. Rien dans « jamais donné ni
croisé », aucune action refusée, aucune erreur, aucune sauvegarde relue autrement.

**Corrigé** : Fillette Crissy (niveau 31) barrait la Route 4 avant Azuria ; elle est à la Caverne Azurée, sur la berge
qu'on n'atteint qu'avec Surf dans Rouge Feu.

**Corrigé depuis** : un trajet s'arrêtait au verrou alors qu'un détour est ouvert ; la carte et le robot prennent le détour.

**Équilibrage, à trancher** :

- Topdresseur Alexa (Route Victoire) : 3 parties sur 9 ont un combat de 1000 tours contre sa Leveinard. Rejoué avec une
  sonde (Carapuce, graine 1) : après Lilliput, Tortank rate 61 attaques sur 83, et E-Coque rend les 921 PV perdus.
- La Ligue demande le plus d'entraînement : 28 à 159 combats, équipe de 49-60 à 63-83. Peter bat le robot dans
  9 parties sur 9, 19 fois en tout.
- L'argent s'accumule : 79 000 à 106 000 avant la Ligue quand aucun entraînement ne précède le Badge Terre.
- La Ligue peut se quitter entre deux combats pour se soigner, sans perdre sa progression ; le robot en profite.

## La montée sur toutes les régions, dans le jeu (2027-01-01)

`campaign/level-curve.ts` (`decision-1358`, `decision-1401`). Le prix des niveaux est réglé sur des parties entières,
suites d'après-Ligue et salles d'Arène comprises : `growth` plus haut et `from` plus tard que dans l'essai de décembre,
qui s'arrêtait à la Ligue et montait ici six niveaux trop haut dès la 3e région.

| Ordre de Kanto à Paldea, une partie | 1re | 2e | 3e | 4e | 5e | 6e | 7e | 8e | 9e |
|---|---|---|---|---|---|---|---|---|---|
| Visé | 42 | 55 | 64 | 72 | 79 | 85 | 90 | 94 | 97 |
| À la Ligue (le plus faible et le plus fort) | 39-44 | 55-57 | 66-68 | 75-77 | 81-83 | 88-90 | 90-92 | sans Ligue au tableau | 93-96 |
| Région vidée | 41-46 | 56-58 | 69-71 | 78-80 | 85-87 | 88-90 | 91-93 | 93-95 | 99-100 |
| Défaites | 6 | 1 | 6 | 4 | 7 | 3 | 1 | 0 | 4 |

Deux autres parties, de Paldea à Kanto et en laissant plusieurs régions à moitié, avancent sans blocage. Pour tout
déplacer : `growth` règle la fin de l'aventure, `from` le début.
