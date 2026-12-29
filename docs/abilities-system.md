# Système de Talents (Abilities)

> Documentation de référence pour ajouter, modifier ou tester un talent.
> À lire avant de toucher à `packages/data/src/abilities/` ou aux hooks d'ability dans le core.

## Architecture

### Vue d'ensemble

- **Source de vérité du nom + description** : `packages/data/reference/abilities.json` (Showdown, regenéré via `pnpm data:update`)
- **Code des handlers** : `packages/data/src/abilities/ability-definitions.ts` (un objet par talent)
- **Fusion automatique** : `packages/data/src/loaders/load-abilities.ts` injecte le nom/description depuis Showdown dans le handler
- **Registry runtime** : `packages/core/src/battle/ability-handler-registry.ts` (`AbilityHandlerRegistry`)
- **Types et hooks** : `packages/core/src/types/ability-definition.ts`

### Schéma `AbilityHandler` (côté code, sans nom/desc)

```ts
interface AbilityHandler {
  id: string;  // kebab-case (ex: "early-bird")

  // Hooks "blocants" : retournent { blocked, events }
  // L'ability est responsable d'émettre AbilityActivated quand elle bloque réellement.
  // StatusBlockContext expose weather: Weather (ajouté plan 138 pour Feuille Garde)
  onStatusBlocked?: (ctx: StatusBlockContext) => BlockResult;
  onStatChangeBlocked?: (ctx: StatChangeBlockContext) => BlockResult;
  onTypeImmunity?: (ctx: TypeImmunityContext) => BlockResult;
  // Nouveau plan 138 : gate d'immunité de move (avant tout effet) — requis pour Anti-Bruit (sonore) et Envelocape (poudre)
  onMoveImmunity?: (ctx: MoveImmunityContext) => BlockResult;

  // Hook modifieur de durée : retourne { duration, events }
  onStatusDurationModify?: (ctx: StatusDurationContext) => DurationModifyResult;

  // Hook multiplier de dégâts : retourne un number (silencieux par convention)
  // DamageModifyContext expose isCrit: boolean (ajouté plan 136 pour Sniper)
  // DamageModifyContext expose weather: Weather (ajouté plan 138 pour Force Soleil/Peau Sèche/Force Sable)
  // DamageModifyContext expose targetAlreadyActed: boolean (ajouté plan 138 pour Analyste)
  onDamageModify?: (ctx: DamageModifyContext) => number;

  // Hooks "réactifs" : retournent BattleEvent[]
  // AfterDamageContext expose isCrit: boolean (ajouté plan 136 pour Colérique)
  onAfterDamageReceived?: (ctx: AfterDamageContext) => BattleEvent[];
  onAfterStatusReceived?: (ctx: AfterStatusContext) => BattleEvent[];
  // StatLoweredContext { self, stat, stages, source } — ajouté plan 136 pour Acharné/Battant
  onAfterStatLowered?: (ctx: StatLoweredContext) => BattleEvent[];
  // AbilityEndTurnContext expose random: () => number (pour Mue 33%) et weather: Weather
  // (météo effective via getEffectiveWeather — honore Ciel Gris) — ajouté plan 137
  onEndTurn?: (ctx: AbilityEndTurnContext) => BattleEvent[];
  onBattleStart?: (ctx: BattleStartContext) => BattleEvent[];
  onAuraCheck?: (ctx: AuraCheckContext) => BattleEvent[];
  // Hook flinch — ajouté plan 137 pour Impassible (steadfast)
  // AbilityFlinchContext { self, state } — invoqué dans processFlinch après pose de flinchedThisTurn
  onFlinch?: (ctx: AbilityFlinchContext) => BattleEvent[];

  // Nouveaux hooks plan 138
  // Modificateur de précision côté ability attaquante (retourne un multiplicateur)
  // Ajouté pour Agitation (×0.8 sur moves physiques). Câblé dans accuracy-check.ts en parallèle du hook objet.
  onAccuracyModify?: (ctx: AccuracyModifyContext) => number;
  // Modificateur d'évasion côté ability défensive (retourne un multiplicateur appliqué sur la précision entrante)
  // Ajouté pour Pieds Confus (×0.5 si confus) et Peau Miracle (×0.5 si move statut entrant).
  // Câblé dans accuracy-check.ts côté défenseur, multiplicatif avec les hooks objet.
  onEvasionModify?: (ctx: EvasionModifyContext) => number;
  // Hook drain côté défenseur drainé — retourne { redirect: boolean; events }
  // Si redirect=true, l'attaquant subit lastDamageDealt × fraction au lieu de soigner.
  // Ajouté pour Suintement (liquid-ooze). Câblé dans handle-drain.ts.
  onDrainAttempt?: (ctx: DrainAttemptContext) => DrainRedirectResult;

  // Champ déclaratif plan 138 : bonus de vitesse CT quand statut majeur
  // Miroir de weatherSpeedBoost. Lu par current-speed.ts.
  statusSpeedBoost?: { multiplier: number };
}
```

### Pattern d'émission de `AbilityActivated`

**Inspiré de Pokemon Showdown** : chaque ability émet ses propres événements depuis ses hooks. Le call-site agrège, ne décide pas.

| Type de hook | Émission |
|---|---|
| **Blocant** (`onStatusBlocked`, `onStatChangeBlocked`, `onTypeImmunity`) | Émettre `AbilityActivated` **dans** `events` quand `blocked === true` (ne pas émettre quand `blocked === false`) |
| **Modifieur de durée** (`onStatusDurationModify`) | Émettre quand la valeur change réellement (ex: ne pas émettre si `Math.ceil(1/2) === 1`) |
| **Multiplier dégâts** (`onDamageModify`) | **Silencieux** par convention. La visibilité passe par `onAfterDamageReceived` (côté receveur) ou `onAfterStatusReceived` (Cran), avec un flag de premier déclenchement si nécessaire |
| **Réactif actif** (`onAfterDamageReceived`, `onAuraCheck`, etc.) | Retourner les events directement |

### Anti-spam : flag `abilityFirstTriggered`

Pour les talents qui se déclenchent à chaque dégât (Engrais, Brasier, Torrent), on émet **uniquement à la première traversée du seuil** (ex: HP qui passe sous 1/3). Le flag `pokemonInstance.abilityFirstTriggered: boolean` mémorise l'état. Réinitialisé si la condition redevient fausse.

Helper dans `ability-definitions.ts` :
```ts
function checkPinchThresholdCross(
  pokemon: PokemonInstance,
  abilityId: string,
): BattleEvent[] {
  const ratio = pokemon.currentHp / pokemon.maxHp;
  if (ratio > PINCH_THRESHOLD) {
    pokemon.abilityFirstTriggered = false;
    return [];
  }
  if (pokemon.abilityFirstTriggered) {
    return [];
  }
  pokemon.abilityFirstTriggered = true;
  return [{ type: BattleEventType.AbilityActivated, pokemonId: pokemon.id, abilityId, targetIds: [pokemon.id] }];
}
```

Branché sur `onAfterDamageReceived` (déclenchement par dégâts) **et** `onBattleStart` (cas où le Pokemon démarre déjà sous le seuil — ex: sandbox).

### Aura permanente (`onAuraCheck`)

Pour les talents qui imposent un effet de proximité (Intimidation, Magnépiège), `onAuraCheck` est appelé :
- Au démarrage du combat (`triggerBattleStart`)
- Après chaque action (`emitPositionLinkedChecks` dans `BattleEngine`)

Le retrait de l'effet quand la source s'éloigne est géré par `position-linked-statuses.ts` (`checkPositionLinkedStatuses`).

Pour Intimidation, le statut volatile `Intimidated` mémorise `statChangeApplied: boolean` — true si le -1 Atk a réellement été appliqué (pas plafonné à -6). Lors du retrait, on ne ré-up Atk que si applied (pas de buff fantôme).

### Position-linked statuses

Les statuts `Intimidated`, `Infatuated`, `Trapped` (avec `remainingTurns === -1`) ont un `sourceId`. Ils sont retirés quand la source meurt ou s'éloigne (Chebyshev > 1). `checkPositionLinkedStatuses` est appelé après chaque action, mouvement annulé, ou mouvement de confusion.

## Suppression de talent (Brise Moule)

### Principe

Brise Moule (`mold-breaker`) est un talent **relationnel** : pendant l'attaque du porteur, les talents `breakable` de la **cible** sont ignorés. La suppression ne s'applique qu'au moment de l'exécution de l'attaque (pas en dehors du tour du porteur).

### Mécanisme : `resolveDefensiveAbility`

Module `packages/core/src/battle/ability-suppression.ts` :

```ts
export function resolveDefensiveAbility(
  registry: AbilityHandlerRegistry | undefined,
  target: PokemonInstance,
  attacker: PokemonInstance,
): AbilityDefinition | undefined {
  const ability = registry?.getForPokemon(target);
  if (!ability) return undefined;
  if (attacker.abilityId === "mold-breaker" && ability.breakable) return undefined;
  return ability;
}
```

