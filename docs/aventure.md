# Mode Aventure : base de connaissances

**Statut** : neuf régions, de Kanto à Paldea, jouables jusqu'à leur Ligue derrière `?aventure=1` ; pas encore ouvert au public. Dernière mise à jour : 2027-01-01.

Ce document rassemble tout ce qui a été dit, décidé, refusé et cherché sur le solo. Le détail et l'historique de
chaque point vivent dans le graphe de mémoire (`node scripts/memory/query.mjs --open <nom>`) ; ce fichier est le
point d'entrée lisible. Toute nouvelle décision ou idée va d'abord au graphe, puis se reporte ici.

**Comment lire** : trois niveaux, à ne jamais confondre (`feedback-ponderer-idees-vs-decisions`).

- **Arrêté** : l'humain l'a tranché nettement.
- **Idée** : ce qu'il aime ou imagine, sans décision (« je sais pas », « ça peut être sympa »).
- **Ouvert** : question posée, à discuter.

## Vocabulaire

- **Carte du monde** : celle où l'on se déplace avant d'entrer en combat (façon FFTA).
- **Carte de combat** : la grille tactique, les `.tmj`. Ne jamais dire « carte » tout court.

## Le cadre

Le jeu se scinde en deux modes qui partagent le moteur de combat mais pas leurs règles
(`idee-deux-modes-combat-libre-et-aventure`).

- **Mode Combat** : le jeu actuel. Parité au niveau 50 aujourd'hui, mais pas figé : Little Cup, tous au niveau 100
  et d'autres formats restent possibles (`decision-1213`).
- **Mode Aventure** : une campagne avec ses propres règles, niveaux compris. Le menu ne se réorganisera qu'une fois
  l'Aventure là.

## Arrêté

