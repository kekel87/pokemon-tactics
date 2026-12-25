import type { ChargeReaction } from "../enums/charge-reaction";
import type { Direction } from "../enums/direction";
import type { HeldItemId } from "../enums/held-item-id";
import type { Nature } from "../enums/nature";
import type { PlayerId } from "../enums/player-id";
import type { PokemonGender } from "../enums/pokemon-gender";
import type { PokemonType } from "../enums/pokemon-type";
import type { StatName } from "../enums/stat-name";
import type { ActiveDefense } from "./active-defense";
import type { Arrival } from "./arrival";
import type { BaseStats } from "./base-stats";
import type { BattleForm } from "./battle-form";
import type { DerivedStats } from "./derived-stats";
import type { MegaEvolution } from "./mega-evolution";
import type { Position } from "./position";
import type { SemiInvulnerableState } from "./semi-invulnerable-state";
import type { StatSpread } from "./stat-spread";
import type { StatusEffect } from "./status-effect";
import type { VolatileStatus } from "./volatile-status";

export interface PokemonInstance {
  id: string;
  definitionId: string;
  playerId: PlayerId;
  /**
   * Dresseur sur la grille (Aventure, plan 255) : pas de capacité, actions propres (objets, balls),
   * ne compte pas pour la victoire, revient après un K.O. (decision-1214).
   */
  isTrainer?: boolean;
  /** Nom propre affiché à la place de l'espèce (dresseur de l'Aventure : le joueur, Blue, Pierre). */
  displayName?: string;
  /** Portrait affiché à la place de celui de sa définition (dresseur au sprite emprunté). */
  portraitId?: string;
  /** Taux de capture de l'espèce (Aventure, sauvages seulement). */
  catchRate?: number;
  level: number;
  currentHp: number;
  maxHp: number;
  baseStats: BaseStats;
  combatStats: BaseStats;
  /** Body weight in kilograms (from the species definition); drives weight-based move power. */
  weight: number;
  derivedStats: DerivedStats;
  statStages: Record<StatName, number>;
  statusEffects: StatusEffect[];
  position: Position;
  /**
   * Tile this mon started the battle on (stamped once at engine init). The team's spawn zone is the
   * union of its members' `spawnPosition`s. Drives the eject items (Bouton Fuite / Carton Rouge),
   * which teleport a mon back to a safe tile of its spawn zone.
   */
  spawnPosition?: Position;
  orientation: Direction;
  moveIds: string[];
  activeDefense: ActiveDefense | null;
  /** `actionCounter` of the last turn this mon used Endure/Detect-style defense (anti-spam gate). */
  lastEndureAtAction: number | null;
  toxicCounter: number;
  volatileStatuses: VolatileStatus[];
  recharging: boolean;
  gender: PokemonGender;
  nature: Nature;
  statSpread?: StatSpread;
  abilityId?: string;
  /**
   * Runtime ability override (ability-manip family, plan 153: Soucigraine → Insomnie, Imitation
   * copies the target's ability, Échange swaps). Replaces `abilityId` everywhere the effective
   * ability is read (via `effectiveAbilityId`). A single override at a time — a new cast overwrites
   * the previous one. Mirrors `typeOverride`: persists for the rest of the battle (no switch in this
   * game; forced teleport keeps the instance), cleared on KO.
   */
  abilityIdOverride?: string;
  /**
   * Ability suppressed for the rest of the battle (Suc Digestif / gastro-acid, plan 153). Takes
   * priority over `abilityIdOverride`: while true, `effectiveAbilityId` returns undefined (the mon
   * behaves as if it had no ability). Cleared on KO.
   */
  abilitySuppressed?: boolean;
  abilityFirstTriggered?: boolean;
  /**
   * Torche (flash-fire) took a Fire move in: its Fire moves deal ×1.5 from then on, even once it has
   * lost the ability (Mega Evolution, Échange, Suc Digestif). Cleared on KO.
   */
  hasAbsorbedFire?: boolean;
  /** Turns the holder has ended since the battle start, counted by its talent (Début Calme). */
  abilityTurnCounter?: number;
  heldItemId?: HeldItemId;
  /**
   * Items this mon's species keeps hold of (Arceus and its Plates, Giratina and its Griseous Orb):
   * they can't be removed, stolen, swapped, flung, nor given to it. Set at creation from the form
   * table of `packages/data`; follows the species, not a Morphing copy.
   */
  lockedHeldItemIds?: HeldItemId[];
  /**
   * In-battle visual form (Ceriflor Forme Ensoleillée, Morphéo's weather forms): the sprite shown
   * instead of `definitionId`'s. Look only, stats stay the definition's. Changed by `setVisualForm`,
   * which emits `FormChanged`.
   */
  formId?: string;
  /**
   * The forms it can take in battle, the one it joined in first; absent for most species. Changing form
   * (`changeBattleForm`) makes `definitionId`, the stats and the weight those of another entry.
   */
  battleForms?: readonly BattleForm[];
  /** The one of its `battleForms` its own Mega Stone gives it. Absent for whoever holds no stone of its species. */
  megaEvolution?: MegaEvolution;
  /**
   * Last item this mon consumed by its own effect (berry eaten, gem spent, White Herb…). Set by
   * `consumeHeldItem`; restored by Recyclage (recycle). NOT set when an item is knocked off, stolen,
   * burned, corroded or flung — those removals are not recyclable by the loser. Survives KO.
   */
  consumedItemId?: HeldItemId;
  /**
   * True once this mon has eaten any berry this battle (own consumption, or a berry fed to it via
   * Picore/Piqûre/Dégommage). Gates Éructation (belch). Never reset. Survives KO.
   */
  ateBerryThisBattle?: boolean;
  /**
   * Item it used up or threw since its last turn started, which Ramassage can still pick up. Unlike
   * `consumedItemId`, it covers Dégommage.
   */
  justSpentItemId?: HeldItemId;
  /** Ruminant: the berry to eat again as its next turn ends. */
  chewedBerry?: { itemId: string; eatenAtAction: number };
  /**
   * Persistent crit-stage boost (Baie Lansat, future Puissance/Affilage). Added to the move's
   * `critRatio` + item crit boost in the damage calc. Cleared on KO.
   */
  critStageBoost?: number;
  /**
   * One-shot guaranteed critical hit (Affilage / laser-focus, plan 151). When set, the caster's next
   * offensive move is forced to crit in the damage calc, regardless of its crit stage. Armed by the
   * `ArmGuaranteedCrit` effect; consumed at the end of the caster's NEXT completed action (whether it
   * attacked or not — the focus lasts one turn, canon). Cleared on KO. Stacks with `critStageBoost`
   * (Puissance stays posted for later hits).
   */
  guaranteedCritArmed?: boolean;
  /** Fantômasque (disguise) has absorbed its one hit. */
  disguiseBroken?: boolean;
  /** Tête de Gel (ice-face) has absorbed its one physical hit. */
  iceFaceBroken?: boolean;
  /** The sky has been free of snow since the ice head broke: the next snow makes it whole. */
  awaitsSnow?: boolean;
  /** Supermutation (zero-to-hero): ended one of its turns away from the starting tiles of its team. */
  hasLeftHome?: boolean;
  /** Paléosynthèse, Charge Quantique: the stat picked as the talent woke up. */
  paradoxStat?: Exclude<StatName, "hp" | "accuracy" | "evasion">;
  lockedMoveId?: string;
  /**
   * Lock-in multi-turn family (plan 149: Mania / Danse Fleurs / Colère / Grand Courroux / Brouhaha).
   * While `lockInTurnsRemaining > 0`, the mon is forced to repeat `lockInMoveId` — filtered in
   * `getLegalActions` + guarded in `submitAction` (own branch, kept distinct from `lockedMoveId` which
   * two-turn charge / Choice already use). Set + decremented AFTER the move resolves each turn; when it
   * reaches 0 the lock clears and (for `confuseOnEnd` moves) the caster is confused. Cleared on KO.
   */
  lockInMoveId?: string;
  lockInTurnsRemaining?: number;
  chargingMove?: {
    moveId: string;
    targetPosition?: Position;
    reaction?: ChargeReaction;
    /** Patience (bide): turns left to wait, HP lost to moves meanwhile, and who struck last. */
    stored?: { turnsLeft: number; damage: number; attackerId?: string };
  };
  /**
   * Reactive-charge state (plan 150). `focusInterrupted` is set when a Mitra-Poing (`focus`) user
   * takes any direct damage while charging → its T2 strike fails. `shellTrapArmed` is set when a
   * Carapiège (`shell`) user is hit by a physical move while charging → the T2 strike is enabled
   * (else it fails). Both are posted by `battle/charge-reaction.ts`, read at the T2 fire gate, and
   * cleared when the charge resolves / is cancelled / on KO. Bec-Canon (`beak`) needs no flag (its
   * burn is applied immediately in the hook).
   */
  focusInterrupted?: boolean;
  shellTrapArmed?: boolean;
  /**
   * Move-copy family (plan 144). Set by `prepareCalledMove` when the caster commits a call-move
   * (Métronome / Blabla Dodo / Mimique / Photocopie): holds the move rolled/resolved for this turn
   * so the renderer can reveal its targeting pattern (name masked for the random ones) before the
   * player places the target. `reveal` = whether the called move's identity is shown (true for the
   * deterministic copies, false for the random ones). Sticky across a cancelled placement — re-
   * selecting the source move returns the SAME called move (anti-reroll). Consumed when the matching
   * move fires; cleared by any other action and on KO, so that it never outlives what peers know.
   */
  pendingCalledMove?: {
    sourceMoveId: string;
    calledMoveId: string;
    reveal: boolean;
    /** Mimique: the mon whose last move is copied. */
    copiedMonId?: string;
  };
  semiInvulnerableState?: SemiInvulnerableState;
  substituteHp?: number;
  /**
   * Runtime type override (type-manip family: Conversion, Conversion 2, Copie-Type, Détrempage,
   * Flamme Ultime). When set, replaces the species types everywhere (STAB, effectiveness, terrain,
   * hazards, status immunity) via `resolveBaseTypes`. A single override at a time — a new cast
   * overwrites the previous one. `[]` means typeless (mono-Fire after Flamme Ultime), distinct from
   * `undefined` (no override). Persists for the rest of the battle (no switch in this game; forced
   * teleport keeps the instance). Cleared on KO.
   */
  typeOverride?: PokemonType[];
  /**
   * One more type on top of the others (Halloween, Maléfice Sylvain). Gone as soon as the types are
   * replaced as a whole (Détrempage, Morphing, Protéen), and on KO.
   */
  addedType?: PokemonType;
  /**
   * Runtime override of the raw Speed stat (Permuvitesse / speed-swap, plan 146). When set, replaces
   * `baseStats.speed` on the movement + turn-order (ctGain) paths via `effectiveBaseSpeed` — never on
   * the InfoPanel base-stat display, which keeps showing the species value (decision #597). Mirrors
   * `typeOverride`: a single by-instance override, persists for the rest of the battle (no switch in
   * this game; forced teleport keeps the instance), cleared on KO.
   */
  speedStatOverride?: number;
  /**
   * Runtime override of the raw Defense / Sp. Def stat (Partage Garde / guard-split, plan 162). When
   * set, replaces the species/transform value inside `effectiveCombatStats` (the single chokepoint the
   * damage calc reads) — never on the InfoPanel base-stat display, mirroring `speedStatOverride`
   * (decision, plan 162). Set to the caster↔target average by Partage Garde, persists for the rest of
   * the battle, cleared on KO, purged by Morphing at cast.
   */
  defenseStatOverride?: number;
  spDefenseStatOverride?: number;
  /** Same by-instance override for the raw Attack / Sp. Atk (Partage Force / power-split). */
  attackStatOverride?: number;
  spAttackStatOverride?: number;
  /**
   * Stockpile layers accumulated by Stockage (stockpile, plan 162), 0..3. Each layer also granted +1
   * Defense / +1 Sp. Def stage. Spent (and the stat boosts undone) by Relâche (spit-up) / Avale
   * (swallow). `undefined` means 0. Reset on KO.
   */
  stockpileCount?: number;
  /**
   * Actual Defense / Sp. Def stat-stage boost granted so far by Stockage (plan 162) — the real applied
   * amount, which may be less than `stockpileCount` if a stage was already near +6. Relâche / Avale
   * undo exactly this (canon: "reset by the number of levels they were raised by Stockpile"), never
   * more. `undefined` means 0. Reset on KO / cleared when the stockpile is spent.
   */
  stockpileDefBoost?: number;
  stockpileSpDefBoost?: number;
  /**
   * Délestage (unburden, plan 163): once the holder consumes or loses its held item, its Speed doubles
   * (movement + CT tempo, via `effectiveBaseSpeed`) for the rest of the battle. Reset on KO.
   */
  unburdenActive?: boolean;
  /**
   * Gaz Inhibiteur (neutralizing-gas, plan 163): recomputed each turn — true when this mon stands within
   * Manhattan r2 of a living Gaz Inhibiteur holder (other than itself). While true, its ability is
   * neutralized (`effectiveAbilityId` → undefined), except Gaz Inhibiteur itself.
   */
  abilitySuppressedByGas?: boolean;
  /** Recomputed with the gas: the held Garde-Talent does nothing, its holder stands in a Zone Magique. */
  abilityShieldJammed?: boolean;
  /**
   * Piège Sable (arena-trap, plan 163): recomputed each turn — true when a living enemy with an
   * effective Arena Trap ability stands adjacent (Chebyshev r1) and this grounded mon isn't exempt.
   * Blocks its Move action (getLegalActions) and drives the "piégé" InfoPanel badge.
   */
  arenaTrapped?: boolean;
  /**
   * Info-reveal abilities (plan 163) — set on this mon when an enemy with the matching ability entered
   * battle: Fouille (frisk) → its held item is revealed, Prédiction (forewarn) → its strongest move,
   * Anticipation (anticipation) → its ability. Consumed by the InfoPanel as hover badges. Latent in
   * full-info solo, real scouting once enemy info is hidden (multiplayer).
   */
  revealedItem?: boolean;
  revealedTopMove?: boolean;
  revealedAbility?: boolean;
  lastUsedMoveId?: string;
  /** Consecutive-cast count for Rollout (Roulade) — snowballs Dash range + power. Reset to 0 on any other move. */
  rolloutStreak?: number;
  /**
   * Set once Boul'Armure (defense-curl) is used — doubles the power of Roulade (rollout) and
   * Ball'Glace (ice-ball) for the rest of the battle. Persistent (unlike `rolloutStreak`, which any
   * other move resets); cleared only on faint.
   */
  usedDefenseCurl?: boolean;
  /** Set once Lilliput (minimize) is used, until it faints: Plaquage and the like crush it. */
  usedMinimize?: boolean;
  /** Set once Ultime Bastion (no-retreat) is used, until it faints: it can't be used again. */
  hasMadeLastStand?: boolean;
  /** Second Souffle (revival-blessing): done once, for the whole battle, even if its user is raised in turn. */
  hasRevivedAlly?: boolean;
  /**
   * Consecutive successful uses of the same move (Métronome objet) — 0..METRONOME_MAX_STEPS.
   * Drives the cumulative damage boost. Reset to 0 when the move changes or the previous use failed.
   */
  metronomeStreak?: number;
  /**
   * Action-clock stamps (B3 conditional-damage moves). Each holds the value of
   * `BattleState.actionCounter` at the moment the event happened. A stamp older than
   * `lastActedAtAction` means "not since my last action". Model-agnostic (round & CT).
   */
  /** `actionCounter` when this mon last completed an action. */
  lastActedAtAction?: number;
  /**
   * `actionCounter` when this mon last completed an OFFENSIVE action (a damaging move, `power > 0`).
   * Coup Bas (sucker-punch, plan 150) succeeds only when this equals `lastActedAtAction` — i.e. the
   * mon's most recent action was an attack, not a status move / displacement / wait. Freshness gate
   * that avoids the "attacked once, forever aggressive" stickiness of `lastUsedMoveId`.
   */
  lastOffensiveActionAtAction?: number;
  /** `actionCounter` when this mon last took any damage. */
  lastDamagedAtAction?: number;
  /** `actionCounter` when this mon last took damage from an enemy. */
  lastDamagedByEnemyAtAction?: number;
  /**
   * True while this mon holds a stat boost it has not yet "cashed in" by acting.
   * Set on any stat raise; cleared at the start of this mon's next action.
   * Drives Alluring Voice / Burning Jealousy (the CT-equivalent of "stats raised this turn").
   */
  hasFreshStatBoost?: boolean;
  /** True while one of its stats has dropped since the end of its last turn (Cent Rancunes). */
  hasFreshStatDrop?: boolean;
  /** Number of damaging hits taken since entering battle (Rage Fist). Never reset per-turn. */
  timesHit?: number;
  /** True when this mon's last resolved move failed (missed / blocked / immune) — Stomping Tantrum. */
  lastMoveFailed?: boolean;
  /** Move ids this mon has used at least once (Last Resort gate). */
  usedMoveIds?: string[];
  /**
   * True if this mon changed position this turn (own movement, knockback, or ice slide).
   * Reset at the start of each turn. Gates the Ingrain heal-over-time tick (B2 healing).
   */
  movedThisTurn?: boolean;
  /**
   * Back on its spawn zone, withdrawn (Demi-Tour) or raised since its last turn, the grid's reading of
   * a switch-in: Filature hits it harder, and its own talents of arrival play once (`Settled`). Cleared
   * when its turn starts.
   */
  arrival?: Arrival;
  /**
   * Pending Wish heal (B2 healing). `healAmount` is frozen at cast (50% of the caster's max HP);
   * `castAtAction` is `BattleState.actionCounter` at cast. Fires on the target's next turn when
   * `actionCounter > castAtAction`. Follows the mon, not the tile.
   */
  pendingWish?: { healAmount: number; castAtAction: number };
  /**
   * One-shot Charge-Time tax from Dépit (spite). Added to this mon's `actionCost` on its next
   * completed action, then cleared — delaying its following turn. Cleared on KO.
   */
  pendingCtPenalty?: number;
  /**
   * Requiem (perish-song) death aura, owned by the caster. A mobile zone of Manhattan `radius`
   * centred on the caster (recomputed from its live position, so it follows the caster). Decremented
   * on the caster's own turn; when `turnsRemaining` reaches 0 every living mon inside the zone faints
   * — allies, enemies and the caster itself (always at the centre → a true sacrifice). Cleared on KO
   * (the aura dies with its caster, no ghost clock).
   */
  perishAura?: { turnsRemaining: number; radius: number };
  /**
   * Helping Hand buff (Coup d'Main): set on an adjacent ally. On the ally's NEXT completed action it
   * is consumed: an offensive move (`power > 0`) is multiplied by `HELPING_HAND_MULTIPLIER`; a
   * status/heal move wastes it. Either way it clears after that action. Cleared on KO.
   */
  helpingHand?: boolean;
  /** Baie Micle eaten: moves are ×1.2 accurate until the end of the holder's next turn. Cleared on KO. */
  micleBoost?: boolean;
  /**
   * Attribution of the last damaging hit this mon received (plan 147). Stamped in `handle-damage`
   * on every non-recoil hit that lowers HP; read by `handleKo` to resolve Lien du Destin (KO the
   * killer) and Rancune (lock the killing move on the killer). Overwritten by each new hit.
   */
  lastHitBy?: { attackerId: string; moveId: string };
  /**
   * Move ids permanently locked on this mon by an enemy's Rancune (grudge, plan 147): the mon KO'd a
   * Rancune holder with this move, so it can no longer select it for the rest of the battle. Filtered
   * in `getLegalActions` + guarded in `submitAction`. Cleared on KO (a fresh corpse holds no grudge-lock).
   */
  grudgeLockedMoveIds?: string[];
  /**
   * Grounded by Anti-Air (smack-down, plan 152): a Flying-type mon hit by Anti-Air loses its Ground-
   * move immunity and becomes vulnerable to grounded-only entry hazards, mirroring a Gravité zone but
   * per-instance. Read via `isEffectivelyGrounded`. Persists for the rest of the battle (no switch in
   * this game); cleared on KO.
   */
  smackedDown?: boolean;
  /**
   * Bâillement (yawn, plan 154): drowsiness countdown. Set to 1 on cast; the end-turn
   * `drowsy-tick-handler` decrements it after the target has acted, and at 0 applies Asleep — the
   * canon "one action of respite, then sleep". Not position-linked. Cleared on KO.
   */
  drowsyTurns?: number;
  /**
   * Vol Magnétik (magnet-rise, plan 154): remaining turns of temporary levitation. While `> 0` the mon
   * is effectively flying (Ground immunity + floats over lava/deep-water/hazards) unless a Gravité zone
   * or Anti-Air (`smackedDown`) grounds it — both dominate via `isEffectivelyGrounded`. Decremented
   * every start-turn by `magnet-rise-tick-handler`. Cleared on KO.
   */
  magnetRiseTurns?: number;
  /**
   * Après Vous (after-you, plan 155): when set, this mon is promoted to the strictly-next actor in
   * the CT scheduler at the start of the next `advanceTurn` (via `promoteToImmediateNext`), then the
   * flag is cleared. Set on an ally by the caster; keeps the effect handler free of engine access.
   * Cleared on KO.
   */
  pendingCtPromotion?: boolean;
  /**
   * À la Queue (quash): flag read at the start of the next `advanceTurn` (via `demoteBehind`), then
   * cleared. `quashedAtAction` stamps the action clock: the mon can't be quashed again until it has
   * played, or a duel would never give it a turn back. Both cleared on KO.
   */
  pendingCtDemotion?: boolean;
  quashedAtAction?: number;
  /** Move used on the turn this mon last ended, none when it passed (Tourmente). Cleared on KO. */
  previousTurnMoveId?: string;
  /** Kilograms shed by Allègement (autotomize), cumulative. Cleared on KO. */
  weightReduction?: number;
  /**
   * Morphing / Imposteur (plan 157): snapshot of the copied identity. When set, the mon fights as a
   * copy of `definitionId` — combat stats, base speed, types, ability, moves, weight and gender are
   * read from here (via the `effective*` helpers), while `maxHp`/`currentHp` stay the caster's
   * (#649) and `statStages` are a plain snapshot taken at cast (#650, mutated in place afterwards).
   * Priority is `specific override > transformState > species` (#656): a later Détrempage / Échange /
   * Permuvitesse re-posts its own override which wins; `applyTransform` purges the caster's
   * pre-existing `typeOverride`/`abilityIdOverride`/`abilitySuppressed`/`speedStatOverride` at cast so
   * the morph is the active layer immediately. Also the "already transformed" gate. Cleared on KO.
   */
  transformState?: {
    definitionId: string;
    /** The roster entry the copied mon joined the battle as, whatever its form. */
    startingDefinitionId: string;
    combatStats: BaseStats;
    baseSpeed: number;
    types: PokemonType[];
    abilityId?: string;
    moveIds: string[];
    weight: number;
    gender: PokemonGender;
  };
}
