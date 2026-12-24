# Plan 255 : Aventure, première tranche jouable (Bourg Palette → Argenta, puis Azuria)

**Statut : in-progress** · Branche `aventure-jouable` · Lots 3, 4, 5 et le début du lot 6 de `docs/aventure.md`, en une
session longue et autonome (demande de l'humain du 2026-12-08 : avancer loin, tests et finitions rattrapés après).

## Ce que tu verras à l'écran

1. Nouvelle partie : le Professeur Chen te parle (boîte de dialogue avec portrait pixel art), tu choisis ton
   starter parmi trois, ton rival Blue prend le sien et te défie dans le labo.
2. Sur la carte de Kanto : rencontres sauvages sur les routes (« Chercher des Pokémon », ou un sauvage qui surgit en
   chemin, fuite possible), dresseurs posés sur les routes qui barrent le passage tant qu'on ne les a pas battus.
3. En combat, ton dresseur est sur la grille : il se déplace, peut être mis K.O. (il revient après quelques tours),
   utilise des Potions et lance des Poké Balls pour capturer ; le dresseur adverse soigne aussi les siens.
4. Après le combat : retour à la carte, expérience, montées de niveau, nouvelles capacités, évolutions, argent ;
   Centre Pokémon (soin, PC), Boutique (Potions, Poké Balls), défaite = retour au dernier Centre.
5. La trame : colis de Jadielle, Pokédex et Poké Balls de Chen, Forêt de Jade, Pierre et le Badge Roche qui ouvre
   la Route 3 ; si le temps le permet, Mont Sélénite (Team Rocket), rival au Pont Pépite, Ondine.

## Hors périmètre (volontaire)

Obéissance par badges, Méga-Évolution, SP réglables, pêche, Surf et autres verrous du lot 6 hors Route 3, objets de
combat autres que soin et balls, reprise d'un combat d'Aventure interrompu (`battle-resume` ne transporte pas les
niveaux), réseau. Pas d'e2e ni de test-writer (`feedback_aventure_light_gate`) ; tests unitaires du core seulement.

## Décisions de conception (défauts retenus, à contester en recette)

- **Dresseur = `PokemonInstance` avec un drapeau** (voie (b) de `idee-dresseur-unite-sur-le-terrain`) : définition
  synthétique `trainer` (type Normal, sans talent ni capacité, stats modestes), sprite `trainer-<id>`. Il ne compte
  pas pour la victoire ; K.O., il revient après 3 de ses tours à 50 % des PV (`decision-1214`, X = 3).
- **Deux nouvelles actions du core** : `UseItem` (portée 2, Potion / Super Potion / Antidote sur un allié) et
  `ThrowBall` (portée 4, sauvage seulement). Le sac fait partie de l'état de combat, par joueur.
- **Capture** : formule de la 3e génération (PV restants, taux de capture de l'espèce, bonus de ball et de
  statut), tirée par le PRNG du combat. Capturé = retiré de la grille, événement `PokemonCaptured`.
- **Sauvages** : 1 à 3 par combat selon la table de la route, un seul camp IA ; on gagne quand plus aucun n'est
  debout (K.O. ou capturé).
- **Expérience** : façon Multi Exp, au K.O. de chaque adversaire, `baseExperience × niveau / 7` (×1,5 contre un
  dresseur) pour chaque Pokémon non K.O. de l'équipe ; les six courbes officielles (`growthRate`). Nouvelle
  capacité au niveau : ajoutée s'il reste une place, sinon fenêtre « oublier laquelle ? ». Évolution par niveau en
  fin de combat, annulable.
- **Movesets des PNJ** : les 4 dernières capacités apprises par niveau, parmi celles que le moteur sait jouer.
- **Rencontres** : modèle arrêté (`idee-rencontres-volontaires-plutot-qu-aleatoires`), version minimale : chercher
  sur une étape = combat sûr ; traverser une étape = 10 % de chance d'un sauvage, avec « Combattre / Fuir ».
- **Dresseurs de route** : posés sur une étape ; l'étape est bloquée tant qu'ils ne sont pas battus (rival et
  verrous de trame pareil). Récompense en argent.
- **Cartes de combat** : les cartes existantes, choisies par lieu (route → herbe, forêt → `forest`, grotte →
  `cramped-cave`, arène → `simple-arena`) ; `question-ouverte-cartes-de-combat-du-solo` reste ouverte.
- **Trame** : étapes du canon façon Rouge Feu / Vert Feuille, textes courts écrits par nous, seuls les personnages
  de la trame parlent. Avatar épicène (`idee-avatar-joueur-genre-neutre-et-personnalisation`) : prénom choisi, sprite
  de Red en attendant le sien.
- **Portraits** : sprites de dresseurs de Pokémon Showdown (`decision-1233`), crédits des artistes dans le jeu.
- **Sauvegarde** : `localStorage`, versionnée, migrations, export / import d'un fichier JSON, sauvegarde auto après
  chaque événement (`decision-1208`).

### Ajustements de la relecture game-designer (retenus par défaut)

- Sauvages : 1 si l'équipe compte 1 Pokémon, 1 à 2 pour 2-3, 1 à 3 à partir de 4.
- Déploiement : au plus adversaires + 1 Pokémon contre un dresseur (min 2), sauvages + 2 contre des sauvages ; les
  premiers de l'équipe ; le banc gagne l'XP aussi.
- Labo : sacs vides des deux côtés ; perdre contre le rival fait avancer la trame. Sans Centre visité, la défaite
  ramène à Bourg Palette.
- Dresseur K.O. : 0 XP, 0 argent ; retour quand chaque adversaire vivant a joué 3 tours, sur sa case ou la plus
  proche libre. Niveau = le plus haut de son équipe ; bases PV 60, Déf 50, Déf. Spé 50, Vit 60 ; rang arrière.
- Sacs adverses finis (objets de pokefirered, sinon 2 Potions pour Pierre et le rival, rien pour les autres), un
  même Pokémon soigné au plus une fois par combat.
- Capacités explicites des champions et du rival quand les données en ont, sinon les 4 dernières apprises.
- Une capture rapporte l'XP d'un K.O. ; Fuir réussit toujours ; pas de rencontre en chemin si le plus haut niveau
  de l'équipe dépasse de 5 le maximum de la route.
- Combat sauvage : zones de départ rapprochées (6 à 8 cases).

## Chantiers

Les chantiers D et A tournent en arrière-plan (agents) pendant que Claude code C puis U.

### D. Données (agent `data-miner`, sonnet)
- D1. Tables de rencontres par route et salle (Routes 1, 2, 22, 3, 4, 24, 25, Forêt de Jade, Mont Sélénite),
  niveaux et taux de Rouge Feu / Vert Feuille (`pret/pokefirered`), clés = ids de `kanto-map.ts`.
- D2. Dresseurs de ces lieux, Pierre, Ondine, combats de Blue : équipe, niveaux, argent, classe → sprite.
- D3. Évolutions par niveau des 151.

### A. Assets (agents `asset-manager` puis `/dresseur`)
- A1. Portraits Showdown (Chen, héros, Blue, Pierre, Ondine, sbire Rocket, infirmière, vendeur, classes de
  dresseurs) empaquetés dans `trainer-portraits.png` + manifeste, crédits.
- A2. Icônes Poké Ball, Super Ball, Potion, Super Potion, Antidote, Colis, Pokédex dans le paquet d'icônes.
- A3. Empaqueter les sprites de grille déjà faits (Pierre, Ondine, Fillette, Gamin…) dans `sprites.bin`.
- A4. `/dresseur` pour les manquants : Blue, sbire Rocket, Scout, Montagnard, Attrape-insecte.

### C. Core
- C1. `core/src/adventure/progression` : courbes d'XP, gain, montée de niveau, capacités apprises, évolution,
  formule de capture ; tests unitaires.
- C2. Dresseur-unité, `UseItem`, `ThrowBall`, sac dans l'état, K.O. temporaire, règle de victoire, événements ;
  actions légales, replay ; IA : sauvages normaux, dresseur adverse par règle simple (soigner sous 35 %).

### U. Jeu
- U1. État d'Aventure et sauvegarde (équipe, PC, sac, argent, position, drapeaux, dresseurs battus), écran
  Aventure : Nouvelle partie / Continuer / Exporter / Importer.
- U2. Pont carte ↔ combat : `CombatSetup` d'Aventure (niveaux, PV, capacités, dresseurs), retour à la carte avec
  le résultat, écran de fin (XP, niveaux, captures, argent), défaite.
- U3. Interface de combat du dresseur : menu Objet / Poké Ball / Attendre, ciblage, lancer et capture animés.
- U4. Boîte de dialogue (portrait, nom, texte qui défile, choix) et moteur de trame (déclencheurs, conditions,
  drapeaux, étapes : parler, choisir, donner, combattre, soigner).
- U5. Carte : actions Chercher, rencontre en chemin, dresseurs et verrous affichés, Centre (soin, PC), Boutique,
  écrans Équipe et Sac.
- U6. Contenu : trame jusqu'à Pierre, puis Mont Sélénite, Pont Pépite, Ondine.

## Critères

- `pnpm typecheck` vert, tests du core verts.
- Une partie neuve se joue de Bourg Palette au Badge Roche sans console rouge ; la sauvegarde survit à un
  rechargement et à un export / import.
- Une capture réussie ajoute le Pokémon à l'équipe (ou au PC si 6).

## Avancement (2026-12-08)

Fait :
- Core : progression (courbes, capture gen 3, XP, capacités par niveau), actions de dresseur (`UseItem`, `ThrowBall`),
  dresseur K.O. et retour, IA du dresseur.
- Données : rencontres, dresseurs et évolutions de Kanto jusqu'à Azuria ; personnages de dresseurs ; 14 sprites
  de dresseurs empaquetés (Blue, Sbire Rocket, Scout, Campeur, Montagnard en plus) ; 18 portraits ; icônes d'objets.
- App : sauvegarde (`adventure/campaign/`), boîte de dialogue (`adventure/dialogue/`), trame et directeur
  (`adventure/story/`), panneaux Équipe/PC, Sac, Boutique, écran Aventure (Continuer, Nouvelle partie, Importer,
  Exporter), carte branchée sur la sauvegarde.
- Vérifié dans le navigateur : intro jusqu'au combat contre Blue, retour sur la carte avec bilan, colis à Jadielle,
  verrou du vieil homme, Pokédex et 5 Poké Balls au labo. Tests de la trame : `adventure/story/storyline.test.ts`.

Écarts au plan :
- Ids de sprites : `scout` est l'Attrape-insecte (Bug Catcher, nom RFVF « Scout »), `campeur` le Campeur.
- Zones de départ rapprochées en combat : fait (`adventure/campaign/close-spawn-zones.ts`).

Retours de recette de l'humain (2026-12-08), traités :
- Écran de fin refait en face-à-face : les deux camps côte à côte (buste, nom, équipe), vainqueur mis en
  avant, « Continuer » au lieu de « Retour au menu ».
- Choix du starter en fenêtre de cartes (portrait, nom, types) au-dessus de la boîte de dialogue.
- IA qui s'acharnait sur le dresseur : elle estimait ses dégâts comme contre un Pokémon, donc chaque coup
  lui paraissait un K.O. ; l'estimation vaut maintenant 1 coup et un coup sur un dresseur pèse 0,3 d'un coup
  sur un Pokémon.
- Objet grisé au labo : grisé tant que personne n'était blessé ; il s'ouvre désormais dès que le sac contient
  un objet de soin, la Potion apparaissant grisée faute de blessé.
- Placement (réponses de l'humain) : le dresseur se pose seul sur le point arrière de son camp
  (`adventure/campaign/trainer-rear-spot.ts`) ; les Pokémon restent en placement auto, le placement manuel avec
  bouton « auto » vient au plan suivant.

Deuxième recette de l'humain (2026-12-08) : panneau de victoire en face-à-face validé. Dix retours ouverts,
consignés au graphe (`node scripts/memory/query.mjs --type retour`, entités `retour-aventure-*`) : taille
constante du dialogue, objet en combat (orientation, animation, icône), sprites vendeur et infirmière, quêtes,
sauvegardes de test, expérience en fin de combat, entrée en combat et musique de victoire, menus (Exporter,
Équipe, Sac), blocage sur la carte, lancer et capture de Poké Ball.
