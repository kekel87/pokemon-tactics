# Système IA — Pokemon Tactics

> Architecture, pipeline de scoring, et niveaux de difficulté.

## Architecture

Le système IA est composé de 3 couches, toutes dans `packages/core/src/ai/` :

```
BattleEngine.getLegalActions()     ← actions légales (Move, UseMove, EndTurn)
         │
         ▼
    scoreAction()                  ← score chaque action (action-scorer.ts)
         │
         ▼
    pickScoredAction()             ← choisit parmi les meilleures (scored-ai.ts)
         │
         ▼
BattleEngine.submitAction()        ← exécute l'action choisie
```

Le `AiTeamController` (renderer) orchestre le tour complet : il boucle sur ce pipeline
jusqu'à `EndTurn`.

⚠️ **Ce n'est plus vrai depuis le plan 214** : le pipeline n'est plus entièrement commun. Certains
volets sont désormais des **capacités** activées par palier (`AiCapabilities`), et un **filet
anti-boucle** (`repetition-guard.ts`) peut dévier le choix final. Voir « Niveaux de difficulté ».

## Pipeline de scoring

### 1. Collecte des données (`scoreAction`)

Pour chaque action légale, le scorer collecte :

- **Le Pokemon actif** : position, moves, PP restants
- **Les ennemis vivants** : position, HP, types
- **Les alliés vivants** : position (pour le friendly fire)

### 2. Scoring par type d'action

#### UseMove (attaque / buff / debuff)

**Self-targeting (buffs)** — traitement séparé :
- Score = `statChanges` (1) si ennemi proche, `statChanges × 3` si ennemi loin (>2 tiles)
- Logique : se buffer quand on ne peut pas encore frapper