Tous les **sites défensifs** (lecture du talent de la cible pendant l'attaque) utilisent ce helper au lieu d'appeler directement `registry.getForPokemon(target)`. Miroir du pattern `scrappy` (id-check sans wrapper global).

### Flag `breakable`

Champ `breakable?: boolean` ajouté à `AbilityHandler`/`AbilityDefinition`. Injecté par `load-abilities.ts` depuis `packages/data/reference/abilities.json` (champ `entry.flags.breakable`). 80 talents sont `breakable: true` dans la référence Showdown (Lévitation, Fermeté, Isograisse, Écran Poudre, Filtre, Multiécaille, Corps Sain, Vaccin, Voile Sable, Pieds Confus…).

### Sites migrés (9)

| Site | Talents cassables couverts |
|------|---------------------------|
| `effect-processor.ts` `onMoveImmunity` | Anti-Bruit, Envelocape |
| `effect-processor.ts` `onMoveImmunity` | Les mêmes talents d'absorption face à une capacité de statut (`absorbsType`, plan 340), Herbivore, Anti-Bruit, Envelocape. Jamais face à sa propre capacité |
| `effect-processor.ts` `onTypeImmunity` | Lévitation, Absorbe-Eau/Volt, Torche, Peau Sèche (Eau), Paratonnerre |
| `effect-processor.ts` shield-dust filtre secondaires | Écran Poudre (décision #554) |
| `damage-calculator.ts` `defenderAbility` | Isograisse, Filtre, Multiécaille, Écaille Spéciale, Peau Sèche (Feu), Armurbaston/Coque Armure (crit) |
| `handle-damage.ts` `targetAbility` | Fermeté, Multiécaille (survie à un coup fatal à 1 PV) |
| `battle/ohko.ts` `ohkoImmunityReason` | Fermeté — immunité totale face aux moves `isOhko` (Abîme/Guillotine/Empal'Korne/Glaciation), site distinct du précédent (plan 148, décision #609) |
| `handle-status.ts` `targetAbility` | Vaccin, Échauffement, Ignifu-Voile, Esprit Vital, Insomnia, Feuille Garde, Benêt |
| `ability-status-block.ts` (statut sans adversaire : marais, magma, somnolence) | Vaccin, Ignifu-Voile, Feuille Garde, Insomnia |
| `handle-stat-change.ts` `onStatChangeBlocked` | Corps Sain, Regard Vif, Hyper Cutter, Cœur de Coq, Tempo Perso |
| `accuracy-check.ts` `onEvasionModify` déf + weatherEvasionBoost | Voile Sable, Rideau Neige, Pieds Confus, Peau Miracle |

### Non-cassables (par design)

Les talents réactifs `breakable: false` continuent de se déclencher même quand Brise Moule est actif : Statik, Corps Ardent, Synchro, Boom Final. Canonique : Mold Breaker n'empêche que les talents qui gênent l'exécution du move, pas les ripostes au contact.

### Silencieux

Brise Moule ne génère aucun `AbilityActivated`. Cohérent avec Querelleur et Infiltration. Décision #555.

## Manipulation runtime du talent (ability-manip)

Plan 153 (Misc Batch C) — première mécanique de **mutation** du talent (par opposition à la suppression *relationnelle* de Brise Moule ci-dessus, qui ne change rien à l'état du Pokemon). Miroir conceptuel du `typeOverride` du plan 143.

### Champs `PokemonInstance`

```ts
/** Talent runtime forcé (Soucigraine/Imitation/Échange). Persiste jusqu'au KO. undefined = talent de base. */
abilityIdOverride?: string;
/** Talent supprimé (Suc Digestif). Reste du combat. Prioritaire sur override. */
abilitySuppressed?: boolean;
```

Reset au KO à côté de `typeOverride`/`speedStatOverride`.

### Helper central `effectiveAbilityId`

Module `packages/core/src/battle/effective-ability.ts` :

```ts
export function effectiveAbilityId(pokemon: PokemonInstance): string | undefined {
  if (pokemon.abilitySuppressed) return undefined;
  return pokemon.abilityIdOverride ?? pokemon.abilityId;
}
```

### Chokepoint : `AbilityHandlerRegistry.getForPokemon`

Route via le helper — couvre d'un coup les **~20 sites** qui passent par `getForPokemon` (dégâts, statut, stat, immunité, drain, initiative, aura, pressure…).

### Sites id-check direct migrés (9)

`pokemon.abilityId === "xxx"` → `effectiveAbilityId(pokemon) === "xxx"` dans : `effective-flying.ts` (Lévitation, `levitate`), `aura-system.ts` + `substitute-system.ts` (Infiltration, `infiltrator`), `damp-system.ts` (Moiteur, `damp`), `friend-guard-system.ts` (Garde-Ami, `friend-guard`), `berry-suppression.ts` (Tension, `unnerve`), `ability-suppression.ts` (Brise Moule, `mold-breaker`), `handle-damage.ts` (Scrappy, `scrappy`), `held-item-transfer.ts` (Glu, `sticky-hold`).

### `EffectKind` + handlers

4 nouveaux `EffectKind` : `SetAbility` (avec `abilityId: string`), `SuppressAbility`, `CopyAbility`, `SwapAbility`. Module `packages/core/src/battle/handlers/ability-manip/` (miroir `type-change/`) :

- **`apply-ability-change.ts`** — helper commun `applyAbilityChange(pokemon, newId | SUPPRESS, reason)` : écrit `abilityIdOverride`/`abilitySuppressed`, émet `AbilityChanged`, déclenche les interactions (voir ci-dessous).
- **`handle-set-ability.ts`** (Soucigraine) : force Insomnie + réveille la cible si endormie.
- **`handle-suppress-ability.ts`** (Suc Digestif) : échoue si cible sans talent effectif OU talent `unsuppressable`.
- **`handle-copy-ability.ts`** (Imitation) : lit `effectiveAbilityId(target)`, copie sur le lanceur.
- **`handle-swap-ability.ts`** (Échange) : lit les deux talents effectifs, swap via `applyAbilityChange` sur chacun. Un talent supprimé s'échange comme « rien ».

Event `BattleEventType.AbilityChanged { targetId, abilityId?, reason }`. `AbilityChangeReason` = `SetByMove | GastroAcid | RolePlay | SkillSwap`.

### Immunités : flag `unsuppressable`

Flag Showdown `unsuppressable` chargé (mirror `breakable`) pour gater Suc Digestif ; Imitation/Échange échouent seulement si la cible n'a pas de talent (ou déjà supprimé). Aucun talent du roster Gen 1 n'est `unsuppressable` en pratique.

### Interactions complètes

Après **chaque** changement de talent, `applyAbilityChange` déclenche une re-évaluation :

1. **Aura Intimidation** — `processIntimidated` retire le volatile quand `effectiveAbilityId(source) !== "intimidate"` (avant, seule la distance/mort déclenchait le retrait). Un talent **gagné** (ex: Échange donne Intimidation) applique le -1 Atk aux ennemis adjacents via `onAuraCheck`, déjà routé via `getForPokemon`.
2. **Grounding immédiat sur dé-lévitation** — Suc Digestif supprime Lévitation → `effective-flying.ts` lit `FLOATING_TALENTS` (Lévitation, Lévitaboost) (immunité terrain/hazards se ré-évalue automatiquement). `BattleEngine.executeUseMove` réagit en plus à l'event `AbilityChanged` (miroir exact du bloc `SmackedDown`/Anti-Air, plan 152) : pour chaque Pokemon devenu non-volant, `applyGroundingTerrainTick` s'exécute **tout de suite**. Un Pokemon Lévitation planant au-dessus de lave/eau profonde (`dotFraction: 1`) se noie/brûle **dès la résolution de Suc Digestif**, pas d'échappatoire jusqu'à son prochain tick.
3. **Position-linked** : la passe post-action existante (`emitPositionLinkedChecks`) couvre le reste.

**Pas de Magnépiège** : `magnet-pull` n'existe pas comme talent implémenté. Les seuls Trapped position-linked (`remainingTurns === -1`) sont **move-sourcés** (Barrage/Regard Noir) — un garde `magnet-pull` sur `processPositionLinkedTrapped` les casserait (les libérerait au 1ᵉʳ tick).

### Moves

Soucigraine (`worry-seed`), Suc Digestif (`gastro-acid`), Imitation (`role-play`), Échange (`skill-swap`) — tous Statut Single r1 ennemi. Décisions #628–#631.

## Branchements (call sites)

| Hook | Call site |
|---|---|
| `onDamageModify` | `damage-calculator.ts` (attacker + defender) — contexte enrichi plan 138 : `weather: Weather` + `targetAlreadyActed: boolean` |
| `onAfterDamageReceived` | `handle-damage.ts` (après application des dégâts) |
| `onAfterStatusReceived` | `handle-status.ts` (après application d'un statut majeur) |
| `onStatusBlocked` | `handle-status.ts` (avant application) — contexte enrichi plan 138 : `weather: Weather` |
| `onStatusDurationModify` | `handle-status.ts` (sur volatile et major) |
| `onStatChangeBlocked` | `handle-stat-change.ts` (avant application) |
| `onAfterStatLowered` | `handle-stat-change.ts` (après application d'une baisse adverse réussie) — ajouté plan 136 |
| `onTypeImmunity` | `effect-processor.ts` (avant tout effet) |
| `onMoveImmunity` | `effect-processor.ts` (gate d'immunité de move, après `onTypeImmunity`) — **ajouté plan 138** pour Anti-Bruit (flag `sound`) et Envelocape (flag `powder`) |
| `onEndTurn` | `BattleEngine` tick de fin de tour — contexte enrichi plan 137 : `random: () => number` (threadé depuis `this.random`) + `weather: Weather` (météo effective via `getEffectiveWeather`, honore Ciel Gris) |
| `onBattleStart` | `BattleEngine.triggerBattleStart()` — plan 137 : câble aussi `weatherAutoSetter` (pour Sécheresse/drought : `setWeather(state, weather, turns, pokemonId)` + push events) |
| `onAuraCheck` | `BattleEngine.triggerBattleStart()` + `emitPositionLinkedChecks` |
| `onFlinch` | `processFlinch` (après pose de `flinchedThisTurn`) — ajouté plan 137 pour Impassible |
| `onAccuracyModify` | `accuracy-check.ts` (côté attaquant porteur) — **ajouté plan 138** pour Agitation (×0.8 phys). Câblé en parallèle du hook objet, multiplicatif |
| `onEvasionModify` | `accuracy-check.ts` (côté défenseur porteur) — **ajouté plan 138** pour Pieds Confus + Peau Miracle. Miroir du hook objet |
| `onDrainAttempt` | `drain-from-hit.ts` (côté défenseur drainé) — **ajouté plan 138** pour Suintement. Si `redirect=true`, l'attaquant subit les dégâts |
| `statusSpeedBoost` | `current-speed.ts` (champ déclaratif, miroir `weatherSpeedBoost`) — **ajouté plan 138** pour Pied Véloce (×1.5 si statut majeur, ignore malus paralysie) |
| `infiltratorBypass` | `substitute-system.ts` + `aura-system.ts` (flag `abilityId === "infiltrator"`) — **ajouté plan 138** : bypass Substitut, Mur Lumière, Protection, Voile Sacré, Brume |

## Sandbox

Pour les statuts pré-appliqués via la config sandbox (`SandboxSetup.applyConfigToInstance`), la durée passe par `ability.onStatusDurationModify` afin que Matinal et autres durées soient honorés. Sinon le sandbox bypassait le pipeline normal.

## Lévitation et terrains

Une ability peut rendre un Pokemon "effectivement volant" pour les terrains. Implémenté via `BattleEngine.isEffectivelyFlying(pokemon)` qui vérifie `FLOATING_TALENTS` ou type Flying. Tous les helpers de `terrain-effects.ts` acceptent un paramètre `isFlying = false` :
- `isTerrainImmune(terrain, types, isFlying)`
- `getImmuneTerrains(types, isFlying)`
- `getMovementFactor(terrain, types, isFlying)` (facteur ×¾ / ×½ appliqué une fois au mouvement, 1 si immunisé ; `getMovementBudget(movement, factor)` en tire le budget)
- `getTerrainTypeBonusFactor(terrain, moveType, attackerTypes, isFlying)`
- `getTerrainStatusOnStop(terrain, types, isFlying)`

Si `isFlying` est `true`, le Pokemon est immune à tous les effets de terrain. **Mais** `canStopOn` n'autorise pas un Flying à atterrir sur lava/deep water (par design — il faut une tile solide).

## Comment ajouter un talent

1. **Vérifier que l'ID existe dans Showdown** : ouvrir `packages/data/reference/abilities.json` et chercher l'`id` (kebab-case)
2. **Écrire le handler** dans `packages/data/src/abilities/ability-definitions.ts` :
   - Définir un `AbilityHandler` avec les hooks nécessaires
   - Pour les hooks de blocage/durée : retourner `{ blocked/duration, events }`
   - Pour les multiplicateurs passifs : émettre via un hook réactif
3. **L'ajouter au tableau `abilityHandlers`** en bas du fichier
4. **Vérifier l'attachement aux Pokemon** : l'`abilityId` est dérivé automatiquement de l'espèce
   (`ability1` de `reference/pokemon.json`, cf. `packages/data/src/loaders/load-pokemon.ts`). Seules les
   entrées `custom` de `packages/data/src/playable/playable-pokemon.ts` le posent à la main (ex. Métamorph)
5. **Écrire les tests d'intégration** dans `packages/core/src/battle/abilities.integration.test.ts` :
   - Effet gameplay (le multiplier/blocage est appliqué)
   - Émission `AbilityActivated` (le visuel se déclenche)
6. **Vérifier le visuel** : floating text via `GameController.handleEvent` (déjà branché pour tous les `AbilityActivated`)
7. **Vérifier le battle log** : `BattleLogFormatter.ts` formate déjà tous les `AbilityActivated` en "X de Pokemon s'active !" — pas de modif sauf cas spéciaux

## Format des messages utilisateur

- **Floating text** : `"NomDuTalent !"` (court, animation au-dessus du Pokemon)
- **Battle log** : `"NomDuTalent de NomDuPokemon s'active !"` (FR) / `"Pokemon's Ability activated!"` (EN)

Les noms (FR/EN) viennent de `abilities.json` (Showdown), pas hardcodés.

## Précisions VGC pour les talents existants

| Talent | Mécanique exacte |
|---|---|
| **Cran (Guts)** | ×1.5 sur l'Attaque effective quand statut majeur. **Pas de stat boost visible** (pas de "Attack rose!"). Ignore aussi le -50% de la brûlure. |
| **Engrais/Brasier/Torrent** | ×1.5 sur les dégâts du type concerné quand HP ≤ 1/3 |
| **Adaptabilité** | STAB ×2.0 au lieu de ×1.5 (silencieux — pas de visuel) |
| **Technicien** | ×1.5 sur les moves de puissance ≤ 60 (silencieux — pas de visuel) |
| **Joli Sourire (Cute Charm)** | 30% Charmé sur attaquant en contact (genres requis officiellement, **stub temporaire** : tout Pokemon = cible valide jusqu'à l'implémentation des genres) |
| **Charmé (Infatuation)** | 50% chance de ne pas pouvoir attaquer chaque tour. Permanent tant que la source est sur le terrain (**pas de compteur de tours**, retiré quand la source faint). |
| **Intimidation** | -1 Atk + statut volatile en aura permanente (1 case Chebyshev). Notre design diverge de VGC où c'est un one-shot à l'entrée — chez nous c'est permanent tant que Caninos est adjacent. |
| **Matinal (Early Bird)** | Sommeil halve : `Math.ceil(duration / 2)`. Sample Champions [2,3,3] → [1,2,2] avec Early Bird. **Émission au réveil** (pas à l'application) — `StatusEffect.shortenedByAbilityId` mémorise l'ability qui a halve, le tick handler émet `AbilityActivated` quand `remainingTurns === 0`. |
| **Régé-Force (Regenerator)** | Canon VGC = soin 1/3 PV **à l'échange**. Inapplicable ici (pas de banc/switch en combat tactique). **Divergence intentionnelle** : réinterprété en soin passif `ceil(maxHp/16)` à chaque fin de tour via `onEndTurn`. Décidé lors du plan 136. |
| **Sniper** | ×1.5 additionnel si coup critique. Multiplicatif avec le bonus crit standard (×1.5) → total ×2.25 sur un crit. Requiert `isCrit: boolean` exposé dans `DamageModifyContext`. |
| **Colérique (Anger Point)** | Déclenché par `isCrit` dans `AfterDamageContext`. Monte l'Attaque à +6 (plafond de stages — pas +6 depuis la valeur courante, mais fixé à +6). |
| **Acharné (Defiant) / Battant (Competitive)** | Déclenchés via `onAfterStatLowered`. Le hook ne se déclenche que si `source.playerId !== self.playerId` (pas sur auto-baisses comme Close Combat, pas sur baisses alliées). |
| **Inconscient (Unaware)** | Deux sens : (1) attaquant = ignore Déf/DéfSpé de la cible ; (2) défenseur = ignore Atq/AtqSpé de l'attaquant. Géré par param `ignoreOpponentStatStages` dans `damage-calculator`. |
| **Querelleur (Scrappy)** | Bypass Normal/Combat vs Spectre côté attaquant uniquement. Bug résolu lors du plan 136 : l'effectivité retournée au call-site doit correspondre au type sans l'immunité Ghost (fix `effect-processor.ts`). |
| **Multi-Coups (Skill Link)** | Garantit toujours le maximum de coups pour les moves multi-frappes (2–5 ou 2–3). Marker vérifié dans `handle-damage.ts → rollMultiHitCount`. Moves concernés : Combo-Griffe, Éclat Roc, Balle Graine, Stalactite, Dard-Aiguille, Gifle Fion, Ruée d'Os, Écaille Canon, Double Battue. |
| **Mue (Shed Skin)** | 33% de chance de soigner le statut majeur en fin de tour. Requiert `random: () => number` dans `AbilityEndTurnContext` (plan 137). |
| **Hydratation (Hydration)** | Soigne le statut majeur en fin de tour si météo Pluie active. Requiert `weather: Weather` dans `AbilityEndTurnContext` (plan 137). |
| **Cuvette (Rain Dish) / Corps Gel (Ice Body)** | Soin passif `max(1, ceil(maxHp/16))` par tour sous la météo correspondante. Pattern miroir Régé-Force. |
| **Écaille Spéciale (Marvel Scale)** | ×0.667 dégâts physiques reçus (÷1.5) si le porteur a un statut majeur. `onDamageModify` défenseur. Silencieux. |
| **Sécheresse (Drought)** | Active le Soleil (5 tours, 8 avec Roche Chaude via `effectiveWeatherTurns`) à l'entrée. Champ déclaratif `weatherAutoSetter` désormais câblé dans `triggerBattleStart` (était présent mais inopérant avant le plan 137). |
| **Impassible (Steadfast)** | +1 Vitesse quand le porteur subit un flinch. Requiert le hook `onFlinch` (plan 137). Le flinch est câblé dans le core (`StatusType.Flinch`, `processFlinch`). |
| **Engrais / Brasier / Torrent / Essaim** (plan 138) | Factory `pinchTypeBoost(abilityId, type)` : ×1.5 sur moves du type concerné quand HP ≤ 1/3. Utilise le flag `abilityFirstTriggered` (anti-spam, même pattern Engrais/Brasier/Torrent, désormais unifiés via factory). |
| **Force Soleil (Solar Power)** (plan 138) | `onDamageModify` : ×1.5 moves spéciaux si météo Soleil. **Cumul plein assumé** (décision #547) : ×1.5 talent × ×1.5 météo Feu = ×2.25 sur Feu spécial au Soleil. Contrepoids : `onEndTurn` perte 1/8 PV max tant que Soleil actif. |
| **Force Sable (Sand Force)** (plan 138) | `onDamageModify` : ×1.3 sur moves Roche/Sol/Acier si météo Tempête de Sable. Immunité au chip sable partagée via `blocksIndirectDamage`-like (pattern Envelocape). |
| **Peau Sèche (Dry Skin)** (plan 138) | `onEndTurn` : Pluie → soin 1/8 ; Soleil → perte 1/8. `onDamageModify` défenseur : move Feu reçu × 1.25. `onTypeImmunity` : move Eau → bloqué + soin 1/4 (miroir `water-absorb`). |
| **Feuille Garde (Leaf Guard)** (plan 138) | `onStatusBlocked` : bloque tout infliction de statut majeur si météo Soleil (`weather === Weather.Sun`). Requiert `weather: Weather` dans `StatusBlockContext`. |
| **Envelocape (Overcoat)** (plan 138) | `onMoveImmunity` : bloque les moves avec flag `powder` (Poudre Dodo, Poudre Toxik, etc.). Immunité au chip sable/neige en fin de tour via `onEndTurn`. |
| **Armurouillée (Weak Armor)** (plan 138) | `onAfterDamageReceived` : si move **physique** → Déf −1, Vitesse +2. Volontairement pénalisant défensivement, fort offensivement (gain CT). |
| **Pieds Confus (Tangled Feet)** (plan 138) | `onEvasionModify` défenseur : ×0.5 précision entrante si le porteur est confus (`volatileStatuses` contient `Confusion`). Cumulatif avec stages d'évasion. |
| **Pied Véloce (Quick Feet)** (plan 138) | Champ déclaratif `statusSpeedBoost: { multiplier: 1.5 }` : Vitesse ×1.5 si statut majeur. Ignore le malus −50% de la paralysie (câblé dans `current-speed.ts`), gain de CT ×1,5. **Surveiller combo « statut auto-induit »** — décision #548. |
| **Anti-Bruit (Soundproof)** (plan 138) | `onMoveImmunity` : bloque les moves avec flag `sound` (Berceuse, Chant Canon, Dissonance Psy, Ronflement…). |
| **Télécharge (Download)** (plan 138) | `onBattleStart` : compare Déf/DéfSpé de l'adversaire le plus proche — si Déf ≤ DéfSpé → +1 Atk, sinon → +1 AtqSpé. Pattern miroir `drought`/`onBattleStart`. |
| **Peau Miracle (Wonder Skin)** (plan 138) | `onEvasionModify` défenseur : ×0.5 précision effective si le move est de catégorie Statut. Réduit à 50% la précision des moves de statut entrants. |
| **Agitation (Hustle)** (plan 138) | `onDamageModify` : ×1.5 sur moves physiques. `onAccuracyModify` ability : ×0.8 précision sur moves physiques (−20%). Net : +50% dégâts phys, −20% fiabilité. |
| **Analyste (Analytic)** (plan 138) | `onDamageModify` : ×1.3 si `targetAlreadyActed === true` (porteur agit après la cible). Réutilise `lastActedAtAction` (même logique que Branchicrok). |
| **Puanteur (Stench)** (plan 138) | `onAfterDamageDealt` : 10% d'apeurer la cible sur tout move offensif. Émet `AbilityActivated` + pose `Flinch` si tirage réussi. |
| **Suintement (Liquid Ooze)** (plan 138) | `onDrainAttempt` défenseur : redirige le drain — l'attaquant subit `lastDamageDealt × fraction` au lieu de soigner. Émet `AbilityActivated` + event dégâts sur l'attaquant. |
| **Boom Final (Aftermath)** (plan 138) | `onAfterDamageReceived` : si le porteur est mis K.O. par un move contact → l'attaquant perd 1/4 PV max. Émet `AbilityActivated` + event dégâts. |
| **Infiltration (Infiltrator)** (plan 138) | Bypass via flag `abilityId === "infiltrator"` câblé point par point : Abri-Substitut (`substitute-system.ts`), Mur Lumière/Protection Lumière (`screenMultiplier`), Voile Sacré/Brume (`handle-status.ts`). Pas de hook unique — le plus dispersé du batch. |
| **Brise Moule (Mold Breaker)** (plan 140) | Pendant l'attaque du porteur, les talents `breakable` de la cible sont ignorés. Implémenté via `resolveDefensiveAbility(registry, target, attacker)` (voir § Suppression de talent). 8 sites défensifs migrés. Silencieux (pas d'`AbilityActivated`). Talents non-cassables (Statik, Corps Ardent, Synchro, Boom Final) toujours actifs. Porteur Gen 1 : Scarabrute (`pinsir`). |
| **Gloutonnerie (Gluttony)** (plan 141) | Abaisse le seuil de déclenchement des baies de pincement stat (Baie Lichii/Lingan/Pitaye/Abriko/Sailak) de 25% PV à **50% PV**. La Baie Sitrus (soin 25% PV) n'est pas concernée — limitation assumée (décision #561). `breakable: false`. Porteurs Gen 1 : Chétiflor (`oddish`), Boustiflor (`gloom`), Empiflor (`vileplume`), Ronflex (`snorlax`, hidden). |
| **Tension (Unnerve)** (plan 141) | Tant que le porteur est vivant sur le terrain, les ennemis dans n'importe quelle position **ne peuvent pas manger leur baie tenue**. Bloque tous les hooks `onEndTurn` et `onAfterDamageReceived` des baies consommables ennemies. `breakable: false`. Porteurs Gen 1 : Abo (`ekans`), Arbok (`arbok`), Miaouss (`meowth`), Persian (`persian`), Ptéra (`aerodactyl`), Mewtwo (`mewtwo`, hidden). Note rééquilibrage : à réévaluer si des baies de soin sont ajoutées en quantité au roster d'objets (consigné dans le graphe, entités `agenda`). |
| **Moiteur (Damp)** (plan 141) | **Relationnel (pas field-wide, divergence assumée vs canon, décision #559).** Destruction (`self-destruct`) **échoue entièrement** seulement si un porteur de Moiteur vivant est **parmi les cibles** de l'explosion (`findDampInTargets` côté engine, gate dans `executeUseMove`, la 1ʌre cible Moiteur émet `AbilityActivated`). Un Moiteur hors zone ne bloque rien. En 1v1 = « la cible a Moiteur ». Bloque aussi le recul de Boom Final (`aftermath`) **uniquement si l'attaquant qui le subirait porte Moiteur** (relationnel, miroir explosion). `breakable: false`. Porteurs Gen 1 : Psykokwak (`psyduck`, ability1), Akwakwak (`golduck`, ability1), lignée Ptitard, Ptitard/Têtarte/Tartard/Tarpaud (`poliwag`/`poliwhirl`/`poliwrath`/`politoed`, ability2), Paras (`paras`, hidden), Parasect (`parasect`, hidden), Hypotrempe (`horsea`, hidden), Hypocéan (`seadra`, hidden). Brise Moule et les capacités qui ignorent les talents la traversent, sauf Garde-Talent. |
| **Cœur Soin (Healer)** (plan 141) | En fin de tour, pour chaque allié dans un rayon Manhattan r2, effectue un roll de **50%** (valeur Champions, plan 223) indépendant — si réussi, soigne le statut majeur de l'allié (Sommeil, Paralysie, Brûlure, Poison, Gel). Roll distinct par allié (décision #558). Utilise `onEndTurn` + `random: () => number`. `breakable: false`. Porteur Gen 1 : Leveinard (`chansey`, hidden). |
| **Garde-Ami (Friend Guard)** (plan 141) | Les alliés dans un rayon Manhattan r2 subissent **×0.75 dégâts** par porteur de toutes les sources (physiques et spéciaux). Multiplicateur défensif passif câblé dans `damage-calculator.ts` (côté allié défenseur). Cumulable avec Protection/Mur Lumière — plancher combiné possible ×0.375 (décision #560). **N'interagit PAS avec Brise Moule** : Garde-Ami est un talent du porteur (allié), non de la cible attaquée — `resolveDefensiveAbility` n'est pas invoqué sur le porteur de Garde-Ami lors d'un coup sur son allié. `breakable: false`. Porteurs Gen 1 : Mélofée (`clefairy`, hidden), Rondoudou (`jigglypuff`, hidden). |
| **Sable Volant (Sand Stream)** (plan 256) | Tempête de Sable 5 tours à l'entrée, champ `weatherAutoSetter` comme Sécheresse. |
| **Armumagma (Magma Armor)** (plan 256) | `onStatusBlocked` : bloque le gel, miroir d'Ignifu-Voile sur la brûlure. |
| **Turbo (Speed Boost)** (plan 256) | `onEndTurn` : Vitesse +1 à la fin de chaque tour du porteur, silencieux à +6. |
| **Marque Ombre (Shadow Tag)** (plan 256) | Pas de banc : même verrou d'adjacence que Piège Sable (`isArenaTrapped`, Chebyshev r1), mais attrape aussi les Pokémon qui volent ou lévitent et ceux au talent Fuite. Exemptés : type Spectre, autre porteur de Marque Ombre, Gaz Inhibiteur, Carapace Mue. |
| **Ventouse (Suction Cups)** (plan 256) | Pas de banc : les « changements forcés » de la grille sont le recul (Knockback), le renvoi au spawn (Hurlement, Cyclone, Projection) et l'éjection du Carton Rouge. Champ déclaratif `resistsForcedDisplacement`, lu par `resistsForcedDisplacement()` (`forced-displacement.ts`) dans `handle-knockback`, `handle-phaze`, `handle-damage` (Carton Rouge, qui reste alors sur son porteur) et `predictKnockback` (l'IA ne compte pas sur la poussée). Seulement face à un ennemi ; cassable par Brise Moule. |
| **Herbivore (Sap Sipper)** (plan 256, lot D) | `onMoveImmunity` (et non `onTypeImmunity`, qui ne voit que les capacités offensives) : toute capacité Plante, offensive ou de statut, est sans effet et donne Attaque +1. Cassable. L'IA ne l'évite pas (aucune règle non plus pour Absorbe-Eau). |
| **Chanceux (Super Luck)** (plan 256, lot D) | Champ `critStageBonus: 1`, lu par `effectiveCritChance`. |
| **Lunatique (Moody)** (plan 256, lot D) | `onEndTurn` : une stat au hasard +2, une autre -1 (Gen 8+ : ni précision ni esquive). Une stat à +6 n'est pas tirée pour monter, une à -6 pas pour baisser. |
| **Miroir Magik (Magic Bounce)** (plan 256, lot D) | Champ `reflectsStatusMoves`, lu dans la boucle de cibles de `BattleEngine` (`screenTargetByAbility`) : une capacité de statut `reflectable` d'un **ennemi** est sans effet sur le porteur et relancée par lui sur le lanceur seul (`bounceStatusMove`), sans jet de précision, une seule fois par lancer même si la zone touche plusieurs porteurs. Cassable. |
| **Plus** (plan 256, lot D) | Pas de « terrain » en double : ×1,5 sur les capacités spéciales tant qu'un allié vivant au talent Plus ou Moins est à 2 cases ou moins (Manhattan, rayon de Magné-Contrôle, `WIDE_GUARD_ALLY_RADIUS`). Appliqué après le jet comme Garde Amie (`plus-system.ts`, `handle-damage` et `postRollMultiplier`), le calcul de dégâts n'ayant pas `state`. Décision humaine. |
| **Coloforce (Huge Power)** (plan 256, lot D) | `onDamageModify` ×2 sur les capacités physiques qui lisent l'Attaque du lanceur (pas Tricherie ni Big Splash). |
| **Cherche Miel (Honey Gather)** (plan 256, lot D) | Sans effet en combat, marqueur seul. |
| **Contestation (Contrary)** (plan 256, lot D) | Champ `invertsStatChanges`, lu par `handleStatChange` : les changements de stats qu'une capacité applique au porteur sont inversés (les siennes toujours, celles des autres sauf Brise Moule). Intimidation, Cognobidon, Malédiction, Acupression et les objets passent par la même règle (`abilityScaledStages`, `raiseHolderStat`). |
| **Crachin (Drizzle)** (plan 256, lot D) | Pluie 5 tours à l'entrée, `weatherAutoSetter` comme Sécheresse. |
| **Farceur (Prankster)** (plan 256, lot D) | Pas de priorité sur la grille : champ `statusMoveCtMultiplier: 0.75`, lu par `BattleEngine.moveCtBaseCost` (facturation, `previewMoveCtCost` et `predictCtTimeline` partagent le calcul). Les capacités de statut du porteur sont sans effet sur un ennemi Ténèbres (« aucun effet »), comme en canon. Décision humaine. |
| **Light Metal (Light Metal)** (plan 256, lot D) | Poids du porteur divisé par deux dans `effectiveWeight` (Balayage, Nœud Herbe, Tacle Lourd, Tacle Feu). Lu sans registre ; Brise Moule l'ignore quand son porteur est la cible. |
| **Pickpocket (Pickpocket)** (plan 256, lot D) | `onAfterDamageReceived` : un porteur sans objet touché par une capacité de contact vole l'objet de l'attaquant (`stealHeldItem`). Glu protège l'attaquant ; Pare-Effet coupe la réaction. |
| **Télépathe (Telepathy)** (plan 256, lot D) | Champ `ignoresAllyMoves`, lu dans `screenTargetByAbility` : une capacité offensive d'un allié (sa zone) ne touche pas le porteur. Cassable (un allié Brise Moule le touche). |
| **Force Pure (Pure Power)** (plan 257) | Même effet que Coloforce : ×2 sur les capacités physiques qui lisent l'Attaque. |
| **Moins (Minus)** (plan 257) | Même règle que Plus (`plus-system.ts` lit les deux) : ×1,5 spécial avec un allié Plus ou Moins à 2 cases ou moins. |
| **Air Lock** (plan 257) | Même effet que Ciel Gris (`suppressesWeatherEffects`). |
| **Écran Fumée (White Smoke)** (plan 257) | Même effet que Corps Sain : bloque les baisses de stats. |
| **Peau Dure (Rough Skin)** (plan 257) | `onAfterDamageReceived` : une capacité de contact coûte 1/8 de ses PV max à l'attaquant, même si le coup met le porteur K.O. |
| **Absentéisme (Truant)** (plan 257) | Pas de tour sauté sur la grille : champ `loafsAfterMove`, lu par `BattleEngine` après une capacité, pose le verrou de recharge (`recharging`) ; au tour suivant le porteur peut se déplacer mais pas agir. Décision humaine à confirmer (plan 257, « À valider »). |
| **Garde Mystik (Wonder Guard)** (plan 257) | Champ `blocksNonSuperEffective`, lu dans la passe d'immunité de type d'`effect-processor` : une capacité offensive d'efficacité ≤ 1 est sans effet. Dégâts indirects non bloqués. Cassable. |
| **Homochromie (Color Change)** (plan 257) | `onAfterDamageReceived` : touché par une capacité offensive d'un type qu'il n'a pas, le porteur prend ce type seul (`applyTypeOverride`, raison `ability`). |
| **Météo (Forecast)** (plan 257) | `onAuraCheck` : Feu au Soleil, Eau sous la Pluie, Glace sous la Neige, types d'espèce sinon. Relu après chaque action seulement. Sprite inchangé (formes météo absentes). |
| **Alerte Neige (Snow Warning)** (plan 260) | Même effet que Sable Volant, avec la neige (`weatherAutoSetter`, 5 tours). |
| **Motorisé (Motor Drive)** (plan 260) | Miroir d'Herbivore : toute capacité Électrik est sans effet sur le porteur et monte sa Vitesse d'un cran. |
| **Mauvais Rêve (Bad Dreams)** (plan 260) | `onEndTurn` : à la fin du tour du porteur, chaque adversaire endormi à 2 cases ou moins perd 1/8 de ses PV max (Garde Magik protège). |
| **Don Floral (Flower Gift)** (plan 260) | `flower-gift-system.ts`, après le jet comme Garde Amie : au soleil, le porteur et ses alliés à 2 cases ou moins font ×1,5 en physique et subissent ÷1,5 en spécial. Pas de forme Soleil. |
| **Début Calme (Slow Start)** (plan 260) | Pendant les 5 premiers tours du porteur (`abilityTurnCounter`) : physique ×0,5 (`onDamageModify`) et Vitesse ×0,5 (`slowStartTurns`), gain de CT ×2/3. Le compte repart à zéro quand le talent est reçu, rendu, ou libéré du Gaz Inhibiteur. |
| **Multi-Type (Multitype)** (plan 260) | Le type du porteur suit sa Plaque. Imitation et Échange échouent dessus, dans les deux sens. |
| **Ignifugé (Heatproof)** (plan 260) | Feu ×0,5 subi (`onDamageModify`) et brûlure à 1/32 au lieu de 1/16 (`halvesBurnDamage`). |
| **Maladresse (Klutz)** (plan 260) | `isHeldItemSuppressed` vaut vrai pour le porteur : son objet ne fait rien, comme sous Zone Magique. Seule la Vitesse divisée par deux reste (Balle Fer, Bracelet Macho, objets Pouvoir : `speedHeldItem`). |
| **Rage Brûlure (Flare Boost)** (plan 260) | ×1,5 en spécial tant que le porteur est brûlé. |
| **Incisif (Sharpness)** (plan 260) | ×1,5 sur les capacités tranchantes (`flags.slicing`). |
| **Épine de Fer (Iron Barbs)** (plan 261) | Même effet que Peau Dure (`contactRecoilAbility`). |
| **Téra-Voltage, TurboBrasier (Teravolt, Turboblaze)** (plan 261) | Même effet que Brise Moule (`isMoldBreakerAbility`). |
| **Défaitiste (Defeatist)** (plan 261) | À la moitié des PV ou moins, dégâts infligés ×0,5. |
| **Momie (Mummy)** (plan 261) | Au contact, le talent de l'attaquant devient Momie (`applyAbilityChange`), jusqu'à la fin du combat. Les pièges et le terrain de sa case ne jouent que s'il était en l'air et retombe (pareil pour tout talent changé). |
| **Victorieux (Victory Star)** (plan 261) | Précision ×1,1 pour le porteur et ses alliés à 2 cases ou moins (`accuracy-check`). |
| **Illusion** (plan 261) | Marqueur sans effet : pas de banc auquel emprunter une apparence. |
| **Chasse-Neige (Slush Rush)** (plan 261) | Vitesse ×2 sous la neige (`weatherSpeedBoost`), gain de CT ×1,5. |
| **Mode Transe (Zen Mode)** (plan 314) | `onEndTurn` : Transe à la moitié des PV ou moins, retour au-dessus. Formes prises en combat : `BATTLE_FORMS` (data), `changeBattleForm` (core), seul point d'entrée, et `formsTurnedBy`, qui réserve chaque talent à son espèce. |
| **Griffe Dure, Méga Blaster, Prognathe (Tough Claws, Mega Launcher, Strong Jaw)** (plan 262) | Contact ×1,3, Pulsation ×1,5, Morsure ×1,5 (drapeaux de capacité). |
| **Toison Épaisse (Fur Coat)** (plan 262) | Défense ×2, donc aussi contre Choc Psy, pas contre ce qui lit une autre stat (`hits-defense`). |
| **Peau Gelée (Refrigerate)** (plan 262) | Capacités Normal converties en Glace, puissance ×1,2 (`convertsNormalMovesTo`). |
| **Magicien (Magician)** (plan 262) | Les mains vides, vole l'objet d'un Pokémon touché, le plus rapide d'abord, une fois l'attaque finie (`onAfterAttack`) : Casque Brut et baies ont déjà réagi. Glu et Clone protègent. |
| **Bajoues (Cheek Pouch)** (plan 262) | Chaque baie mangée soigne aussi 1/3 des PV, aussitôt la baie mangée (`cheek-pouch`). |
| **Aura Féérique, Aura Ténébreuse, Aura Inversée** (plan 262) | Sur tout le terrain : Fée ou Ténèbres ×4/3, ×3/4 avec Aura Inversée (`type-aura-system`). |
| **Flora-Voile, Gluco-Voile (Flower Veil, Sweet Veil)** (plan 262) | Le porteur et ses alliés à 2 cases ou moins : pas de baisse de stat ni de statut majeur venus d'un autre pour un Plante (Flora-Voile), pas de sommeil (Gluco-Voile) (`veil-system`). |
| **Déclic Tactique (Stance Change)** (plan 314) | `formForMove` : Forme Assaut avant toute attaque, Forme Parade avant Bouclier Royal. La prévision lit la même accroche sur une copie. |
| **Ailes Bourrasque (Gale Wings)** (plan 262) | PV au maximum : capacités Vol à temps de charge ×0,75 (`moveCtMultiplierFor`), coût figé au lancement. |
| **Pare-Balles (Bulletproof)** (plan 262) | Immunisé contre les balles et bombes (drapeau `bullet`). |
| **Poisseux (Gooey)** (plan 262) | Au contact, l'attaquant perd un niveau de Vitesse. |
| **Peau Féérique (Pixilate)** (plan 262) | Capacités Normal converties en Fée, puissance ×1,2. |
| **Aroma-Voile (Aroma Veil)** (plan 262) | Le porteur et ses alliés à 2 cases ou moins : protégés de Provoc, Encore, Entrave, Tourmente, Anti-Soin, Attraction. |
| **Toison Herbue (Grass Pelt)** (plan 262) | Sur une case de Champ Herbu, dégâts physiques subis ÷1,5 (`grass-pelt`). |
| **Symbiose (Symbiosis)** (plan 317) | Dès qu'un allié à 2 cases ou moins a utilisé son objet, le porteur lui donne le sien (`spent-items`, événement `ItemPassedOn`). Un objet lancé par Dégommage compte, une baie volée ou un objet arraché non. |
| **Aquabulle, Boule de Poils, Expert Acier (Water Bubble, Fluffy, Steelworker)** (plan 263) | Multiplicateurs de dégâts ; Aquabulle bloque aussi la brûlure. |
| **Prisme-Armure, Spectro-Bouclier, Métallo-Garde** (plan 263) | Filtre, Multiécaille, Corps Sain, non cassables (drapeau `breakable` de la référence). |
| **Cruauté (Merciless)** (plan 263) | Critique garanti sur une cible empoisonnée (`critsAgainstPoisoned`). |
| **Corrosion** (plan 263) | Empoisonne aussi les types Poison et Acier (`poisonsAnyType`). |
| **Créa-Élec, Créa-Psy, Créa-Herbe, Créa-Brume** (plan 263) | Au début du combat, le champ est posé autour du porteur, même zone que les capacités (`terrainAutoSetter`). |
| **Boost Chimère (Beast Boost)** (plan 263) | Après un K.O., +1 à la plus haute stat du porteur. |
| **Sable Humide, Folle Furie (Water Compaction, Berserk)** (plan 263) | Déf. +2 sous une capacité Eau ; Atq. Spé. +1 au passage sous la moitié des PV (`hpLost`). |
| **Expuls'Organes (Innards Out)** (plan 263) | Mis K.O., le porteur inflige à l'attaquant les PV qu'il lui restait (`hpLost`). |
| **Hypersommeil, Bouclier-Carcan (Comatose, Shields Down)** (plan 263) | Aucune altération de statut ; pour Bouclier-Carcan, seulement en Forme Météore (`entryForm`, puis `onEndTurn` : au-dessus de la moitié des PV). |
| **Batterie (Battery)** (plan 263) | Capacités spéciales des alliés à 2 cases ou moins ×1,3 par porteur (`battery-system`). |
| **Animacœur (Soul-Heart)** (plan 263) | +1 Atq. Spé. à chaque K.O. sur le terrain, en fin d'action (`soul-heart`). |
| **Fantômasque (Disguise)** (plan 263) | Le premier coup coûte 1/8 des PV max (règle 8G), PV fixes et Prescience compris (`disguiseBroken`, `first-hit-shell`), et Mimiqui reste Démasqué. Un K.O. recharge le déguisement. Brise Moule le traverse. |
| **Banc (Schooling)** (plan 314) | `entryForm` et `onEndTurn` : Forme Banc au-dessus du quart des PV, dès le niveau 20, Solitaire sinon. |
| **Rassemblement (Power Construct)** (plan 314) | `onEndTurn` : Forme Parfaite à la moitié des PV ou moins, sans retour ; PV courants et max montent de la différence. |
| **Synergie (Battle Bond)** (plan 314) | Premier K.O. : Attaque, Attaque Spéciale et Vitesse +1, une fois par combat (règle 9G). |
| **Système Alpha** (plan 263) | Marqueur : le type de Silvallié vient de sa ROM. |
| **Repli Tactique, Escampette (Emergency Exit, Wimp Out)** (plan 317) | Champ `withdrawsAtHalfHp` : passer à la moitié des PV ou moins renvoie sur la zone de placement, par des dégâts (`settleWithdrawals`, une fois l'action finie), pas par des PV donnés (Clonage, Balance) ni sous Sans Limite (`monIdsSparedWithdrawal`). Sans case libre, le porteur reste. |
| **Filature (Stakeout)** (plan 317) | Dégâts ×2 sur une cible qui vient de se replier ou de rentrer sur sa zone (`PokemonInstance.arrival`, effacé au début de son tour). |
| **Danseuse (Dancer)** (plan 317) | Rejoue aussitôt une danse (`flags.dance`) réussie à 3 cases ou moins, sur son lanceur ennemi, ou sur les mêmes ennemis qu'un allié danseur ; Danse-Folle balaie autour du porteur (`danceTargetsOf`). Provoc, recharge, peur… l'en empêchent (`isKeptFromDancing`). Une danse copiée ne se recopie pas ; Danse Lune est exclue (`dancersAnswering`, `useBorrowedMove`). |
| **Receveur (Receiver)** (plan 317) | Prend le talent d'un allié mis K.O. à 2 cases ou moins, sauf la liste `noreceiver` de Showdown (`receiveTalent`). |
| **Corps Coloré, Prestance Royale, Armure Caudale (Dazzling, Queenly Majesty, Armor Tail)** (plan 317) | Champ `guardsSideFromPriority` : une capacité ennemie prioritaire dans les jeux (`MoveDefinition.priority`, lue dans la référence), attaque ou statut, est sans effet sur le porteur et ses alliés à 2 cases ou moins (`priorityGuardOf`). S'y ajoute celle que donne le talent du lanceur (`movePriorityBonusFor` : Farceur et Ailes Bourrasque +1, Prioguérison +3) ou le Champ Herbu (Gliss'Herbe) : Cyclone, à -6, passe même sous Farceur. Requiem sous Farceur échoue si son aura toucherait un ennemi gardé (`perishAuraScreenOf`). Une ruée sans priorité passe ; Champ Psychique, lui, arrête toutes les ruées. Cassable. La prévision et l'IA ne l'annoncent qu'une fois le talent révélé. |
| **Hydrata-Son (Liquid Voice)** (plan 263) | Les capacités sonores passent en type Eau, puissance inchangée (`convertsSoundMovesTo`). |
| **Longue Portée (Long Reach)** (plan 263) | Les capacités du porteur perdent leur drapeau contact (`movesAvoidContact`). |
| **Endurance (Stamina)** (plan 263) | Déf. +1 à chaque coup reçu. |
| **Prioguérison (Triage)** (plan 263) | La priorité +3 des soins devient un temps de charge ×0,5 (`moveCtMultiplierFor`). |
| **Turbine (Steam Engine)** (plan 264) | Touché par une capacité Feu ou Eau, Vit. +6. |
| **Effilochage (Cotton Down)** (plan 264) | Touché, baisse la Vitesse de tous les autres Pokémon à 2 cases ou moins, alliés compris, à travers les bloqueurs habituels. |
| **Expul'Sable (Sand Spit)** (plan 264) | Touché, déclenche une tempête de sable. |
| **Âme Vagabonde (Wandering Spirit)** (plan 264) | Un coup de contact échange les talents du porteur et de l'attaquant. |
| **Blanche Ruade, Sombre Ruade (Chilling Neigh, Grim Neigh)** (plan 264) | Après un K.O., Atq. ou Atq. Spé. +1. |
| **Dent de Dragon, Transistor, Punk Rock** (plan 264) | Dragon ×1,5 ; Électrik ×1,3 (valeur 9G) ; sons infligés ×1,3, subis ×0,5. |
| **Lame Indomptable, Égide Inflexible (Intrepid Sword, Dauntless Shield)** (plan 264) | Atq. ou Déf. +1 au début du combat. |
| **Poing Invisible (Unseen Fist)** (plan 264) | Les capacités de contact traversent Abri et Détection (`contactBypassesProtect`), à 1/4 des dégâts comme dans Champions (`guardedDamageShare`). |
| **Cercle d'Énergie (Power Spot)** (plan 264) | Capacités des alliés adjacents ×1,3 par porteur (`ally-move-boost`). |
| **Tête de Gel (Ice Face)** (plan 264) | Le premier coup physique ne fait aucun dégât (`iceFaceBroken`, `first-hit-shell`), sauf sous Brise Moule, et découvre la Tête Dégel. La glace revient quand la neige se met à tomber (`awaitsSnow`), pas sous celle qui tombait déjà. |
| **Mûrissement** (plan 316) | Double l'effet des baies mangées : PV rendus, crans gagnés, riposte de Jaboca et Pommo, dégâts divisés par 4 au lieu de 2, 500 CT rendus par la Baie Mepo. Sans effet sur les baies qui n'ont rien à doubler (soin de statut, Lansat, Micle, Chérim). Lu par `berryPotency`. |
| **Déclic Fringale (Hunger Switch)** (plan 314) | `onEndTurn` : change de mode à chaque tour, sans bandeau. Roue Libre lit le mode (`typeByUserForm`). |
| **Dégobage (Gulp Missile)** (plan 314) | Surf qui touche (`onAfterAttack`) ou Plongée (`formForMove`) remplit le bec ; le coup suivant reçu coûte 1/4 des PV max à l'attaquant, puis Défense -1 ou paralysie. |
| **Ramasse Ball** (plan 264) | Marqueur sans effet (Poké Balls). |
| **Libéro (Libero)** (plan 264) | Comme Protéen : le porteur prend le type de la capacité lancée. |
| **Écailles Glacées (Ice Scales)** (plan 264) | Dégâts spéciaux subis ×0,5. |
| **Armure Miroir (Mirror Armor)** (plan 264) | Une baisse de stat infligée par un adversaire est renvoyée sur sa source, dont les protections (Corps Sain, Brume, Talisman Sain) et réactions (Acharné) jouent ; jamais renvoyée deux fois. |
| **Corps Condamné (Perish Body)** (plan 264) | Un coup de contact pose une aura Requiem de rayon 1 et 3 tours sur le porteur : l'attaquant tombe avec lui s'il ne s'éloigne pas. |
| **Boost Acier (Steely Spirit)** (plan 264) | Capacités Acier du porteur et de ses alliés à 2 cases ou moins ×1,5 par porteur (`ally-move-boost`). |
| **Paléosynthèse, Charge Quantique (Protosynthesis, Quark Drive)** (plan 265) | Sous le soleil, ou sur le Champ Électrifié, ou avec l'Énergie Booster tenue : stat la plus haute ×1,3, lue après le jet (`paradox-boost`) ; un pic de Vitesse donne Vitesse ×1,5, gain de CT ×1,5. |
| **Bois, Urne, Épée et Perles du Fléau (Ruin)** (plan 265) | Atq., Atq. Spé., Déf. ou Déf. Spé. ×0,75 pour tous les autres Pokémon à 2 cases ou moins, alliés compris (`ruin-system`). |
| **Chaîne Toxique (Toxic Chain)** (plan 265) | Tout coup empoisonne gravement 3 fois sur 10, à travers les protections habituelles des statuts (`inflict-ability-status`, voie commune des statuts posés par un talent). |
| **Sel Purificateur, Thermodynamique (Purifying Salt, Thermal Exchange)** (plan 265) | Aucune altération et Spectre subi ×0,5 ; jamais brûlé, Atq. +1 touché par du Feu. |
| **Dépôt Toxique (Toxic Debris)** (plan 265) | Touché par une capacité physique, pose des Pics Toxik sous l'attaquant. |
| **Nectar Mielleux (Supersweet Syrup)** (plan 265) | Une fois par combat, esquive −1 aux adversaires adjacents, à la première passe d'aura où il y en a. Un Clone l'arrête, comme Intimidation. |
| **Turbine Éolienne, Grecharge (Wind Power, Electromorphosis)** (plan 265) | Touché par une capacité de vent, ou par tout coup : volatil Chargé (prochaine capacité Électrik ×2). |
| **Absorbe-Terre, Bien Cuit, Corps en Or** (plan 265) | Sol absorbé (+1/4 PV) ; Feu sans effet et Déf. +2 ; capacités de statut visant le porteur sans effet. |
| **Courroupace, Odeur Tenace (Anger Shell, Lingering Aroma)** (plan 265) | Passé sous la moitié des PV : Déf. et Déf. Spé. −1, Atq., Atq. Spé. et Vit. +1 ; contact : l'attaquant prend le talent, comme Momie. |
| **Pouls Orichalque, Moteur à Hadrons (Orichalcum Pulse, Hadron Engine)** (plan 265) | Soleil ou Champ Électrifié au début du combat ; Pouls Orichalque : physique ×4/3 sous le soleil. Moteur à Hadrons : spécial ×4/3 si le porteur est sur le Champ Électrifié (`hadronEngineMultiplier`, plan 317). |
| **Semencier (Seed Sower)** (plan 265) | Touché, pose un Champ Herbu autour du porteur. |
| **Supermutation (Zero to Hero)** (plan 314) | Forme Super après un repli (`arrival`) ou un tour fini sur une case de départ de l'équipe après un tour ailleurs (`hasLeftHome`, `isHome`). |
| **Commandant** (plan 265) | Marqueur sans effet (Oyacata). |
| **Aux Petits Soins, Collab, Brise-Barrière (Hospitality, Costar, Screen Cleaner)** (plan 317) | Talents d'arrivée (`onArrival`) : une fois à chaque repli ou retour sur la zone de placement, jamais au début du combat. Soin d'1/4 des PV des alliés à 2 cases ou moins ; copie des crans de l'allié le plus proche ; retrait de toutes les Protection, Mur Lumière et Voile Aurore. |
| **Ruminant (Cud Chew)** (plan 317) | Remange sa baie à la fin de son tour suivant, une fois (`chewedBerry`, `chewAgain`). |
| **Opportuniste (Opportunist)** (plan 317) | Champ `copiesFoeStatRises`, lu avec Feuille Copieuse dans `statChangeItemReactions` : copie les hausses des ennemis à 3 cases ou moins. Une copie n'en réveille pas une autre. |
| **Force Fongique (Mycelium Might)** (plan 317) | Capacités de statut : 25 % de CT en plus, talents cassables ignorés. |
| **Emprise Toxique (Poison Puppeteer)** (plan 317) | Une cible empoisonnée par une capacité du porteur devient aussi confuse (`puppeteerConfusions`). |
| **Chien de Garde (Guard Dog)** (plan 265) | L'Intimidation donne Atq. +1 au lieu de la baisser ; impossible à repousser (`resistsForcedDisplacement`). |
| **Porte-Roche (Rocky Payload)** (plan 265) | Capacités Roche ×1,5. |
| **Général Suprême (Supreme Overlord)** (plan 265) | Capacités ×1,1 par allié K.O., 5 au plus, comptés à chaque coup (`supreme-overlord`). |
| **Propulseur, Nerfs d'Acier (Propeller Tail, Stalwart)** (plan 317) | Champ `ignoresRedirection` : Par Ici et Poudre Fureur ne tournent pas le porteur. Les capacités du porteur de Nerfs d'Acier passent aussi à travers Clonage, pas à travers les écrans (Champions, plan 325, `ABILITIES_PAST_SUBSTITUTE` dans `substitute-system.ts`). |
| **Torche (Flash Fire)** (plan 325) | Une capacité Feu reçue pose `hasAbsorbedFire` : ×1,5 sur les capacités Feu jusqu'au K.O., même talent perdu, remplacé ou changé par la Méga-Évolution (Champions). Le bonus est donc appliqué par `damage-calculator.ts`, pas par un hook du talent. |
| **Heavy Metal** (plan 257, lot D) | Poids ×2 dans `effectiveWeight`, lu par id comme Light Metal, ignoré de même par Brise Moule. |
| **Lavabo (Storm Drain)** (plan 257, lot D) | Fabrique `typeAbsorbSpAttack` partagée avec Paratonnerre : capacité Eau sans effet, soin 1/4, Atq. Spé. +1. Pas de redirection. |
| **Normalise (Normalize)** (plan 257, lot D) | Champ `convertsMovesToNormal`, lu par `BattleEngine.resolveEffectiveMove` : toutes les capacités deviennent Normal, ×1,2 de puissance pour les offensives (Gen 7+). Exceptions : Ball'Météo, Pouls Terrain et Jugement gardent le type qu'elles choisissent, sans bonus. |
| **Soin Poison (Poison Heal)** (plan 257, lot D) | Champ `healsFromPoison`, lu par le tick de statut : le poison soigne 1/8 des PV max au lieu de blesser (le compteur de Toxik avance quand même). |
| **Aéroporté (Wind Rider)** (plan 257, lot D) | `onMoveImmunity` sur le drapeau `wind` : sans effet, Attaque +1. Pas de déclenchement par Vent Arrière. |
| **Frein (Stall)** (plan 257, lot D) | Pas de tranche de priorité sur la grille : champ `moveCtMultiplier: 1.25`, lu par `moveCtBaseCost`, chaque capacité coûte 25 % de CT en plus (miroir de Farceur). À valider par l'humain. |
| **Protéen (Protean)** (plan 257, lot D) | Champ `adoptsMoveType`, lu par `executeUseMove` juste après `MoveStarted` : le porteur prend le type de sa première capacité, une fois par combat (règle Gen 9 « une fois par entrée », sans banc sur la grille ; drapeau `abilityFirstTriggered`). |
| **Rage Poison (Toxic Boost)** (plan 257, lot D) | `onDamageModify` ×2 sur les capacités physiques si empoisonné (valeur Champions, plan 325 ; ×1,5 dans les autres jeux). |
| **Simple** (plan 257, lot D) | Champ `doublesStatChanges`, lu par `handleStatChange` (même portée que Contestation, Intimidation comprise). |
| **Solide Roc (Solid Rock)** (plan 257, lot D) | Même effet que Filtre. |
| **Surf Caudal (Surge Surfer)** (plan 314) | Champ `terrainSpeedBoost`, lu par `current-speed.ts` : Vitesse doublée sur une case de Champ Électrifié, gain de CT ×1,5. |
| **Osmose (Power of Alchemy)** (plan 314) | `inheritTalent` (`inherited-talent.ts`) : prend le talent d'un allié K.O. à 2 cases, sauf la liste `noreceiver` des jeux ; une aura reçue agit aussitôt. |
| **Voile Pastel (Pastel Veil)** (plan 314) | `STATUS_VEILS` (`veil-system.ts`) : pas de poison à 2 cases, guérison par `onAuraCheck`. |
| **Breuvage Suspect (Curious Medicine)** (plan 314) | Talent d'arrivée (`onArrival`), comme Aux Petits Soins : efface les crans des alliés à 2 cases ou moins. |
| **Tir Vif (Quick Draw)** (plan 314) | Champ `attackCtHalveChance`, lu par `payCtActionCost` après Vive Griffe, sans cumul : 30 % de moitié moins de CT sur un tour d'attaque. |
| **Entêtement (Gorilla Tactics)** (plan 314) | Champ `locksMove`, lu par `applyChoiceLock`, et `onDamageModify` ×1,5 sur les capacités physiques, Tricherie comprise. Le verrou tombe avec le talent (`dropLostChoiceLocks`). |
| **Œil Révélateur (Mind's Eye)** (plan 314) | Comme Regard Vif et Lumiattirance (plan 340) : garde de Précision et champ `ignoresEvasion` (crans seulement), et `bypassesGhostImmunity` comme Querelleur. |
| **Amour Filial (Parental Bond)** (plan 318) | Second coup à 25 % des dégâts, quand la capacité offensive ne vise qu'un Pokémon et ne frappe pas déjà plusieurs fois. Une zone qui vise plusieurs Pokémon frappe une fois chacun, même si l'un d'eux esquive ou lévite (`withStrikesAt`, seule source du compte pour le moteur, la prévision et l'IA). Croc Fatal, Ire de la Nature et Cataclysme mordent deux fois, chaque fois la moitié de ce qui reste. Effets secondaires joués une seule fois, comme pour toutes nos capacités à plusieurs coups (les jeux les tirent à chaque coup) : Poing Boost ne donne qu'un cran. |
| **Peau Céleste, Peau Draconique (Aerilate, Dragonize)** (plan 318) | Comme Peau Gelée, vers Vol et Dragon (`convertsNormalMovesTo`). |
| **Aura Protectrice (Aura Guard)** (plan 318) | Dégâts des capacités de contact subis ×0,5 (`onDamageModify`). |
| **Habanéruption (Spicy Spray)** (plan 318) | Toute capacité qui blesse le porteur brûle l'attaquant, contact ou non, à coup sûr. |
| **Transperceuse (Piercing Drill)** (plan 318) | Contact à travers les protections comme Poing Invisible, à 1/4 des dégâts (`guardedDamageShare`, `shareThroughGuard`, lus par le coup réel et par la prévision). |
| **Méga-Soleil (Mega Sol)** (plan 318) | `movesFeelSun` : les capacités du porteur se jouent sous le soleil quelle que soit la météo, Ciel Gris compris (`weatherOfMoves`) : puissance, précision, charge, soin, condition. Rien ne change pour les autres. |
| **Souffle Delta (Delta Stream)** (plan 318) | Vent mystérieux (`Weather.StrongWinds`) : Électrik, Glace et Roche ne sont plus super efficaces contre le type Vol (Piège de Roc garde le sien). Aucune météo ne le remplace, aucun compte de tours : il tombe avec le dernier porteur (`settleStrongWinds`). |
| **Saveur Spéciale (Special Order)** (plan 318) | +1 en Attaque Spéciale en entrant au combat, donc en méga-évoluant. |
| **Lévitaboost (Eelevate)** (plan 318) | Lévitation et Boost Chimère réunis. |

**Méga-Évolution** (plan 318) : le talent de la Méga remplace l'actuel (même reçu par Échange) et passe par l'arrivée
en combat. Une suppression en cours (Suc Digestif) continue de le couper.

## Tests d'intégration existants

Voir `packages/core/src/battle/abilities.integration.test.ts`. Couverture par talent :

| Talent | Tests gameplay | Test émission `AbilityActivated` |
|---|---|---|
| Engrais | Boost ×1.5 sur Razor Leaf à HP bas | Première traversée du seuil 1/3 + battle start si déjà sous |
| Brasier | Boost ×1.5 sur Ember à HP bas | (couvert par helper `checkPinchThresholdCross`) |
| Torrent | Boost ×1.5 sur Water Gun à HP bas | (idem) |
| Regard Vif | Bloque baisse Accuracy par Kinesis | (couvert par hook `onStatChangeBlocked`) |
| Statik | Paralyse 30% au contact | ✅ |
| Cran | Boost ×1.5 brûlé + ignore burn -50% | Émission quand statut majeur reçu |
| Synchro | Reflète brûlure/poison/paralysie sur la source | ✅ |
| Lévitation | Immunité Sol | Émission au blocage Earthquake |
| Fermeté | Survit à un coup fatal à plein PV (1 PV) ; **immunité totale** face aux moves de la famille K.O. en un coup (`isOhko` — plan 148), bypassée par Brise Moule | Émission dans `handle-damage` (survie) / `ohko.ts` + `BattleEngine` (immunité totale, décision #609) |
| Intimidation | -1 Atk à l'arrivée + retrait quand source s'éloigne + cap -6 sans rebound | ✅ |
| Joli Sourire | Charmé 30% au contact | ✅ |
| Isograisse | -50% dégâts Feu/Glace | (couverte par `onDamageModify`, hook `onAfterDamageReceived` pour le visuel) |
| Adaptabilité | STAB ×2.0 | (silencieux, pas de test d'émission) |
| Corps Sain | Bloque -Atk par Growl | Émission au blocage |
| Point Poison | Empoisonne 30% au contact | ✅ |
| Technicien | ×1.5 sur moves ≤60 puissance | (silencieux, pas de test d'émission) |
| Magnépiège | Trap Steel à l'arrivée | ✅ |
| Voile Sable | (dormant — Phase 9 météo) | smoke test no-crash |
| Tempo Perso | Bloque Confusion + Intimidation | Émission via blocage Intimidate aura |
| Matinal | Halve durée sommeil (ceil) | Émission `early-bird` |
| Téméraire | Boost ×1.2 sur moves à recul ou à chute (Rapace, Pied Voltige…) | (silencieux, pas de test d'émission) |
| Rivalité | ×1.25 même genre / ×0.75 genre opposé / ×1 genderless | (silencieux, pas de test d'émission) |
| Lentiteintée | Effectivité < 1 → ×2 (0.5→1.0) | (silencieux, pas de test d'émission) |
| Régé-Force | Soin `ceil(maxHp/16)` en fin de tour | ✅ émission `AbilityActivated` + `HpRestored` |
| Sniper | Coup critique → ×1.5 multiplicatif (total ×2.25). Flag `isCrit` dans `DamageModifyContext`. | (silencieux, pas de test d'émission) |
| Colérique | Reçoit un coup critique → Attaque +6 stages. Flag `isCrit` dans `AfterDamageContext`. | ✅ émission `AbilityActivated` |
| Acharné | Stat abaissée par adversaire → +2 Attaque. Hook `onAfterStatLowered`. | ✅ émission `AbilityActivated` |
| Battant | Stat abaissée par adversaire → +2 Atq. Spé. Hook `onAfterStatLowered`. | ✅ émission `AbilityActivated` |
| Inconscient | Ignore stages Déf/DéfSpé adverses (attaque) + stages Atq/AtqSpé adverses (défense). | (silencieux, marker inline `damage-calculator`) |
| Querelleur | Normal/Combat ignorent immunité Spectre. Fix inclus : effectivité retournée correcte. | ✅ test bypass + effectivité |
| Multi-Coups | Moves multi-frappes = toujours le maximum de coups (`rollMultiHitCount`). | (silencieux, marker inline `handle-damage`) |
| Engrais / Brasier / Torrent / Essaim | ×1.5 boost type sous seuil 1/3 PV. Factory `pinchTypeBoost`. | Premier passage sous seuil (anti-spam `abilityFirstTriggered`) |
| Force Soleil | ×1.5 AtqSpé au Soleil + perte 1/8 PV/tour | ✅ émission `AbilityActivated` au tick + au boost spé |
| Force Sable | ×1.3 Roche/Sol/Acier en Tempête de Sable | (silencieux — multiplicateur) |
| Peau Sèche | Pluie soin / Soleil perte / Feu ×1.25 / Eau immunité+soin | ✅ émission sur immunité Eau |
| Feuille Garde | Bloque statut majeur au Soleil | ✅ émission `AbilityActivated` quand blocked |
| Envelocape | Immunité moves poudre | ✅ émission `AbilityActivated` quand blocked |
| Armurouillée | Touché physique → Déf −1, Vit +2 | ✅ émission via `StatChanged` |
| Pieds Confus | Confus → précision entrante ×0.5 | (silencieux — évasion modifier) |
| Pied Véloce | Statut majeur → Vit ×1.5 CT (init-calculator) | (silencieux — champ déclaratif) |
| Anti-Bruit | Immunité moves sonores | ✅ émission `AbilityActivated` quand blocked |
| Télécharge | Entrée → +1 Atk ou AtqSpé selon Déf/DéfSpé adversaire | ✅ émission `AbilityActivated` + `StatChanged` |
| Peau Miracle | Moves statut entrants précision ×0.5 | (silencieux — évasion modifier) |
| Agitation | ×1.5 Atk phys, −20% précision phys | (silencieux — modificateurs) |
| Analyste | ×1.3 si agit après la cible | (silencieux — multiplicateur) |
| Puanteur | 10% apeurer sur coup offensif | ✅ émission `AbilityActivated` si tirage réussi |
| Suintement | Drain retourné en dégâts sur l'attaquant | ✅ émission `AbilityActivated` + dégâts attaquant |
| Boom Final | K.O. par contact → attaquant −1/4 PV | ✅ émission `AbilityActivated` + dégâts attaquant |
| Infiltration | Bypass Substitut/écrans/Voile Sacré/Brume | (silencieux — bypass technique) |
| Brise Moule | (a) Lévitation ignorée → Séisme touche un porteur Lévitation ennemi ; (b) Fermeté ignorée → OHKO passe ; (c) Corps Sain ignoré → baisse stat appliquée ; (d) talent non-cassable (Statik) toujours actif → paralysie au contact malgré Brise Moule ; (e) attaquant sans Brise Moule → Lévitation bloque (témoin). Unit `ability-suppression.test.ts` : `resolveDefensiveAbility` (4 cas). | (silencieux — suppression technique) |

## Talents non visibles (par design)

- **Adaptabilité, Technicien** : multiplicateurs always-on. Silencieux par design — pas de message in-battle (cohérent avec Showdown).
- **Isograisse** : émet quand dégâts Feu/Glace effectivement reçus.
- **Téméraire, Rivalité, Lentiteintée, Sniper, Inconscient** : modificateurs de dégâts silencieux par design (cohérent avec Adaptabilité/Technicien).

## Buffer des events au démarrage

Les events `onBattleStart` et `onAuraCheck` sont émis dans le **constructeur** de `BattleEngine`, **avant** que le renderer ait branché ses listeners ou créé ses sprites. Ils sont bufférisés dans `BattleEngine.startupEvents` puis drainés via `consumeStartupEvents()` après l'initialisation des sprites (appelé par `controller.processStartupEvents()` dans `BattleScene`). Sinon les floating texts (Engrais qui démarre sous 1/3, Intimidation aura au spawn) seraient perdus.

## Documentation Showdown

Pour vérifier la mécanique exacte d'un talent :
- `packages/data/reference/abilities.json` : nom + description Showdown
- Bulbapedia : pages des talents (mécanique détaillée Gen 9)
- Pokemon Showdown source : `data/abilities.ts` (référence implémentation)