| Sujet | Ce qui est arrêté | Graphe |
|---|---|---|
| Sauvegarde | Campagne persistante. Export et import obligatoires ; sauvegarde en ligne (cloud) non prioritaire | `decision-1208` |
| Défaite | Retour au dernier Centre Pokémon (la pénalité reste ouverte) | `decision-1209` |
| Départ | Canon : le joueur commence avec son seul starter | `decision-1210` |
| Niveaux | Niveaux classiques avec expérience | `decision-1211` |
| Badges | Ils ouvrent les routes, comme dans les jeux ; un Pokémon venu d'une autre région obéit toujours | `decision-1358` |
| Niveaux | L'équipe finit ses régions vers 42, 55, 64, 72, 79, 85, 90, 94, 97, puis 100 ; les ennemis suivent les badges gagnés ailleurs, dans n'importe quel ordre, et un Pokémon en retard rattrape vite (`campaign/level-curve.ts`) | `decision-1358`, `decision-1401` |
| Changer de région | Dès la première Ligue gagnée, vers n'importe quelle région, sans finir celle où l'on est ; chacune attend comme on l'a laissée | `decision-1401` |
| Dresseur K.O. | Le dresseur sur la grille est vulnérable ; son K.O. ne fait pas perdre le combat ; il revient avec ses 3 coups, sur sa case ou la plus proche libre, quand chaque adversaire vivant a joué 3 tours ; K.O., il ne rapporte ni XP ni argent | `decision-1214`, `decision-1258` |
| Dresseur en combat | Un `PokemonInstance` marqué `isTrainer`, sans PV ni stats : 3 coups le sonnent. Il joue une fois par tour complet, après ses Pokémon. Il se pose seul sur le point arrière de son camp ; un coup sur lui pèse 0,3 d'un coup sur un Pokémon pour l'IA | `decision-1257`, `decision-1262` à `decision-1264` |
| Placement | Avant chaque combat, le joueur place ses Pokémon sur l'écran du mode Combat ; « Auto » les place et lance le combat. Dresseurs et adversaires sont déjà posés (plan 308, recette à faire) | `decision-1263` |
| Premier combat | Contre Blue au labo, raccourci (une attaque de dégâts et une de statut par camp, IA sans hasard) avec des bulles d'aide ; départ avec 2 Potions | `decision-1262` |
| Capacités | Listes par niveau de la génération la plus récente de chaque espèce (`reference/level-up-moves.json`), pour le joueur, les sauvages et les dresseurs ; un Pokémon de dresseur dont les quatre dernières n'attaquent pas échange la plus ancienne contre sa dernière attaque ; une évolution apprend les siennes sur la carte, juste après elle. Remplace Rouge Feu (`decision-1259`) | réponse du 2026-12-24 |
| Combats groupés | Les dresseurs d'un même lieu se battent ensemble, jusqu'à 6 Pokémon adverses contre 5 (plan 313) | réponse du 2026-12-24 |
| Combat perdu | Ni reprise ni Recommencer en Aventure | `decision-1261` |
| Après le combat | Tout se passe sur l'écran de combat : répliques, badge ou objet remis, puis le bilan, puis les capacités à apprendre (reposées sur la carte si la page se ferme avant la réponse) ; la carte ne garde que l'évolution, ce qu'elle apprend, et « Plus loin, un autre dresseur t'attend » (plan 311, recette à faire) | recette du 2026-12-11 |
| Bustes des dresseurs | 40×40, à l'échelle d'origine | `decision-1260` |
| Capture | Le dresseur lance la Poké Ball en combat. Il est sur la grille pour ça : lancer les balls et soigner | `decision-1215` |
| Dresseur dès le début | Le dresseur sur la grille fait partie de la première version jouable | `decision-1216` |
| Carte du monde | Une carte plate 2D avec des étapes cliquables, pas une scène iso. À terme, toutes les régions | `decision-1217` |
| Assets | Zéro scrupule : cartes officielles reprises telles quelles, assets de fan games repris, fan game non affilié affiché. Règle du dépôt inchangée : seul le paquet empaqueté est commité | `decision-1222` |
| Argent | Argent gagné sur les dresseurs, Boutiques Pokémon en ville | `decision-1218` |
| Équipe | 6 au maximum, un PC pour le reste, combats en 6 contre 6 par défaut | `decision-1219` |
| Sauvages | Groupes d'un à trois, et de temps en temps une horde de quatre à six, en deux familles, face à l'équipe entière. Un évolué, rare, mène parfois les siens ; les premiers stades restent la règle, pour le Pokédex. Leur niveau suit les badges, plus bas dans une horde | `decision-1220`, `decision-1414`, `decision-1415` |
| Objets de la carte | Repousse, Super Repousse et Max Repousse (20, 40 et 50 étapes sans être surpris), Miel (attire un évolué), en Boutique ; Flûte Blanche (hordes fréquentes) et Flûte Noire (un sauvage à la fois), offertes par le professeur à la moitié du Pokédex de deux régions. Ce qui agit se voit sous les boutons de la carte | `decision-1416` |
| Persistance | PV et K.O. restent d'un combat à l'autre jusqu'au soin | `decision-1221` |
| Entraînement | Seulement les SP (façon Pokémon Champions), pas d'IV ni d'EV, pas d'élevage ni d'œufs ; les SP doivent être faciles à régler | `decision-1223` |
| Mécanique extra | Seule la Méga-Évolution (malgré le manque d'assets) ; le Méga-Anneau vient à la troisième Ligue gagnée (à Kalos, Cornélius le promet), et les gemmes se trouvent dans chaque région : plans 334 et 345, choix par défaut non validés | `decision-1224`, `decision-1344` |
| Livraison | Dans `main`, lot par lot, derrière un verrou ; menu principal revu (Aventure ou Stade de Combat), bouton Aventure verrouillé « Bientôt », ouvert par `?aventure=1` (GitHub Pages, pas itch.io) | `decision-1227`, `decision-1229` à `decision-1231` |
| Grottes | Tracé en pointillés découpé en étapes, une salle par étape ; événements posés sur une étape (Team Rocket au Mont Sélénite) | `decision-1232` |
| Lieux traversés | En ligne droite (sauf boucle des Îles Écume et baie de la Grotte Taupiqueur) ; les deux entrées portent l'icône et comptent comme première et dernière salle, au moins une salle entre elles ; salles : Mont Sélénite 3, Grotte Sombre 3, Route Victoire 3, Îles Écume 5, Grotte Taupiqueur 4, Forêt de Jade 3 | `decision-1252`, `decision-1253` |
| Portraits | Sprites de Pokémon Showdown (pixel art, toutes régions), artistes crédités | `decision-1233` |
| Obstacles des CS | Verrous de carte ouverts par une étape de la trame, sans capacité ni Pokémon requis, valables pour toutes les régions | `decision-1234` |
| Entraîner le générateur | Non : jamais documenté sur carte AMD | `decision-1235` |
| Tracé des routes | Toujours en angles droits, alignées sur les axes, brisures autorisées (Grotte Taupiqueur) ; Souterrains retirés de la carte (pas de Pokémon) ; appliqué au plan 253, les grottes en pointillés au lot suivant | `journal-iterations-carte-du-monde` (2026-12-01) |
| Sprites des dresseurs | SpriteKiln depuis l'artwork officiel, 11 animations (dont deux assises) dont 4 au caractère du personnage ; pas pour les Pokémon (Méga-Dracaufeu Y jugé « pas ouf ») | `decision-1236` |
| Ouverture publique | Quand Kanto se joue de bout en bout, en accès anticipé ; ne jamais casser les sauvegardes quand une région sort | `decision-1228` |

## Découpage en lots

Chaque lot a son plan dans `docs/plans/` au moment de le lancer ; l'ordre peut bouger.

0. **Prototype de carte**, hors jeu (fait, P01 à P10) : Kanto juste, rendu et données fixés, repris au lot 2.
1. **Menu et verrou** (fait, plan 251) : menu principal Aventure / Stade de Combat, Aventure verrouillé « Bientôt »,
   ouvert par `?aventure=1`.
2. **Carte dans le jeu** (fait, plan 253) : écran de carte de Kanto, déplacement par destination désignée (clic,
   toucher, curseur clavier / manette), menu d'actions ; données dans `packages/data`, atlas empaqueté
   (`decision-1242` à `decision-1251`). Grottes et Forêt de Jade découpées en salles, une icône à chaque entrée
   (plan 254, `decision-1252` à `decision-1256`).
3. **Boucle de base** : rencontre sauvage sur une route, combat existant, retour à la carte ; sauvegarde versionnée
   avec export / import et migrations.
4. **Dresseur sur la grille** : soins et capture par Poké Ball.
5. **Vie de la campagne** : Centres Pokémon et défaite, persistance des PV et K.O., argent et boutiques.
6. **Progression de Kanto** : dresseurs de route, arènes et badges, routes bloquées puis débloquées ; verrou du
   Surf (CS Surf et badge), déjà décrit par le champ `unlock` des liaisons depuis le plan 253.
7. **Ouverture publique** de Kanto en accès anticipé ; puis Johto et les autres régions, comme des données en plus.

Déjà arrêté le 2026-09-16 : régions reprises telles quelles (Kanto d'abord), progression par badges sans histoire
à écrire, trajet qui prend du temps (Vol ne mène qu'aux villes déjà visitées, `decision-1403`), rencontres visibles sur la carte avant d'y entrer
(précisé par le plan 310, ci-dessous), rival et méchants qui se déplacent sur la carte, légendaires sans
mécanisme de fuite (`idee-aventure-carte-en-graphe-de-noeuds`, `idee-rencontres-volontaires-plutot-qu-aleatoires`,
`idee-pnj-mobiles-rivaux-et-team-rocket`, `idee-legendaires-errants-sans-mecanisme-de-fuite`).

**Rencontres visibles** (plan 310, codé, recette à faire) : environ une étape sur vingt porte un sauvage visible avant
d'y entrer. Le traverser ne déclenche rien ; s'y arrêter propose de le combattre. Traverser une étape vide surprend
Red une fois sur vingt (« Combattre » ou « Fuir »), sauf si l'équipe dépasse la route de plus de 5 niveaux. Il part une fois battu, capturé ou
fui, dès la fin du combat ; quitter pendant le placement le laisse en place, comme une défaite. Un rival, un dresseur,
un Ronflex ou un légendaire qui attend sur l'étape passe avant lui. Les étapes se renouvellent toutes les 5 victoires.

**Légendaires** (`decision-1366`) : seule la capture les fait partir. K.O., fuite ou défaite, le légendaire attend au même
endroit. Il a 5 niveaux de plus que le plus fort Pokémon de Ligue déjà battu, jamais moins que le sien, et commence avec un
cran de Défense, de Défense Spéciale et de Vitesse. Le mettre K.O. paie une fois, comme un Maître. Une espèce que deux
régions ont (Artikodin, Électhor, Sulfura, Mewtwo à Kanto et Kalos) attend dans chacune (`decision-1410`). Ceux que l'histoire exige
(Léviator rouge, Ho-Oh, Éthernatos) et les Pokémon ordinaires qui attendent seuls gardent leur niveau.
« Chercher des Pokémon » reste un combat sûr.

**Équipe, PC, Sac, Pokédex** (plan 348) : quatre écrans pleins à onglets, aux couleurs du constructeur d'équipe, ouverts
depuis la carte.
- **Équipe** : l'ordre se change en glissant un Pokémon, au doigt ou à la souris, ou par « Déplacer » à la manette.
  Sa fiche se règle sur place, ici comme au PC, avec les contrôles du constructeur d'équipe (`decision-1386`) : toucher
  une attaque la change à tout moment ; « Entraîner », dès une région finie, ouvre talent, nature et points de stats,
  chacun à son tour (`campaign/finished-regions.ts`). On essaie ce qu'on veut, le total s'affiche, rien ne change avant
  « Appliquer ». Les attaques se filtrent par origine : niveau, CT, œuf et maître (nos données ne séparent pas les deux
  derniers), avec leur niveau ou leur prix.
  Échap ou B sur la carte ouvre l'Équipe, d'où l'on sauvegarde, exporte ou quitte ; la carte n'a ni bandeau ni Retour.
- **PC** : une liste, avec recherche par nom ou type, filtres par type et génération, et quatre tris. Un Pokémon du PC se
  relâche après confirmation ; un favori (l'étoile de sa fiche), jamais.
- **Sac** : une poche par onglet, toujours rangée dans le même ordre, du plus faible au plus fort. Choisir un objet montre en vert, dans l'équipe, ceux à qui il sert ; les toucher le
  donne. Les Potions soignent ainsi entre deux combats, sans ranimer. Les statuts ne survivent pas au combat : leurs
  remèdes ne servent qu'en combat.
- **Pokédex** : offert par le Prof. Chen ; toutes les espèces du jeu, avec la progression de chaque génération et les
  filtres « Manquants » et « Capturés » : gris une fois vu, en couleur une fois capturé. La fiche donne aussi le cri, les
  lieux, la condition d'évolution et le nombre de captures. Il s'ouvre sur la génération de la région. Description,
  taille et poids se lisent une fois le Pokémon capturé (textes : `scripts/build-pokedex-texts.ts`). Une espèce est vue
  quand un combat contre elle se termine : ni l'apercevoir sur la carte, ni quitter pendant le placement ne compte.

**Équipe trop forte pour la route** : au-delà de cinq niveaux d'écart, seuls des Pokémon jamais capturés se montrent sur la
carte (`decision-1380`).

**Affluence** (`decision-1392`) : les tribunes se remplissent avec les badges de la région, de quelques curieux à la première
Arène jusqu'à la foule de la Ligue (`attendanceOf`, `journey.ts`).

**Combats de nuit** : un combat prend la lumière de l'heure de la carte du monde (`journey.ts`).

**Surnoms** (`decision-1391`) : facultatifs et discrets. Un clic sur le nom, dans la fiche de l'Équipe ou du PC, le change ;
rien n'est proposé à la capture, et le combat garde le nom de l'espèce.

**Compléter le Pokédex** (`decision-1387`, `decision-1389`, `decision-1390`, `decision-1394`) : toutes les espèces du jeu se trouvent, et un
test le garde (`obtainable-species.test.ts`). Ce que les tables des jeux ne donnent pas (pêche, autre version, œufs) est
dans `added-encounters.ts`, aux mêmes étapes. À la moitié de la génération, le professeur de la région donne un autre
starter et les dons « un seul au choix » (fossiles, Dojo) se rouvrent ; le dernier starter attend la Ligue. La génération
complète, ses fabuleux se montrent dans leur région ; l'écran du Pokédex dit combien il en reste et où aller.
Un starter, un don ou un légendaire relâché revient tant qu'une de ses évolutions manque au Pokédex.

**Robot de test** (plan 315) : `pnpm adventure:robot` joue Kanto du starter à Mewtwo sans écran, avec les vraies règles
et la vraie sauvegarde, et rend un rapport : blocages, défaites, niveaux par étape, récompenses jamais données.
Johto (plan 322) : `--region johto --until <badge>`, `--sweep` pour ramasser aussi le facultatif. Hoenn
(plan 326) : `--region hoenn`, jusqu'à Kyogre. Sinnoh (plan 328) : `--region sinnoh`,
jusqu'à Heatran. Changer de région :
`--write-saves <dossier>` garde les parties finies, `--save <partie.json> --region <l'autre>` repart de l'une d'elles, et
`--fresh-team` n'y joue que le nouveau starter.

## Lignes rouges

- **Rester canon** : pas de Fakemon, pas d'évolutions inventées, pas de nouvelles capacités, pas de nouveaux types
  (`decision-1222`).
- **Jamais de Téracristal ni de Dynamax**, pour aucun mode, même comme exemple (`feedback-jamais-teracristal-ni-dynamax`).
- **Pas de scénario complet ni de monde sur mesure** : la narration vient de la structure et des comportements.
- **Pas d'élevage** (`decision-1223`).

## Idées (rien de décidé)

- **Des personnages importants dans le public** (humain, 2026-12-29) : champions et Maître assis aux grands matchs. Un
  visage de plus coûte 2,5 à 4,5 Mo de mémoire graphique et un dessin par image.
- **Un sprite à soi pour les champions et dresseurs de toutes les régions** : à faire de toute façon, les classes les plus
  croisées d'abord ; en attendant, ils empruntent l'un des sprites existants (`trainer-characters.ts`).
- **Une seule carte du monde**, sans travailler région par région ; entre deux régions, un trait avec des rencontres
  possibles. Les îles Orange peuvent y figurer (`idee-aventure-carte-en-graphe-de-noeuds`).
- **Voyager en volant** d'une région à l'autre pendant que la carte défile, comme dans la vidéo vue par l'humain
  (`decision-1222`, `reflexion-2026-11-09-sp-temtem-champions-et-vol-entre-regions`).
- **La carte du monde suit la vraie géographie** : chaque région s'inspire d'un lieu réel (Kanto, Johto, Hoenn,
  Sinnoh : Japon ; Unys : New York ; Kalos : France ; Alola : Hawaï ; Galar : Royaume-Uni ; Paldea : péninsule
  Ibérique). Beaucoup de fans ont fait une carte de ce genre.
- **Rendu HD-2D** de la carte du monde et des décors, repères : Gamma Emerald et Dott.
- **Une carte du monde détaillée et jolie en pixel art**, quitte à la générer : les cartes de fans trouvées sont jugées « hyper moches », elles ne servent qu'au placement des régions.
- **La terre hors des régions vient des vrais continents** ; l'échelle d'ensemble reste à régler, peut-être en
  masquant les distances par des nuages.
- **Des grandes zones plutôt qu'un seul planisphère** : Japon, Europe, Unys, Alola, chacune à son niveau de zoom.
  Changer de zone est une ellipse (survol des nuages, bateau). Le joueur ne voit jamais le monde entier. À la vraie
  échelle, Paldea fait environ 16 fois Kanto et Unys à peu près autant que Kanto.
- **Une carte vivante** : eau, vent, arbres, ombre des nuages animés ; météo et jour / nuit peut-être. Elle se rend
  donc par calques séparés (fond, routes, villes, étapes, arbres).
- **Voyager en bateau, en avion, en train** entre les lieux.
- **Se déplacer plus vite sur la carte** : la course du plan 253 (Maj, clavier seul) a été retirée en recette
  (2026-12-01). La **bicyclette est à l'essai, pas validée** (plan 336, branche `bicyclette`) : reçue là où chaque jeu
  la donne, elle double la vitesse sur les chemins déjà parcourus, et on en descend d'un bouton. Red se
  dessine à vélo là où il roule. Alola prête Tauros et Paldea Koraidon, qui y remplacent la Bicyclette (`decision-1409`).
- **Permis de Vol** (plan 349, `decision-1403`, `decision-1408`) : un permis par région, au badge qui autorise Vol dans
  ses jeux, pour voler vers ses villes déjà visitées ; un permis entre régions à la première Ligue, qui ouvre le
  planisphère. Chaque région a son porteur ; le voyage montre décollage, traversée et atterrissage.
- **Routes bloquées** que le joueur débloque au fur et à mesure, pour sentir la progression.
- **Expérience par action** façon FFT (ça varie le jeu). Repli si trop complexe : comme Pokémon (expérience au K.O.,
  Multi Exp.) (`decision-1211`).
- **Évolution en plein combat**, avec retour à 100 % des PV comme un boost rare (penchant, pas tranché).
- **Le grind, l'humain aime bien** : dans Final Fantasy il fallait grinder pour être plus fort.
- **Apprendre ou réapprendre des capacités** : boutiques, un sage, des CT, peut-être avec un coût, peut-être comme
  Pokémon Champions.
- **Économie** : montée de niveau bridée, prix des objets ajustés, argent à farmer pour débloquer : simples idées.
- **Régler les SP** : par des objets, ou par une interface où changer ses SP a un coût, comme Pokémon Champions.
  Pas d'objets qui retirent 10 points. Pokémon cache ces valeurs, c'est dommage. Piste Temtem.
- **Méchants** : un pseudo fil rouge par région les déclenche (Team Rocket à Kanto), sous forme d'une suite d'états
  posée sur la carte, sans dialogue (`idee-team-rocket-fil-conducteur-sans-scenario`).
- **Histoires annexes et fin de jeu officielles** de chaque région, reprises sur notre carte (`idee-reprendre-les-regions-telles-quelles`).
- **Légendaires** : certains se déplacent sur la carte, d'autres attendent à un endroit précis.
- **Tutoriels** : le début de la campagne en sert, et un tutoriel de combat à part existera aussi
  (`idee-tutoriel-replay-commente`).
- **Avatar du joueur** : un seul personnage androgyne, que le jeu ne genre jamais (dialogues en tournures épicènes) ;
  choix du nom, personnalisation par les couleurs et quelques accessoires ; ses sprites se feront par `/dresseur`
  (`idee-avatar-joueur-genre-neutre-et-personnalisation`). À faire avant de sortir l'Aventure : Red n'est que provisoire.
- **Héros des jeux en rivaux ou en boss** (Red, Flora…), à rediscuter (`idee-heros-canon-rivaux-ou-boss`).
- **Sprites des dresseurs d'abord** (joueur, dresseurs, champions), dans la perspective de Mystery Dungeon : les
  sprites GBA sont écartés (autre perspective, jambes cachées). Références de perspective : planches de FFTA et
  Tactics Ogre (Pokémon Conquest écarté) ; environ 75 à 100 images cohérentes par personnage
  (`idee-sprites-dresseurs-iso-par-generation`). Méthode arrêtée (`decision-1236`) : SpriteKiln depuis l'artwork
  officiel, par le skill `/dresseur` ; Red, Pierre, Ondine et Major Bob validés. Red se voit sur la grille du bac à
  sable, en décor derrière son équipe (plan 252) : ancrage, 8 directions et réactions validés en recette.
- **Les portraits de tous les personnages de la licence**, à récupérer (`idee-portraits-personnages-de-la-licence`).
- **Dresseur sur la grille partout dans l'Aventure** : contre les sauvages (soigner, capturer) et en duel contre
  dresseurs et champions, où l'adversaire soigne aussi ; jamais dans le Stade de Combat. Penchant du 2026-11-11, pas
  arrêté : à condition de savoir produire les sprites iso animés de tous les dresseurs et champions
  (`idee-dresseur-unite-sur-le-terrain`).
- **Combats multiples en solo** (2026-12-08) : surtout du 2 contre 1, mais aussi un bot allié, du 2 contre 2 ou du
  3 contre 3 ; en mode difficile, le Conseil des 4 affronté d'un coup, comme un défi.
- **Icônes d'aide sur la carte du monde** : événement ici, revenir ici, prochaine étape là
  (`idee-icones-de-quete-sur-la-carte-du-monde`).
- **Petits Pokémon décoratifs sur la carte** (Taupiqueur près de la Cave Taupiqueur, Pokémon des montagnes), sans
  charger : la carte doit rester minimaliste et simple (`idee-petits-pokemon-decoratifs-sur-la-carte`).
- **Plus tard, ne pas proposer** : défi du jour, puzzles tactiques, conditions de victoire alternatives
  (`feedback-ne-plus-proposer-defi-du-jour-ni-puzzles`).

## Ouvert

- **Pénalité de défaite** : perdre de l'argent, possible ; perdre l'expérience gagnée pendant le combat, hésitation
  (un Pokémon pourrait presque « désévoluer ») (`decision-1209`).
- **Fin de jeu intéressante** : après le niveau 50, Pokémon n'est plus que du grind ; s'inspirer de FFT et des autres.
- **Le plan de jeu du solo** : enchaînement des événements, quête principale, mécaniques, dialogues, choix du starter
  et de la région de départ. La trame est celle du canon façon Rouge / Bleu (Pokédex, arènes, quelques missions
  comme le colis ou Léo), sans histoire en plus et avec peu de texte : seuls les personnages de la trame parlent,
  pas les dresseurs. Rival : se balade, ou posé aux endroits du canon en bloquant un chemin
  (`question-ouverte-trame-du-solo-quete-dialogues-starters`).
- **Fin de Kanto** (proposition du 2027-01-02, rien de codé) :
  1. Blue reprend l'Arène de Jadielle, que Giovanni a quittée, et s'y affronte (Or/Argent, Let's Go).
  2. Mewtwo à la Grotte Azurée, déjà en place ; à la sortie, Green défie le joueur (Let's Go).
  3. Blue et Green battus, le Prof. Chen attend à Bourg Palette : son combat resté dans les données de Rouge et Bleu
     sans servir, avec Tauros, Noadkoko, Arcanin, Léviator et un starter de Kanto (le starter évolué que ni le joueur
     ni Blue n'ont pris), niveaux relevés par la courbe. C'est le dernier combat de Kanto.
  4. Red reste à Johto, au Mont Argenté (Or/Argent), une fois l'avatar du joueur refait : aujourd'hui le joueur a
     l'apparence de Red. Le lieu manque sur la carte de Johto.
  5. Les îles Sevii (Rouge Feu) en lot à part : nouveaux lieux, carte du monde et cartes de combat à dessiner.
  Il faut un sprite et un portrait pour Green, un sprite pour le Prof. Chen (il marche avec celui de Red).
  Les 153 Maîtres Dresseurs de Let's Go sont écartés : un duel par espèce, trop répétitif en combat tactique.
  État des autres régions : Kalos a déjà AZ à la parade d'Illumis et Serena à Batisques ; Kanto et Johto sont les deux sans combat de
  dresseur nouveau après la Ligue.
- **Les cartes de combat du solo** : garder les cartes actuelles, en faire une par lieu, les refaire, ou les générer
  de façon procédurale (l'humain y croit moins) (`question-ouverte-cartes-de-combat-du-solo`).

## Itérations sur la carte du monde

Chaque essai est archivé hors git dans `assets-src/references/aventure/poc-carte/iterations/vNN-<sujet>/` (script et
image), et on repart toujours d'une itération existante. Ce que l'humain a aimé ou non à chaque itération est consigné
dans `journal-iterations-carte-du-monde`, à relire avant d'en lancer une nouvelle. Direction artistique : tuiles
officielles Game Boy Advance d'abord, sprites Mystery Dungeon, sans se fermer aux autres jeux (`decision-1226`).

État, méthode et leçons en un seul endroit : `methode-carte-du-monde-lecons-des-iterations`. En bref :
- **Structure en cours d'essai** : des grandes zones (Japon, Europe, Unys, Alola), chacune à son zoom ; Japon soudé
  au centre, Paldea sur toute la péninsule et soudée à Kalos, vraie terre sans contenu sous des nuages.
- **Fait dans le jeu** : le Japon d'un seul tenant (Kanto, Johto, Hoenn, Sinnoh), ses routes, son train et ses bateaux. Un
  clic sur un lieu ouvert d'une autre région y mène Red, sans vol (decision-1388). L'Europe se tient de même (Galar,
  Kalos, Paldea), reliée par deux bateaux et un train ; Unys et Alola ont chacune leur zone. Aucun bord visible :
  une mer sans fin autour du Japon, d'Unys et d'Alola ; à l'est et au sud de l'Europe, les vrais pays voisins
  disparaissent sous les nuages (decision-1398, decision-1400).
- **D'une zone à l'autre** : le planisphère (« Monde »), une fois le permis international reçu (plan 349).
- **Ce qui marche** : Natural Earth pour les côtes réelles, relief réel des tuiles Terrarium d'AWS, une seule rampe
  de couleurs d'altitude pour les régions et la vraie terre, côtes recalculées depuis la hauteur, calques séparés.
- **Ce qui a été rejeté** : tuiles collées sans détourage, montagnes et rochers en sprites semés au hasard, décor
  sans donnée derrière, continents écrasés, régions japonaises flottant en mer.
- **Ordre** : structure, puis décor, puis animations.

## Ce que disent les recherches

Toutes du 2026-11-09, faites par des sous-agents ; « non vérifié » dans le graphe quand une page n'a pas pu être relue.

### Défaite, expérience, évolution (`reflexion-2026-11-09-defaite-xp-evolution-tactical`)

- Quatre façons de gérer la défaite : recharger (Fire Emblem, FFT), réessayer en gardant l'expérience (Triangle
  Strategy, FFTA), revers dans le monde (Pokémon : Centre et argent), échec de partie avec héritage (Into the Breach).
- FFT donne l'expérience par action réussie, selon l'écart de niveau. Pièges : farmer en se tapant entre alliés ;
  remèdes : rien sur une cible trop faible ni sur un soin inutile, malus par tour.
- Presque aucun jeu ne fait évoluer en plein combat (exceptions : Pokémon UNITE, Digimon Survive).

### Niveau des ennemis et fin de jeu (`reflexion-2026-11-09-niveaux-ennemis-et-end-game`)

- A, plafond par badge (Radical Red, Unbound, Tactics Ogre Reborn). B, niveaux fixes par zone (Écarlate / Violet,
  Fire Emblem, Or / Argent). C, ennemis qui suivent le joueur (Oblivion, reconnu comme une erreur). D, bande par
  région et synchronisation vers le bas (Final Fantasy XIV, Guild Wars 2, Arbre de Combat).
- Or / Argent puis Kanto, le cas le plus proche du nôtre : Kanto trop facile, saut brutal vers Red.
- Fin de jeu ailleurs : jobs de FFT, compétences par l'équipement et lois de FFTA, Item World de Disgaea, Palais des
  Morts de Tactics Ogre ; Pokémon normalise ses installations au niveau 50 ; Run & Bun supprime le grind.

### SP, Temtem, vol entre régions (`reflexion-2026-11-09-sp-temtem-champions-et-vol-entre-regions`)

- Pokémon Champions : 66 SP, 32 max par stat ; ajouter un point coûte, le retirer est gratuit.
- Temtem : valeurs d'entraînement visibles, réglables à tout moment par des objets ±1 à ±100 et un « mixeur » qui
  règle tout dans un écran.
- La vidéo de vol vue par l'humain : https://x.com/ranbpa0/status/2111264296433078614 (repris sur YouTube :
  https://www.youtube.com/watch?v=lf5VAiuZ6mE). Identifié depuis : voir la section suivante.

### Vol entre régions et carte du Japon (`reflexion-2026-11-09-vol-entre-regions-et-carte-du-japon`)

- La vidéo de vol est le projet perso de @ranbpa0, sur la décompilation pokeemerald : un overworld continu de
  plusieurs régions assemblées, survolé sur le dos du Pokémon de l'équipe. Pas de nom, pas de ROM publique, une
  bêta annoncée « d'ici quelques mois ».
- Sa carte du Japon en style Town Map GBA (4096 × 3850) place Sinnoh, Kitakami, Kanto, Johto, Hoenn, Sevii et les
  régions de Pokémon Ranger ; elle contient aussi des régions de fan games (Naljo, Rijon, Tunod…), non canon pour nous.
  https://pbs.twimg.com/media/HTHVrTQbEAAWaN8.jpg?name=orig
- Autres cartes de fans du Japon : PokeJapan Map (2023) https://i.redd.it/dwl86layyrwb1.png , kyuweftea (2025)
  https://i.redd.it/vxthiqk2pdee1.png .
- Copies locales, hors git : `assets-src/references/aventure/`.

### Cartes des régions (`reflexion-2026-11-09-sources-cartes-regions`)

- Aucune carte de région libre de droits. Les jeux décompilés (dépôts `pret` : pokefirered, pokeemerald,
  pokecrystal, pokered) donnent la position exacte des villes et des routes. Kanto a déjà été réassemblé et son
  graphe (38 lieux, 41 liaisons) en est sorti juste.
- Pas de carte officielle unique du monde ; Bulbapedia documente les équivalents réels des régions.

### Fan games (`reflexion-2026-11-09-inventaire-fan-games`)

- Aucun fan game n'a une vraie carte du monde de toutes les régions canon. Le plus large : Pokémon Fire Ash, 9 régions
  (Kanto, Johto, Hoenn, Sinnoh, Unys, Kalos, Alola, Galar, îles Orange) reliées par Vol, téléportation et bateau.
- Voyage entre régions ailleurs : PokeMMO (un pirate dans chaque port), Pokémon Crossroads (par les Centres Pokémon),
  Emerald Extended Cut (un continent unique, mais 103 Pokémon ajoutés).
- Sources d'assets : décompilations `pret` et pokeemerald-expansion, PokeAPI/sprites, EeveeExpo, veekun.
- Nintendo retire surtout ce qui fait du bruit (gros pic de téléchargements, date de sortie annoncée).

### Trame de Kanto, grottes, portraits (`reflexion-2026-11-11-trame-kanto-grottes-portraits`)

Rapport complet hors git : `assets-src/references/aventure/recherches/2026-11-11-trame-grottes-portraits.md`.

- La trame de Rouge / Bleu tient en 27 étapes, qui se réduisent à 13 verrous (Pokédex, Pierre, Coupe, Passe Bateau,
  Thé aux gardes, Scope Sylphe, Poké Flûte, Bicyclette, Surf, Force, Clé Secrète, 7 puis 8 badges) et 8 combats de
  rival. Environ 300 à 350 boîtes de dialogue obligatoires en tout.
- Grottes : Mont Sélénite 3 cartes, 12 dresseurs, 1 événement ; Grotte 2 cartes, 15 dresseurs ; Cave Taupiqueur
  3 cartes, aucun dresseur, facultative.
- Fil sans texte ailleurs : un marqueur « prochaine étape », des PNJ-verrous à condition visible, peu de personnages
  récurrents (rival, Giovanni).
- Portraits : aucun jeu pixel homogène couvrant toutes les régions. Pokémon Showdown (environ 1500 sprites 80×80,
  toutes régions, pixel art) ; Pokémon Masters EX (1007 bustes 256×256, rendu 3D) via Bulbagarden Archives.

### Trame de Kanto dans les remakes (`reflexion-2026-11-11-trame-kanto-et-remakes`)

Rapport complet hors git : `assets-src/references/aventure/recherches/2026-11-11-trame-remakes.md`.

- Rouge Feu / Vert Feuille : mêmes verrous que Rouge / Bleu, plus du facultatif (îles Sevii, Thé gratuit, Memorydex).
- Let's Go : Techniques Secrètes données par des PNJ sans badge, conditions d'entrée d'arène (un type, un niveau,
  un nombre d'espèces), rival ami (Trace) qui guide, Jessie et James récurrents.

### Références de sprites de dresseurs (`reflexion-2026-11-11-references-sprites-dresseurs`)

Rapport et 11 images hors git : `assets-src/references/aventure/recherches/` et `sprites-dresseurs/`.

- Aucun sprite d'humain au style Mystery Dungeon n'existe (SpriteCollab : Pokémon seulement) : il faudra les produire.
- Gabarit de format : les Pokémon humanoïdes de Mystery Dungeon (Gallame, Lucario, Charmina), 8 directions
  réellement dessinées, cadres de 24×48 à 32×56.
- Pokémon Conquest n'a pas d'humains sur la grille ; FFTA et Tactics Ogre restent à voir (sites fermés aux agents).
- Piste de l'agent : un mannequin humain rendu aux 8 angles, le générateur ne servant qu'à habiller et styliser.

### Générer des sprites cohérents (`reflexion-2026-11-11-generation-sprites-bonnes-pratiques`)

- Aucun générateur ne tient seul des dizaines d'images cohérentes : la cohérence vient d'une structure (modèle 3D
  rendu sous 8 angles, squelette de pose), le générateur habille.
- Post-traitement : générer en grand, détourer, puis réduire sur une grille et une palette partagées
  (`proper-pixel-art`, `unfake`), retouche dans Pixelorama.
- Premier essai proposé : test A (générateur seul, image-à-image depuis un concept) contre test B (mannequin Mixamo
  rendu par Blender aux 8 angles), jugés sur planche.

### Entraîner le générateur au pixel art (`reflexion-2026-11-11-fine-tune-lora-pixel-art`)

- Un module LoRA de style Mystery Dungeon, entraîné sur nos 151 espèces (10 360 images distinctes), est la piste
  sérieuse ; jamais documenté sur une carte AMD : test de 50 pas d'abord.
- Pixel perfect visé par construction : canevas 64×64 agrandi ×8, une couleur par cellule, palette imposée.
- Le module dérive de sprites CC BY-NC : privé, jamais distribué ni commité.

### Comparatif de trois méthodes sur Red (2026-11-11, `idee-sprites-dresseurs-iso-par-generation`)

Planche, tableau et animations hors git : `assets-src/references/aventure/sprites-dresseurs/comparatif/`.

- FLUX.2 klein + module pixel-art-sprite, sur une pose de Gallame : le rendu le plus proche de Mystery Dungeon ;
  la vue de face donnée en référence aux autres directions améliore la cohérence, mais la marche ne tient pas
  (deux pas presque identiques) et les yeux restent illisibles à 30 px.
- SDXL + Pixel Art XL : ignore la direction demandée et se réduit mal à 30 px. Écarté.
- SpriteKiln : 8 directions cohérentes par construction, attente et marche complètes en vrai pixel, en quelques
  secondes sur le processeur. Défauts : visage minuscule sous la casquette, modèle écrit de tête et jugé
  « bizarre ». Prochain essai : son mode « depuis une illustration » (`ref prep`, `ref compare`).
- Scripts de ces essais, dans `assets-src/poc-sprites/` : `conversion_pmd.py` (image générée vers le gabarit PMD,
  trois tons par matière, contour noir fermé), `grille.py` (réduction à une grille), `reduire.sh` (détourage et
  palette imposée), `voxel_red.py` (Red en voxels par le code, rejeté : « Minecraft »).

### SpriteKiln depuis l'artwork (2026-11-12, `decision-1236`)

Remplacé pour les dresseurs par PixelLab, style à grosse tête (`decision-1357`, `docs/plans/346-dresseurs-pixellab.md`).
Cette partie décrit les dessins encore dans le jeu.

Fiches animées et modèles hors git : `assets-src/references/aventure/sprites-dresseurs/` (`fiche-<id>-animations.gif`,
`spritekiln-<id>/`).

- Ce qui a fait la différence : partir de l'artwork officiel en pied (Poképédia), proportions élancées et
  épaules étroites (pas de grosse tête « chibi »), yeux peints et calés sur la grille de pixels, tête figée sur
  les images tenues. Le détail est dans `assets-src/poc-sprites/regles-dresseurs.md`.
- Taille sans l'ombre : Red et Ondine 28-29 px, Pierre 32 px, Major Bob 36 px, au-dessus de Machopeur.
- Coût mesuré : en un coup (une seule image regardée, contrôles en texte), environ 7 min et 170 000 jetons par
  personnage ; une relecture de directeur artistique automatique multiplie le coût par quatre environ.
- Les yeux restent la limite : le visage fait 6 à 8 px de large ; quatre expressions sont prêtes (normaux,
  plissés, ouverts, colère).
- Pokémon : Méga-Dracaufeu Y fait d'une traite se reconnaît mais paraît maigre, délavé et lisse à côté du
  Dracaufeu PMD ; écarté.

## Références visuelles et liens

- **Pokémon Gamma Emerald** (repère n°1 de l'humain) : https://undreamedpanic.itch.io/gamma-emerald-ea ; entretien
  sur ses choix HD-2D : https://www.youtube.com/watch?v=HymB8NJzSFQ . Aucun code ni asset récupérable.
- **Dott** (repère n°2, accepte des commandes) : Bourg Palette https://www.youtube.com/watch?v=c9QmaCrT8Vk , Carmin
  sur Mer https://www.youtube.com/watch?v=fMJcgiyFOps , Rosalia https://www.youtube.com/watch?v=Ijj-pAitQfg , FFTA
  en HD-2D https://www.youtube.com/watch?v=rltW3W4KFW8 .
- **Pokémon Fire Ash**, tour de Kanto à Galar : https://www.youtube.com/watch?v=sPDrTxxkVPc
- **Pokémon Unchosen**, Kanto tactique : https://eeveeexpo.com/threads/9519/
- **OpenMon**, technique proche de la nôtre : https://mickaelvanhoutte.github.io/openmon/
- **Chaîne d'Ayrei**, veille sur les fan games : https://www.youtube.com/@ayrei1503 (`idee-sources-fan-games-chaine-youtube-ayrei`).

Lire une vidéo YouTube : `python3 ~/Documents/claude-assistant/scripts/youtube-transcrit.py <lien> <sortie.json>`,
jamais par un navigateur (`feedback-videos-youtube-par-transcrit-local`).
