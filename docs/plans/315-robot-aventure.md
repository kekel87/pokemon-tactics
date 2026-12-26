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

Pour les mesures d'équilibre : `--fights <fichier>` ajoute une ligne JSON par partie, avec chaque combat (niveaux des deux
camps, PV à l'entrée, qui se bat et tient debout, tours, soins, résultat) ; `--no-potions` interdit les soins en combat ; `--save` reprend une partie
de la même région ou, venue d'une autre, la fait voyager, avec l'ancienne équipe, avec `--fresh-team` (le nouveau starter
seul) ou `--with-starter` (il remplace le plus faible).

`--equilibre <nom>` joue les règles que la page prend avec `?equilibre=<nom>` (`campaign/balance.ts`) : `actuel`, `essai`,
`essai-ecart`, `essai-doux`, `essai-doux-ecart`. À l'essai, rien n'est tranché. Sans l'option, le robot et la page
jouent `actuel`, les règles du jeu. Les options `--trial-*` ajoutent des règles que le jeu n'a pas.
`--training-limit <n>` : après une défaite, au plus `n` combats d'entraînement avant de retenter.

Deux réglages gardent entière l'expérience gagnée et rendent les niveaux de plus en plus chers (branche `essai-pente`, à
l'essai aussi) ; les ennemis suivent, pour finir vers le niveau 100 avec la neuvième région, Paldea comprise :

- `essai-cout` : la première région ne change pas ; ensuite, au-delà du niveau 65, chaque niveau coûte 11 % de plus.
- `essai-cout-bas` : la première région finit vers le niveau 37 à 40, ennemis abaissés ; chaque niveau coûte 1,3 % de plus.
- `essai-cout-bas-pouce` : le même, avec un coup de pouce après la première région. Chaque niveau de retard sur la
  moyenne des trois plus forts de l'équipe ajoute 20 % au gain (10 niveaux de retard : trois fois plus), sans faire
  gagner plus de 5 niveaux par combat ni dépasser l'équipe. Personne ne gagne moins qu'avant.
- `essai-cout-bas-pouce-doux` : 15 % par niveau de retard.
- `essai-cout-bas-prix` : le coup de pouce, ou le prix des jeux si cela aide plus. Sous le niveau de l'équipe, un niveau
  redemande l'expérience des jeux, sans le surcoût ; arrivé à ce niveau, il paie comme les autres.
- `essai-cout-bas-pouce-prix` : les deux ensemble. Mesuré le plus sûr (ci-dessous).

Pour y jouer, `?aventure=1&equilibre=<réglage>&sauvegarde=<partie>`, trois parties aux niveaux du robot, avec un nouveau
starter en retard : `johto-apres-kanto-bas` (2e région), `unys-cinquieme-region-bas` (5e), `paldea-derniere-ligue-bas`
(neuvième région, veille de la Ligue). Le bilan de combat dit à chaque retardataire « Rattrapage : expérience ×N » : N compte
ce qu'il a vraiment reçu, donc rien ne s'affiche quand le gain normal suffisait.

Mesure du 2026-12-26 : 18 parties de neuf régions par réglage (6 ordres de régions, 3 starters), nouveau starter niveau 5
à chaque région. L'équipe finit aux mêmes niveaux partout : 40, 55, 66, 76, 83, 89, 94, 98 et 100.

| Rejoint l'équipe (3 niveaux ou moins), sur 18 | 2e | 3e | 4e | 5e | 6e | 7e | 8e | 9e |
|---|---|---|---|---|---|---|---|---|
| `essai-cout-bas` | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `essai-cout-bas-pouce` | 18 | 18 | 16 | 9 | 6 | 0 | 0 | 2 |
| `essai-cout-bas-prix` | 18 | 18 | 18 | 18 | 18 | 18 | 15 | 13 |
| `essai-cout-bas-pouce-prix` | 18 | 18 | 18 | 18 | 18 | 18 | 18 | 18 |

Une partie d'`essai-cout-bas` s'arrête en 8e région : 12 défaites contre Popi. Les trois autres réglages finissent leurs 18.

Les autres réglages en pente servent de comparaison : ils réduisent l'expérience gagnée. Ils étalent la montée jusqu'au niveau 100 sur neuf régions. La
première région ne change pas ; ensuite chaque région tient dans une bande de niveaux, et l'expérience reçue est divisée :

- `essai-pente` : chaque niveau coûte une fois et demie le précédent, et la pente repart un peu plus haut à chaque région.
- `essai-pente-raide` : la même bande, chaque niveau coûte le double du précédent.
- `essai-pente-unique` : une seule pente pour toute l'aventure, chaque niveau un quart plus cher ; l'équipe finit par caler.
- `essai-pente-etroite` : la bande serrée du premier essai (6 niveaux sous l'équipe, Maître 3 sous elle), trop dure.
- `essai-pente-depart-fixe` : la bande part du niveau 69 quelle que soit la première région jouée.

Pour y jouer : `?aventure=1&equilibre=essai-pente&sauvegarde=hoenn-troisieme-region`, ou `marc-troisieme-region`, devant le
Maître. Kanto et Johto y sont finis.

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
  y compris entre deux combats d'une Arène ou de la Ligue. Il rentre par un chemin sans dresseur ni rival s'il y en a un.
- **Achats** : 8 balls tant que l'équipe n'est pas complète, 8 soins, puis l'objet d'évolution utile.
- **Dresseurs qu'on défie** (Paldea) : ceux qui valent son équipe ; tous, quand un réglage à coût croissant les relève.
- **Capacités** : il garde les plus puissantes, avec la précision et le bonus de type.
- **Défaite** : il s'entraîne contre des sauvages jusqu'à gagner 2 niveaux (moyenne des 3 plus forts), puis retente ;
  s'il dépassait déjà l'adversaire de 20 niveaux, il retente aussitôt.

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
