# Plan 256 : 2e génération (Johto, n° 152 à 251) dans le mode Combat

**Statut** : done (recette approfondie et gate full verts le 2026-12-08 ; intégration dans main par l'orchestrateur ; C2 et E reportés)

**Ouvert le** : 2026-12-08.
**Bloque la release ?** : non (à arbitrer : la 2e génération est la cible de la prochaine release).

## Ce que tu verras à l'écran

- Dans le sélecteur de Pokémon (onglet « Gen 2 », déjà présent mais vide), les espèces de Johto apparaissent avec
  leur portrait, leur nom FR et leurs types ; on peut les mettre dans une équipe et les jouer en combat.
- Chaque espèce arrive avec un jeu de capacités déjà fourni (de 25 à 95 selon l'espèce) et son talent de base ;
  les talents ou capacités pas encore codés n'apparaissent pas dans les menus.
- Les évolutions croisées avec Kanto fonctionnent : Nostenfer, Mentali, Noctali, Leuphorie, Pikachu avec Pichu, etc.
  Nosferalto, Évoli ou Onix ne sont alors plus des « dernières évolutions » (Évoluroc).
- Le téléchargement de départ grossit d'environ 24 Mo (les sprites des 100 espèces s'ajoutent à `sprites.bin`).

## Inventaire (script `/tmp/claude-1000/s/262932780966/scratchpad/gen2/inventory.ts`, sortie `out.json`)

Référence : `packages/data/reference/pokemon.json` (100 espèces, dexNumber 152 à 251, aucune forme à part).
Le chargeur (`load-pokemon.ts`) donne à chaque espèce : learnset (niveau + CT + tuteur, en remontant la chaîne
d'évolution) ∩ clés de `tacticalOverrides` (512 capacités codées), et le **premier** talent seulement.

| Mesure | Valeur |
|---|---|
| Espèces Gen 2 dans la référence | 100 (54 sans pré-évolution, 46 évolutions) |
| Espèces avec 4 capacités jouables ou plus aujourd'hui | 98 (minimum hors exceptions : Qulbutoké 8, puis Debugant 25) |
| Espèces sous le seuil de 4 | 2 : Zarbi (0, sa seule capacité est Puissance Cachée) et Queulorior (1, seulement Gribouille) |
| Capacités des learnsets Gen 2 non codées | 35 (34 hors Téra Explosion) |
| Talents des 100 espèces (tous emplacements) non codés | 18 (114 talents codés au total dans le jeu) |
| Espèces dont le talent de base (celui du chargeur) n'est pas codé | 6 : Limagma, Volcaropod, Yanma, Qulbutoké, Octillery, Tyranocif |
| Espèces jouables sans aucun code à écrire | 92 (100 moins les 6 ci-dessus, Zarbi, Queulorior) |
| Kanto : espèces dont le talent de base n'est pas codé (précédent) | 0 : le roster ne fait jamais entrer une espèce au talent muet |

Capacités manquantes (nombre d'espèces Gen 2 qui les ont) :

| Capacité (id) | Esp. | Type | Cat. | Puiss. | Note |
|---|---|---|---|---|---|
| Téra Explosion (tera-blast) | 78 | normal | spé | 80 | liée au téracristal : hors jeu, à exclure du comptage |
| Représailles (payback) | 18 | ténèbres | phy | 50 | double si le lanceur agit après la cible |
| Spore Coton (cotton-spore) | 6 | plante | statut | | Vitesse -2 |
| Éruption (eruption) | 4 | feu | spé | 150 | puissance selon les PV restants |
| Harcèlement (infestation) | 4 | insecte | spé | 20 | piège 4-5 tours |
| Vent Féérique (fairy-wind) | 4 | fée | spé | 40 | sans effet |
| Tourmente (torment) | 4 | ténèbres | statut | | pas deux fois la même capacité |
| Puissance Cachée (hidden-power) | 3 | normal | spé | 60 | type variable (sans IV dans le jeu) |
| Cotogarde (cotton-guard) | 3 | plante | statut | | Défense +3 |
| Vent Argenté (silver-wind) | 2 | insecte | spé | 60 | 10 % de tout monter |
| Poing Comète (comet-punch) | 2 | normal | phy | 18 | 2 à 5 coups |
| Frustration (frustration) | 2 | normal | phy | | dépend du bonheur (inexistant) |
| Retour (return) | 2 | normal | phy | | dépend du bonheur (inexistant) |
| Ombre Portée (shadow-sneak) | 2 | spectre | phy | 40 | priorité |
| Fil Toxique (toxic-thread) | 2 | poison | statut | | Vitesse -1 et poison |
| Échange Psy (psycho-shift) | 2 | psy | statut | | transfère le statut |
| Fracass’Tête (head-smash) | 2 | roche | phy | 150 | recul 1/2 |
| Astuce Force (power-trick) | 2 | psy | statut | | échange Attaque et Défense |
| Vindicte (comeuppance) | 2 | ténèbres | phy | | renvoie 1,5 fois les dégâts |
| Glas de Soin (heal-bell) | 2 | normal | statut | | soigne l'équipe |
| Feu Sacré (sacred-fire) | 2 | feu | phy | 100 | 50 % de brûlure |
| Les 14 à une espèce | 1 | | | | Parabocharge, Larme à l’Œil, À la Queue, Neigeux de Mots, Double Laser, Hyperceuse, Multitoxik, Partage Force, Aiguisage, Octazooka, Cadeau, Triple Pied, Lait à Boire, Aéroblast |

Talents manquants (tous emplacements ; « base » = talent utilisé par le chargeur) :

| Talent (id) | Esp. | Espèces |
|---|---|---|
| Herbivore (sap-sipper) | 5 | Marill, Azumarill, Girafarig, Cerfrousse, Écrémeuh |
| Chanceux (super-luck) | 3 | Togepi, Togetic, Cornèbre |
| Miroir Magik (magic-bounce) | 3 | Natu, Xatu, Mentali |
| Plus (plus) | 3 | Wattouat, Lainergie, Pharamp |
| Lunatique (moody) | 3 | Rémoraid, Octillery, Queulorior |
| Coloforce (huge-power) | 2 | Marill, Azumarill |
| Armumagma (magma-armor) | 2 | Limagma, Volcaropod (base) |
| Crachin (drizzle) | 1 | Tarpaud |
| Turbo (speed-boost) | 1 | Yanma (base) |
| Farceur (prankster) | 1 | Cornèbre |
| Marque Ombre (shadow-tag) | 1 | Qulbutoké (base) |
| Télépathe (telepathy) | 1 | Qulbutoké |
| Light Metal (light-metal) | 1 | Cizayox (nom FR de la référence à vérifier) |
| Contestation (contrary) | 1 | Caratroc |
| Pickpocket (pickpocket) | 1 | Farfuret |
| Cherche Miel (honey-gather) | 1 | Teddiursa (sans effet en combat) |
| Ventouse (suction-cups) | 1 | Octillery (base) |
| Sable Volant (sand-stream) | 1 | Tyranocif (base) |

Objets tenus emblématiques de Gen 2, absents de `itemHandlers` (117 codés) : Vive Griffe (quick-claw), Boule Fumée
(smoke-ball), Jus de Baie (berry-juice), Pièce Rune (amulet-coin), Grelot Zen (soothe-bell), Pierre Stase
(everstone), Écaille Draco (dragon-scale), Améliorator (up-grade), Œuf Chance (lucky-egg), Multi Exp (exp-share),
Bracelet Macho (macho-brace), les huit encens (Mer, Bizarre, Roc, Vague, Fleur, Plein, Veine, Pur) et Baie Oran
(oran-berry). Utiles en combat : Vive Griffe, Boule Fumée, Jus de Baie, Baie Oran ; le reste est d'évolution ou
d'argent, sans effet en combat tactique. Déjà codés : Restes, Lentilscope, Roche Royale, Poudre Claire, Bandeau,
Poudre Métal, Masse Os, Balle Lumière, Poireau, Poing Chance, tous les objets de type (Eau Mystique, Charbon…).

Évolutions croisées avec Kanto :

| Pré-évolution Kanto | Évolution Gen 2 |
|---|---|
| Nosferalto | Nostenfer |
| Ortide | Joliflor |
| Têtarte | Tarpaud |
| Évoli | Mentali, Noctali |
| Ramoloss | Roigada |
| Onix | Steelix |
| Insécateur | Cizayox |
| Hypocéan | Hyporoi |
| Porygon | Porygon2 |
| Leveinard | Leuphorie |

Pré-évolutions Gen 2 d'espèces Kanto (8 liens) : Pichu → Pikachu, Mélo → Mélofée, Toudoudou → Rondoudou,
Debugant → Kicklee et Tygnon, Lippouti → Lippoutou, Élekid → Élektek, Magby → Magmar. Debugant mène aussi à
Kapoera (Gen 2). Le code gère déjà le passage « dernière évolution » (`final-evolution-stage.ts`) sans édition.

## Sprites PMDCollab (fait)

- 100 espèces sur 100 présentes dans SpriteCollab, 100 portraits ; sonde `sprites-probe.json` (scratchpad `gen2/`).
- Ajoutées à `scripts/sprite-config.json` (100 entrées en fin de liste, 252 au total), extraites par
  `pnpm extract-sprites <noms>` dans `assets-src/sprites/pokemon/` (partagé, hors git) : 23,8 Mo d'atlas.
- Animations clés (Idle, Walk, Attack, Hurt, Sleep) : présentes pour les 100. Charge et Saut : 100/100.
- Sans animation Tir (Shoot) : Pichu, Togepi, Togetic (repli sur Attack, comme déjà géré).
- Sans animation de K.O. (Faint) : 68 sur 100, comme 123 des 152 sprites Kanto : c'est l'état normal du pipeline.
- `pack-sprites` lancé au lot A : il empaquette les 100 entrées, Zarbi et Queulorior compris.

## Découpage proposé

Chaque lot est livrable seul ; A est le seul qui change l'écran, B à F agrandissent ce que A a ouvert.

| Lot | Contenu | Volume | Espèces jouables après |
|---|---|---|---|
| A | Roster sans code neuf : 92 entrées dans `playable-pokemon.ts`, `pnpm pack-sprites`, `pnpm data:update:skip-fetch` (noms FR/EN/ES), picker, recette des movepools | 92 entrées, 3 commandes, 0 capacité, 0 talent | 92 |
| B | Talents de base manquants : Sable Volant, Armumagma, Turbo, Marque Ombre, Ventouse | 5 talents (+ tests de mécanique pure) | 98 |
| C1 | Capacités simples (effet déjà exprimable avec les briques existantes, à confirmer au cadrage) : Représailles, Spore Coton, Éruption, Harcèlement, Vent Féérique, Cotogarde, Vent Argenté, Poing Comète, Ombre Portée, Fil Toxique, Fracass’Tête, Glas de Soin, Feu Sacré, Parabocharge, Larme à l’Œil, Double Laser, Hyperceuse, Multitoxik, Aiguisage, Octazooka, Lait à Boire, Aéroblast, Frustration, Retour | 24 capacités | 98 (movepools plus riches) |
| C2 | Capacités à mécanique nouvelle ou à décision de design : Tourmente, Puissance Cachée (débloque Zarbi), Échange Psy, Astuce Force, Vindicte, À la Queue, Neigeux de Mots, Partage Force, Cadeau, Triple Pied | 10 capacités | 99 (Zarbi) |
| D | Talents des autres emplacements : Herbivore, Chanceux, Miroir Magik, Plus, Lunatique, Coloforce, Crachin, Farceur, Télépathe, Light Metal, Contestation, Pickpocket, Cherche Miel (sans effet) | 13 talents | 99 |
| E | Cas particuliers : Queulorior (entrée `custom` à la manière de Métamorph, ou Gribouille réel) ; Zarbi s'il n'est pas fait en C2 | 1 à 2 espèces | 100 |
| F | Objets de combat Gen 2 : Vive Griffe, Boule Fumée, Jus de Baie, Baie Oran | 4 objets | 100 |

Ordre conseillé : A (visible tout de suite), puis B, puis C1 + C2 selon l'envie, D, E, F au fil des recettes.
Un lot de capacités passe par `move-pattern-designer` (ciblage tactique) avant `test-writer`.

## Décidé avec l'humain (2026-12-08)

1. Marque Ombre et Ventouse : interprétations tactiques du lot B validées telles quelles.
2. Périmètre de la release 2G : lots C1 (21 capacités), D (13 talents), F réduit aux objets de combat de Gen 2
   (Vive Griffe, Baie Oran), plus Frustration et Retour. 98 espèces jouables.
3. Frustration et Retour : puissance fixe 102 (valeur maximale des jeux récents), faute de bonheur.
4. Reportés après la release : les 11 autres capacités de C2 (Représailles, Tourmente, Puissance Cachée,
   Astuce Force, Échange Psy, Fil Toxique, À la Queue, Cadeau, Hyperceuse, Multitoxik, Neigeux de Mots) et le
   lot E. Zarbi, Queulorior, Gribouille et Puissance Cachée sont absents de Champions (« Past ») : ils restent
   hors roster. Idée de l'humain pour Gribouille : la copie reste acquise en solo (Aventure), elle ne dure que le
   combat en compétitif.
5. Téra Explosion hors périmètre (pas de téracristal). Poids de `sprites.bin` (63,4 Mo) accepté pour la 2G.
6. Formes : la 2G n'a aucune forme qui change le gameplay (formes régionales hors périmètre, Zarbi et Pichu
   Troizépi cosmétiques, différences mâle/femelle ignorées). Les formes à gameplay (Morphéo, Deoxys, Arceus)
   se décident avec la 3G et la 4G.

7. Farceur : les capacités de statut du porteur coûtent 25 % de CT en moins (la priorité n'existe pas sur la
   grille).
8. Vive Griffe : quand le porteur finit son tour, 3 chances sur 16 que le coût en CT du tour soit divisé par deux
   (l'objet s'affiche).
9. Plus : Atq. Spé ×1,5 si un allié à 2 cases au plus (rayon de Magné-Contrôle) a Plus ou Moins.

10. Recette : Aéroblast passe en cible unique à portée 1-4 (canon « any ») au lieu d'une ligne de 4 ;
    Éruption en zone de rayon 2 autour du lanceur (alliés compris) au lieu du cône ; Parabocharge garde sa
    zone de rayon 1.

## Critères de fin (par lot)

- A : `loadData()` charge 92 espèces de plus sans erreur ; chacune a au moins 4 capacités et un talent codé ; noms
  FR présents dans les trois fichiers i18n ; portrait et sprite visibles dans le sélecteur et en combat sur un
  échantillon ; gate `/ci-gate full` vert.
- B à F : chaque capacité, talent ou objet a un test de mécanique pure dans le core et apparaît dans le catalogue de
  l'équipe sans l'étiquette « non implémenté ».

## Fait

### Lot A (commit `wip: 2G lot A`)

- 92 espèces ajoutées en fin de `packages/data/src/playable/playable-pokemon.ts` (bloc Gen 2, ordre du Pokédex,
  avant Dummy), ids lus par script dans `reference/pokemon.json`.
- `pnpm pack-sprites` : `sprites.bin` passe de 35,8 à 63,4 Mo (60,4 Mio), `portraits.png` et le manifeste suivent
  (manifeste reformaté par Biome comme avant). `sprite-config.json` commité avec.
- `pnpm data:update:skip-fetch` : noms FR/EN/ES des espèces ajoutés aux trois `pokemon-names.*.json`. Écart au
  plan : le worktree n'avait pas de `packages/data/.cache` ; copié depuis le checkout principal (gitignoré). La
  régénération réécrit `fetchedAt` de `champions-status.json` : remis à sa valeur, rien d'autre ne change.
- Vérification par script (`loadData()`) : 92 espèces chargées, chacune avec au moins 25 capacités et un talent
  codé, noms présents dans les trois langues.
- Test mis à jour : le tirage graine 4242 de `slot-state.test.ts` (le vivier de dernières évolutions change).

### Lot B (commit `wip: 2G lot B`)

- 5 talents dans `ability-definitions.ts` : Sable Volant (`weatherAutoSetter` Tempête de Sable 5 tours, comme
  Sécheresse), Armumagma (bloque le gel, comme Ignifu-Voile), Turbo (Vitesse +1 en fin de tour du porteur).
- Marque Ombre, interprétation tactique : même verrou d'adjacence que Piège Sable (`isArenaTrapped`, un ennemi
  adjacent ne peut plus se déplacer, il peut attaquer), mais sans l'exemption des Pokémon qui volent ou
  lévitent ni de Fuite. Exemptés : type Spectre, autre porteur de Marque Ombre (canon), Gaz Inhibiteur,
  Carapace Mue.
- Ventouse, interprétation tactique : le porteur résiste à tout déplacement forcé causé par un ennemi, les
  équivalents du changement forcé sur la grille : recul (Draco-Queue, Coud'Krâne), renvoi au spawn
  (Hurlement, Cyclone, Projection) et éjection du Carton Rouge (la carte reste alors sur son porteur). Cassable
  par Brise Moule. L'IA ne prévoit plus de poussée sur lui. Champ `resistsForcedDisplacement` sur
  `AbilityHandler`, helper `core/src/battle/forced-displacement.ts`.
- Descriptions de Marque Ombre et Ventouse réécrites dans `description-overrides.ts` (le texte officiel parle de
  fuite et de changement), `abilities.json` régénéré.
- Tests : `plan-256-talents.integration.test.ts` (15 cas, 5 talents) et `forced-displacement.test.ts` (4 cas).
- 6 espèces ajoutées : Yanma, Qulbutoké, Limagma, Volcaropod, Octillery, Tyranocif. 98 espèces Gen 2 jouables,
  250 entrées au roster (Dummy compris). Exclues : Zarbi (seule capacité Puissance Cachée), Queulorior (seule
  capacité Gribouille).
- Test mis à jour : `BattleEngine.integration.test.ts` attend 250 espèces (il était rouge depuis le lot A).
- `docs/abilities-system.md` : une ligne par talent dans le tableau des précisions.

### Lots C1, D et F réduit (commit `wip: 2G lots C1, D, F`)

- 23 capacités dans `overrides/tactical.ts` (bloc « Plan 256 »), ciblage par `move-pattern-designer` :
  Spore Coton (zone r1), Éruption (cône 1-3), Harcèlement (portée 2, piège), Vent Féérique et Vent Argenté
  (cône 1-3), Cotogarde, Feu Sacré (portée 2, pas de Dash), Fracass'Tête, Glas de Soin (équipe r2), Ombre
  Portée (Dash 2), Poing Comète, Vindicte (riposte ×1,5), Aéroblast (ligne 4, critique élevé), Aiguisage,
  Double Laser (ligne 3), Lait à Boire, Larme à l'Œil (portée 3), Octazooka (portée 3), Parabocharge (zone
  r1, drain), Partage Force (nouvel effet `PowerSplit`, miroir de Partage Garde), Triple Pied, Frustration et
  Retour (puissance 102 dans `balance-v1.ts`). Un test positionnel par capacité dans `core/src/battle/moves/`.
- 13 talents : Herbivore, Chanceux, Lunatique, Miroir Magik, Plus, Coloforce, Cherche Miel (sans effet),
  Contestation, Crachin, Farceur, Light Metal, Pickpocket, Télépathe. Champs neufs d'`AbilityHandler` :
  `critStageBonus`, `reflectsStatusMoves`, `invertsStatChanges`, `statusMoveCtMultiplier`, `ignoresAllyMoves` ;
  Plus dans `core/src/battle/plus-system.ts`. Farceur : coût CT des statuts ×0,75 (facturation, aperçu et
  timeline par la même fonction), immunité Ténèbres gardée.
- Objets : Vive Griffe (`ctHalveChance` 3/16, tirage déterministe, absent de la timeline prédictive car aléatoire)
  et Baie Oran (10 PV à mi-vie).
- Descriptions adaptées (Farceur, Plus, Télépathe, Vive Griffe) dans `description-overrides.ts`, `abilities.json`
  et `items.json` régénérés, 13 lignes dans `docs/abilities-system.md`, note CT dans `docs/game-design.md`.
- Tests : `plan-256-lot-d.integration.test.ts` (26 cas) et 23 fichiers de capacités.
- Laissé de côté, consigné dans `.claude/deferred-findings.md` : dégel du lanceur par les capacités de feu ;
  l'IA ignore Herbivore, Miroir Magik, Télépathe et le rabais de Farceur ; Light Metal non cassable par Brise
  Moule ; Contestation n'inverse pas Intimidation, Cognobidon, Malédiction, Acupression ni les baies.
- Inventaire relancé : 0 talent non codé, 0 talent de base manquant.

### Recette (approfondie, validée le 2026-12-08)

- Les 6 scénarios sont validés par l'humain : espèces de Johto en combat, talents du lot B, capacités C1
  (Aéroblast en cible unique 1-4, Éruption en zone r2, Parabocharge en r1, sons), Farceur et Vive Griffe,
  Plus, Miroir Magik, Télépathe, Baie Oran.
- Anomalie corrigée : les points de tempo du menu ignoraient le rabais de Farceur, alors que le moteur le
  facturait déjà. Ils se lisent maintenant sur le coût réel (`ctTempoOfCost`).

### À valider par Michaël

Relevés par la relecture du 2026-12-08, sans effet sur la release :
- Miroir Magik passe avant Protection : un porteur qui se protège renvoie quand même Cage-Éclair (dans les
  jeux, Protection passe d'abord). Défaut proposé : garder, c'est le comportement de toutes les capacités
  de statut filtrées par talent.
- Les fichiers de test des capacités déclarent leurs propres fabriques (`player`, `foe`, `setup`), ce que
  `.claude/rules/tests.md` interdit, comme une centaine de fichiers déjà sur main. Défaut proposé : écrire
  l'exception dans la règle plutôt que déplacer cent fichiers.

### Reste pour clore la release 2G

- `/ci-gate full`, e2e après push (orchestrateur).
- Reportés : C2 (11 capacités) et E (Zarbi, Queulorior).