**Attaques (power > 0)** :
1. Calcule les **tiles affectées** via `estimateAffectedTiles()` (miroir simplifié de `resolveTargeting`, sans Grid)
2. Filtre les ennemis **réellement touchés** (position sur une tile affectée)
3. Si aucun ennemi touché → **score = -1** (l'IA ne tire jamais dans le vide)
4. Pour chaque ennemi touché :
   - **Kill potential** : si `estimateDamage.min >= HP restants` → `killPotential` (10). Sinon → `(dégâts max / HP max) × killPotential × 0.5`
   - **Type advantage** : `effectiveness > 1` → +`typeAdvantage` (3). `< 1` → malus
   - **Cible dresseur** (Aventure) : un coup estimé à 1 de dégâts (`estimateDamage`, `readNaiveDamage`) et un score multiplié par `TRAINER_TARGET_SHARE` (0,3), aussi dans l'anticipation d'attaque (`decision-1264`)
5. **Friendly fire** : -30% de `killPotential` par allié dans la zone d'effet
6. **Effets secondaires** : +`statChanges × 1.5` pour les debuffs ennemis, +`statChanges` pour les statuts
7. **Ring-out par recul** (`scoreKnockbackRingOut`, moves à `EffectKind.Knockback` — Draco-Queue, Coud'Krâne, Draco-Charge) : pour chaque ennemi touché, `BattleEngine.predictKnockback` calcule l'issue (déplacement, glissade sur glace, chute, terrain létal) depuis la position **actuelle** de l'attaquant. Issue `lethal` (chute mortelle ou terrain létal) → `killPotential` (×1.5 si la cible est `highestThreatEnemy`). Sinon → dégâts directs + bonus `fallDamage / maxHp × killPotential × 0.5`. Un allié qui serait éjecté à mort → **malus dur** `-killPotential`. Depuis le plan 172, l'IA se repositionne aussi exprès pour préparer/éviter un ring-out — voir § Positionnement ring-out (A3/A4) ci-dessous
8. **Faux-KO / immunité transverse** (Volet A, plan 160) : avant de créditer un KO plein (`estimate.min >= currentHp`), si `survivesLethalHit(target)` (porteur Ceinture Force/Fermeté à PV pleins, Bandeau, Baie Sitrus non consommée) → dégradé en crédit dégât partiel (cap `(currentHp-1)/maxHp`). Si `isImmuneToMoveType(target, move)` (move Sol vs Lévitation/Ballon/volant effectif) → dégât/efficacité = 0. Appliqué dans `scoreDamagingMove`, `evaluateAttacksFromPosition`, `scoreOhko`, `scoreKnockbackRingOut`.
9. **Sacrifice / Self-KO** (Volet B, plan 160) : Explosion/Destruction/Explo-Brume (coût de suicide déduit du score, annulé si `wouldKoUs`, ×1.5 si un KO touche `highestThreatEnemy`), Souvenir (valeur ∝ dégât adverse potentiel de la cible, ×1.5 si menace n°1), Tout ou Rien (dégâts prédits = PV actuels, KO → `killPotential` net du coût), Vœu Soin (ciblage tuile via `occupantAt` — revive un allié KO à `killPotential × 0.5`, soigne un blessé proportionnellement, coût de suicide déduit comme pour Explosion, garde-fou si tuile vide/ennemi/allié plein), Lien du Destin / Rancune (outil de désespoir valorisé seulement si `wouldKoUs`).
10. **Lock-in multi-tour** (Volet C, plan 160) : bonus/malus additif sur les moves à `lockIn` — malus d'engagement standard, quasi nul pour Brouhaha (bonus AoE + anti-sommeil), bonus de continuité croissant pour Ball'Glace (`RolloutStreak` déjà engagé).
11. **Priorité / timing** (Volet D, plan 160) : Bluff pondéré par la menace (`highestThreatEnemy` ×1.5, `wouldKoUs` ×2.5) au lieu du bonus `statChanges` forfaitaire ; Coup Bas bonus `killPotential` sur la menace n°1 ; charge-réaction — Mitra-Poing réduit si `anyEnemyCanStrike`, Bec-Canon bonus si risque de charge, Carapiège découragé si `!anyEnemyPhysicalStriker`. **Attaques en deux tours** (plan 305) : le tour de préparation est noté comme la meilleure frappe possible depuis la case actuelle (`aimsOnceCharged`), × 0,5 puisque la cible peut s'écarter, × 0,9 si l'attaque cache un Pokémon qui serait mis K.O. ; aucun adversaire à portée = jamais jouée.
12. **Dégâts utilitaires** (Volet E, plan 160) : Croc Fatal (`HalveTargetHp`, dégâts = moitié des PV actuels, jamais un KO plein), Ruse bonus si la cible a une défense active (Protection/Détection), Anti-Air bonus sur cible aéroportée ignorant la Gravité, Poursuite ×2 dégâts si la cible est prise de dos (`directionFromTo` = orientation cible).
13. **Manip talent** (Volet F, plan 160) : Suc Digestif/Soucigraine valorisés via `abilityNeutralizeValue(effectiveAbilityId(target))`, Imitation via le gain `abilityCopyValue(cible) − abilityCopyValue(soi)`, Échange symétrique — garde-fou négatif si le gain net est nul ou défavorable.
14. **Buff / statut** (Volet G, plan 160) : Bâillement pondéré par la menace de la cible (garde-fou si la cible ne peut pas dormir), Acupression self-cast (routage corrigé, décroissant avec les crans déjà posés), Vol Magnétik valorisé via `bestGroundThreatFraction` (fuite d'une menace Sol identifiée).
15. **Grille** (Volet H, plan 160) : Par Ici / Poudre Fureur bonus de back-setup (un allié offensif peut frapper le dos d'un ennemi exposé, `getFacingZone`), Après Vous valorise la meilleure frappe disponible de l'allié promu, Interversion valorisée comme esquive défensive quand elle éloigne de la menace n°1.
16. **Field global** (Volet I, plan 160) : `scorePostFieldGlobal` (Gravité/Zone Étrange/Zone Magique — nombre de cibles affectées en zone × `setterDurabilityMultiplier`), `scoreTailwind` valorisé par le nombre d'alliés vivants × `positioning` (bug de routage corrigé — était injouable).
17. **Phazing** (Volet J, plan 160) : `scorePhazing` — par ennemi éjecté, bonus `positioning` + `statChanges × sommeStagesPositifs` (déni de setup), ×1.5 si la cible est la menace n°1. Compatible Projection (dégâts + éjection).
18. **Move-copy** (Volet K, plan 160) : `scoreCallMove` — Blabla Dodo valorisé seulement si le lanceur est endormi, Mimique/Photocopie valorisés via l'efficacité de type du dernier move résolu, Métronome valorisé à un niveau conservateur (`typeAdvantage × 0.5`).
19. **Types, stats brutes, capacité copiée** (plan 306, `scoreReshaping`) : Détrempage, Conversion, Conversion 2, Copie-Type, Camouflage, Partage Garde, Partage Force, Astuce Force et Copie sont essayées sur des copies (`engine.outcomeOf`), puis notées selon ce qu'un échange de coups avec les adversaires proches y gagne (`exchangeBetween`, `ai/exchange.ts`) ; sous 5 % de PV gagnés, jamais jouées. L'objet et le talent adverses pas encore connus sont retirés des copies, voisins compris. Un nouveau type qui rendrait la case du lanceur mortelle est refusé. Facile, qui n'estime pas les dégâts, reste à 0. À côté : Ten-Danse (`scoreImposeAbility`), Échange Psy (`scoreTransferStatus`), À la Queue (`scoreActLast`), Queulonage (`scoreGiveSubstitute`).

20. **Météo** (plan 278, `ai/weather-advantage.ts`) : ce que gagne le camp du lanceur sur l'autre en remplaçant la météo en place (types d'attaque, talents connus, précision, défenses, dégâts de tempête). Nul ou négatif → jamais jouée ; nul aussi sous Ciel Gris connu ou si un lanceur plus lent tient la météo. Duel avec et sans : 127 à 113 sur 240 parties, neutre.
21. **Coups multiples** (plan 278) : `estimateDamage` additionne les coups. Le K.O. se juge sur `min` (pire tirage), la valeur hors K.O. sur `likely` (tirage moyen), jamais sur `max`.

22. **Force Nature** (plan 343, `ai/move-as-played.ts`) : notée comme l'attaque qu'elle devient sur la case du lanceur, ou sur celle où il irait, avec son propre coût en CT. Les renvois (Riposte, Voile Miroir, Fulmifer) restent à 0 : quatre réglages, aucun gain, l'adversaire ne frappe pas dedans. Pourquoi l'IA ne joue jamais telle capacité : tableau du plan 343.

#### Pondération CT — heuristique KO-protégé (plan 165)

Le scorer est **greedy monoronde** (pas de lookahead) : le CT (Charge Time, coût de temps d'une action)
était totalement ignoré du scoring jusqu'au plan 165. Un premier essai naïf (plan 068 étape 2,
`score *= CT_REFERENCE_COST / ctCost` appliqué à tout le score) avait produit des combats **>5000 tours**
en charge : la division frappait aussi la composante KO, un KO lent devenait moins bien noté qu'un chip
rapide, aucun camp ne retirait de menace → drag.

**Formule retenue** — un KO retire une menace *définitivement* (step-change), il garde donc sa pleine
valeur quel que soit son coût CT ; seul le chip/utilitaire (un débit) est pondéré par le tempo :

```
ctFactor(move) = min(1, CT_REFERENCE_COST / computeMoveCost(move.pp, move.power, move.effectTier))
                 // CT_REFERENCE_COST = 500 (coût minimum) → cost 500 = 1.0, 900 = 0.55
                 // min(1, …) : ne pénalise que les coûts > 500, jamais de bonus

finalScore =
  securesKo ? rawScore                  // KO (dégât direct OU ring-out létal) : jamais divisé
            : rawScore <= 0 ? rawScore  // scores négatifs/nuls : pas de re-scaling
                            : rawScore * ctFactor
```

`damageScore × ctFactor` reste proportionnel aux **dégâts-par-CT** (`damageScore ∝ ratio de PV infligé`,
donc `damageScore × ref/cost ∝ ratio/cost`) : un move qui inflige plus n'est pas injustement pénalisé,
ses dégâts supérieurs sont déjà dans `damageScore`.

Implémentation (`action-scorer.ts`) : const `CT_REFERENCE_COST = 500` + fonction `applyCtWeight(score,
securesKo, move)`, appliquée en sortie du **chemin générique** de `scoreUseMove` (assemblage final des
points 1-19 ci-dessus). `securesKo` est accumulé depuis `scoreDamagingMove` (dégât direct, `estimate.min
>= currentHp`) et `scoreKnockbackRingOut` (issue `lethal`).

**Hors périmètre v1** (branches à `return` anticipé, scoring bespoke conservé tel quel, non pondéré CT) :
OHKO (Guillotine…), Explosion/Destruction, Tout ou Rien, Souvenir, Vœu Soin, Croc Fatal, Balance/Effort,
Transform, Buée Noire, stat-manip, self-buffs (`scoreSelfMove`), moves alliés (`scoreAllyTargetMove`).

Validé par un scénario de charge dédié 6v6 CT (`scenarios/ct-scoring-anti-drag.scenario.test.ts`, 8 seeds) :
83 à 303 actions par combat (plafond garde-fou fixé à 1000, largement sous le drag historique >5000).

#### Move (déplacement)

1. **Positionnement** : gain de distance (réelle, BFS) vers l'ennemi le plus proche × `positioning`
2. **Distance réelle (BFS)** : `engine.computePathDistances` remplace `manhattanDistance` ; un seul parcours par case sert tous les ennemis. Un ennemi derrière un obstacle infranchissable retourne `Infinity` → l'IA ne se déplace plus vers des positions sans issue.
   **Fallback Manhattan** : quand `computePathDistances` retourne `Infinity` pour *tous* les ennemis (équipes séparées par un terrain infranchissable), `closestDistanceToEnemies` bascule sur la distance Manhattan. L'IA continue de se repositionner au lieu de rester figée.
3. **Aversion terrain dangereux** : si la tile de destination est Magma ou Lava, et que le Pokemon n'est pas immun (`isTerrainImmune`), la destination est pénalisée de `DANGEROUS_TERRAIN_PENALTY = 8`. Le marais, qui ralentit et empoisonne sans plus, ne coûte qu'un demi-pas, et rien à un Pokemon qui a déjà un statut majeur, que son objet protège (Grosses Bottes, Baie Pêcha, Baie Prine) ou que son talent met à l'aise avec le poison (Soin Poison, Rage Poison, Garde Magik, Cran, Pied Véloce, Écaille Spéciale) : plus cher, une bande de marais entre deux équipes les immobilise toutes les deux. Les Pokemon immuns (ex: Fire/Flying sur Lava, Water/Flying sur DeepWater, Steel sur Swamp) ne sont pas pénalisés — et peuvent physiquement traverser ces terrains (voir `getImmuneTerrains` dans `terrain-effects.ts`). Cette pénalité couvre l'aversion **défensive** (l'IA évite de s'exposer elle-même) ; le pendant **offensif** — pousser un ennemi vers un ring-out (chute du Mur, glissade sur glace, terrain létal) — est couvert séparément par le ring-out par recul (§ Attaques, point 7), pas par cette pénalité de déplacement.
   **Face-à-face** : quand le filet anti-boucle signale une position répétée, la conscience du risque ne compte plus pour les déplacements, sinon chacun attend que l'autre entre dans sa portée.
4. **Lookahead move+attack** : pour chaque move du Pokemon (avec PP) :
   - `engine.canHitFrom` dit si une visée depuis la destination toucherait l'ennemi : même calcul que l'exécution (alignement, portée minimale, hauteurs, murs)
   - Dégâts estimés depuis la destination (`attackerPosition` sur `estimateDamage`)
   - Score le meilleur dégât possible × 0.8 (facteur d'estimation)
5. Le lookahead fait que l'IA **se déplace vers des positions d'attaque**, pas juste vers l'ennemi — y compris **grimper un plateau pour tirer en surplomb** quand ça améliore l'estimation de dégâts

#### Positionnement ring-out (A3/A4, plan 172)

Phase 2 du ring-out (suite de la Phase 1 § Attaques, point 7) : l'IA ne se contente plus du recul
quand la géométrie fonctionne déjà depuis sa case, elle **manœuvre exprès**.

- **A3 — offensif** (`evaluateAttacksFromPosition`) : gate coût — ignoré si le Pokemon ne connaît
  aucun move à `EffectKind.Knockback`. Sinon, pour chaque move à recul × chaque ennemi à portée +
  LoS depuis la case candidate (`fromPosition`), `engine.predictKnockback(pokemon.id, enemy,
  distance, fromPosition)` prédit l'issue **depuis cette case**. Issue `lethal` → `killPotential`
  (×1.5 sur `highestThreatEnemy`), fondu dans `bestAttackScore` (même échelle que les KO directs).
  **Lethal-only** : une chute partielle non létale depuis une case candidate n'est pas créditée (déjà
  couverte par `scoreKnockbackRingOut` depuis la position actuelle ; l'ajouter à chaque destination
  aurait gonflé le bruit de déplacement). Garde friendly-fire symétrique conservée.
- **A4 — défensif** (`evaluateKnockbackVulnerability`, appelée depuis `scoreMove`) : gate coût —
  ignoré si aucun ennemi ne porte de move à recul. Sinon, pour chaque ennemi porteur d'un move à
  recul dont la portée + LoS atteint `fromPosition`, prédit l'éjection de **soi-même déplacé**
  (`{ ...self, position: fromPosition }`, clone superficiel, aucun état muté) depuis la position de
  l'ennemi. Issue `lethal` → pénalité `−killPotential` sur le score de la destination.
  **Lethal-only** : pas de pénalité graduée sur un recul non létal (survivable) — évite une IA
  passive qui fuirait mollement tous les bords.
- **Base commune** : `BattleEngine.predictKnockback` gagne un 4ᵉ paramètre optionnel
  `attackerPosition?` (défaut = `attacker.position`, rétrocompat totale), passé tel quel à
  `predictKnockbackOutcome` (déjà pur, acceptait une position arbitraire).
- Heuristiques communes à tous les niveaux de difficulté (cohérent plan 159, pas de branche par
  difficulté).

#### EndTurn (fin de tour)

- Score = 1 si face à l'ennemi le plus proche, 0 sinon
- L'IA se tourne toujours vers la menace

#### Méga-Évolution (plan 318)

`ai/mega-value.ts` compare l'échange de coups avec les ennemis proches avant et après la transformation, météo posée
comprise (`engine.withMegaEvolved`). L'IA méga-évolue dès que ça ne lui coûte rien, et attend seulement si un allié
capable de tenir y gagne nettement plus. Elle s'en abstient si la case tuerait la Méga (terrain ou pièges), et ne la garde pas pour un allié dans ce cas. L'IA agressive suit la même règle. La Méga-Gemme adverse n'est
jamais lue avant sa révélation, même par le palier qui voit les objets et talents cachés.

### 3. Scores négatifs

Les actions à score < 0 (attaques sans cible) sont **filtrées** du pool de sélection.
L'IA ne gaspille jamais son tour sur une action inutile.

## Primitives de menace partagées (`ai/threat-detection.ts`)

Helpers réutilisés par plusieurs heuristiques (ring-out, OHKO, Malédiction, Transform) pour raisonner sur « qui est dangereux » sans dupliquer la logique :

| Fonction | Rôle |
|----------|------|
| `bestEnemyDamageAgainst(enemy, self, engine, capabilities)` | Meilleur dégât estimé qu'un ennemi peut infliger à `self` (boucle ses moves) |
| `highestThreatEnemy(enemies, self, engine, capabilities)` | L'ennemi le plus menaçant = celui qui maximise `bestEnemyDamageAgainst` |
| `wouldKoUs(enemies, self, engine, capabilities)` | Vrai si un move d'un ennemi peut mettre `self` KO (`bestEnemyDamageAgainst ≥ currentHp`) |
| `isHealthyTarget(mon, ratio?)` | Cible « en forme » : `currentHp / maxHp ≥ ratio` (défaut 0.7) |
| `anyEnemyCanStrike(enemies, self, moveRegistry, engine)` | Un ennemi a-t-il un move offensif à portée de nous (portage sans calcul de dégâts, pour les charges Mitra-Poing/Bec-Canon) |
| `anyEnemyPhysicalStriker(enemies, self, moveRegistry, engine)` | Idem filtré `Category.Physical` (pour Carapiège, qui ne s'arme que sur un coup physique) |
| `abilityNeutralizeValue(abilityId?)` | Valeur de neutralisation d'un talent défensif (table curée) — Suc Digestif/Soucigraine |
| `abilityCopyValue(abilityId?)` | Valeur d'un talent offensif/vitesse continu à copier (table curée, 0 pour les talents battle-start-only) — Imitation/Échange |
| `bestGroundThreatFraction(enemies, self, engine, moveRegistry, capabilities)` | Meilleure fraction de PV qu'un move Sol adverse peut infliger — Vol Magnétik (fuite de menace) |
| `survivesLethalHit(target)` | Vrai si la cible porte Ceinture Force/Fermeté à PV pleins, Bandeau, ou Baie Sitrus non consommée (faux-KO à déjouer) |
| `isImmuneToMoveType(target, move, engine)` | Immunité de type non vue par `estimateDamage` (Sol vs Lévitation/Ballon/volant effectif) |
| `occupantAt(state, position)` | Occupant d'une case : vivant prioritaire sinon KO — seule primitive qui doit voir les KO (Vœu Soin, ciblage tuile) |

Utilisées par (plan 159) : **OHKO** (déni de menace ×1.5 si la cible est `highestThreatEnemy` ou `wouldKoUs`), **Malédiction** (branche Spectre valorisée contre `isHealthyTarget`), **Transform** (préfère copier `highestThreatEnemy` à gap stat-total comparable), **ring-out par recul** (bonus ×1.5 si la cible éjectée est `highestThreatEnemy`).

Les 8 primitives supplémentaires (plan 160) alimentent la passe groupée Phase 2 — voir § Pipeline de scoring, point 8-19, pour le détail par famille.

## Sélection d'action (`pickScoredAction`)

```
1. Scorer toutes les actions légales
2. Trier par score décroissant
3. Filtrer les scores négatifs
4. Prendre le top-N (selon profil)
5. Selon randomWeight : prendre le meilleur OU piocher dans le top-N
```

C'est ici que la difficulté intervient.

## Niveaux de difficulté

🔴 **Tout ce qui suit est MESURÉ.** Le banc `pnpm ai:bench` (`scripts/ai-bench.ts`) fait jouer l'IA
contre elle-même et compte les victoires, les survivants du gagnant et les parties qui ne finissent
pas. **Ne changez aucun chiffre de cette section sans relancer le banc** : le plan 214 a montré que
l'intuition se trompe systématiquement ici.

```typescript
interface AiProfile {
  difficulty: AiDifficulty;      // easy | medium | hard
  randomWeight: number;          // 0-1, proba de choisir sous-optimal
  topN: number;                  // nombre de candidats considérés
  scoringWeights: ScoringWeights;
  capabilities: AiCapabilities;  // ce que l'IA SAIT regarder (plan 214)
}
```

### Ce que vise chaque palier

Objectifs posés par l'humain, et ce sont eux qui arbitrent, pas les chiffres :

| Palier | Objectif |
|---|---|
| **Facile** | « Un enfant doit pouvoir la battre » |
| **Moyenne** | « Quelqu'un qui connaît les types, qui fait un peu attention au placement, aux talents, aux objets doit la battre » |
| **Difficile** | « Doit donner du challenge tactique et stratégique » |

### Poids et sélection

| Paramètre | Facile | Moyenne | Difficile |
|---|---|---|---|
| `randomWeight` | 0,55 | 0,2 | 0 |
| `topN` | 4 | 2 | 1 |
| `killPotential` | 10 | 10 | **20** |
| `typeAdvantage` | **1** | 3 | 5 |
| `positioning` | 1 | 2 | 3 |
| `statChanges` | 1 | 1 | **0,5** |

🔴 **Pourquoi `statChanges` est PLUS BAS chez Difficile que chez Facile**, ce qui est contre-intuitif :
avec l'ancien réglage (`statChanges: 2`, le double de Moyenne), Difficile lançait 474 capacités de
statut pour 486 de dégâts là où Moyenne en lançait 388 pour 583. **Il se préparait au lieu de
frapper, et PERDAIT contre Moyenne** (25 victoires sur 60). Mesuré, pas supposé.

⚠️ Supprimer complètement les montées de stats (`statChanges: 0`) donne le **pire** résultat de tous
les réglages essayés — 15 victoires sur 60. Ce n'est pas le buff qui nuit, c'est sa surpondération.

### Capacités (`AiCapabilities`) — le vrai levier

Le plan 214 a mesuré que les trois niveaux étaient **indiscernables** : la marge de victoire valait
3,2/6 quand Facile battait Facile et 3,3/6 quand Difficile battait Facile. La recherche
(XCOM, *A Better ADVENT*, Wargroove) dit pourquoi : la difficulté perçue ne vient ni du bruit ni des
poids, mais de la **richesse des considérations**.

| Capacité | Facile | Moyenne | Difficile |
|---|---|---|---|
| `riskAwareness` — évalue le danger de la case où elle va | ✗ | ✗ | ✓ |
| `focusFire` — achève une cible déjà blessée | ✗ | ✓ | ✓ |
| `ringOutSetup` — se DÉPLACE pour préparer une éjection (volets A3/A4) | ✗ | ✗ | ✓ |
| `readsDamage` — estime vraiment ses dégâts (type, talent, objet, stats) | **✗** | ✓ | ✓ |
| `seesHiddenInfo` — connaît l'objet et le talent d'un adversaire avant révélation | ✗ | ✗ | **✓** |

**`readsDamage`** remplace `typeBlindChance` (abandonnée le 2026-09-17 : une cécité tirée au hasard
une fois par décision, jugée « trop douce » par l'humain — « c'est déjà plus que ce que j'attends du
niveau facile »). À faux, Facile ne consulte plus `estimateDamage` : elle lit `readNaiveDamage`
(`ai/naive-damage.ts`), la formule du jeu au niveau 50 (`0,44 × puissance + 2`) avec un rapport
Attaque/Défense figé à 1 et aucun modificateur — ni type, ni talent, ni objet, ni cran de stat.
`effectiveness` vaut toujours 1 : plus d'avantage de type, et plus de garde « immunité → action
rejetée », donc Facile enverra du Sol sur un Pokemon Vol au vu du joueur. Arbitrage de l'humain :
« un gamin, c'est plutôt *Dracaufeu, il faut des grosses flammes*, même contre un Onix ». Périmètre
assumé : branché sur les chemins génériques (`scoreDamagingMove`, `evaluateAttacksFromPosition`,
`canSecureKoNow`, `scoreFinalGambit`) ; les scorers spécialisés de moves rares (Poursuite, Explosion,
éjection par recul, valeur de frappe d'un allié) et `threat-detection` gardent l'estimation exacte.

**`seesHiddenInfo`**, vraie pour Difficile seule, dégrade ce que l'IA **perçoit** — patron de Freeciv
(`H_FOG`, `H_MAP`). Facile et Moyenne ne lisent plus l'objet tenu ni le talent d'un adversaire tant
qu'ils ne sont pas révélés (`revealedItem` / `revealedAbility`, `ai/hidden-info.ts`) — exactement la
règle du panneau d'info du joueur (plan 176). Les PV exacts restent volontairement HORS périmètre : la
prévisualisation des dégâts affiche le verdict « K.O. » au joueur, donc l'aveugler là-dessus mettrait
l'IA EN DESSOUS de lui.

**Force d'un adversaire** : la même règle vaut pour les coups qu'il nous porterait. Les primitives de menace
(`highestThreatEnemy`, `wouldKoUs`, `worstBlowAgainst`, `bestEnemyDamageAgainst`, `bestGroundThreatFraction`) prennent les
capacités du palier et lisent le plateau par `withFoesAsKnown` : Protéen, Sans Limite ou Orbe Vie ne comptent en Facile et en
Moyenne qu'une fois vus. Un talent caché compte comme aucun talent, il n'est pas deviné. Mesuré contre l'ancienne lecture,
Moyenne contre Moyenne, camps échangés : 480 duels ordinaires à 240 partout, et 50,2 % (± 0,7) sur 300 duels dont les équipes
portent des capacités qui lisent cette menace. La force du palier n'en dépend pas.

**Talents qui annulent un coup** : `isKnownToBeWasted` demande au moteur (`isMoveWastedOn`) si la
cible renvoie, absorbe ou ignore la capacité ; son talent ne compte que s'il est connu du palier.
Cible unique : l'action est rejetée ; zone : la cible ne compte plus, allié Télépathe compris. Le recul de Peau
Dure et du Casque Brut se retranche du score d'une attaque de contact, avec le recul de l'attaque elle-même (Martobois, Métalaser), Orbe Vie et le risque de chute (Pied Voltige). La valeur d'une attaque est multipliée par sa chance de toucher (`hitChance`), sauf en Facile. Un effet secondaire pèse sa chance réelle, et une capacité de statut qui ne peut pas prendre (`canReceiveStatus`) n'est jamais jouée.

Une IA qui ne prépare jamais une éjection se reconnaît **en jouant**. Une IA qui n'estime plus ses
dégâts, aussi — elle envoie du Feu sur un Pokemon Eau au vu et au su du joueur.

### Gardes structurelles, qui ne sont pas des poids

Trois règles échappent au score et lui survivent :

1. **Aucun self-buff quand un K.O. est disponible** (`canSecureKoNow`). Née d'un retour de l'humain en
   jouant : « il cherche encore à se setup alors qu'il avait des ouvertures ». Un poids se recasse au
   prochain réglage ; une règle, non. Patron repris de `SimpleHeuristicsPlayer` (poke-env), où le buff
   est conditionné en amont plutôt que mis en concurrence dans un score commun.
2. **Un buff au plafond (+6) ou un malus au plancher (-6) vaut un score NÉGATIF**, donc n'est même
   plus candidat. C'est ce qui rendait des parties interminables : l'IA relançait indéfiniment des
   montées de Défense sans effet.
3. **Une attaque résistée qui rapporte vaut plus que finir son tour** (`ai/above-passing.ts`). On ne relève que ce que la
   table des types a fait descendre, jamais ce qu'un coût a fait descendre : sans le malus de type, la note doit rester
   positive (le coup prend plus de PV qu'il n'en coûte : recul, Riposte, Casque Brut, Suintement connu, K.O. du lanceur).
   Sous 0,5, elle est alors resserrée entre 0,41 et 0,5. Jamais relevé non plus : un allié touché, un coup qui dégèle,
   renforce la cible ou affaiblit le lanceur (Cœur Noble ou Corps Ardent connus, Frénésie, Surchauffe, Dégommage),
   Mitra-Poing que l'adversaire peut interrompre. Facile n'estime pas les dégâts : ni les coûts en PV, ni le K.O. du
   lanceur, ni le talent adverse n'y comptent.

### Coût d'opportunité du setup

Un self-buff vaut **0,4×** quand une attaque porte déjà, **3×** quand aucune ne porte. L'ancien
critère — « aucun ennemi à moins de 2 cases » — mesurait la mauvaise chose : un porteur d'une capacité
de portée 4 posté à 3 cases touchait le bonus de préparation **alors qu'il pouvait frapper**.

### Filet anti-boucle (`repetition-guard.ts`)

Une signature de position (à qui de jouer, qui est où, à combien de PV, avec quels crans) et un compteur. À la
troisième occurrence — le seuil des échecs — l'IA écarte son action habituelle et prend la meilleure autre,
notée sans la peur d'être exposée. Elle ne met jamais fin à la partie : aucun verdict n'est prononcé par une horloge.

Déterminisme obligatoire : aucun appel au hasard, les deux pairs d'une partie en ligne dévient au même
tour vers la même action.

### Garde des soins (`healing-guard.ts`)

Deux camps qui se soignent plus qu'ils ne perdent ne finiraient jamais, et le filet anti-boucle ne le voit pas :
les dégâts tirés au sort et les pas de côté rendent chaque position nouvelle. La garde regarde donc le progrès :
un Pokémon qui tombe plus bas que jamais dans ce combat. Après 6 tours sans progrès par Pokémon encore debout,
les capacités de soin (`isHealingMove`) et le Clonage, que les Restes repaient, sortent du choix, à tous les niveaux. Elles reviennent au progrès suivant.
Une attaque qui draine reste permise. En Aventure, un dresseur frappé, à terre ou de retour ne compte pas comme un
progrès, car il revient toujours ; une capture, si.

Le même signal fait **frapper même à perte** (`weakensOnlyFoes`) : si aucune attaque n'a de note positive, l'IA porte
celle qui blesse un adversaire sans toucher un allié, quitte à y laisser son dernier Pokémon.

Il fait aussi **marcher vers l'adversaire** (`stepTowardsTheFoe`, `BattleEngine.firstStopTowards`). La note d'un
déplacement compte les pas jusqu'à l'adversaire, à travers les corps. Or on ne s'arrête pas sur un Pokémon K.O., et le
marais réduit le déplacement de moitié : une rangée de corps au bord du marais, ou sur le pont du volcan, ne laisse aucun
pas qui rapproche, et les deux camps passaient leur tour. Une fois le signal donné, l'IA qui allait passer ou se déplacer
prend le chemin le plus court **en tours** vers une case d'où une attaque blesse, quitte à s'éloigner d'abord. Le magma
n'est traversé que s'il n'y a pas d'autre chemin. Une capacité jugée utile passe toujours avant la marche.

Comme le filet, un exemplaire par camp, sans hasard, et sans fin de partie forcée.

### Ce qui reste commun à tous les niveaux

- Le pipeline de scoring (collecte, tuiles affectées, `estimateDamage`, lookahead)
- Le filtrage des scores négatifs
- L'orientation `EndTurn` vers l'ennemi
- La gestion du tir allié
- Le `AiTeamController` (boucle Move → UseMove → EndTurn)

### Limites connues, mesurées au plan 214

- **La marge ne sépare pas les paliers ENTRE EUX** : le gagnant finit avec 3,2 à 3,5 Pokemon debout
  quel que soit l'affrontement Facile/Moyenne/Difficile. Les trois sont collés au plafond du scorer.
  ✅ **Mais elle s'ordonne face à un adversaire faible** — contre l'étalon MaxPuissance : 3,3 (Facile)
  → 3,8 (Moyenne) → **4,3 (Difficile)** en miroir. L'écart existe donc bien ; il ne se voit
  simplement pas en opposant deux IA également fortes.
- 🔴 **Le baseline « contre une IA aléatoire » ne mesure rien.** Toute heuristique cohérente écrase le
  hasard pur 60-0, parce que le hasard perd son tour à taper dans le vide. Le bon étalon est un agent
  **cohérent mais borné** (type `MaxBasePowerPlayer` de poke-env : la capacité la plus puissante, sans
  lire les types). **Non implémenté à ce jour.**
- ✅ **L'étalon MaxPuissance a demandé TROIS itérations**, et les deux premières ne mesuraient rien.
  C'est la leçon de méthode du plan 214 : un étalon qui se saborde sur un axe que l'adversaire
  maîtrise ne mesure pas la force, il mesure son propre défaut.
  1. *Version 1* — la capacité la plus puissante, premier déplacement venu. **Ne navigue pas.** Dans
     Showdown, d'où vient le patron `MaxBasePowerPlayer`, il n'y a aucun placement ; ici le placement
     fait la moitié du jeu.
  2. *Version 2* — avance vers l'ennemi le plus proche. Mieux, mais **ne visait toujours pas** : il
     prenait la capacité la plus puissante sans regarder QUI elle touche, donc tirait dans le vide ou
     sur ses alliés. Notre IA la plus dégradée le battait encore **58-2**.
  3. *Version 3, actuelle* — frappe le plus fort **sur un ennemi**, avance vers le plus proche sinon.
     Il gagne enfin : **15 parties sur 60** contre Facile en équipes différentes (mesure du
     2026-09-17 matin, avant que le banc reçoive talents et objets tenus — voir le bullet suivant).
     Ce qu'il ne fait toujours pas, et c'est voulu : lire les types, choisir entre plusieurs ennemis,
     évaluer le terrain, se protéger.
- 🔴 **Le banc a changé de nature le 2026-09-17 après-midi.** `scripts/ai-bench.ts` construisait ses
  Pokemon **sans talent et sans objet tenu**, et ne passait aucun registre de talents/objets au
  moteur — il mesurait un jeu que personne ne joue. Corrigé : chaque Pokemon reçoit son talent, la
  moitié reçoit un objet tenu (Ceinture Force, Baie Sitrus, Restes, Orbe Vie, Bandeau Choix, Casque
  Brut — ceux que les heuristiques savent lire), tiré de façon déterministe depuis l'espèce et la
  graine pour que le miroir reste un miroir. **Toute mesure antérieure à cette date est à considérer
  comme portant sur un autre jeu.**

  Mesure de référence, banc réparé, 60 parties par affrontement :

  | Affrontement | Équipes au hasard | Miroir |
  |---|---|---|
  | MaxPuissance / Facile | 25-34 | 16-44 |
  | MaxPuissance / Moyenne | 12-48 | 3-56 |
  | MaxPuissance / Difficile | 15-44 | 2-57 |
  | Facile / Moyenne | 18-42 | 7-52 |
  | Facile / Difficile | 17-43 | 8-51 |
  | Moyenne / Difficile | 30-30 | 27-29 |

  Trois conclusions :
  - **Facile est descendue au plancher** : l'étalon bête (MaxPuissance) lui prend 25 parties sur 60
    en équipes au hasard, contre 15 avant la journée.
  - **L'écart Moyenne / Difficile ne s'est PAS creusé** (30-30 et 27-29, à égalité) : aveugler
    Moyenne sur l'objet et le talent touche trop peu de décisions pour déplacer un taux de victoire —
    les moves de vol d'objet et de manipulation de talent sont rares dans les movepools. Le plafond
    Moyenne/Difficile reste le scorer glouton à un coup, pas un problème d'information.
  - **Les parties interminables en miroir passent de 6 à 18** sur l'ensemble du bloc. Cause : les
    Restes régénèrent chaque tour, et deux encaisseurs qui se soignent ne se départagent plus. Ce
    n'est PAS une régression introduite : c'est une pathologie du vrai jeu que le banc était
    structurellement incapable de voir, et elle recoupe le retour de l'humain sur les fins de partie
    à deux tanks en miroir. ✅ Réglé pour les soins par la garde des soins.
- **Rendre Facile assez faible** : reste à valider par l'humain en jouant — aucune mesure IA contre
  IA ne dira si « un enfant le bat ».

## Portée max par targeting (`getMoveMaxReach`, `ai/move-reach.ts`)

| Pattern | Portée | Exemple |
|---------|--------|---------|
| Single | `range.max` | Lanceflamme (3) |
| Cone | `range.max` | Flammèche (2) |
| Line | `length` | Ultralaser (5) |
| Slash | 1 (adjacence) | Tranche |
| Dash | `maxDistance` | Volt Tackle (4) |
| Zone | `radius` | Séisme (2) |
| Cross | `size / 2` | Onde de Choc |
| Blast | `range.max + radius` | Bombe Beurk |
| Self | 0 | Épée Danse |

## Limitations actuelles

- **Abri, Détection, Ténacité et les ripostes ne sont jamais joués** : essai mesuré au plan 278, 124 à 114 sur 240 parties, aucun gain démontré.
- **Les capacités de statut (Feu Follet, Hypnose, Spore…) ne sont presque jamais jouées, et c'est mesuré** : posées à la place d'une attaque elles font perdre, posées à un tour vide elles ne rapportent presque rien. Cinq façons de les juger, 3 000 combats chacune contre l'ancienne IA Difficile : aucun gain (plan 342).
- **Pas de mémoire** : l'IA n'apprend pas des tours précédents (pas de tracking des moves adverses)
- **Pas de prédiction** : ne prédit pas les actions du joueur au tour suivant
- ~~estimateDamage approximatif~~ **résolu (plan 159, 2026-07-14)** : `attackerPosition?` sur `estimateDamage` calcule hauteur/terrain/facing depuis la position candidate (plus depuis `attacker.position`). La forme exacte du ciblage est lue par `canHitFrom` (plan 287) ; la **portée max** (`getMoveMaxReach`) ne sert plus qu'à la détection de menace et aux capacités de préparation.
- **Pas de coordination d'équipe** : chaque Pokemon joue indépendamment. ⚠️ Nuance mesurée au plan
  214 : l'état étant **séquentiel et mutable**, une cible blessée par un allié a réellement moins de
  PV quand l'unité suivante calcule — la concentration du feu émerge donc en partie sans coordination,
  et la capacité `focusFire` l'amplifie.
- 🔴 **Le plafond du scorer** (plan 214) : ~2000 parties et sept jeux de poids n'ont jamais fait bouger
  la marge de victoire (3,2 à 3,5 survivants sur 6, tous affrontements confondus). Rendre l'IA « plus
  intelligente » à un coup semble épuisé. **Piste explorée depuis** : dégrader la **perception** des
  paliers bas (`readsDamage`, `seesHiddenInfo` — § Capacités ci-dessus) sépare bien Facile du reste,
  mais ne creuse PAS l'écart Moyenne/Difficile (mesuré, voir § Limites connues) — le plafond du
  scorer, lui, reste entier. Reste non exploré : donner un avantage mécanique au camp ordinateur
  (Wargroove) — voir `backlog-6-0-demande-avantage-mecanique`.
- ~~**Pas de positionnement préparatoire pour le ring-out**~~ **résolu (plan 172, 2026-07-24)** : voir § Positionnement ring-out (A3/A4) ci-dessus — l'IA manœuvre désormais exprès pour aligner un ring-out offensif et évite les cases exposées à un ring-out adverse létal.
- **Movement = 3 pour tous** : hardcodé, pas lié aux stats du Pokemon (à corriger)
- ~~CT non intégré au scoring~~ **résolu (plan 165, 2026-07-21)** : heuristique KO-protégé — voir § Pondération CT ci-dessus. Reste hors périmètre v1 : les branches à `return` anticipé (OHKO, Explosion/Destruction, Tout ou Rien, Souvenir, Vœu Soin, Croc Fatal, Balance/Effort, Transform, Buée Noire, stat-manip, self-buffs, moves alliés) ne sont pas pondérées par le CT — leur scoring bespoke reflète déjà l'engagement. Seule exception, Second Souffle : sa note est réduite de moitié, parce qu'il coûte le double de la capacité la plus lente. Un lookahead multi-tour (approche B envisagée puis écartée, voir plan 165) resterait un levier futur optionnel pour l'anticipation de l'IA difficile, à rouvrir seulement si un playtest le réclame.
- **Navigation long terme limitée** : `computePathDistances` évalue si une destination est atteignable, mais la navigation sur plusieurs tours (contournement de murs, emprunt de rampes) reste limitée par le BFS à budget du mouvement courant.
- ~~**Familles restantes sans heuristique fine (Phase 3, différé)**~~ **résolu (plan 161, 2026-07-14 ; dernier reliquat item-interaction utilitaires — Tour de Magie/Passe-Passe/Gaz Corrosif — clos par la décision #714, 2026-07-23)** : Stat/state manip, item-interaction utilitaires, pièges purs position-linked (Barrage/Regard Noir), crit-manip Batch A (Puissance/Affilage/Cri Draconique/Yama Arashi/Dark Lariat), Cognobidon/Attraction sont désormais toutes valorisées dans `action-scorer.ts`. **Seul reliquat IA restant** : objets tenus passifs légers (plan 158) — won't-fix documenté (décision #714), toujours-actifs et ne conditionnant aucune décision IA, un bonus dédié serait du bruit. Consigné dans le graphe, entités `agenda`.

## Fichiers

| Fichier | Rôle |
|---------|------|
| `core/src/ai/action-scorer.ts` | Scoring de chaque action (terrain penalty, path distance, ring-out, heuristiques haut-impact, passe groupée Phase 2, pondération CT KO-protégé plan 165) |
| `core/src/ai/threat-detection.ts` | Primitives de menace partagées (`highestThreatEnemy`, `wouldKoUs`, `isHealthyTarget`, `bestEnemyDamageAgainst`, + 8 primitives plan 160) |
| `core/src/ai/move-reach.ts` | `getMoveMaxReach` — portée max par targeting (extrait de `action-scorer.ts`, plan 160) |
| `core/src/ai/move-as-played.ts` | `moveAsPlayed` : Force Nature lue comme l'attaque du sol (plan 343) |
| `core/src/ai/scored-ai.ts` | Sélection pondérée top-N + déviation du filet anti-boucle (plan 214) |
| `core/src/ai/ai-profiles.ts` | Profils Facile / Moyenne / Difficile — **chiffres mesurés, voir § Niveaux** |
| `core/src/ai/repetition-guard.ts` | Filet anti-boucle : signature de position + compteur (plan 214) |
| `core/src/ai/healing-guard.ts` | Garde des soins : dit quand le combat n'avance plus (ni soin, et marche vers l'adversaire) |
| `core/src/ai/naive-damage.ts` | `readNaiveDamage` — estimation de dégâts au niveau `readsDamage: false` (Facile), formule niveau 50 sans type/talent/objet/stat (plan 214) |
| `core/src/ai/hidden-info.ts` | `knownHeldItemId`, `knownAbilityId` — ce qu'un palier a le droit de savoir d'un adversaire (`seesHiddenInfo`, plan 214) |
| `core/src/ai/stat-stage-names.ts` | Les 5 crans de stats de combat, partagés scorer ↔ filet |
| `core/src/types/ai-profile.ts` | Interfaces `AiProfile`, `ScoringWeights` |
| `core/src/types/ai-capabilities.ts` | Interface `AiCapabilities` (extrait de `ai-profile.ts`, plan 214) |
| `scripts/ai-bench.ts` | **Banc de mesure** — `pnpm ai:bench [N]`, hors suite de tests (des minutes) |
| `scripts/balance-bench.ts` | **Banc d'équilibre** : `pnpm balance:bench`, méthode au plan 341 |
| `core/src/enums/ai-difficulty.ts` | Enum `AiDifficulty` |
| `core/src/battle/knockback-prediction.ts` | Prédicteur pur du recul (déplacement/glissade/chute/terrain létal), source unique partagée avec `handle-knockback.ts` |
| `core/src/battle/BattleEngine.ts` | `getTileAt`, `getPokemonTypes`, `computePathDistances`, `estimateDamage` (param `attackerPosition?`), `canHitFrom`, `predictKnockback` (API publique pour le scorer) |
| `packages/view-core/src/AiTeamController.ts` | Orchestration du tour IA |
