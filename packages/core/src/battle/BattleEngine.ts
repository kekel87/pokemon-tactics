import {
  TRAINER_HITS,
  TRAINER_KO_TURNS_PER_FOE,
  trainerDamage,
} from "../adventure/battle/adventure-battle-state";
import { ignoresOrder } from "../adventure/progression/obedience";
import { ActionError } from "../enums/action-error";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { CallMoveSourceKind } from "../enums/call-move-source-kind";
import { Category } from "../enums/category";
import { ChargeReaction } from "../enums/charge-reaction";
import { DefensiveKind } from "../enums/defensive-kind";
import { Direction } from "../enums/direction";
import { DynamicPowerKind } from "../enums/dynamic-power-kind";
import { EffectKind } from "../enums/effect-kind";
import { EffectTarget } from "../enums/effect-target";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { FieldGlobalKind } from "../enums/field-global-kind";
import { FieldTerrain } from "../enums/field-terrain";
import type { ForfeitReason } from "../enums/forfeit-reason";
import { HeldItemId } from "../enums/held-item-id";
import { HeldItemTypeSource } from "../enums/held-item-type-source";
import { HitAndRunRetreatFallbackReason } from "../enums/hit-and-run-retreat-fallback-reason";
import { MegaBlockReason } from "../enums/mega-block-reason";
import { MoveBlockReason } from "../enums/move-block-reason";
import { MoveFailedReason } from "../enums/move-failed-reason";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { SurvivalGuardKind } from "../enums/survival-guard-kind";
import { TargetingKind } from "../enums/targeting-kind";
import { isTerrainPassable, TerrainType } from "../enums/terrain-type";
import { Weather } from "../enums/weather";
import { aimsToward } from "../grid/aims-toward";
import { Grid } from "../grid/Grid";
import {
  type DashResolution,
  resolveBlastEpicenter,
  resolveDash,
  resolveTargeting,
} from "../grid/targeting";
import {
  enumerateHitAndRunRetreatTiles,
  isValidHitAndRunRetreat,
} from "../grid/validate-hit-and-run-retreat";
import type {
  AbilityEndTurnContext,
  AbilityHandler,
  AuraCheckContext,
  BlockResult,
} from "../types/ability-definition";
import type { Action, ActionResult } from "../types/action";
import { Arrival } from "../types/arrival";
import type { BattleEvent } from "../types/battle-event";
import {
  AuraDissipatedReason,
  ProtectionReason,
  StatChangeOrigin,
  TypeChangeReason,
} from "../types/battle-event";
import type { BattleReplay } from "../types/battle-replay";
import type { BattleState } from "../types/battle-state";
import type { CtTimelineEntry } from "../types/ct-timeline-entry";
import type { DamageEstimate } from "../types/damage-estimate";
import type { Effect } from "../types/effect";
import type { EntryHazardCell } from "../types/entry-hazard-cell";
import type { HeldItemDefinition } from "../types/held-item-definition";
import type { HpLoss } from "../types/hp-loss";
import type { MegaOffer } from "../types/mega-offer";
import type { MoveDefinition } from "../types/move-definition";
import type { MovePreview } from "../types/move-preview";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import type { RaisedMon } from "../types/raised-mon";
import type { RangeConfig } from "../types/range-config";
import type { ReplayForfeit } from "../types/replay-forfeit";
import { SemiInvulnerableState } from "../types/semi-invulnerable-state";
import { DEFAULT_STATUS_RULES, type StatusRules } from "../types/status-rules";
import type { TargetingPattern } from "../types/targeting-pattern";
import type { TileState } from "../types/tile-state";
import type { TraversalContext } from "../types/traversal-context";
import type { TypeChart } from "../types/type-chart";
import { deepCopy } from "../utils/deep-copy";
import { directionFromTo, stepInDirection } from "../utils/direction";
import { isSamePosition } from "../utils/is-same-position";
import { manhattanDistance } from "../utils/manhattan-distance";
import type { RandomFn } from "../utils/prng";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { abilityScaledStages } from "./ability-scaled-stages";
import { holdsAbilityShield } from "./ability-shield";
import { abilityStatusBlock } from "./ability-status-block";
import { resolveDefensiveAbility } from "./ability-suppression";
import { checkAccuracy, computeEffectiveAccuracy, spendLockedOn } from "./accuracy-check";
import {
  applyAdventureItem,
  countsForSide,
  listTrainerActions,
  throwAdventureBall,
} from "./adventure-actions";
import { applyImpactDamage } from "./apply-impact-damage";
import { applyStatStage } from "./apply-stat-stage";
import { asRevealed } from "./as-revealed";
import {
  findActiveAurasProtectingTarget,
  isProtectedFromStatus,
  removeAurasOfCaster,
} from "./aura-system";
import {
  changeBattleForm,
  formChanged,
  returnToStartingForm,
  startingDefinitionId,
  turnBattleForm,
} from "./battle-form";
import { beatUpPowers } from "./beat-up-powers";
import { berryPotency } from "./berry-potency";
import { areBerriesSuppressed } from "./berry-suppression";
import { withBestCategory } from "./best-category";
import { ChargeTimeTurnSystem } from "./ChargeTimeTurnSystem";
import { cheekPouchHeals } from "./cheek-pouch";
import { isCircumstantiallyImmune } from "./circumstantial-immunity";
import { clearVolatileState } from "./clear-volatile-state";
import { effectConditionHolds } from "./condition-eval";
import { isContactNullified } from "./contact-nullified";
import { dancersAnswering, receiveTalent } from "./copied-talents";
import { effectiveCritChance } from "./crit-chance";
import {
  CT_START,
  CT_WAIT,
  computeCtActionCost,
  computeCtGain,
  moveOwnCost,
  speedTempoMultiplier,
} from "./ct-costs";
import {
  type SpeedContext,
  speedTempoStages,
  speedWithoutItem,
  terrainSpeedMultiplier,
  weatherSpeedMultiplier,
} from "./current-speed";
import { estimateDamage, getTypeEffectiveness } from "./damage-calculator";
import {
  type CasterMoveContext,
  resolveCasterMoveContext,
  resolveDamageContext,
} from "./damage-context";
import { findDampInTargets } from "./damp-system";
import { priorityGuardOf } from "./dash-guard";
import {
  checkDefense,
  checkWideGuardCover,
  getAttackOrigin,
  isUnderCraftyShield,
  shareThroughGuard,
  shieldAgainst,
} from "./defense-check";
import { disposableCopy, disposableState } from "./disposable-copy";
import {
  decrementDistortionTimer,
  invertedDistortionSpeed,
  isInDistortionZone,
} from "./distortion-system";
import { nextEchoStreak, resolveDynamicPower } from "./dynamic-power-system";
import { eatHeldBerry } from "./eat-held-berry";
import { processEffects } from "./effect-processor";
import { effectiveAbilityId } from "./effective-ability";
import { turnOrderBaseSpeed } from "./effective-base-speed";
import {
  isAirborneAt,
  isAirborneIgnoringZones,
  isEffectivelyFlying,
  resolveBaseTypes,
  terrainTypesAt,
} from "./effective-flying";
import { effectiveHeldItem, speedHeldItem } from "./effective-held-item";
import { effectiveMoveIds } from "./effective-move-ids";
import { isElectrified, withElectrifiedType } from "./electrified";
import {
  absorbsToxicSpikes,
  getEntryHazardsAt,
  isGroundedOnlyHazard,
  removeEntryHazardCell,
  spikesDamage,
  stealthRockDamage,
} from "./entry-hazard-system";
import { isExposed } from "./exposed";
import { FacingZone, getFacingModifier, getFacingZone } from "./facing-modifier";
import { faintedAllyAt } from "./fainted-ally-at";
import { calculateFallDamage } from "./fall-damage";
import {
  activeHeldItemId,
  isAirborneMove,
  isEffectivelyGrounded,
  isInFieldGlobalZone,
  losesTypeImmunities,
  preventsAirborneMoves,
} from "./field-global-system";
import { fieldTerrainPosted } from "./field-terrain-posted";
import {
  decrementFieldTerrainsTimer,
  isEnemyPsychicBarrierAt,
  isOnFieldTerrain,
  PSYCHIC_BARRIER_IMPACT_HEIGHT,
  postFieldTerrain,
  resolveEffectiveTargeting,
} from "./field-terrain-system";
import { breakShell, intactShell } from "./first-hit-shell";
import { resistsForcedDisplacement } from "./forced-displacement";
import { ejectionTile, ejectToSpawn } from "./forced-teleport";
import {
  computeStrikeDamage,
  freezeOffense,
  hasStrikeOnTile,
  STRIKE_LOWEST_ROLL,
  tickFutureSightStrikesForCaster,
} from "./future-sight-system";
import { createAurasTickHandler } from "./handlers/aura-tick-handler";
import { createCursedTickHandler } from "./handlers/cursed-tick-handler";
import { defensiveClearHandler } from "./handlers/defensive-clear-handler";
import { distortionDecrementHandler } from "./handlers/distortion-tick-handler";
import { createDrowsyTickHandler } from "./handlers/drowsy-tick-handler";
import { fieldGlobalDecrementHandler } from "./handlers/field-global-tick-handler";
import {
  createFieldTerrainHealHandler,
  fieldTerrainDecrementHandler,
} from "./handlers/field-terrain-tick-handler";
import { healByTargetStatAmount } from "./handlers/handle-heal-by-target-stat";
import { corrodesTypeImmunity, isImmuneToStatusByType } from "./handlers/handle-status";
import { stealStatBoosts } from "./handlers/handle-steal-stat-boosts";
import { createHotTickHandler } from "./handlers/hot-tick-handler";
import { createInfatuationTickHandler } from "./handlers/infatuation-tick-handler";
import { magnetRiseTickHandler } from "./handlers/magnet-rise-tick-handler";
import { perishTickHandler } from "./handlers/perish-tick-handler";
import { roostedClearHandler } from "./handlers/roosted-clear-handler";
import { createSaltedTickHandler } from "./handlers/salted-tick-handler";
import { createSeededTickHandler } from "./handlers/seeded-tick-handler";
import { createStatusTickHandler } from "./handlers/status-tick-handler";
import { createSyrupTickHandler } from "./handlers/syrup-tick-handler";
import { tailwindDecrementHandler } from "./handlers/tailwind-tick-handler";
import { createTerrainTickHandler } from "./handlers/terrain-tick-handler";
import { timedVolatileTickHandler } from "./handlers/timed-volatile-tick-handler";
import { createTrappedTickHandler } from "./handlers/trapped-tick-handler";
import { applyTypeOverride } from "./handlers/type-change/apply-type-override";
import { untilNextTurnExpireHandler } from "./handlers/until-next-turn-expire-handler";
import { createWeatherTickHandler } from "./handlers/weather-tick-handler";
import { wishTickHandler } from "./handlers/wish-tick-handler";
import { isHealBlocked, isHealingMove } from "./heal-block-system";
import { getHeightModifier, HEIGHT_RANGE_BONUS_CAP } from "./height-modifier";
import { canEnterTerrain, canStopOn, canTraverse } from "./height-traversal";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";
import { isHeldItemLocked } from "./held-item-lock";
import { consumeHeldItem } from "./held-item-transfer";
import { withHeldItemType } from "./held-plate-type";
import { type HitPowerRange, hitPowerRange } from "./hit-power-range";
import { collectImprisonedMoveIds } from "./imprison-system";
import { withIonDelugeType } from "./ion-deluge";
import { isSureToBeHit, neverMisses } from "./is-sure-to-be-hit";
import { type KnockbackOutcome, predictKnockbackOutcome } from "./knockback-prediction";
import { withLevelDamage } from "./level-damage";
import { isLockInMove, resolveLockIn, wearLockIn } from "./lock-in";
import {
  isAssistCallable,
  isMetronomeCallable,
  isSleepTalkCallable,
} from "./move-copy/callable-moves";
import { isStatusMoveImmune, moveEffectiveness } from "./move-effectiveness";
import { moveFailed } from "./move-failed";
import { type MultiHitLuck, multiHitLuck } from "./multi-hit-luck";
import { resolveNaturePowerMove, resolveNaturePowerMoveId } from "./nature-power-system";
import { isOhkoMove, type OhkoImmunity, ohkoAccuracy, ohkoImmunityReason } from "./ohko";
import { resolveOpponentStatDropBlock } from "./opponent-stat-drop";
import { isDamageRecoil } from "./paid-recoil";
import { settleParadoxStat } from "./paradox-boost";
import { paysLifeOrb, silencesAfterEffects } from "./pays-life-orb";
import { checkPositionLinkedStatuses } from "./position-linked-statuses";
import { isImmuneToPowderMove } from "./powder-immunity";
import { computePressureBonus, isOffensiveMove, isStoppedByTypeImmunity } from "./pressure";
import { slipsThroughTrap } from "./pure-trap";
import { raisedMon } from "./raised-mon";
import { isRepeatBlocked } from "./repeat-block";
import { restoreLoweredStats } from "./restore-lowered-stats";
import { applyRevealsFromEvents } from "./reveal-tracking";
import { pendingRolloutIndex, recordLastUsedMove, rolloutRangeForIndex } from "./rollout-streak";
import { hasSecondStrike, withoutSecondStrike, withSecondStrike } from "./second-strike";
import {
  canMoveHitSemiInvulnerable,
  getSemiInvulnerableDamageMultiplier,
  NO_GUARD_ABILITY_ID,
} from "./semi-invulnerable";
import { soulHeartBoosts } from "./soul-heart";
import { isSilenced } from "./sound-block-system";
import { chewAgain, spentItemReactions } from "./spent-items";
import { foesBeside, splitPartner } from "./split-hits";
import { rewritesStatStages, statChangeItemReactions } from "./stat-change-items";
import { withStatOrigin } from "./stat-change-origin";
import { isMajorStatus } from "./stat-modifier";
import { BIDE_WAIT_TURNS, withStoredDamage } from "./stored-damage";
import { withStrongerCategory } from "./stronger-category";
import { ownLossOf, shouldSubstituteBlock } from "./substitute-system";
import {
  canImposeWeather,
  summonWeather,
  summonWeathersBySpeed,
  type WeatherSummon,
  weatherSetter,
} from "./summon-weather";
import { strikesRepeatedly } from "./surely-hits-twice";
import { tailwindSpeedMultiplier } from "./tailwind-system";
import {
  hasJustAttacked,
  isKnownToLackRequirement,
  lacksTargetRequirement,
} from "./target-requirement";
import {
  getImmuneTerrains,
  getMovementBudget,
  getMovementFactor,
  getTerrainTypeBonusFactor,
  isTerrainImmune,
} from "./terrain-effects";
import { asThawedByItsMove, isFrozen, thawsItsUser } from "./thaw";
import { isTormentBlocked } from "./torment-system";
import { isAlreadyHeldBy } from "./trap-kind";
import type { PhaseHandler } from "./turn-pipeline";
import { TurnPipeline } from "./turn-pipeline";
import { isUnderNoSleepAura } from "./uproar-aura";
import { withUserFormType } from "./user-form-type";
import { hpPaidByUser } from "./user-hp-loss";
import { hasStruckSomeone, sacrificesItsUser } from "./user-sacrifice";
import { flowerVeilBlock, statusVeilBlock } from "./veil-system";
import {
  clearWeather,
  decrementWeatherTimer,
  effectiveWeather,
  resistsWeatherDamage,
  shelteringFliers,
  shouldBlockFreezeInSun,
  weatherOfMoves,
  weatherUnder,
  withWeatherStages,
} from "./weather-system";

type EventHandler = (event: BattleEvent) => void;

/** Why a Pokémon leaves the battle. */
const Departure = { Ko: "ko", Forfeit: "forfeit", Capture: "capture" } as const;
type Departure = (typeof Departure)[keyof typeof Departure];

/** The events that tell how the stages of `from` become those of `to`. */
function stageChanges(from: PokemonInstance, to: PokemonInstance): BattleEvent[] {
  return Object.values(StatName).flatMap((stat) => {
    const stages = to.statStages[stat] - from.statStages[stat];
    return stages === 0
      ? []
      : [
          {
            type: BattleEventType.StatChanged,
            targetId: from.id,
            stat,
            stages,
            origin: StatChangeOrigin.GivenBack,
          },
        ];
  });
}

interface ReachableTile {
  position: Position;
  path: Position[];
}

interface BfsNode {
  position: Position;
  path: Position[];
  movementFactor: number;
}

/** What a mon is on one tile (plan 249): a Gravité or Zone Magique crossed mid-path changes it. */
interface MovementProfile {
  isFlying: boolean;
  terrainTypes: PokemonType[];
  immuneTerrains: ReadonlySet<TerrainType>;
}

/** Normalise, Peau Gelée, Peau Féérique: power bonus of a damaging move whose type they change. */
const ABILITY_TYPE_POWER_MULTIPLIER = 1.2;

const UNKNOWN_MON_PROFILE: MovementProfile = {
  isFlying: false,
  terrainTypes: [],
  immuneTerrains: getImmuneTerrains([], false),
};

/** Saisie (snatch) reaches this far: the official one has no range. */
export const SNATCH_RADIUS = 3;

/** States a mon is freed from when whoever put them on it faints. */
const ENDS_WITH_ITS_CASTER: ReadonlySet<StatusType> = new Set([
  StatusType.Seeded,
  StatusType.SyrupCovered,
  StatusType.Salted,
]);

export class BattleEngine {
  private readonly state: BattleState;
  private readonly moveRegistry: Map<string, MoveDefinition>;
  /** `typeChart` without the wind of Souffle Delta. */
  private readonly calmTypeChart: TypeChart;
  private readonly chargeTimeTurnSystem: ChargeTimeTurnSystem;
  private readonly listeners: Map<string, Set<EventHandler>>;
  private readonly grid: Grid;
  private readonly pokemonTypesMap: Map<string, PokemonType[]>;
  private readonly turnPipeline: TurnPipeline;
  private readonly random: RandomFn;
  private readonly seed: number;
  private readonly statusRules: StatusRules;
  private readonly abilityRegistry: AbilityHandlerRegistry | null;
  private readonly itemRegistry: HeldItemHandlerRegistry | null;
  private readonly recordedActions: Action[] = [];
  private readonly recordedForfeits: ReplayForfeit[] = [];
  private turnState = {
    hasMoved: false,
    hasActed: false,
    lastMoveId: null as string | null,
    /** CT cost of that move as announced: what it does to its user afterwards does not change it. */
    lastMoveBaseCost: 0,
    lastTargetIds: [] as string[],
    /** This turn already counted for Mania, Colère, Brouhaha… */
    hasWornLockIn: false,
  };
  /** What `settleStep` has already answered: a turn settles several times over one list of events. */
  private readonly settledEvents = new WeakSet<BattleEvent>();
  private aboveHalfIds: ReadonlySet<string> = new Set();
  /** Every mon and trap as they were: undoing a step gives back all it cost, to anybody. */
  private preMoveSnapshot: {
    team: PokemonInstance[];
    entryHazards: EntryHazardCell[];
  } | null = null;
  private restrictActions = false;
  private confusedThisTurn = false;
  /**
   * Affilage (laser-focus): snapshot of the actor's `guaranteedCritArmed` at the start of its action.
   * Consumed at end of turn only when it was already armed BEFORE this action (so the arming action
   * itself is not consumed — the crit lands on the NEXT action).
   */
  private critArmedAtActionStart = false;
  /** End-turn terrain tick handler, also reused to apply terrain the instant Gravité grounds a mon. */
  private readonly terrainTickHandler: PhaseHandler;
  private confusionChecked = false;
  private flinchedThisTurn = false;
  private battleOver = false;
  /**
   * Roll behind Métronome, Assistance and Blabla Dodo, drawn when the turn of a mon that knows one
   * begins. Only the peer who plays previews the called move: drawing it then would desync the others.
   */
  private calledMoveRoll: number | undefined = undefined;
  /** Verdict de fin retardé, révisable tant que la résolution court (plan 191). */
  private pendingBattleEnd: { winnerId: string | null } | null = null;
  /**
   * Les camps déjà annoncés éliminés (plan 210, lot D1), pour ne les annoncer qu'une fois.
   *
   * Un camp y entre aussi quand il ABANDONNE, sans être annoncé : `PlayerForfeited` le dit déjà, et
   * le journal n'a pas à ajouter « éliminé » derrière « quitte la partie ».
   *
   * Un camp en SORT s'il redevient vivant — Vœu Soin, là où la réanimation d'un camp rayé reste
   * permise (en local, décision #1047). Il sera donc réannoncé s'il retombe : l'annonce décrit ce
   * qui vient d'arriver, pas un statut définitif.
   */
  private readonly announcedEliminations = new Set<string>();
  /** Garde-fou de l'invariant « au plus un `BattleEnded` par combat » (plan 191). */
  private battleEndEmitted = false;
  /** The foe a forecast is about, while its asker may not have seen its item or talent. */
  private foeGuessedAt: string | undefined;
  /** Le move en cours de résolution porte un auto-K.O. → les court-circuits le laissent passer. */
  private selfKoPending = false;

  private startupEvents: BattleEvent[] = [];

  constructor(
    state: BattleState,
    moveRegistry: Map<string, MoveDefinition>,
    typeChart: TypeChart = {} as TypeChart,
    pokemonTypesMap: Map<string, PokemonType[]> = new Map(),
    turnPipeline: TurnPipeline = new TurnPipeline(),
    random?: RandomFn,
    seed = 0,
    statusRules: StatusRules = DEFAULT_STATUS_RULES,
    abilityRegistry: AbilityHandlerRegistry | null = null,
    itemRegistry: HeldItemHandlerRegistry | null = null,
  ) {
    this.state = state;
    // Normalize the action clock (B3 conditional-damage moves): always present at runtime
    // so stamps/streaks can be read and mutated regardless of how the state was built.
    this.state.actionCounter ??= 0;
    this.state.lastAllyFaintAtAction ??= {};
    this.state.lastTeamActionMoveId ??= {};
    this.state.echoStreak ??= {};
    // Stamp each mon's spawn tile once (eject items resolve their spawn zone from these). At init the
    // current position IS the spawn tile; `??=` keeps a value already set by a state-builder/replay.
    for (const pokemon of this.state.pokemon.values()) {
      pokemon.spawnPosition ??= { ...pokemon.position };
      // Un dresseur compte des coups, pas des PV (plan 255).
      if (pokemon.isTrainer === true) {
        pokemon.maxHp = TRAINER_HITS;
        pokemon.currentHp = Math.min(pokemon.currentHp, TRAINER_HITS);
      }
    }
    this.moveRegistry = moveRegistry;
    this.calmTypeChart = typeChart;
    this.pokemonTypesMap = pokemonTypesMap;
    this.turnPipeline = turnPipeline;
    // RNG injection: production paths (`BattleSetup`, replay-runner) always inject a seeded
    // PRNG (`createPrng(seed)`) so combat is deterministic, replayable, and never touches global
    // Math.random in the shipped app. The Math.random fallback below is a TEST-ONLY seam: unit
    // tests construct the engine without a `random` and drive outcomes via `vi.spyOn(Math, …)`.
    this.random = random ?? (() => Math.random());
    this.seed = seed;
    this.statusRules = statusRules;
    this.abilityRegistry = abilityRegistry;
    this.itemRegistry = itemRegistry;
    this.listeners = new Map();
    this.grid = new Grid(state.grid[0]?.length ?? 0, state.grid.length, state.grid);
    this.turnPipeline.registerStartTurn(defensiveClearHandler, 50);
    this.turnPipeline.registerStartTurn(
      createStatusTickHandler(this.random, this.statusRules, this.abilityRegistry ?? undefined),
      100,
    );
    this.turnPipeline.registerStartTurn(createInfatuationTickHandler(this.random), 150);
    // Vol Magnétik (plan 154): decrement the levitation counter at the start of the caster's turn.
    this.turnPipeline.registerStartTurn(magnetRiseTickHandler, 190);
    this.turnPipeline.registerStartTurn(wishTickHandler, 175);
    this.turnPipeline.registerStartTurn(untilNextTurnExpireHandler, 180);
    this.turnPipeline.registerEndTurn(
      createWeatherTickHandler({
        pokemonTypesMap: this.pokemonTypesMap,
        abilityRegistry: this.abilityRegistry ?? undefined,
        itemRegistry: this.itemRegistry ?? undefined,
      }),
      150,
    );
    this.turnPipeline.registerEndTurn(createAurasTickHandler(), 160);
    this.turnPipeline.registerEndTurn(
      createSeededTickHandler(this.abilityRegistry ?? undefined, this.itemRegistry ?? undefined),
      200,
    );
    this.turnPipeline.registerEndTurn(createHotTickHandler(this.itemRegistry ?? undefined), 250);
    this.turnPipeline.registerEndTurn(createFieldTerrainHealHandler(this.pokemonTypesMap), 260);
    this.turnPipeline.registerEndTurn(fieldTerrainDecrementHandler, 265);
    this.turnPipeline.registerEndTurn(distortionDecrementHandler, 268);
    this.turnPipeline.registerEndTurn(fieldGlobalDecrementHandler, 269);
    this.turnPipeline.registerEndTurn(tailwindDecrementHandler, 152);
    this.turnPipeline.registerEndTurn(perishTickHandler, 280);
    const wearDownDependencies = {
      pokemonTypesMap: this.pokemonTypesMap,
      abilityRegistry: this.abilityRegistry ?? undefined,
      itemRegistry: this.itemRegistry ?? undefined,
    };
    this.turnPipeline.registerEndTurn(createTrappedTickHandler(wearDownDependencies), 300);
    // Malédiction (plan 154): Cursed DoT ticks alongside the other damagePerTurn volatiles.
    this.turnPipeline.registerEndTurn(
      createCursedTickHandler(this.abilityRegistry ?? undefined),
      305,
    );
    this.turnPipeline.registerEndTurn(
      createSaltedTickHandler(this.pokemonTypesMap, this.abilityRegistry ?? undefined),
      306,
    );
    this.turnPipeline.registerEndTurn(createSyrupTickHandler(wearDownDependencies), 307);
    // Bâillement (plan 154): drowsiness → sleep, after the mon has acted this turn (respite window).
    this.turnPipeline.registerEndTurn(
      createDrowsyTickHandler({
        random: this.random,
        statusRules: this.statusRules,
        pokemonTypesMap: this.pokemonTypesMap,
        abilityRegistry: this.abilityRegistry ?? undefined,
      }),
      310,
    );
    this.turnPipeline.registerEndTurn(timedVolatileTickHandler, 350);
    this.terrainTickHandler = createTerrainTickHandler(
      this.pokemonTypesMap,
      this.itemRegistry ?? undefined,
      this.abilityRegistry ?? undefined,
    );
    this.turnPipeline.registerEndTurn(this.terrainTickHandler, 400);
    this.turnPipeline.registerEndTurn(roostedClearHandler, 500);

    // Only living mons enter the CT schedule. One that starts fainted (hp:0 ally for a Vœu Soin /
    // revive scenario) is excluded here — `onPokemonRevived` re-injects it when it comes back —
    // mirroring how a mid-battle KO is removed via `onPokemonKO`. Otherwise a fainted mon would be
    // handed a turn with no legal action but EndTurn.
    this.takeEntryForms();
    const pokemonIds = [...state.pokemon.values()]
      .filter((mon) => mon.currentHp > 0)
      .map((mon) => mon.id);
    this.chargeTimeTurnSystem = new ChargeTimeTurnSystem(pokemonIds, (id) =>
      this.getCtGainForPokemon(id),
    );
    // Un dresseur joue une fois par tour complet, après tous ses Pokémon (plan 255).
    for (const trainer of state.pokemon.values()) {
      if (trainer.isTrainer === true) {
        this.chargeTimeTurnSystem.registerTrainer(
          trainer.id,
          [...state.pokemon.values()]
            .filter((mon) => mon.playerId === trainer.playerId && mon.isTrainer !== true)
            .map((mon) => mon.id),
        );
      }
    }
    this.syncCtSnapshot();
    this.advanceTurn([]);

    this.triggerBattleStart();
    // Imposteur may just have handed a call-move to the first actor, whose turn has already begun.
    this.reserveCalledMoveRoll();
  }

  getGrid(): Grid {
    return this.grid;
  }

  consumeStartupEvents(): BattleEvent[] {
    const events = this.startupEvents;
    this.startupEvents = [];
    // Entry-time abilities (Intimidation, Gaz Inhibiteur…) announce themselves, so they count as
    // watched (plan 176).
    applyRevealsFromEvents(this.state, events);
    return events;
  }

  /**
   * TEST SEAM: pin which mon takes the next turn, coherently with the Charge Time scheduler. The
   * Charge Time system picks the fastest mon at construction; isolated move/item tests use this to
   * make a chosen mon the actor so the result is independent of relative Speed.
   */
  pinActiveForTest(pokemonId: string): void {
    // Already this mon's freshly-started turn (it was the natural Charge Time first actor): do not
    // re-run advanceTurn, which would tick its start-of-turn pipeline twice (e.g. sleep counter).
    if (this.state.activePokemonId === pokemonId) {
      return;
    }
    this.chargeTimeTurnSystem.forceActor(pokemonId);
    this.advanceTurn([]);
  }

  addStartupEvents(events: readonly BattleEvent[]): void {
    this.startupEvents.push(...events);
  }

  rerunBattleStartChecks(): void {
    // Reconcile the CT schedule with post-construction HP edits (the sandbox may spawn a member
    // already fainted — an hp:0 ally for a Vœu Soin / revive scenario). Drop each fainted mon from
    // the scheduler (mirroring a mid-battle KO), and if the current actor is now fainted, advance to
    // the next living one so no turn is ever handed to a KO'd Pokémon.
    let activeFainted = false;
    for (const pokemon of this.state.pokemon.values()) {
      if (pokemon.currentHp <= 0) {
        this.chargeTimeTurnSystem.onPokemonKO(pokemon.id);
        if (this.state.activePokemonId === pokemon.id) {
          activeFainted = true;
        }
      }
    }
    if (activeFainted) {
      this.advanceTurn([]);
    }

    if (!this.abilityRegistry) {
      return;
    }
    // Whoever already announced a talent when the battle was built (Télécharge, Calque…) had its entry.
    const enteredIds = new Set(
      this.startupEvents.flatMap((event) =>
        event.type === BattleEventType.AbilityActivated ? [event.pokemonId] : [],
      ),
    );
    this.takeEntryForms();
    // Gaz Inhibiteur (plan 163): establish the r2 suppression before entry auras fire so a gassed
    // ability (e.g. Intimidation) does not trigger on battle start.
    this.startupEvents.push(...this.recomputeGasSuppression());
    for (const pokemon of this.state.pokemon.values()) {
      if (pokemon.currentHp <= 0 || enteredIds.has(pokemon.id)) {
        continue;
      }
      const ability = this.abilityRegistry.getForPokemon(pokemon);
      if (!ability?.onBattleStart) {
        continue;
      }
      const events = ability.onBattleStart({
        self: pokemon,
        state: this.state,
        pokemonTypesMap: this.pokemonTypesMap,
        abilityRegistry: this.abilityRegistry ?? undefined,
      });
      this.startupEvents.push(...events);
    }
    this.settleParadoxStats();
  }

  getGameState(_playerId: string): BattleState {
    return this.state;
  }

  exportReplay(): BattleReplay {
    const replay: BattleReplay = { seed: this.seed, actions: [...this.recordedActions] };
    if (this.recordedForfeits.length > 0) {
      replay.forfeits = this.recordedForfeits.map((forfeit) => ({ ...forfeit }));
    }
    return replay;
  }

  /** Boule Pollen heals an ally and strikes nobody but a foe. */
  private sparesFromDamage(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
  ): boolean {
    const blow = move.effects.find((effect) => effect.kind === EffectKind.Damage);
    return (
      blow?.appliesIf !== undefined &&
      !effectConditionHolds(blow.appliesIf, attacker, target, this.state)
    );
  }

  estimateDamage(
    attackerId: string,
    moveId: string,
    defenderId: string,
    targetPosition?: Position,
    attackerPosition?: Position,
  ): DamageEstimate | null {
    const currentAttacker = this.state.pokemon.get(attackerId);
    const currentDefender = this.state.pokemon.get(defenderId);
    const rawMove = this.moveRegistry.get(moveId);
    if (!currentAttacker || !currentDefender || !rawMove) {
      return null;
    }
    // Lookahead: evaluate the hit as if the attacker stood on `attackerPosition` (a candidate move
    // destination), so zones / height / terrain / facing reflect where it would actually fire from.
    const originPosition = attackerPosition ?? currentAttacker.position;
    const thawed = this.asOnceCharged(
      asThawedByItsMove(
        attackerPosition === undefined
          ? currentAttacker
          : { ...currentAttacker, position: attackerPosition },
        rawMove,
      ),
      rawMove,
    );
    const effectiveMove = this.withStrikesAt(
      thawed,
      this.resolveMoveAgainst(thawed, rawMove, currentDefender),
      targetPosition ?? currentDefender.position,
    );
    const attacker = this.asItWillStrike(thawed, effectiveMove);
    // A called move whose own condition isn't met (Éructation without a berry eaten) will fizzle.
    if (!this.meetsUsageConditions(currentAttacker, effectiveMove)) {
      return null;
    }
    if (this.sparesFromDamage(currentAttacker, currentDefender, effectiveMove)) {
      return null;
    }
    const attackerTypes = this.effectiveTypesOf(attacker);
    const delayedStrike = effectiveMove.effects.find(
      (effect) => effect.kind === EffectKind.PostFutureSight,
    );
    if (delayedStrike !== undefined) {
      return this.estimateDelayedStrike(
        attacker,
        currentDefender,
        effectiveMove,
        delayedStrike.power,
        this.isKnownToFizzle(
          attacker,
          effectiveMove,
          moveId,
          targetPosition ?? currentDefender.position,
        ),
      );
    }
    const defenderTypes = this.effectiveTypesOf(currentDefender);
    const priorityGuard = priorityGuardOf(
      this.state,
      this.abilityRegistry ?? undefined,
      attacker,
      currentDefender,
      effectiveMove,
    );
    // Same resolution as the real hit — including a pending CALLED move (Métronome / Blabla Dodo /
    // Photocopie), which is committed before the confirm phase. Resolving only Force Nature here left
    // the preview describing the *caller*: "Métronome, 0 dégât, type Normal" for an incoming
    // Lance-Flammes. `resolveEffectiveMove` already folds in Force Nature and Champlification.
    // Zones and allies count from where a dash ends; height, terrain and facing from where it starts.
    const { striker, defender } = this.onceBoostsAreStolen(
      this.strikerOf(attacker, effectiveMove, targetPosition ?? currentDefender.position),
      currentDefender,
      effectiveMove,
    );
    // Its own aura (Garde Amie, Don Floral) moves with it.
    const board: BattleState =
      striker === currentAttacker
        ? this.state
        : { ...this.state, pokemon: new Map(this.state.pokemon).set(striker.id, striker) };
    const damageContext = resolveDamageContext(
      board,
      striker,
      defender,
      effectiveMove,
      attackerTypes,
      defenderTypes,
      this.abilityRegistry ?? undefined,
    );
    // The user turns to its aim before it strikes: Vent Arrière counts from there.
    const aim = targetPosition ?? currentDefender.position;
    const isAimedAtSelf = aim.x === originPosition.x && aim.y === originPosition.y;
    const turned = isAimedAtSelf
      ? striker
      : { ...striker, orientation: directionFromTo(originPosition, aim) };
    // Resolved here, where the state and the held items are known (Dégommage, Hommage Posthume…).
    const move: MoveDefinition = {
      ...resolveDynamicPower(damageContext.resolvedMove, turned, defender, {
        ...this.speedContext(),
        state: board,
        asSeen: (mon) => (mon.id === this.foeGuessedAt ? asRevealed(mon) : mon),
      }),
      dynamicPower: undefined,
    };
    const attackerHeight = this.grid.getTile(originPosition)?.height ?? 0;
    const defenderHeight = this.grid.getTile(defender.position)?.height ?? 0;
    const heightMod = getHeightModifier(
      attackerHeight,
      defenderHeight,
      move.ignoresHeight ?? false,
    );
    const attackerTerrain = this.grid.getTile(originPosition)?.terrain;
    const terrainMod = attackerTerrain
      ? getTerrainTypeBonusFactor(
          attackerTerrain,
          move.type,
          this.airborneAt(attacker, originPosition),
        )
      : 1.0;
    const impact = this.impactOf(attacker, move, targetPosition ?? defender.position);
    const attackOrigin = getAttackOrigin(attacker, move, impact, defender);
    const facingMod = getFacingModifier(getFacingZone(attackOrigin, defender));
    const exposureMod = this.exposureModifier(move, attackOrigin, defender);
    const guardShare = shareThroughGuard(
      attacker,
      defender,
      move,
      impact,
      this.state.pokemon.values(),
      this.grid,
    );
    // A foe's Ballon stays a surprise until it has been seen.
    const isKnownToFloat =
      (defender.revealedItem === true || defender.playerId === attacker.playerId) &&
      effectiveHeldItem(this.state, defender, this.itemRegistry)?.onTypeImmunity?.({
        self: defender,
        moveType: move.type,
        hitsAirborne: move.hitsAirborne,
      }).blocked === true;
    const isKnownToFizzle = this.isKnownToFizzle(
      attacker,
      effectiveMove,
      moveId,
      targetPosition ?? currentDefender.position,
    );
    const isKnownToMiss = isKnownToLackRequirement(
      this.state,
      move,
      defender,
      defender.revealedItem === true || defender.playerId === attacker.playerId,
    );
    const estimateTaken = (power: number, taker: PokemonInstance, share: number): DamageEstimate =>
      estimateDamage(
        striker,
        taker,
        { ...move, power },
        this.typeChart,
        attackerTypes,
        defenderTypes,
        heightMod,
        terrainMod,
        exposureMod,
        this.abilityRegistry ?? undefined,
        this.itemRegistry ?? undefined,
        damageContext.fieldTerrainBpMultiplier,
        damageContext.fieldTerrainDamageMultiplier,
        {
          weatherBpMultiplier: damageContext.weatherBpMultiplier,
          defenseWeatherMultiplier: damageContext.defenseWeatherMultiplier,
          screenMultiplier: damageContext.screenMultiplier,
          brickBreakMultiplier: damageContext.brickBreakMultiplier,
          weather: damageContext.activeWeather,
          targetAlreadyActed: damageContext.targetAlreadyActed,
          fieldGlobal: damageContext.fieldGlobal,
          // Coup d'Main / Garde Amie land after the roll in the real hit; the estimate must scale its
          // bounds the same way or it under/over-reports whenever either is up.
          postRollMultipliers: [...damageContext.postRollMultipliers, share, guardShare],
        },
      );
    // Sabotage strikes harder on an item it can take: not seen yet, it may be one or not.
    const isItemUnseen = this.foeGuessedAt === defender.id && defender.revealedItem !== true;
    const isItemGuessed = move.knockOffBoost === true && isItemUnseen;
    const estimateHit = (power: number, target: PokemonInstance, share = 1): DamageEstimate => {
      const estimate = isItemGuessed
        ? {
            ...estimateTaken(power, this.asHoldingSomething(target), share),
            min: estimateTaken(power, { ...target, heldItemId: undefined }, share).min,
          }
        : estimateTaken(power, target, share);
      const canHurt = isOhkoMove(move)
        ? estimate.effectiveness > 0
        : (move.fixedDamage ?? estimate.max) > 0;
      // Fantômasque and Tête de Gel take the first hit for their holder; a Clone stands before them.
      const shellLoss =
        !canHurt || shouldSubstituteBlock(attacker, target, move)
          ? null
          : this.shellLossOf(attacker, target, move);
      if (
        priorityGuard?.revealedAbility === true ||
        isKnownToFloat ||
        isKnownToFizzle ||
        isKnownToMiss
      ) {
        return { ...estimate, min: 0, max: 0, likely: 0, effectiveness: 0 };
      }
      if (move.damageFromLevel === true && estimate.effectiveness === 0) {
        return estimate;
      }
      if (move.fixedDamage !== undefined) {
        const taken = shellLoss ?? move.fixedDamage;
        return {
          ...estimate,
          effectiveness: 1,
          min: taken,
          max: taken,
          likely: taken,
          facingModifier: 1,
          heightModifier: 1,
          terrainModifier: 1,
          weatherModifier: 1,
          screenModifier: 1,
        };
      }
      return {
        ...estimate,
        ...(shellLoss === null
          ? {}
          : { min: shellLoss, max: shellLoss, likely: shellLoss, effectiveness: 1 }),
        facingModifier: facingMod,
      };
    };
    const powers = this.shareOfHits(
      striker,
      move,
      moveId,
      targetPosition ?? defender.position,
      defender,
    );
    const defenderItem = effectiveHeldItem(this.state, defender, this.itemRegistry);
    const first = estimateHit(powers.best[0] ?? move.power, defender);
    // Un dresseur perd un point par attaque qui porte, quel que soit le move (plan 255) : l'aperçu et
    // l'IA lisent ce qu'il perd vraiment, sinon chaque coup leur paraît un K.O.
    if (defender.isTrainer === true) {
      const isHit = first.max > 0 || (isOhkoMove(move) && first.effectiveness > 0);
      // Cadeau may heal instead: no hit is certain.
      const certain = Math.min(1, powers.worst.length);
      return isHit ? { ...first, min: certain, max: 1, likely: 1 } : first;
    }
    // The hit that breaks a Clone stops there; the ones after it find the holder untouched.
    const cloneHp = shouldSubstituteBlock(attacker, defender, move)
      ? (defender.substituteHp ?? 0)
      : null;
    if (powers.best.length === 1 && powers.worst[0] === powers.best[0]) {
      return cloneHp === null ? first : { ...first, pastClone: { min: 0, max: 0, likely: 0 } };
    }
    const exposed = cloneHp === null ? defender : { ...defender, substituteHp: undefined };
    // From the second hit on: Multiécaille is off, a resist berry is eaten, the disguise is broken.
    const wounded = {
      ...exposed,
      currentHp: Math.max(1, defender.currentHp - 1),
      heldItemId: defenderItem?.isBerry === true ? undefined : defender.heldItemId,
    };
    const shell = intactShell(this.abilityRegistry ?? undefined, wounded, attacker, move);
    if (shell !== null) {
      breakShell(wounded, shell);
    }
    // Armurouillée, Endurance, once seen: each hit finds another Defense than the one before.
    const takers: PokemonInstance[] = [exposed];
    // A shell makes the first hit neutral: the berry kept for a super effective one waits for the next.
    const isBerrySpared =
      shell !== null && !isItemUnseen && defenderItem?.softensHit?.(move.type, false) === false;
    let statStages = defender.statStages;
    for (const laterHit of powers.best.slice(1).keys()) {
      if (this.isAbilitySeenBy(attacker, defender)) {
        const reaction = this.reactionOnCopies(striker, { ...wounded, statStages }, move);
        statStages = reaction?.victim.statStages ?? statStages;
      }
      const heldItemId = isBerrySpared && laterHit === 0 ? defender.heldItemId : wounded.heldItemId;
      takers.push({ ...wounded, heldItemId, statStages });
    }
    // The first blow wakes Assurance for the ones after it.
    const wokenPower =
      damageContext.resolvedMove.dynamicPower?.kind ===
        DynamicPowerKind.TargetDamagedSinceLastAction && first.max > 0
        ? damageContext.resolvedMove.power * 2
        : undefined;
    const total = (hits: readonly number[], bound: "min" | "max") => {
      let cloneLeft = cloneHp ?? 0;
      let onClone = 0;
      let past = 0;
      let taken = 0;
      for (const [hit, power] of hits.entries()) {
        const share = hit === 0 ? 1 : (powers.laterHitShare ?? 1);
        if (cloneLeft > 0) {
          const absorbed = estimateHit(power, defender, share)[bound];
          onClone += absorbed;
          cloneLeft -= absorbed;
        } else {
          const struck = taken === 0 ? power : (wokenPower ?? power);
          past += estimateHit(struck, takers[taken] ?? wounded, share)[bound];
          taken += 1;
        }
      }
      return { dealt: onClone + past, past };
    };
    const best = total(powers.best, "max");
    const worst = total(powers.worst, "min");
    // A first hit lost on a shell leaves little between the bounds.
    const likely = Math.max(worst.dealt, Math.floor(best.dealt * powers.averageShare));
    const likelyPast = Math.min(best.past, Math.max(worst.past, likely - (cloneHp ?? 0)));
    return {
      ...first,
      min: worst.dealt,
      max: best.dealt,
      likely,
      ...(powers.laterHitShare === undefined ? {} : { isStruckTwice: true }),
      ...(cloneHp === null
        ? {}
        : { pastClone: { min: worst.past, max: best.past, likely: likelyPast } }),
    };
  }

  /**
   * Prescience and Vœu Destructeur on `target` as it stands: the strike lands with the offense frozen
   * at the cast, whatever its user holds and wherever it stands, and goes past a Clone.
   */
  private estimateDelayedStrike(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
    power: number,
    isKnownToFizzle: boolean,
  ): DamageEstimate {
    const offense = freezeOffense({
      attacker,
      attackerTypes: this.effectiveTypesOf(attacker),
      moveType: move.type,
      power,
    });
    const types = resolveBaseTypes(target, this.pokemonTypesMap);
    const negatesImmunities = losesTypeImmunities(this.state, target);
    const effectiveness = isKnownToFizzle
      ? 0
      : getTypeEffectiveness(
          move.type,
          types,
          this.typeChart,
          undefined,
          false,
          false,
          negatesImmunities,
        );
    const shellLoss = effectiveness === 0 ? null : this.shellLossOf(attacker, target, move);
    const taken = (roll: number): number =>
      effectiveness === 0
        ? 0
        : trainerDamage(
            target,
            shellLoss ??
              computeStrikeDamage(offense, target, types, this.typeChart, roll, negatesImmunities),
          );
    const max = taken(1);
    return {
      min: taken(STRIKE_LOWEST_ROLL),
      max,
      likely: max,
      effectiveness: shellLoss === null ? effectiveness : 1,
      facingModifier: 1,
      heightModifier: 1,
      terrainModifier: 1,
      weatherModifier: 1,
      screenModifier: 1,
      resolvedMoveType: move.type,
      resolvedPower: power,
    };
  }

  /** `target` with an item Sabotage strikes harder on. */
  private asHoldingSomething(target: PokemonInstance): PokemonInstance {
    return { ...target, heldItemId: HeldItemId.Leftovers, lockedHeldItemIds: undefined };
  }

  /** The talent of `other` holds no surprise for `asker`: a teammate's, or one seen at work. */
  private isAbilitySeenBy(asker: PokemonInstance, other: PokemonInstance): boolean {
    return other.playerId === asker.playerId || other.revealedAbility === true;
  }

  /**
   * An explosion that a Moiteur already seen among those it would reach will put out, or a Prescience
   * aimed at a tile that already awaits a strike.
   */
  private isKnownToFizzle(
    attacker: PokemonInstance,
    move: MoveDefinition,
    moveId: string,
    aim: Position,
  ): boolean {
    if (move.effects.some((effect) => effect.kind === EffectKind.PostFutureSight)) {
      return hasStrikeOnTile(this.state, aim);
    }
    if (move.isExplosion !== true && move.stoppedByDamp !== true) {
      return false;
    }
    const seen = this.tilesHitBy(attacker.id, moveId, aim).flatMap((tile) => {
      const other = this.state.pokemon.get(this.grid.getOccupant(tile) ?? "");
      return other !== undefined &&
        other.id !== attacker.id &&
        this.isAbilitySeenBy(attacker, other)
        ? [other]
        : [];
    });
    return findDampInTargets(attacker, seen, move) !== undefined;
  }

  /** Clepto-Mânes strikes with the stages it has just taken: both mons as they stand by then. */
  private onceBoostsAreStolen(
    striker: PokemonInstance,
    defender: PokemonInstance,
    move: MoveDefinition,
  ): { striker: PokemonInstance; defender: PokemonInstance } {
    if (!move.effects.some((effect) => effect.kind === EffectKind.StealStatBoosts)) {
      return { striker, defender };
    }
    const stood = { striker: disposableCopy(striker), defender: disposableCopy(defender) };
    stealStatBoosts(stood.striker, stood.defender, this.abilityRegistry ?? undefined);
    return stood;
  }

  /** What the target's facing and state change to a hit: back or front, Poursuite, caught in mid-air. */
  private exposureModifier(
    move: MoveDefinition,
    attackOrigin: Position,
    target: PokemonInstance,
  ): number {
    const facingZone = getFacingZone(attackOrigin, target);
    let modifier = getFacingModifier(facingZone);
    // Poursuite (pursuit): ×2 when the hit lands in the target's Back zone — stacks with the
    // universal 1.15 back bonus (→ 2.3× from behind), the grid reinterpretation of "×2 if fleeing".
    if (move.pursuitBackstab === true && facingZone === FacingZone.Back) {
      modifier *= 2;
    }
    if (target.semiInvulnerableState !== undefined) {
      modifier *= getSemiInvulnerableDamageMultiplier(move, target.semiInvulnerableState);
    }
    return modifier;
  }

  /**
   * The hits `defender` takes. Draco-Flèches: one hit for this foe and one for the other, or both for it when the other can't be
   * touched, or dodges.
   */
  private shareOfHits(
    attacker: PokemonInstance,
    move: MoveDefinition,
    moveId: string,
    aim: Position,
    defender: PokemonInstance,
  ): HitPowerRange {
    const powers = hitPowerRange(
      move,
      attacker,
      this.state,
      this.multiHitLuckOf(attacker),
      this.isSureToTouch(attacker, defender),
    );
    if (move.splitsHits !== true) {
      return powers;
    }
    const aimedId = this.grid.getOccupant(aim);
    const other =
      aimedId === defender.id
        ? splitPartner(this.state, this.occupantOf, attacker, aim)?.pokemon
        : this.state.pokemon.get(aimedId ?? "");
    if (
      other === undefined ||
      this.isMoveWastedOn(
        attacker.id,
        moveId,
        other.id,
        other.revealedAbility === true,
        attacker.position,
        aim,
      )
    ) {
      return powers;
    }
    const accuracy = this.effectiveAccuracyOf(attacker, move, other);
    const single = powers.best.slice(0, 1);
    return accuracy === null
      ? { worst: single, best: single, averageShare: 1 }
      : { worst: single, best: powers.best, averageShare: 1 - accuracy / 200 };
  }

  /**
   * Amour Filial strikes a second time only when the move aims at a single mon. Those it aims at count
   * even if they dodge, float or stand behind Abri, as in the games: what anybody can see on the board.
   */
  private withStrikesAt(
    attacker: PokemonInstance,
    move: MoveDefinition,
    aim: Position,
  ): MoveDefinition {
    if (!hasSecondStrike(move)) {
      return move;
    }
    return this.monsAimedAt(attacker, move, aim) > 1 ? withoutSecondStrike(move) : move;
  }

  /** How many others stand where the move strikes. */
  private monsAimedAt(attacker: PokemonInstance, move: MoveDefinition, aim: Position): number {
    return this.affectedTilesOf(attacker, move, aim).filter((tile) => {
      const occupant = this.state.pokemon.get(this.grid.getOccupant(tile) ?? "");
      return occupant !== undefined && occupant.id !== attacker.id && occupant.currentHp > 0;
    }).length;
  }

  /** Volt Assaut across empty ground is a way to move: there was nobody to miss. */
  private dashesAtNobody(user: PokemonInstance, move: MoveDefinition, aim: Position): boolean {
    return move.targeting.kind === TargetingKind.Dash && this.monsAimedAt(user, move, aim) === 0;
  }

  private multiHitLuckOf(attacker: PokemonInstance): MultiHitLuck {
    return multiHitLuck(
      this.state,
      attacker,
      this.abilityRegistry ?? undefined,
      this.itemRegistry ?? undefined,
    );
  }

  /** Protéen (protean), not triggered yet: the next move gives its type to the holder. */
  private isAboutToAdoptMoveType(pokemon: PokemonInstance): boolean {
    return (
      pokemon.abilityFirstTriggered !== true &&
      this.abilityRegistry?.getForPokemon(pokemon)?.adoptsMoveType === true
    );
  }

  /**
   * Everything the combat preview panel needs for one attacker→target pair (plan 175): damage range
   * with its modifiers, effective accuracy, crit odds, and any deterministic survive-at-1-HP guard.
   *
   * Read-only by construction — no RNG draw, no state mutation (Verrouillage is read, never
   * consumed), so the view can recompute it every time the player cycles the focused target.
   */
  previewMove(
    attackerId: string,
    moveId: string,
    defenderId: string,
    targetPosition?: Position,
  ): MovePreview | null {
    const attacker = this.state.pokemon.get(attackerId);
    const defender = this.state.pokemon.get(defenderId);
    const rawMove = this.moveRegistry.get(moveId);
    if (!attacker || !defender || !rawMove) {
      return null;
    }
    const move = this.withStrikesAt(
      attacker,
      this.resolveMoveAgainst(attacker, rawMove, defender),
      targetPosition ?? defender.position,
    );
    const damage = this.estimateDamage(attackerId, moveId, defenderId, targetPosition);
    // Zone Magique: a holder inside the zone has its crit-stage item (Lentilscope, Croc Rasoir…)
    // suppressed, exactly as the damage path does.
    const striker = this.strikerOf(attacker, move, targetPosition ?? defender.position);
    const attackerItem = effectiveHeldItem(this.state, striker, this.itemRegistry);
    // OHKO moves (Abîme, Guillotine, Empal'Korne, Glaciation) bypass the damage formula AND
    // `checkAccuracy`: they roll a flat `ohkoAccuracy`, and Fermeté makes the target outright immune
    // instead of surviving at 1 HP. Reporting them like a normal hit made the panel claim "survit".
    // An Aventure trainer only loses one hit to them (plan 255).
    // Nor does it get past the Fantômasque or the Tête de Gel that takes it.
    const ohko =
      isOhkoMove(move) &&
      defender.isTrainer !== true &&
      (shouldSubstituteBlock(attacker, defender, move) ||
        this.shellLossOf(attacker, defender, move) === null);
    const ohkoImmunity = ohko ? this.ohkoImmunityAgainst(attacker, move, defender) : null;
    // Prescience lands later, never critical, and nothing its target does holds it at 1 HP.
    const isDelayed = move.effects.some((effect) => effect.kind === EffectKind.PostFutureSight);
    return {
      damage,
      isInVain: this.isKnownToBeInVain(attacker, defender, move, moveId, targetPosition),
      isOhko: ohko,
      ohkoImmunity,
      accuracy: this.effectiveAccuracyOf(attacker, move, defender),
      critChance: isDelayed
        ? 0
        : effectiveCritChance(
            attacker,
            strikesRepeatedly(move) ? this.pastItsShell(attacker, defender, move) : defender,
            move,
            attackerItem,
            this.abilityRegistry ?? undefined,
          ),
      // A survive-at-1-HP guard is meaningless against an OHKO move — Fermeté there is a full
      // immunity, already reported via `ohkoImmunity`.
      isFatalGambit: this.isFatalGambit(attackerId, moveId, defenderId),
      survivalGuard:
        ohko || isDelayed
          ? null
          : this.survivalGuardOf(
              defender,
              attacker,
              move,
              moveId,
              targetPosition ?? defender.position,
            ),
    };
  }

  /**
   * Nothing the attack does can reach `target`, as its attacker can tell: Abri, Vol, Absorbe-Eau once
   * seen, Dévorêve on the awake, Relâche without a Stockage. A foe's unseen talent or item stays out.
   */
  private isKnownToBeInVain(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
    moveId: string,
    aim?: Position,
  ): boolean {
    if (!isOffensiveMove(move)) {
      return false;
    }
    if (
      !this.meetsUsageConditions(attacker, move) ||
      this.lacksStockpileFor(attacker, move) ||
      (attacker.chargingMove !== undefined && this.brokenCharge(attacker, move) !== null) ||
      !this.hasRequiredType(this.asItWillStrike(attacker, move), move) ||
      (move.failsUnlessTargetAggressive === true && !hasJustAttacked(target))
    ) {
      return true;
    }
    const isWasted = () =>
      this.isMoveWastedOn(attacker.id, moveId, target.id, true, undefined, aim);
    return target.playerId === attacker.playerId
      ? isWasted()
      : this.withMonsAs([asRevealed(target)], isWasted);
  }

  /** Whom Vœu Soin or Second Souffle would raise or heal on that tile. */
  previewRaisedMon(attackerId: string, moveId: string, tile: Position): RaisedMon | null {
    const caster = this.state.pokemon.get(attackerId);
    const move = this.getEffectiveMove(attackerId, moveId);
    return caster && move ? raisedMon(this.state, caster, move, tile) : null;
  }

  /**
   * What the move would cost its user in HP aimed at that tile, null when it costs nothing: read from a
   * rehearsal of the move on copies, every target hit. Only a recoil that follows the damage dealt comes
   * from the forecast, for its bounds. Judges the board as it stands: hide from it (`withMonsAs`) what
   * the asker isn't supposed to know.
   */
  previewUserHpLoss(attackerId: string, moveId: string, aim: Position): HpLoss | null {
    const user = this.state.pokemon.get(attackerId);
    const rawMove = this.moveRegistry.get(moveId);
    if (!user || !rawMove || this.isWindingUp(attackerId, moveId)) {
      return null;
    }
    const aimed = this.state.pokemon.get(this.grid.getOccupant(aim) ?? "");
    const move = this.withStrikesAt(user, this.resolveMoveAgainst(user, rawMove, aimed), aim);
    const damageRecoil = move.effects.find(isDamageRecoil);
    const { effectEvents, struck, isStifled } = this.rehearse(
      user,
      { ...move, effects: move.effects.filter((effect) => effect !== damageRecoil) },
      aim,
    );
    if (sacrificesItsUser(move, user.id, effectEvents, isStifled)) {
      return { min: user.currentHp, max: user.currentHp };
    }
    let paid = hpPaidByUser(user.id, effectEvents);
    if (
      move.crashOnMiss !== undefined &&
      !hasStruckSomeone(user.id, effectEvents) &&
      !this.dashesAtNobody(user, move, aim) &&
      this.suffersIndirectDamage(user)
    ) {
      paid += Math.max(1, Math.floor(user.maxHp * move.crashOnMiss.fraction));
    }
    const dealt =
      damageRecoil !== undefined && this.suffersMoveRecoil(attackerId, false)
        ? this.damageForeseenOn(struck, user, move, moveId, aim)
        : { min: 0, max: 0 };
    const total = (damage: number): number => {
      const recoil =
        damageRecoil === undefined || damage <= 0
          ? 0
          : Math.max(1, Math.floor(damage * damageRecoil.fraction));
      return Math.min(user.currentHp, paid + recoil);
    };
    const loss = { min: total(dealt.min), max: total(dealt.max) };
    return loss.max > 0 ? loss : null;
  }

  /** The move played on a copy of the board, as `executeUseMove` would once every roll to hit succeeds. */
  private rehearse(
    user: PokemonInstance,
    move: MoveDefinition,
    aim: Position,
  ): { effectEvents: BattleEvent[]; struck: PokemonInstance[]; isStifled: boolean } {
    const board = deepCopy(this.state);
    const attacker = deepCopy(this.asItWillStrike(user, move));
    board.pokemon.set(attacker.id, attacker);
    const impact = this.impactOf(user, move, aim);
    const canBeUsed = this.meetsUsageConditions(user, move);
    const isReached = (target: PokemonInstance): boolean =>
      target.id !== user.id &&
      target.currentHp > 0 &&
      !this.isOutOfReach(user, target, move) &&
      this.screenTargetByAbility(user, target, move, impact) === null &&
      (move.isOhko !== true ||
        this.ohkoImmunityAgainst(user, move, target, this.effectiveTypesOf(target)) === null) &&
      (move.requiresTargetAsleep !== true ||
        target.statusEffects.some(({ type }) => type === StatusType.Asleep));
    const targets =
      canBeUsed && !this.lacksStockpileFor(user, move) && this.hasRequiredType(attacker, move)
        ? this.affectedTilesOf(user, move, aim).flatMap((tile) => {
            const target = this.state.pokemon.get(this.grid.getOccupant(tile) ?? "");
            return target !== undefined && isReached(target) ? [target] : [];
          })
        : [];
    const isStifled =
      (move.isExplosion === true || move.stoppedByDamp === true) &&
      findDampInTargets(user, targets, move) !== undefined;
    if (!canBeUsed || isStifled || this.findSnatcher(user, move) !== undefined) {
      return { effectEvents: [], struck: [], isStifled };
    }
    const copies = targets.flatMap(({ id }) => board.pokemon.get(id) ?? []);
    const effectEvents = this.dryRun(attacker, copies, move, board, () => 0.5, impact);
    // Not read from the HP left: a berry may have given back more than the hit took.
    const struck = targets.filter(({ id }) =>
      effectEvents.some(
        (event) =>
          event.type === BattleEventType.DamageDealt &&
          event.targetId === id &&
          event.recoil !== true &&
          event.amount > 0,
      ),
    );
    return { effectEvents, struck, isStifled };
  }

  /** HP, or Clone, that the move is about to take from all these targets together. */
  private damageForeseenOn(
    targets: readonly PokemonInstance[],
    user: PokemonInstance,
    move: MoveDefinition,
    moveId: string,
    aim: Position,
  ): HpLoss {
    const dealt = { min: 0, max: 0 };
    for (const target of targets) {
      const estimate = this.estimateDamage(user.id, moveId, target.id, aim);
      const isBehindClone = shouldSubstituteBlock(user, target, move);
      if (!estimate || (!isBehindClone && this.shellLossOf(user, target, move) !== null)) {
        continue;
      }
      const spared = this.survivalGuardOf(target, user, move, moveId, aim) === null ? 0 : 1;
      const cloneHp = isBehindClone ? (target.substituteHp ?? 0) : 0;
      const ceiling = target.currentHp - spared;
      const loss = ownLossOf(estimate);
      dealt.min += Math.min(cloneHp, estimate.min) + Math.min(ceiling, loss.min);
      dealt.max += Math.min(cloneHp, estimate.max) + Math.min(ceiling, loss.max);
    }
    return dealt;
  }

  /**
   * What Fantômasque or Tête de Gel makes `target` lose in place of the next hit of `move`, null when
   * neither stands in the way. Judges the instances given: hide what the asker isn't supposed to know.
   */
  shellLossOf(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
  ): number | null {
    const shell = intactShell(this.abilityRegistry ?? undefined, target, attacker, move);
    return shell?.damage ?? null;
  }

  /** No hit of the move can miss: Verrouillage on one side, or a target that can't dodge. */
  private isSureToTouch(attacker: PokemonInstance, defender: PokemonInstance): boolean {
    return (
      attacker.volatileStatuses.some(({ type }) => type === StatusType.LockedOn) ||
      isSureToBeHit(this.abilityRegistry ?? undefined, attacker, defender)
    );
  }

  private effectiveAccuracyOf(
    attacker: PokemonInstance,
    move: MoveDefinition,
    defender: PokemonInstance,
  ): number | null {
    if (neverMisses(this.abilityRegistry ?? undefined, attacker, defender)) {
      return null;
    }
    if (isOhkoMove(move)) {
      return attacker.volatileStatuses.some((v) => v.type === StatusType.LockedOn) ||
        isExposed(defender)
        ? null
        : ohkoAccuracy(move, this.effectiveTypesOf(this.asItWillStrike(attacker, move)));
    }
    return computeEffectiveAccuracy(
      move,
      attacker,
      defender,
      this.terrainEvasionBonusFor(defender),
      this.abilityRegistry ?? undefined,
      this.state,
      this.itemRegistry ?? undefined,
    );
  }

  /** Chance from 0 to 1 that `moveId` touches the target, the attacker standing on its `position`. */
  hitChance(attacker: PokemonInstance, moveId: string, target: PokemonInstance): number {
    const move = this.moveRegistry.get(moveId);
    if (!move) {
      return 0;
    }
    const effectiveMove = this.resolveEffectiveMove(attacker, move);
    return Math.min(1, (this.effectiveAccuracyOf(attacker, effectiveMove, target) ?? 100) / 100);
  }

  /** Evasion stages a defender owes to its tile (Herbe Haute +1, unless immune to it). */
  private terrainEvasionBonusFor(defender: PokemonInstance): number {
    const tile = this.grid.getTile(defender.position);
    if (tile?.terrain !== TerrainType.TallGrass) {
      return 0;
    }
    return isTerrainImmune(
      TerrainType.TallGrass,
      this.effectiveTypesOf(defender),
      this.airborneAt(defender),
    )
      ? 0
      : 1;
  }

  /** `defender` as the second hit finds it: the Tête de Gel or the Fantômasque is gone. */
  private pastItsShell(
    attacker: PokemonInstance,
    defender: PokemonInstance,
    move: MoveDefinition,
  ): PokemonInstance {
    const shell = intactShell(this.abilityRegistry ?? undefined, defender, attacker, move);
    if (shell === null) {
      return defender;
    }
    const bared = disposableCopy(defender);
    breakShell(bared, shell);
    return bared;
  }

  /**
   * The deterministic survive-at-1-HP effect currently shielding `defender`, if any — mirrors the
   * order `handle-damage.ts` applies them (Ténacité first, then Fermeté, then Ceinture Force).
   * Fermeté and Ceinture Force only bite from full HP, so they are reported only then.
   */
  private survivalGuardOf(
    defender: PokemonInstance,
    attacker: PokemonInstance,
    move: MoveDefinition,
    moveId: string,
    aim: Position,
  ): SurvivalGuardKind | null {
    // A hit the shell takes leaves nothing to survive.
    if (this.shellLossOf(attacker, defender, move) !== null) {
      return null;
    }
    if (defender.activeDefense?.kind === DefensiveKind.Endure) {
      return SurvivalGuardKind.Endure;
    }
    // The first hit takes the defender off full HP, the next one goes through.
    const certainHits = this.shareOfHits(attacker, move, moveId, aim, defender).worst.length;
    if (defender.currentHp < defender.maxHp || certainHits > 1) {
      return null;
    }
    // Brise Moule ignores Fermeté, so resolve it through the same breakable-ability path as damage.
    if (
      resolveDefensiveAbility(this.abilityRegistry ?? undefined, defender, attacker, move)?.id ===
      "sturdy"
    ) {
      return SurvivalGuardKind.Sturdy;
    }
    return effectiveHeldItem(this.state, defender, this.itemRegistry)?.id === HeldItemId.FocusSash
      ? SurvivalGuardKind.FocusSash
      : null;
  }

  /**
   * The B4-resolved move for a given caster (Nature Power swap / Expanding Force targeting / Grassy
   * Glide range), from the caster's current tile. Used by the renderer to preview the morphed
   * targeting and tooltip. Returns the raw move when nothing morphs, or null when unknown.
   */
  getEffectiveMove(pokemonId: string, moveId: string): MoveDefinition | null {
    const pokemon = this.state.pokemon.get(pokemonId);
    const move = this.moveRegistry.get(moveId);
    if (!pokemon || !move) {
      return null;
    }
    return this.resolveEffectiveMove(pokemon, move);
  }

  /** The attack Force Nature becomes for `user`, standing on the tile its instance names. */
  naturePowerMoveIdOf(user: PokemonInstance): string {
    return resolveNaturePowerMoveId(this.state, this.grid, user);
  }

  /**
   * Move-copy (plan 144): commit a call-move (Métronome / Blabla Dodo / Mimique / Photocopie) and
   * resolve the move it will execute, WITHOUT consuming the turn. Stores the result on the caster's
   * `pendingCalledMove` so the final `submitAction(UseMove, sourceMoveId, targetPosition)` swaps to it
   * (via `resolveEffectiveMove`). Returns the called move id, its effective targeting (to highlight),
   * and `reveal` (false ⇒ the renderer masks the move's identity — the random callers).
   *
   * Idempotent: a pending resolution for the same source is returned unchanged, and the random callers
   * read the roll reserved at the start of the turn (`calledMoveRoll`), so cancelling the placement and re-selecting the source returns the SAME
   * called move (anti-reroll). `selectedTargetId` feeds the `target-last` source (Mimique).
   * Returns `{ failed: true }` when there is no move to call (Mimique/Photocopie before any move was
   * used, or an empty pool), or no tile to aim it at.
   */
  prepareCalledMove(
    casterId: string,
    sourceMoveId: string,
    selectedTargetId?: string,
  ): { calledMoveId: string; targeting: TargetingPattern; reveal: boolean } | { failed: true } {
    const caster = this.state.pokemon.get(casterId);
    const sourceMove = this.moveRegistry.get(sourceMoveId);
    if (!caster || !sourceMove || sourceMove.callMove === undefined) {
      return { failed: true };
    }

    const existing = caster.pendingCalledMove;
    const pending =
      existing !== undefined && existing.sourceMoveId === sourceMoveId
        ? existing
        : (() => {
            const resolved = this.resolveCalledMove(caster, sourceMove.callMove, selectedTargetId);
            if (resolved === null) {
              return undefined;
            }
            return { sourceMoveId, ...resolved };
          })();
    if (pending === undefined) {
      return { failed: true };
    }
    caster.pendingCalledMove = pending;
    // Nowhere to play it (Conversion 2 with nobody around): the move fails and spends the turn.
    if (
      caster.id === this.state.activePokemonId &&
      !this.turnState.hasActed &&
      this.legalAimsOf(sourceMoveId).length === 0
    ) {
      caster.pendingCalledMove = undefined;
      return { failed: true };
    }

    const effectiveMove = this.resolveEffectiveMove(caster, sourceMove);
    return {
      calledMoveId: pending.calledMoveId,
      targeting: effectiveMove.targeting,
      reveal: pending.reveal,
    };
  }

  /**
   * Resolve the call-move of an action played on another peer, whose player saw the called move
   * before aiming it. To be done before checking that the action is legal: nothing is prepared for a
   * move the active mon can't play now, nor for a copied mon out of its reach.
   */
  prepareReceivedAction(action: Action): void {
    const active = this.state.pokemon.get(this.state.activePokemonId);
    if (action.kind !== ActionKind.UseMove || active?.id !== action.pokemonId) {
      return;
    }
    // What a refused action left behind.
    active.pendingCalledMove = undefined;
    const source = this.moveRegistry.get(action.moveId)?.callMove;
    const aims = this.legalAimsOf(action.moveId);
    if (source === undefined || aims.length === 0) {
      return;
    }
    if (source !== CallMoveSourceKind.TargetLast) {
      this.prepareCalledMove(active.id, action.moveId);
      return;
    }
    const copied = this.state.pokemon.get(
      action.copiedMonId ?? this.grid.getOccupant(action.targetPosition) ?? "",
    );
    if (
      copied !== undefined &&
      aims.some((aim) => aim.x === copied.position.x && aim.y === copied.position.y)
    ) {
      this.prepareCalledMove(active.id, action.moveId, copied.id);
    }
  }

  /**
   * Would `moveId` spend this turn charging? Not on its second turn, nor when sun or Herbe Pouvoir
   * skips it, nor for a two-turn move called by another one (Photocopie…), which strikes at once.
   */
  isWindingUp(pokemonId: string, moveId: string): boolean {
    const pokemon = this.state.pokemon.get(pokemonId);
    const move = this.moveRegistry.get(moveId);
    if (!pokemon || !move) {
      return false;
    }
    if (pokemon.chargingMove !== undefined) {
      return this.isStillBiding(pokemon, moveId);
    }
    const skipsCharge = this.isSpedUpByWeather(pokemon, move) || this.isSpedUpByHerb(pokemon, move);
    return move.twoTurnCharge === true && !skipsCharge;
  }

  /** The user as its two-turn move will find it: with the stages its charge gives, yet to come. */
  private asOnceCharged(pokemon: PokemonInstance, move: MoveDefinition): PokemonInstance {
    if (move.chargeEffects === undefined || pokemon.chargingMove?.moveId === move.id) {
      return pokemon;
    }
    const charged = disposableCopy(pokemon);
    this.applyChargeEffects(charged, move);
    return charged;
  }

  /** Patience waits a second turn before it strikes back. */
  private isStillBiding(pokemon: PokemonInstance, moveId: string): boolean {
    return (
      pokemon.chargingMove?.moveId === moveId && (pokemon.chargingMove.stored?.turnsLeft ?? 0) > 0
    );
  }

  /** Lance-Soleil under the sun, Fulgurayon under the rain; not under a Parapluie Solide. */
  private isSpedUpByWeather(pokemon: PokemonInstance, move: MoveDefinition): boolean {
    return (
      move.chargeSkippedIn !== undefined &&
      move.chargeSkippedIn === this.weatherOfMovesOf(pokemon) &&
      activeHeldItemId(this.state, pokemon) !== HeldItemId.UtilityUmbrella
    );
  }

  /** Herbe Pouvoir (power-herb) skips a charge, not the wait of Patience: it needs the blows. */
  private isSpedUpByHerb(pokemon: PokemonInstance, move: MoveDefinition): boolean {
    return (
      move.chargeReaction !== ChargeReaction.Bide &&
      activeHeldItemId(this.state, pokemon) === HeldItemId.PowerHerb
    );
  }

  /** The tiles `moveId` really touches when `pokemonId` aims it there: walls and heights cut some off. */
  tilesHitBy(pokemonId: string, moveId: string, targetPosition: Position): Position[] {
    const pokemon = this.state.pokemon.get(pokemonId);
    const move = this.moveRegistry.get(moveId);
    return pokemon && move
      ? this.affectedTilesOf(pokemon, this.resolveEffectiveMove(pokemon, move), targetPosition)
      : [];
  }

  /** What a dash aimed there does: the tile it strikes, if any, and whether it ends where its user faints. */
  previewDash(
    pokemonId: string,
    moveId: string,
    aim: Position,
  ): { struck: Position | null; isFatal: boolean } | null {
    const pokemon = this.state.pokemon.get(pokemonId);
    const move = this.moveRegistry.get(moveId);
    // Coud'Krâne aims at its own tile while it winds up: it goes nowhere yet.
    if (!pokemon || !move || isSamePosition(aim, pokemon.position)) {
      return null;
    }
    const effectiveMove = this.resolveEffectiveMove(pokemon, move);
    const { targeting } = effectiveMove;
    if (targeting.kind !== TargetingKind.Dash) {
      return null;
    }
    const { positions, destination } = this.dashRun(pokemon, aim, targeting.maxDistance);
    const [last] = positions;
    const occupantId = last === undefined ? null : this.grid.getOccupant(last);
    const isStruck =
      occupantId !== null &&
      occupantId !== pokemonId &&
      (this.state.pokemon.get(occupantId)?.currentHp ?? 0) > 0;
    return {
      struck: isStruck && last !== undefined ? last : null,
      isFatal:
        destination !== null &&
        this.isLethalLanding(this.asItWillStrike(pokemon, effectiveMove), destination) &&
        !this.isSparedByItsItem(pokemon, destination),
    };
  }

  /** Before it strikes, Déclic Tactique changes its holder's form and Protéen gives it the type of the move. */
  private asItWillStrike(pokemon: PokemonInstance, move: MoveDefinition): PokemonInstance {
    const form = this.abilityRegistry?.getForPokemon(pokemon)?.formForMove?.(pokemon, move);
    if (form !== undefined) {
      const posed = { ...pokemon };
      changeBattleForm(posed, form);
      return posed;
    }
    const types = this.effectiveTypesOf(pokemon);
    if (!this.isAboutToAdoptMoveType(pokemon) || (types.length === 1 && types[0] === move.type)) {
      return pokemon;
    }
    const striker = { ...pokemon, abilityFirstTriggered: true };
    applyTypeOverride(striker, [move.type], TypeChangeReason.Ability);
    return striker;
  }

  private takeMoveForm(
    pokemon: PokemonInstance,
    move: MoveDefinition,
    events: BattleEvent[],
  ): void {
    const ability = this.abilityRegistry?.getForPokemon(pokemon);
    this.report(
      changeBattleForm(pokemon, ability?.formForMove?.(pokemon, move), ability?.id),
      events,
    );
  }

  /** Grosses Bottes: the ground a dash ends on, which only hurts at the end of the turn, does nothing. */
  private isSparedByItsItem(pokemon: PokemonInstance, position: Position): boolean {
    const terrain = this.grid.getTile(position)?.terrain;
    const item = effectiveHeldItem(this.state, pokemon, this.itemRegistry);
    return terrain !== undefined && item?.onTerrainTick?.({ pokemon, terrain }).blocked === true;
  }

  /** The tiles a mon may fall back to after Demi-Tour and the like: never one where it would faint. */
  retreatTilesOf(pokemonId: string, moveId: string): Position[] {
    const pokemon = this.state.pokemon.get(pokemonId);
    const move = this.moveRegistry.get(moveId);
    if (!pokemon || !move) {
      return [];
    }
    const effectiveMove = this.resolveEffectiveMove(pokemon, move);
    const { targeting } = effectiveMove;
    const striker = this.asItWillStrike(pokemon, effectiveMove);
    return targeting.kind === TargetingKind.HitAndRun
      ? enumerateHitAndRunRetreatTiles(pokemon.position, targeting.retreatRange, this.grid).filter(
          (tile) => !this.isLethalLanding(striker, tile),
        )
      : [];
  }

  /**
   * Would Tout ou Rien knock its target out? All the forecast may say: its damage is exact, and a
   * share of the target's HP would give away the maximum the game hides.
   */
  isFatalGambit(attackerId: string, moveId: string, defenderId: string): boolean {
    const attacker = this.state.pokemon.get(attackerId);
    const defender = this.state.pokemon.get(defenderId);
    const rawMove = this.moveRegistry.get(moveId);
    if (!attacker || !defender || !rawMove) {
      return false;
    }
    const move = this.resolveEffectiveMove(attacker, rawMove);
    if (
      !move.effects.some((effect) => effect.kind === EffectKind.FinalGambit) ||
      shieldAgainst(attacker, defender, move, defender.position, this.state) !== null ||
      shouldSubstituteBlock(attacker, defender, move) ||
      this.isOutOfReach(attacker, defender, move) ||
      this.isImmuneByType(attacker, defender, move) ||
      this.isStoppedByAbility(attacker, defender, move)
    ) {
      return false;
    }
    const dealt = this.shellLossOf(attacker, defender, move) ?? attacker.currentHp;
    return trainerDamage(defender, dealt) >= defender.currentHp;
  }

  /** Where a two-turn move could be aimed if it struck now: the turn it winds up, it aims at nobody. */
  aimsOnceCharged(pokemonId: string, moveId: string): Position[] {
    const pokemon = this.state.pokemon.get(pokemonId);
    const move = this.moveRegistry.get(moveId);
    return pokemon && move
      ? this.getValidTargetPositions(pokemon, this.resolveEffectiveMove(pokemon, move))
      : [];
  }

  /** Could `attacker` touch `target` with `moveId`, each standing on the tile its instance names? */
  canHitFrom(attacker: PokemonInstance, moveId: string, target: PokemonInstance): boolean {
    const move = this.moveRegistry.get(moveId);
    if (move === undefined) {
      return false;
    }
    return this.withStandingAt([attacker, target], () => {
      const effectiveMove = this.resolveEffectiveMove(attacker, move);
      return this.aimsAt(attacker, effectiveMove, target.position).some((aim) =>
        this.affectedTilesOf(attacker, effectiveMove, aim).some((tile) =>
          isSamePosition(tile, target.position),
        ),
      );
    });
  }

  private aimsAt(attacker: PokemonInstance, move: MoveDefinition, target: Position): Position[] {
    // These two also depend on where the attacker may land, or reach less than their tiles say.
    const isRestricted =
      move.targeting.kind === TargetingKind.Teleport ||
      move.targeting.kind === TargetingKind.HitAndRun;
    if (isRestricted) {
      return this.getValidTargetPositions(attacker, move);
    }
    // Draco-Flèches: aimed at a neighbour, one of the two darts flies to the target.
    const aimedTiles =
      move.splitsHits === true
        ? [
            target,
            ...foesBeside(this.state, this.occupantOf, attacker, target).map(
              ({ position }) => position,
            ),
          ]
        : [target];
    return aimedTiles.flatMap((tile) => aimsToward(move.targeting, attacker.position, tile));
  }

  private readonly occupantOf = (tile: Position): string | null => this.grid.getOccupant(tile);

  /** Runs `read` with the grid showing `mons` on the tiles they name, then puts everyone back. */
  private withStandingAt<T>(mons: readonly PokemonInstance[], read: () => T): T {
    const moved = mons.flatMap((mon) => {
      const current = this.state.pokemon.get(mon.id)?.position;
      return current && !isSamePosition(current, mon.position)
        ? [{ id: mon.id, from: { ...current }, to: mon.position }]
        : [];
    });
    if (moved.length === 0) {
      return read();
    }
    const before = moved
      .flatMap(({ from, to }) => [from, to])
      .map((tile) => ({ tile, occupant: this.grid.getOccupant(tile) }));
    for (const { from } of moved) {
      this.grid.setOccupant(from, null);
    }
    for (const { id, to } of moved) {
      this.grid.setOccupant(to, id);
    }
    try {
      return read();
    } finally {
      for (const { tile, occupant } of before) {
        this.grid.setOccupant(tile, occupant);
      }
    }
  }

  /** AI helper: a copy of `mon` with `hp` HP, in the form its talent gives it at the end of its turn. */
  asItEndsTurn(mon: PokemonInstance, hp: number): PokemonInstance {
    const copy = { ...disposableCopy(mon), currentHp: hp };
    const ability = this.abilityRegistry?.getForPokemon(copy);
    // The mode of Déclic Fringale doesn't depend on its HP.
    if (copy.battleForms !== undefined && ability?.id !== "hunger-switch") {
      ability?.onEndTurn?.({
        self: copy,
        state: disposableState(this.state, [copy]),
        random: () => 0,
        ...this.weatherFor(copy),
      });
    }
    return copy;
  }

  /** AI helper: runs `read` with these copies standing in for the mons they name. */
  withMonsAs<T>(mons: readonly PokemonInstance[], read: () => T): T {
    const before = mons.flatMap((mon) => this.state.pokemon.get(mon.id) ?? []);
    for (const mon of mons) {
      this.state.pokemon.set(mon.id, mon);
    }
    try {
      return read();
    } finally {
      for (const mon of before) {
        this.state.pokemon.set(mon.id, mon);
      }
    }
  }

  /** AI helper: runs `read` as if `pokemon` had just Mega Evolved, weather of its new talent included. */
  withMegaEvolved<T>(pokemon: PokemonInstance, read: (mega: PokemonInstance) => T): T {
    const mega = disposableCopy(pokemon);
    changeBattleForm(mega, pokemon.megaEvolution?.definitionId);
    const { weather } = this.state;
    return this.withMonsAs([mega], () => {
      const summoned = this.abilityRegistry?.getForPokemon(mega)?.weatherAutoSetter?.weather;
      if (
        summoned !== undefined &&
        (summoned === Weather.StrongWinds ||
          canImposeWeather(this.speedContext(), mega, weatherSetter(this.state)))
      ) {
        this.state.weather = summoned;
      }
      try {
        return read(mega);
      } finally {
        this.state.weather = weather;
      }
    });
  }

  /**
   * Runs `read` for somebody who may not have seen the talent or the item of `target` yet: neither a
   * Fantômasque or Tête de Gel they don't know of nor what weighs on its Speed must show in a forecast.
   */
  withoutUnseen<T>(target: PokemonInstance, read: () => T): T {
    const before = this.foeGuessedAt;
    this.foeGuessedAt = target.id;
    try {
      return target.revealedAbility === true
        ? read()
        : this.withMonsAs([{ ...target, disguiseBroken: true, iceFaceBroken: true }], read);
    } finally {
      this.foeGuessedAt = before;
    }
  }

  /**
   * AI helper: the user and the target as a status move would leave them, worked out on copies. It
   * judges the instances it is given: hide from them what the asker isn't supposed to know. Only for
   * moves that change nothing but these two mons.
   * @returns `hasFailed` when the move does nothing of its own; Protéen may have changed the user.
   */
  outcomeOf(
    user: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
    random: RandomFn,
  ): { user: PokemonInstance; target: PokemonInstance; hasFailed: boolean } {
    const copyOf = (mon: PokemonInstance) => ({
      ...disposableCopy(mon),
      moveIds: [...mon.moveIds],
    });
    const attacker = copyOf(this.asItWillStrike(user, this.resolveEffectiveMove(user, move)));
    const receiver = user.id === target.id ? attacker : copyOf(target);
    const events = this.dryRun(attacker, [receiver], move, this.state, random, receiver.position);
    const hasFailed = events.some((event) => event.type === BattleEventType.MoveFailed);
    return { user: attacker, target: receiver, hasFailed };
  }

  /** The effects of a move alone, written onto the mons and the board it is given: hand it copies. */
  private dryRun(
    attacker: PokemonInstance,
    targets: PokemonInstance[],
    move: MoveDefinition,
    state: BattleState,
    random: RandomFn,
    targetPosition: Position,
  ): BattleEvent[] {
    return processEffects({
      attacker,
      targets,
      move,
      state,
      typeChart: this.typeChart,
      attackerTypes: this.effectiveTypesOf(attacker),
      targetTypesMap: new Map(targets.map((target) => [target.id, this.effectiveTypesOf(target)])),
      typesOf: (other) => this.effectiveTypesOf(other),
      moveTypeOf: (id) => this.moveRegistry.get(id)?.type,
      targetPosition,
      random,
      heightModifierMap: new Map(),
      terrainModifier: 1,
      facingModifierMap: new Map(),
      statusRules: this.statusRules,
      abilityRegistry: this.abilityRegistry ?? undefined,
      itemRegistry: this.itemRegistry ?? undefined,
    });
  }

  /**
   * True if a status move would change nothing on that target, nor win its user anything: immune,
   * shielded, or already as the move would leave it. Judges the board as it stands: hide from it (`withMonsAs`) what the asker
   * isn't supposed to know.
   */
  isStatusMoveIdleOn(
    attackerId: string,
    moveId: string,
    targetId: string,
    aim?: Position,
  ): boolean {
    const user = this.state.pokemon.get(attackerId);
    const target = this.state.pokemon.get(targetId);
    const rawMove = this.moveRegistry.get(moveId);
    if (!user || !target || !rawMove || attackerId === targetId) {
      return false;
    }
    const move = this.resolveEffectiveMove(user, rawMove);
    // A move that calls another does nothing by itself.
    if (isOffensiveMove(move) || move.callMove !== undefined) {
      return false;
    }
    // Out of reach, it still leaves what it does around: Picots, Vent Arrière.
    const isMissed =
      !this.leavesTargetUntouched(user, move) && this.isOutOfReach(user, target, move);
    if (!isMissed && this.isMoveWastedOn(attackerId, moveId, targetId, true, undefined, aim)) {
      return true;
    }
    const board = deepCopy(this.state);
    const attacker = deepCopy(this.asItWillStrike(user, move));
    const receiver = deepCopy(target);
    board.pokemon.set(attacker.id, attacker).set(receiver.id, receiver);
    const snapshot = () => JSON.stringify({ ...board, pokemon: [...board.pokemon.values()] });
    const before = snapshot();
    // Every chance comes off: only what can never happen counts.
    this.dryRun(
      attacker,
      isMissed ? [] : [receiver],
      move,
      board,
      () => 0,
      this.impactOf(user, move, aim ?? target.position),
    );
    return snapshot() === before;
  }

  private dashTraversal(pokemon: PokemonInstance): TraversalContext {
    const allyIds = new Set<string>();
    const bodyIds = new Set<string>();
    for (const other of this.state.pokemon.values()) {
      if (other.currentHp <= 0) {
        bodyIds.add(other.id);
      } else if (other.playerId === pokemon.playerId && other.id !== pokemon.id) {
        allyIds.add(other.id);
      }
    }
    return {
      allyIds,
      bodyIds,
      canTraverseEnemies: false,
      isFlying: this.airborneAt(pokemon),
      isBarrier: this.buildDashBarrierPredicate(pokemon),
    };
  }

  private affectedTilesOf(
    pokemon: PokemonInstance,
    effectiveMove: MoveDefinition,
    targetPosition: Position,
  ): Position[] {
    // Self-cast of an ally-or-self move (wish on oneself): the Single range excludes distance 0.
    if (effectiveMove.targetsAllyOrSelf === true && this.isSelfTile(pokemon, targetPosition)) {
      return [{ ...pokemon.position }];
    }
    if (
      effectiveMove.onlyTargetId !== undefined &&
      this.grid.getOccupant(targetPosition) !== effectiveMove.onlyTargetId
    ) {
      return [];
    }
    const tiles = resolveTargeting(
      effectiveMove.targeting,
      pokemon,
      targetPosition,
      this.grid,
      this.dashTraversal(pokemon),
      { type: effectiveMove.type, flags: effectiveMove.flags },
    );
    const partner =
      effectiveMove.splitsHits === true && tiles.length > 0
        ? splitPartner(this.state, this.occupantOf, pokemon, targetPosition)
        : undefined;
    return partner === undefined ? tiles : [...tiles, { ...partner.position }];
  }

  /** Every tile the active mon may aim `moveId` at right now. */
  legalAimsOf(moveId: string): Position[] {
    const active = this.state.pokemon.get(this.state.activePokemonId);
    if (active === undefined) {
      return [];
    }
    return this.getLegalActions(active.playerId).flatMap((legal) =>
      legal.kind === ActionKind.UseMove && legal.moveId === moveId ? [legal.targetPosition] : [],
    );
  }

  /** The action, naming the mon its prepared Mimique copies: peers and replays can't guess it. */
  withCopiedMon(action: Action): Action {
    const pending = this.state.pokemon.get(action.pokemonId)?.pendingCalledMove;
    if (
      action.kind !== ActionKind.UseMove ||
      pending?.sourceMoveId !== action.moveId ||
      pending.copiedMonId === undefined
    ) {
      return action;
    }
    return { ...action, copiedMonId: pending.copiedMonId };
  }

  /** Draw a called move with the roll of the turn: looking at it must not move the PRNG. */
  private pickCalledMove(
    pool: readonly MoveDefinition[],
  ): { calledMoveId: string; reveal: boolean } | null {
    if (pool.length === 0) {
      return null;
    }
    this.calledMoveRoll ??= this.random();
    const picked = pool[Math.floor(this.calledMoveRoll * pool.length)];
    return picked ? { calledMoveId: picked.id, reveal: false } : null;
  }

  /** Resolve which move a call-move executes. Returns null when nothing can be called. */
  private resolveCalledMove(
    caster: PokemonInstance,
    source: CallMoveSourceKind,
    selectedTargetId: string | undefined,
  ): { calledMoveId: string; reveal: boolean; copiedMonId?: string } | null {
    switch (source) {
      case CallMoveSourceKind.RandomAll: {
        const pool = [...this.moveRegistry.values()].filter(isMetronomeCallable);
        return this.pickCalledMove(pool);
      }
      case CallMoveSourceKind.RandomAlly: {
        const pool = [...this.state.pokemon.values()]
          .filter((mate) => mate.playerId === caster.playerId && mate.id !== caster.id)
          .flatMap((mate) => effectiveMoveIds(mate))
          .map((id) => this.moveRegistry.get(id))
          .filter((move): move is MoveDefinition => move !== undefined && isAssistCallable(move));
        return this.pickCalledMove(pool);
      }
      case CallMoveSourceKind.RandomOwnAsleep: {
        const pool = effectiveMoveIds(caster)
          .map((id) => this.moveRegistry.get(id))
          .filter(
            (move): move is MoveDefinition => move !== undefined && isSleepTalkCallable(move),
          );
        return this.pickCalledMove(pool);
      }
      case CallMoveSourceKind.TargetLast: {
        const target =
          selectedTargetId === undefined ? undefined : this.state.pokemon.get(selectedTargetId);
        const lastId = target?.lastUsedMoveId;
        if (lastId === undefined || !this.canCopyMove(caster, lastId)) {
          return null;
        }
        return { calledMoveId: lastId, reveal: true, copiedMonId: selectedTargetId };
      }
      case CallMoveSourceKind.GlobalLast: {
        const lastId = this.state.lastMoveUsedGlobally;
        if (lastId === undefined || !this.canCopyMove(caster, lastId)) {
          return null;
        }
        return { calledMoveId: lastId, reveal: true };
      }
    }
  }

  /**
   * Photocopie and Mimique fail on a move that only calls another one (Métronome, Mimique), and on
   * Second Souffle with nobody to raise, rather than leave no aim.
   */
  private canCopyMove(caster: PokemonInstance, moveId: string): boolean {
    const move = this.moveRegistry.get(moveId);
    return (
      move !== undefined &&
      move.callMove === undefined &&
      (move.targetsFaintedAlly !== true ||
        (caster.hasRevivedAlly !== true && this.getValidTargetPositions(caster, move).length > 0))
    );
  }

  /** Photocopie has something to copy. Read-only, for the AI. */
  canCopyLastMove(casterId: string): boolean {
    const caster = this.state.pokemon.get(casterId);
    const lastId = this.state.lastMoveUsedGlobally;
    return caster !== undefined && lastId !== undefined && this.canCopyMove(caster, lastId);
  }

  /**
   * True if the mon is airborne by its own nature (Flying type / Lévitation / Ballon / Vol Magnétik)
   * on its tile, ignoring Gravité and Anti-Air. A Zone Magique on its tile does suppress the Ballon.
   * The AI reads it for the value of grounding a foe.
   */
  isAirborneIgnoringGravity(pokemonId: string): boolean {
    const pokemon = this.state.pokemon.get(pokemonId);
    if (!pokemon) {
      return false;
    }
    return isEffectivelyFlying(this.state, pokemon, this.effectiveTypesOf(pokemon));
  }

  /** Lévitation, Ballon, Vol Magnétik, or a Flying type that no Point de Mire gives away. */
  isImmuneToGround(pokemonId: string): boolean {
    const pokemon = this.state.pokemon.get(pokemonId);
    if (!pokemon) {
      return false;
    }
    const types = this.effectiveTypesOf(pokemon);
    return isEffectivelyFlying(
      this.state,
      pokemon,
      losesTypeImmunities(this.state, pokemon)
        ? types.filter((type) => type !== PokemonType.Flying)
        : types,
    );
  }

  /** Hidden by the first half of Vol, Tunnel, Plongée… from a move that can't follow it there. */
  private isOutOfReach(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
    knowsTargetAbility = true,
  ): boolean {
    return (
      target.semiInvulnerableState !== undefined &&
      // Annule Garde, on either side: no attack misses, not even one out of reach.
      effectiveAbilityId(attacker) !== NO_GUARD_ABILITY_ID &&
      !(knowsTargetAbility && effectiveAbilityId(target) === NO_GUARD_ABILITY_ID) &&
      !canMoveHitSemiInvulnerable(move, target.semiInvulnerableState)
    );
  }

  /** Prescience, Verrouillage, the first turn of Lance-Soleil: nothing lands on the target yet. */
  private leavesTargetUntouched(attacker: PokemonInstance, move: MoveDefinition): boolean {
    return (
      // Called by Photocopie or Mimique, a two-turn move strikes at once.
      (attacker.pendingCalledMove?.calledMoveId !== move.id &&
        this.isWindingUp(attacker.id, move.id)) ||
      (!isOffensiveMove(move) &&
        move.effects.every(
          (effect) =>
            effect.kind === EffectKind.PostFutureSight ||
            (effect.kind === EffectKind.Status && effect.target === EffectTarget.Self),
        ))
    );
  }

  private isImmuneByType(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
  ): boolean {
    const types = this.effectiveTypesOf(target);
    return (
      isCircumstantiallyImmune(this.state, move, this.effectiveTypesOf(attacker), target, types) ||
      moveEffectiveness(
        this.state,
        this.typeChart,
        move,
        this.abilityRegistry?.getForPokemon(attacker)?.id,
        target,
        types,
      ) === 0
    );
  }

  /** Cyclone, Hurlement: a mon with no free safe tile to go back to stays where it is. */
  private hasNowhereToBeSentTo(target: PokemonInstance, attacker: PokemonInstance): boolean {
    const types = this.effectiveTypesOf(target);
    return ejectionTile(this.state, this.grid, target, types, attacker.position) === null;
  }

  /**
   * True if the move is pointless on that target: bounced (Reflet Magik, Miroir Magik), absorbed
   * (Herbivore, Absorbe-Eau…), ignored (Garde Mystik, Anti-Bruit, Télépathe on an ally's move), out
   * of reach, immune, awake for Dévorêve, already home for Cyclone, or stopped by Abri
   * and the like (`aim` is where a blast bursts: the target's own tile unless told otherwise).
   * Without `knowsTargetAbility`, only what anyone can see on the board counts.
   * Read-only, for the AI: the hooks run on a copy, since some of them heal or boost their holder.
   */
  isMoveWastedOn(
    attackerId: string,
    moveId: string,
    targetId: string,
    knowsTargetAbility: boolean,
    attackerPosition?: Position,
    aim?: Position,
  ): boolean {
    const currentAttacker = this.state.pokemon.get(attackerId);
    const target = this.state.pokemon.get(targetId);
    const rawMove = this.moveRegistry.get(moveId);
    if (!currentAttacker || !target || !rawMove) {
      return false;
    }
    const attacker = { ...currentAttacker, position: attackerPosition ?? currentAttacker.position };
    const move = this.withStrikesAt(
      attacker,
      this.resolveEffectiveMove(attacker, rawMove),
      aim ?? target.position,
    );
    const isAwake = !target.statusEffects.some((status) => status.type === StatusType.Asleep);
    const isOffensive = isOffensiveMove(move);
    if (
      (!this.leavesTargetUntouched(attacker, move) &&
        this.isOutOfReach(attacker, target, move, knowsTargetAbility)) ||
      (move.requiresTargetAsleep === true && isAwake) ||
      // Faux-Chage has nothing left to take.
      (move.cannotKo === true && target.currentHp === 1 && target.substituteHp === undefined) ||
      ((isStoppedByTypeImmunity(move) || move.respectsTypeImmunity === true) &&
        this.isImmuneByType(attacker, target, move)) ||
      this.isGuardedFrom(attacker, target, move, aim ?? target.position) ||
      this.screenTargetByAbility(
        attacker,
        target,
        move,
        this.impactOf(attacker, move, aim ?? target.position),
        knowsTargetAbility,
        false,
      ) !== null
    ) {
      return true;
    }
    if (
      !isOffensive &&
      move.effects.some((effect) => effect.kind === EffectKind.PhazeToSpawn) &&
      (this.hasNowhereToBeSentTo(target, attacker) ||
        (knowsTargetAbility &&
          resistsForcedDisplacement(this.abilityRegistry ?? undefined, target, attacker, move) !==
            null))
    ) {
      return true;
    }
    return knowsTargetAbility && this.isStoppedByAbility(attacker, target, move);
  }

  /** The ability of the target takes the whole move for itself: Absorbe-Eau, Anti-Bruit, Garde Mystik… */
  private isStoppedByAbility(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
  ): boolean {
    const ability = resolveDefensiveAbility(
      this.abilityRegistry ?? undefined,
      target,
      attacker,
      move,
    );
    if (ability?.onMoveImmunity?.({ self: disposableCopy(target), move }).blocked === true) {
      return true;
    }
    if (!isStoppedByTypeImmunity(move)) {
      return false;
    }
    if (
      ability?.onTypeImmunity?.({
        self: disposableCopy(target),
        moveType: move.type,
        hitsAirborne: move.hitsAirborne,
      }).blocked === true
    ) {
      return true;
    }
    return (
      ability?.blocksNonSuperEffective === true &&
      moveEffectiveness(
        this.state,
        this.typeChart,
        move,
        this.abilityRegistry?.getForPokemon(attacker)?.id,
        target,
        this.effectiveTypesOf(target),
      ) <= 1
    );
  }

  /**
   * True if `move` can put `status` on the target right now: the dry run of `handleStatus`. It judges
   * the instance it is given: hide from it what the asker isn't supposed to know. `readsTypes` false
   * leaves the type chart out of the answer.
   */
  canReceiveStatus(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
    status: StatusType,
    readsTypes: boolean,
  ): boolean {
    const isSeed = status === StatusType.Seeded;
    const alreadyHas =
      status === StatusType.Trapped
        ? isAlreadyHeldBy(target, move)
        : target.volatileStatuses.some(
            (volatile) =>
              volatile.type === status && (!isSeed || volatile.sourceId === attacker.id),
          );
    const isMajor = isMajorStatus(status);
    if (alreadyHas || (isMajor && target.statusEffects.some(({ type }) => isMajorStatus(type)))) {
      return false;
    }
    const copy = disposableCopy(target);
    const types = readsTypes ? this.effectiveTypesOf(target) : [];
    const abilities = this.abilityRegistry ?? undefined;
    const isAsleep = status === StatusType.Asleep;
    const weather = this.getEffectiveWeather();
    if (
      shouldSubstituteBlock(attacker, target, move) ||
      this.shrugsOffPowder(attacker, target, move, types) ||
      isStatusMoveImmune(
        this.state,
        this.typeChart,
        move,
        abilities?.getForPokemon(attacker)?.id,
        target,
        types,
      ) ||
      (isImmuneToStatusByType(types, status) &&
        !corrodesTypeImmunity(abilities, attacker, status)) ||
      (isSeed && types.includes(PokemonType.Grass)) ||
      (status === StatusType.Frozen && shouldBlockFreezeInSun(weather)) ||
      ((isMajor || status === StatusType.Confused) &&
        isOnFieldTerrain(this.state, target, types, FieldTerrain.Misty)) ||
      (isAsleep && isOnFieldTerrain(this.state, target, types, FieldTerrain.Electric)) ||
      (isAsleep && isUnderNoSleepAura(this.state, target.position)) ||
      (status === StatusType.Telekinesis && isEffectivelyGrounded(this.state, target)) ||
      (status === StatusType.Trapped && slipsThroughTrap(types, move)) ||
      (status === StatusType.Trapped &&
        effectiveHeldItem(this.state, target, this.itemRegistry)?.immuneToTrapping === true) ||
      isProtectedFromStatus(this.state, attacker, target, status).protected ||
      statusVeilBlock(this.state, target, status, attacker, move) !== undefined ||
      flowerVeilBlock(
        { state: this.state, target, targetTypes: types, source: attacker, move },
        status,
      ) !== undefined
    ) {
      return false;
    }
    // Vaccin and the like: what Brise Moule forces through is cured at once.
    if (abilities?.getForPokemon(target)?.shedsStatuses?.includes(status) === true) {
      return false;
    }
    return (
      resolveDefensiveAbility(abilities, target, attacker, move)?.onStatusBlocked?.({
        self: copy,
        status,
        source: attacker,
        weather: weatherUnder(activeHeldItemId(this.state, target), weather),
      }).blocked !== true
    );
  }

  /** True if its own ability keeps this status away from it, whoever or whatever inflicts it. */
  isShieldedByAbility(pokemon: PokemonInstance, status: StatusType): boolean {
    return this.abilityBlockOf(disposableCopy(pokemon), status).blocked;
  }

  private abilityBlockOf(pokemon: PokemonInstance, status: StatusType): BlockResult {
    return abilityStatusBlock(this.state, pokemon, status, this.abilityRegistry ?? undefined);
  }

  /** Judges the instance it is given: hide from it what the asker isn't supposed to know. */
  shrugsOffPowder(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
    types = this.effectiveTypesOf(target),
  ): boolean {
    return isImmuneToPowderMove(
      this.state,
      disposableCopy(target),
      move,
      types,
      attacker,
      this.abilityRegistry ?? undefined,
      this.itemRegistry ?? undefined,
    );
  }

  /** True for Écran Poudre and Cape Obscure: the added effects of attacks don't reach the target. */
  blocksSecondaryEffects(attacker: PokemonInstance, target: PokemonInstance): boolean {
    return (
      resolveDefensiveAbility(this.abilityRegistry ?? undefined, target, attacker)?.id ===
        "shield-dust" ||
      effectiveHeldItem(this.state, target, this.itemRegistry)?.suppressesIncomingSecondary === true
    );
  }

  /**
   * What eating its berry right now would do for that mon (Thérémonie): the share of its HP it gets
   * back, and the sign of what else it changes (Contestation turns a boost into a drop). Null without a berry. Read-only, for the AI.
   */
  previewOwnBerry(pokemonId: string): { hpShare: number; perk: number } | null {
    const pokemon = this.state.pokemon.get(pokemonId);
    const berry =
      pokemon?.heldItemId === undefined ? undefined : this.itemRegistry?.get(pokemon.heldItemId);
    if (pokemon === undefined || berry?.isBerry !== true) {
      return null;
    }
    const eater = disposableCopy(pokemon);
    const types = this.effectiveTypesOf(pokemon);
    const events = eatHeldBerry(this.state, eater, types, berry);
    return {
      hpShare: (eater.currentHp - pokemon.currentHp) / pokemon.maxHp,
      perk: Math.sign(
        events.reduce((total, event) => {
          if (event.type === BattleEventType.StatChanged) {
            return total + event.stages;
          }
          return event.type === BattleEventType.StatusRemoved ? total + 1 : total;
        }, 0),
      ),
    };
  }

  /** True if `move` can lower this stat of the target: the dry run of `handleStatChange`. */
  canLowerStat(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
    stat: StatName,
    stages: number,
    readsTypes: boolean,
  ): boolean {
    const abilityRegistry = this.abilityRegistry ?? undefined;
    const scaled = abilityScaledStages(abilityRegistry, target, attacker, stages, move);
    return (
      scaled < 0 &&
      !shouldSubstituteBlock(attacker, target, move) &&
      !this.shrugsOffPowder(
        attacker,
        target,
        move,
        readsTypes ? this.effectiveTypesOf(target) : [],
      ) &&
      !resolveOpponentStatDropBlock({
        state: this.state,
        abilityRegistry,
        itemRegistry: this.itemRegistry ?? undefined,
        target: disposableCopy(target),
        targetTypes: this.effectiveTypesOf(target),
        // Armure Miroir sends the drop back: onto a copy, nothing has been played yet.
        source: disposableCopy(attacker),
        sourceTypes: this.effectiveTypesOf(attacker),
        stat,
        stages: scaled,
        move,
      }).blocked
    );
  }

  /** What the board makes of a hit: heights, facing of each target, tile under the attacker. */
  private placementModifiers(
    attacker: PokemonInstance,
    targets: readonly PokemonInstance[],
    move: MoveDefinition,
    impact: Position,
  ): {
    heightModifierMap: Map<string, number>;
    terrainModifier: number;
    facingModifierMap: Map<string, number>;
  } {
    const attackerTile = this.grid.getTile(attacker.position);
    const facingModifierMap = new Map<string, number>();
    const heightModifierMap = new Map<string, number>();
    for (const target of targets) {
      heightModifierMap.set(
        target.id,
        getHeightModifier(
          attackerTile?.height ?? 0,
          this.grid.getTile(target.position)?.height ?? 0,
          move.ignoresHeight ?? false,
        ),
      );
      const attackOrigin = getAttackOrigin(attacker, move, impact, target);
      facingModifierMap.set(target.id, this.exposureModifier(move, attackOrigin, target));
    }
    return {
      heightModifierMap,
      terrainModifier: attackerTile
        ? getTerrainTypeBonusFactor(attackerTile.terrain, move.type, this.airborneAt(attacker))
        : 1,
      facingModifierMap,
    };
  }

  /** The accuracy roll, tall grass included. */
  private landsOn(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
  ): boolean {
    const isHiddenByGrass =
      this.grid.getTile(target.position)?.terrain === TerrainType.TallGrass &&
      !isTerrainImmune(
        TerrainType.TallGrass,
        this.effectiveTypesOf(target),
        this.airborneAt(target),
      );
    return (
      neverMisses(this.abilityRegistry ?? undefined, attacker, target) ||
      checkAccuracy(
        move,
        attacker,
        target,
        this.random,
        isHiddenByGrass ? 1 : 0,
        this.abilityRegistry ?? undefined,
        this.state,
        this.itemRegistry ?? undefined,
      )
    );
  }

  /** Where a move really lands: a wall in the way sets a blast off in front of it. */
  private impactOf(attacker: PokemonInstance, move: MoveDefinition, aim: Position): Position {
    return move.targeting.kind === TargetingKind.Blast
      ? resolveBlastEpicenter(attacker.position, aim, this.grid, move)
      : aim;
  }

  /** Abri, Garde Large, Vigilance and the like stop this move, attack or not. */
  private isGuardedFrom(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
    aim: Position,
  ): boolean {
    return isOffensiveMove(move)
      ? !this.leavesTargetUntouched(attacker, move) &&
          this.isStoppedByDefense(attacker, target, move, aim)
      : this.stopsStatusMove(attacker, target, move, this.impactOf(attacker, move, aim));
  }

  /** Abri and the like, or an ally's Garde Large, between this attack and its target. */
  private isStoppedByDefense(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
    aim: Position,
  ): boolean {
    const allies = this.state.pokemon.values();
    const impact = this.impactOf(attacker, move, aim);
    const defense =
      checkWideGuardCover(attacker, target, move, impact, allies, this.grid) ??
      checkDefense(attacker, target, move, 0, impact);
    // Prévention s'use au premier coup : les suivants passent.
    const isWornOut = strikesRepeatedly(move) && !this.isLoneBeatUp(attacker, move);
    return defense.blocked && !(defense.consumeDefense && isWornOut);
  }

  /** Baston strikes once per standing teammate: alone, a single time. */
  private isLoneBeatUp(attacker: PokemonInstance, move: MoveDefinition): boolean {
    const isBeatUp = move.effects.some(
      (effect) => effect.kind === EffectKind.Damage && effect.teamBeatUp === true,
    );
    return isBeatUp && beatUpPowers(this.state, attacker).length < 2;
  }

  /** HP that Riposte, Voile Miroir or Fulmifer would send back for a hit of `damage`. */
  reflectedDamage(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
    damage: number,
  ): number {
    // Une ruée finit au contact, d'où qu'elle parte.
    const position =
      move.targeting.kind === TargetingKind.Dash ? target.position : attacker.position;
    const striker = { ...attacker, position };
    const struck = withBestCategory(move, attacker, target, this.state);
    return checkDefense(striker, target, struck, damage, target.position).reflectDamage;
  }

  /** True if touching a target exposes the attacker to Peau Dure, Casque Brut and the like. */
  suffersContactRetaliation(attackerId: string, moveId: string, target: PokemonInstance): boolean {
    const attacker = this.state.pokemon.get(attackerId);
    const rawMove = this.moveRegistry.get(moveId);
    if (!attacker || !rawMove) {
      return false;
    }
    const move = this.resolveMoveAgainst(attacker, rawMove, target);
    return (
      move.flags?.contact === true &&
      !isContactNullified(this.contactOf(attacker, move)) &&
      this.abilityRegistry?.getForPokemon(attacker)?.blocksIndirectDamage !== true
    );
  }

  private contactOf(attacker: PokemonInstance, move: MoveDefinition) {
    return {
      attacker,
      move,
      state: this.state,
      itemRegistry: this.itemRegistry ?? undefined,
    };
  }

  /**
   * True if hitting `target` may boost it or give the attacker a status: Cœur Noble, Corps Ardent, a mon
   * in Frénésie. Tried out on copies: hide from `target` what the asker isn't supposed to know.
   */
  provokes(attacker: PokemonInstance, target: PokemonInstance, rawMove: MoveDefinition): boolean {
    const move = this.resolveMoveAgainst(attacker, rawMove, target);
    if (target.volatileStatuses.some(({ type }) => type === StatusType.Raging)) {
      return true;
    }
    const reaction = this.reactionOnCopies(attacker, target, move);
    if (reaction === null) {
      return false;
    }
    const { striker, victim } = reaction;
    const stagesOf = (mon: PokemonInstance) =>
      Object.values(mon.statStages).reduce((total, stage) => total + stage, 0);
    const statusesOf = (mon: PokemonInstance) =>
      mon.statusEffects.length + mon.volatileStatuses.length;
    return stagesOf(victim) > stagesOf(target) || statusesOf(striker) > statusesOf(attacker);
  }

  /** Both mons once the talent of `target` has answered one hit of `move`; null when it stays silent. */
  private reactionOnCopies(
    attacker: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
  ): { striker: PokemonInstance; victim: PokemonInstance } | null {
    const ability = this.abilityRegistry?.getForPokemon(target);
    if (
      ability?.onAfterDamageReceived === undefined ||
      (ability.isSilencedBySheerForce === true && silencesAfterEffects(attacker, move)) ||
      shouldSubstituteBlock(attacker, target, move)
    ) {
      return null;
    }
    const striker = disposableCopy(attacker);
    const victim = disposableCopy(target);
    const abilityRegistry = this.abilityRegistry ?? undefined;
    ability.onAfterDamageReceived({
      self: victim,
      attacker: striker,
      move,
      damageDealt: 1,
      hpLost: 1,
      abilityRegistry,
      itemRegistry: this.itemRegistry ?? undefined,
      typesOf: (pokemon) => this.effectiveTypesOf(pokemon),
      wasAtMaxHp: false,
      isCrit: false,
      state: disposableState(this.state, [striker, victim]),
      selfTypes: this.effectiveTypesOf(target),
      attackerTypes: this.effectiveTypesOf(attacker),
      random: () => 0,
      contactNullified: isContactNullified(this.contactOf(attacker, move)),
      attackerIgnoresIndirectDamage: !this.suffersIndirectDamage(attacker),
      statusRules: this.statusRules,
    });
    return { striker, victim };
  }

  /**
   * False for Garde Magik, and for Tête de Roc unless the HP is a price (Métalaser, Caboche-Kaboum):
   * the recoil of their own moves never hurts them.
   */
  suffersMoveRecoil(attackerId: string, isPaid: boolean): boolean {
    const attacker = this.state.pokemon.get(attackerId);
    const ability = attacker && this.abilityRegistry?.getForPokemon(attacker);
    return (isPaid || ability?.blocksRecoil !== true) && ability?.blocksIndirectDamage !== true;
  }

  resistsWeatherDamage(abilityId: string | undefined): boolean {
    return abilityId !== undefined && resistsWeatherDamage(this.abilityRegistry?.get(abilityId));
  }

  /** What Vole-Force would give its caster back, Grosse Racine included. */
  healFromTargetStat(caster: PokemonInstance, target: PokemonInstance, stat: StatName): number {
    return healByTargetStatAmount(this.state, caster, target, stat, this.itemRegistry);
  }

  /** False for Garde Magik: only a direct hit hurts it. */
  suffersIndirectDamage(attacker: PokemonInstance): boolean {
    return this.abilityRegistry?.getForPokemon(attacker)?.blocksIndirectDamage !== true;
  }

  /** True if the mon, standing on its `position`, pays Orbe Vie with its HP when `move` deals damage. */
  suffersLifeOrb(attacker: PokemonInstance, move: MoveDefinition): boolean {
    return (
      activeHeldItemId(this.state, attacker) === HeldItemId.LifeOrb && paysLifeOrb(attacker, move)
    );
  }

  /** True if the mon would float with no zone anywhere: the renderer's candidates for a landing. */
  isAirborneIgnoringZones(pokemonId: string): boolean {
    const pokemon = this.state.pokemon.get(pokemonId);
    if (!pokemon) {
      return false;
    }
    return isAirborneIgnoringZones(pokemon, this.effectiveTypesOf(pokemon));
  }

  /** The mon's full airborne status on its tile (zones and Anti-Air included). */
  isAirborne(pokemonId: string): boolean {
    const pokemon = this.state.pokemon.get(pokemonId);
    return pokemon !== undefined && this.airborneAt(pokemon);
  }

  getReachableTilesForPokemon(pokemonId: string): Position[] {
    if (this.battleOver) {
      return [];
    }
    const pokemon = this.state.pokemon.get(pokemonId);
    if (!pokemon || pokemon.currentHp <= 0) {
      return [];
    }
    return this.getReachableTiles(pokemon).map((tile) => tile.position);
  }

  getTileAt(position: Position): TileState | null {
    return this.grid.getTile(position) ?? null;
  }

  getPokemonTypes(pokemonId: string): PokemonType[] {
    const pokemon = this.state.pokemon.get(pokemonId);
    if (!pokemon) {
      return [];
    }
    return this.effectiveTypesOf(pokemon);
  }

  /**
   * AI helper (plan 148): the OHKO immunity a target has against a move (Fermeté / type / Glace), or
   * null if the K.O. would connect. Mirrors the engine's pre-roll immunity check so the scorer never
   * plays an OHKO into an immune target.
   */
  ohkoImmunityAgainst(
    attacker: PokemonInstance,
    move: MoveDefinition,
    target: PokemonInstance,
    targetTypes: PokemonType[] = this.effectiveTypesOf(target),
  ): OhkoImmunity | null {
    const attackerTypes = this.effectiveTypesOf(attacker);
    if (isCircumstantiallyImmune(this.state, move, attackerTypes, target, targetTypes)) {
      return "type";
    }
    return ohkoImmunityReason(move, attacker, target, {
      typeChart: this.typeChart,
      targetTypes,
      abilityRegistry: this.abilityRegistry ?? undefined,
      state: this.state,
    });
  }

  /**
   * Override-aware base types of an instance — the single point every type read in the engine goes
   * through, so a runtime `typeOverride` (type-manip family) propagates to STAB, effectiveness,
   * terrain, hazards and status immunity. Roost filtering layers on top separately where needed.
   */
  private effectiveTypesOf(pokemon: PokemonInstance): PokemonType[] {
    return resolveBaseTypes(pokemon, this.pokemonTypesMap);
  }

  private meetsUsageConditions(pokemon: PokemonInstance, move: MoveDefinition): boolean {
    return this.missingUsageCondition(pokemon, move) === null;
  }

  /** Conditions a move puts on its user or the field: berry, flingable item, species, weather. */
  private missingUsageCondition(
    pokemon: PokemonInstance,
    move: MoveDefinition,
  ): MoveBlockReason | null {
    if (
      move.requiresHeldBerry === true &&
      effectiveHeldItem(this.state, pokemon, this.itemRegistry)?.isBerry !== true
    ) {
      return MoveBlockReason.NoBerry;
    }
    if (
      move.requiresSpecies !== undefined &&
      (pokemon.transformState?.startingDefinitionId ?? startingDefinitionId(pokemon)) !==
        move.requiresSpecies
    ) {
      return MoveBlockReason.WrongSpecies;
    }
    // Éructation (belch): only after the user has eaten a berry this battle.
    if (move.requiresEatenBerry === true && pokemon.ateBerryThisBattle !== true) {
      return MoveBlockReason.NoEatenBerry;
    }
    if (move.requiresFlingableItem === true && !this.canFlingHeldItem(pokemon)) {
      return MoveBlockReason.NothingToFling;
    }
    if (this.isSpentForGood(pokemon, move)) {
      return MoveBlockReason.Spent;
    }
    if (isRepeatBlocked(pokemon, move)) {
      return MoveBlockReason.Repeat;
    }
    if (isSilenced(pokemon, move)) {
      return MoveBlockReason.SoundBlock;
    }
    return move.requiresWeather === undefined ||
      move.requiresWeather === this.weatherOfMovesOf(pokemon)
      ? null
      : MoveBlockReason.WrongWeather;
  }

  /** Second Souffle and Ultime Bastion, once done, never come back. */
  private isSpentForGood(pokemon: PokemonInstance, move: MoveDefinition): boolean {
    return (
      (move.targetsFaintedAlly === true && pokemon.hasRevivedAlly === true) ||
      (pokemon.hasMadeLastStand === true &&
        move.effects.some((effect) => effect.kind === EffectKind.MarkLastStand))
    );
  }

  /** Relâche and Avale need a Stockage layer. */
  private lacksStockpileFor(pokemon: PokemonInstance, move: MoveDefinition): boolean {
    return move.failsWithoutStockpile === true && (pokemon.stockpileCount ?? 0) <= 0;
  }

  /** Flamme Ultime needs its user to be of a given type. */
  private hasRequiredType(pokemon: PokemonInstance, move: MoveDefinition): boolean {
    return (
      move.requiresUserType === undefined ||
      this.effectiveTypesOf(pokemon).includes(move.requiresUserType)
    );
  }

  /** Why a charged move fizzles as it strikes: Mitra-Poing was hit meanwhile, Carapiège or Patience was not. */
  private brokenCharge(pokemon: PokemonInstance, move: MoveDefinition): MoveFailedReason | null {
    if (move.chargeReaction === ChargeReaction.Focus && pokemon.focusInterrupted === true) {
      return MoveFailedReason.Focus;
    }
    if (
      move.chargeReaction === ChargeReaction.Bide &&
      !this.isStillBiding(pokemon, move.id) &&
      this.resolveEffectiveMove(pokemon, move).onlyTargetId === undefined
    ) {
      return MoveFailedReason.Bide;
    }
    return move.chargeReaction === ChargeReaction.Shell && pokemon.shellTrapArmed !== true
      ? MoveFailedReason.ShellTrap
      : null;
  }

  /** True when the move would fail whatever it aims at, for want of something its user lacks. */
  isBoundToFail(pokemonId: string, moveId: string): boolean {
    const pokemon = this.state.pokemon.get(pokemonId);
    const move = this.moveRegistry.get(moveId);
    if (pokemon === undefined || move === undefined) {
      return false;
    }
    const effectiveMove = this.resolveEffectiveMove(pokemon, move);
    return (
      !this.meetsUsageConditions(pokemon, effectiveMove) ||
      this.lacksStockpileFor(pokemon, effectiveMove) ||
      (pokemon.chargingMove !== undefined && this.brokenCharge(pokemon, move) !== null) ||
      // Protéen gives its holder the type just in time.
      !(this.hasRequiredType(pokemon, effectiveMove) || this.isAboutToAdoptMoveType(pokemon))
    );
  }

  /** Dard Mortel: a stat of its user soars when it knocks a foe out. */
  private boostForKo(
    user: PokemonInstance,
    move: MoveDefinition,
    victim: PokemonInstance | undefined,
  ): BattleEvent[] {
    if (
      move.boostOnKo === undefined ||
      user.currentHp <= 0 ||
      victim === undefined ||
      victim.id === user.id ||
      victim.isTrainer === true
    ) {
      return [];
    }
    const { stat, stages } = move.boostOnKo;
    const registry = this.abilityRegistry ?? undefined;
    return applyStatStage(user, stat, abilityScaledStages(registry, user, user, stages)).events;
  }

  /** Dégommage (fling): the holder carries a flingable item that isn't locked to it (Plate on Arceus). */
  private canFlingHeldItem(pokemon: PokemonInstance): boolean {
    return (
      effectiveHeldItem(this.state, pokemon, this.itemRegistry)?.flingPower !== undefined &&
      !isHeldItemLocked(pokemon.heldItemId, pokemon)
    );
  }

  /**
   * Piège Sable (arena-trap, plan 163) and Marque Ombre (shadow-tag, plan 256): true when `pokemon`
   * cannot move because a living enemy with one of these effective abilities stands on an adjacent
   * tile (Chebyshev r1). Grid reinterpretation of canon's field-wide "cannot flee/switch".
   * Shared exemptions: Ghost types, Gaz Inhibiteur holders, our Carapace Mue (`immuneToTrapping`).
   * Arena Trap also spares non-grounded mons (Flying / Levitate / Vol Magnétik / Ballon) and Fuite
   * (Run Away); Shadow Tag catches them, but not another Shadow Tag holder (canon).
   */
  private isArenaTrapped(pokemon: PokemonInstance): boolean {
    if (!this.abilityRegistry || pokemon.isTrainer === true) {
      return false;
    }
    const types = this.effectiveTypesOf(pokemon);
    if (types.includes(PokemonType.Ghost)) {
      return false;
    }
    const ownAbility = effectiveAbilityId(pokemon);
    if (ownAbility === "neutralizing-gas") {
      return false;
    }
    if (effectiveHeldItem(this.state, pokemon, this.itemRegistry)?.immuneToTrapping === true) {
      return false;
    }
    // Airborne mons escape Arena Trap — unless force-grounded by Gravité / Anti-Air.
    const escapesArenaTrap = ownAbility === "run-away" || isAirborneAt(this.state, pokemon, types);
    const escapesShadowTag = ownAbility === "shadow-tag";
    for (const other of this.state.pokemon.values()) {
      if (other.id === pokemon.id || other.playerId === pokemon.playerId || other.currentHp <= 0) {
        continue;
      }
      const dx = Math.abs(other.position.x - pokemon.position.x);
      const dy = Math.abs(other.position.y - pokemon.position.y);
      if (Math.max(dx, dy) > 1) {
        continue;
      }
      const trapId = this.abilityRegistry.getForPokemon(other)?.id;
      if (trapId === "arena-trap" && !escapesArenaTrap) {
        return true;
      }
      if (trapId === "shadow-tag" && !escapesShadowTag) {
        return true;
      }
    }
    return false;
  }

  /** The talents nothing can suppress (Banc, Déclic Tactique…) work on in Gaz Inhibiteur. */
  private standsGas(mon: PokemonInstance): boolean {
    const outOfGas = { ...mon, abilitySuppressedByGas: undefined };
    return this.abilityRegistry?.getForPokemon(outOfGas)?.unsuppressable === true;
  }

  /**
   * Gaz Inhibiteur (neutralizing-gas, plan 163): recompute every living mon's `abilitySuppressedByGas`
   * from proximity to a living gas holder (Manhattan r2, excluding itself). Called at battle start,
   * each turn, and whenever a step, a blow or a KO settles, so the aura tracks its holder. `effectiveAbilityId`
   * then neutralizes the flagged mon's ability (Gaz Inhibiteur itself excepted).
   * @returns who gets trapped or freed: Piège Sable depends on it.
   */
  private recomputeGasSuppression(): BattleEvent[] {
    if (!this.abilityRegistry) {
      return [];
    }
    const gasHolders: PokemonInstance[] = [];
    for (const mon of this.state.pokemon.values()) {
      mon.abilityShieldJammed =
        mon.heldItemId === HeldItemId.AbilityShield &&
        isInFieldGlobalZone(this.state, mon.position, FieldGlobalKind.MagicRoom)
          ? true
          : undefined;
      if (mon.currentHp > 0 && effectiveAbilityId(mon) === "neutralizing-gas") {
        gasHolders.push(mon);
      }
    }
    for (const mon of this.state.pokemon.values()) {
      let suppressed = false;
      if (mon.currentHp > 0 && !holdsAbilityShield(mon) && !this.standsGas(mon)) {
        for (const gas of gasHolders) {
          if (gas.id !== mon.id && manhattanDistance(mon.position, gas.position) <= 2) {
            suppressed = true;
            break;
          }
        }
      }
      if (mon.abilitySuppressedByGas === true && !suppressed) {
        mon.abilityTurnCounter = undefined;
      }
      mon.abilitySuppressedByGas = suppressed ? true : undefined;
    }
    // AFTER gas, so a gas-suppressed Arena Trap no longer traps.
    return this.recomputeArenaTraps();
  }

  /**
   * Piège Sable, Marque Ombre (plan 163): who is trapped by a neighbour. Drives the Move gate + the
   * "piégé" badge, and tells each transition for its floating text.
   */
  private recomputeArenaTraps(): BattleEvent[] {
    if (!this.abilityRegistry) {
      return [];
    }
    const events: BattleEvent[] = [];
    for (const mon of this.state.pokemon.values()) {
      const wasTrapped = mon.arenaTrapped === true;
      const nowTrapped = mon.currentHp > 0 && this.isArenaTrapped(mon);
      mon.arenaTrapped = nowTrapped ? true : undefined;
      if (nowTrapped && !wasTrapped) {
        events.push({ type: BattleEventType.ArenaTrapped, pokemonId: mon.id });
      } else if (!nowTrapped && wasTrapped) {
        events.push({ type: BattleEventType.ArenaReleased, pokemonId: mon.id });
      }
    }
    return events;
  }

  /** Psychic-terrain barrier predicate for a dasher (B4), fed into the traversal context. */
  private buildDashBarrierPredicate(dasher: PokemonInstance): (position: Position) => boolean {
    const dasherTypes = this.getPokemonTypes(dasher.id);
    return (position) => isEnemyPsychicBarrierAt(this.state, dasher, dasherTypes, position);
  }

  /**
   * Single source of truth for B4 move/targeting morphs (decisions D/E/F/G). Resolved from the
   * caster's CURRENT tile so legality/AI, preview and execution stay aligned:
   *  - Nature Power → full move swap (energy-ball / hydro-pump / ... / tri-attack);
   *  - Expanding Force → Single → Zone r2 targeting override on Psychic Terrain;
   *  - Grassy Glide → Dash maxDistance extended on Grassy Terrain.
   * The returned MoveDefinition keeps the source `id`/`pp` accounting via the caller (PP is spent on
   * the original move id), but exposes the resolved type/category/power/effects and the effective
   * targeting pattern.
   */
  private resolveEffectiveMove(pokemon: PokemonInstance, move: MoveDefinition): MoveDefinition {
    // Move-copy (plan 144): a call-move with a pending resolution swaps to the called move FIRST, so
    // the rest of the resolution (Nature Power / Dash terrain bonuses) runs on the called move.
    let source = move;
    const pending = pokemon.pendingCalledMove;
    if (pending !== undefined && pending.sourceMoveId === move.id) {
      const called = this.moveRegistry.get(pending.calledMoveId);
      if (called !== undefined) {
        source = called;
      }
    }
    const morphed = withLevelDamage(
      withUserFormType(
        resolveNaturePowerMove(
          (id) => this.moveRegistry.get(id),
          this.state,
          this.grid,
          pokemon,
          source,
        ),
        pokemon,
      ),
      pokemon.level,
    );
    const swapped = withStoredDamage(
      pokemon,
      morphed,
      this.state,
      (aggressor) => this.affectedTilesOf(pokemon, morphed, aggressor.position).length > 0,
    );
    const casterTypes = this.effectiveTypesOf(pokemon);
    let targeting = resolveEffectiveTargeting(swapped, pokemon, casterTypes, this.state);
    let { priority } = swapped;
    if (
      targeting.kind === TargetingKind.Dash &&
      swapped.dashRangeBonusOnFieldTerrain !== undefined
    ) {
      const { terrain, bonus } = swapped.dashRangeBonusOnFieldTerrain;
      if (isOnFieldTerrain(this.state, pokemon, casterTypes, terrain)) {
        targeting = { ...targeting, maxDistance: targeting.maxDistance + bonus };
        // Gliss'Herbe strikes first there in the games.
        priority = 1;
      }
    }
    if (
      targeting.kind === TargetingKind.Dash &&
      swapped.dynamicPower?.kind === DynamicPowerKind.RolloutStreak
    ) {
      // Rollout snowball: range grows with the consecutive-cast streak (capped), same index the
      // power resolver reads, so preview / legality / execution all agree.
      const maxDistance = rolloutRangeForIndex(pendingRolloutIndex(pokemon, swapped.id));
      targeting = { ...targeting, maxDistance };
    }
    const plated = this.shapedByCaster(
      pokemon,
      targeting === swapped.targeting ? swapped : { ...swapped, targeting, priority },
    );
    const retargeted = this.withContactTalent(pokemon, plated);
    // Ball'Météo and Pouls Terrain: the type counts from here on (immunities, talents, tile bonus).
    // Their power is still raised at hit time, with the rest of the caster's context.
    if (swapped.weatherBoostedType === true || swapped.fieldTerrainBoostedType === true) {
      const { type } = resolveCasterMoveContext(
        this.state,
        pokemon,
        retargeted,
        casterTypes,
        this.abilityRegistry ?? undefined,
      ).resolvedMove;
      return withSecondStrike(
        withIonDelugeType(this.state, pokemon, { ...retargeted, type }),
        this.abilityRegistry?.getForPokemon(pokemon)?.secondStrikeShare,
      );
    }
    return withSecondStrike(
      this.withAbilityType(pokemon, retargeted),
      this.abilityRegistry?.getForPokemon(pokemon)?.secondStrikeShare,
    );
  }

  /** What the caster itself makes of the move: the type of its item or its own, its stronger attack. */
  private shapedByCaster(pokemon: PokemonInstance, move: MoveDefinition): MoveDefinition {
    const typed = withHeldItemType(move, effectiveHeldItem(this.state, pokemon, this.itemRegistry));
    const own = typed.typeFromUser === true ? this.effectiveTypesOf(pokemon)[0] : undefined;
    return withStrongerCategory(
      pokemon,
      withWeatherStages(
        own === undefined ? typed : { ...typed, type: own },
        weatherOfMoves(
          this.abilityRegistry?.getForPokemon(pokemon),
          this.weatherFor(pokemon).feltWeather,
        ),
      ),
    );
  }

  /**
   * Longue Portée (long-reach) strikes from afar, whoever reads the move; the contact moves of Poing
   * Invisible (unseen-fist) and Transperceuse (piercing-drill) go through Abri and Détection.
   */
  private withContactTalent(pokemon: PokemonInstance, move: MoveDefinition): MoveDefinition {
    if (move.flags?.contact !== true) {
      return move;
    }
    const ability = this.abilityRegistry?.getForPokemon(pokemon);
    if (ability?.movesAvoidContact === true) {
      return { ...move, flags: { ...move.flags, contact: false } };
    }
    if (ability?.contactBypassesProtect !== true) {
      return move;
    }
    const { guardedDamageShare } = ability;
    return {
      ...move,
      bypassProtect: true,
      ...(guardedDamageShare === undefined ? {} : { guardedDamageShare }),
    };
  }

  /** The move as it strikes `target`: Kokiyarme only knows there whether it is physical or special. */
  private resolveMoveAgainst(
    pokemon: PokemonInstance,
    move: MoveDefinition,
    target: PokemonInstance | undefined,
  ): MoveDefinition {
    const resolved = this.resolveEffectiveMove(pokemon, move);
    return target === undefined
      ? resolved
      : this.withContactTalent(pokemon, withBestCategory(resolved, pokemon, target, this.state));
  }

  /**
   * The type a talent gives the move, damaging ones gaining ×1.2 power: Normalise (normalize) turns
   * every move Normal, Peau Gelée and Peau Féérique turn Normal moves Ice or Fairy. Hydrata-Son turns
   * sound moves Water without the bonus. Jugement, Techno-Buster, Coup Varia-Type, Danse Éveil,
   * Don Naturel, Ball'Météo and Pouls Terrain keep the type they pick themselves. Déluge Plasmique then
   * turns what is Normal Electric, and Électrisation overrules them all; both leave the bonus.
   */
  private withAbilityType(pokemon: PokemonInstance, move: MoveDefinition): MoveDefinition {
    const converted = this.convertedByAbility(pokemon, move);
    return withElectrifiedType(pokemon, withIonDelugeType(this.state, pokemon, converted));
  }

  private convertedByAbility(pokemon: PokemonInstance, move: MoveDefinition): MoveDefinition {
    if (
      move.typeFromHeldItem !== undefined ||
      move.typeFromUser === true ||
      move.weatherBoostedType === true ||
      move.fieldTerrainBoostedType === true
    ) {
      return move;
    }
    const ability = this.abilityRegistry?.getForPokemon(pokemon);
    // Hydrata-Son (liquid-voice): sound moves take the ability's type, power unchanged.
    if (ability?.convertsSoundMovesTo !== undefined && move.flags?.sound === true) {
      return isElectrified(pokemon) ? move : { ...move, type: ability.convertsSoundMovesTo };
    }
    const convertedNormal =
      move.type === PokemonType.Normal ? ability?.convertsNormalMovesTo : undefined;
    const type = ability?.convertsMovesToNormal === true ? PokemonType.Normal : convertedNormal;
    if (type === undefined) {
      return move;
    }
    if (move.dynamicPower !== undefined) {
      return { ...move, type, dynamicPowerMultiplier: ABILITY_TYPE_POWER_MULTIPLIER };
    }
    return {
      ...move,
      type,
      power: move.power > 0 ? Math.floor(move.power * ABILITY_TYPE_POWER_MULTIPLIER) : move.power,
      // Triple Axel and Triple Pied carry one power per hit.
      effects: move.effects.map((effect) =>
        effect.kind === EffectKind.Damage && effect.escalatingHitPower !== undefined
          ? {
              ...effect,
              escalatingHitPower: effect.escalatingHitPower.map((power) =>
                Math.floor(power * ABILITY_TYPE_POWER_MULTIPLIER),
              ),
            }
          : effect,
      ),
    };
  }

  /**
   * Steps from `from` to the nearest of `targets`; one no walk leads to counts as the crow flies. The AI asks
   * at each tile it may walk to: the flood stops once none of the others can be nearer.
   */
  distanceToNearest(from: Position, targets: readonly Position[], pokemonId: string): number {
    const pokemon = this.state.pokemon.get(pokemonId);
    const pokemonTypes = pokemon ? this.effectiveTypesOf(pokemon) : [];
    const isGhost = pokemonTypes.includes(PokemonType.Ghost);
    const profileAt = pokemon ? this.movementProfiles(pokemon) : () => UNKNOWN_MON_PROFILE;

    const posKey = (p: Position): string => `${p.x},${p.y}`;
    // A walk is never shorter than the crow flies: what is awaited cannot be nearer than this.
    const awaited = new Map(
      targets.map((target) => [posKey(target), manhattanDistance(from, target)]),
    );
    const seen = new Set([posKey(from)]);
    let frontier: Position[] = [from];
    let nearest = Number.POSITIVE_INFINITY;

    for (let distance = 0; frontier.length > 0; distance++) {
      for (const position of frontier) {
        if (awaited.delete(posKey(position))) {
          nearest = Math.min(nearest, distance);
        }
      }
      if (Math.min(...awaited.values()) >= nearest) {
        return nearest;
      }
      const next: Position[] = [];
      for (const position of frontier) {
        const profile = profileAt(position);
        for (const neighbor of this.grid.getNeighbors(position)) {
          const key = posKey(neighbor.position);
          if (
            !seen.has(key) &&
            this.canStep(profile, profileAt(neighbor.position), position, neighbor, isGhost)
          ) {
            seen.add(key);
            next.push(neighbor.position);
          }
        }
      }
      frontier = next;
    }
    return Math.min(nearest, ...awaited.values());
  }

  /**
   * Where to stop this turn on the walk that takes the fewest turns to a tile `isGoal` accepts, or null
   * if there is none or the mon already stands on one. Unlike `distanceToNearest`, it counts the
   * stops: a fallen mon can be walked over, never stopped on, and the swamp halves the steps. Magma is
   * walked through only when there is no other way.
   */
  firstStopTowards(pokemonId: string, isGoal: (position: Position) => boolean): Position | null {
    const pokemon = this.state.pokemon.get(pokemonId);
    if (!pokemon || isGoal(pokemon.position)) {
      return null;
    }
    return (
      this.searchFirstStop(pokemon, isGoal, false) ?? this.searchFirstStop(pokemon, isGoal, true)
    );
  }

  private searchFirstStop(
    pokemon: PokemonInstance,
    isGoal: (position: Position) => boolean,
    crossesMagma: boolean,
  ): Position | null {
    const profileAt = this.movementProfiles(pokemon);
    const isBurning = (step: Position): boolean => {
      const there = profileAt(step);
      return (
        this.grid.getTile(step)?.terrain === TerrainType.Magma &&
        !isTerrainImmune(TerrainType.Magma, there.terrainTypes, there.isFlying)
      );
    };
    const posKey = (p: Position): string => `${p.x},${p.y}`;
    const seen = new Set([posKey(pokemon.position)]);
    const queue: { position: Position; firstStop: Position | null }[] = [
      { position: pokemon.position, firstStop: null },
    ];
    for (const { position, firstStop } of queue) {
      // Farthest first: of two walks as short in turns, the one with the longer strides.
      for (const { position: stop, path } of this.getReachableTiles(pokemon, position).reverse()) {
        if (seen.has(posKey(stop)) || (!crossesMagma && path.some(isBurning))) {
          continue;
        }
        if (isGoal(stop)) {
          return firstStop ?? stop;
        }
        seen.add(posKey(stop));
        queue.push({ position: stop, firstStop: firstStop ?? stop });
      }
    }
    return null;
  }

  /**
   * Read-only prediction of a knockback's outcome on `target` if `attackerId` pushed it now (no
   * mutation). Used by the AI to value ring-out plays (pushing a foe off a ledge / into lethal
   * terrain). Returns null when the push would not move the target.
   */
  predictKnockback(
    attackerId: string,
    target: PokemonInstance,
    distance: number,
    attackerPosition?: Position,
  ): KnockbackOutcome | null {
    const attacker = this.state.pokemon.get(attackerId);
    if (!attacker) {
      return null;
    }
    if (resistsForcedDisplacement(this.abilityRegistry ?? undefined, target, attacker) !== null) {
      return null;
    }
    return predictKnockbackOutcome({
      attackerPosition: attackerPosition ?? attacker.position,
      target,
      distance,
      grid: this.grid,
      targetTypes: this.effectiveTypesOf(target),
      state: this.state,
    });
  }

  private getCurrentActorId(): string {
    const id = this.state.activePokemonId;
    if (!id) {
      throw new Error("No current actor");
    }
    return id;
  }

  getLegalActions(playerId: string): Action[] {
    if (this.battleOver) {
      return [];
    }

    const currentPokemonId = this.getCurrentActorId();
    const currentPokemon = this.state.pokemon.get(currentPokemonId);

    if (!currentPokemon || currentPokemon.playerId !== playerId) {
      return [];
    }

    const actions: Action[] = [];

    for (const direction of [Direction.North, Direction.South, Direction.East, Direction.West]) {
      actions.push({ kind: ActionKind.EndTurn, pokemonId: currentPokemonId, direction });
    }

    const isTrapped =
      currentPokemon.volatileStatuses.some((v) => v.type === StatusType.Trapped) &&
      !this.effectiveTypesOf(currentPokemon).includes(PokemonType.Ghost);
    const isCharging = currentPokemon.chargingMove !== undefined;
    const mustActFirst = isCharging && !this.turnState.hasActed;
    // Asleep (B3): the only thing a sleeping mon may do is use a requiresAsleep move (snore).
    // No displacement, and every other move is hidden — it can otherwise only wait (EndTurn).
    const isAsleep = currentPokemon.statusEffects.some((s) => s.type === StatusType.Asleep);

    if (
      !this.turnState.hasMoved &&
      !this.restrictActions &&
      !isTrapped &&
      !currentPokemon.arenaTrapped &&
      !mustActFirst &&
      !this.flinchedThisTurn &&
      !isAsleep &&
      !isFrozen(currentPokemon)
    ) {
      const reachableTiles = this.getReachableTiles(currentPokemon);
      for (const reachable of reachableTiles) {
        actions.push({
          kind: ActionKind.Move,
          pokemonId: currentPokemonId,
          path: reachable.path,
        });
      }
    }

    if (this.turnState.hasMoved && this.preMoveSnapshot !== null && !this.flinchedThisTurn) {
      actions.push({ kind: ActionKind.UndoMove, pokemonId: currentPokemonId });
    }

    if (currentPokemon.isTrainer === true) {
      // Endormi ou gelé, le dresseur ne fouille pas son sac, comme un Pokémon ne lance pas de capacité.
      const incapacitated =
        isAsleep ||
        currentPokemon.statusEffects.some((status) => status.type === StatusType.Frozen);
      if (!this.turnState.hasActed && !this.flinchedThisTurn && !incapacitated) {
        actions.push(...listTrainerActions(this.state, currentPokemon));
      }
      return actions;
    }

    if (this.megaOfferOf(currentPokemonId)?.blockedBy === null) {
      actions.push({ kind: ActionKind.MegaEvolve, pokemonId: currentPokemonId });
    }

    if (!this.turnState.hasActed && !currentPokemon.recharging && !this.flinchedThisTurn) {
      const blockReasonOf = this.moveBlockReader(currentPokemon);

      for (const moveId of effectiveMoveIds(currentPokemon)) {
        const move = this.moveRegistry.get(moveId);
        if (!move) {
          continue;
        }

        if (blockReasonOf(move) !== null) {
          continue;
        }

        // B4 morphs (Nature Power swap, Expanding Force targeting, Grassy Glide range) resolved from
        // the caster's current tile so legality matches preview and execution exactly.
        const effectiveMove = this.resolveEffectiveMove(currentPokemon, move);

        // The charge turn is skipped ONLY for sun-skip moves under sun (e.g. Lance-Soleil); every
        // other two-turn move still winds up, so legality must mirror execution (l.1103-1106).
        if (this.isWindingUp(currentPokemonId, moveId)) {
          actions.push({
            kind: ActionKind.UseMove,
            pokemonId: currentPokemonId,
            moveId,
            targetPosition: { ...currentPokemon.position },
          });
          continue;
        }

        const targetPositions = this.getValidTargetPositions(currentPokemon, effectiveMove);
        for (const targetPosition of targetPositions) {
          const affectedTiles = this.affectedTilesOf(currentPokemon, effectiveMove, targetPosition);
          if (affectedTiles.length === 0) {
            continue;
          }
          actions.push({
            kind: ActionKind.UseMove,
            pokemonId: currentPokemonId,
            moveId,
            targetPosition,
          });
        }
      }
    }

    return actions;
  }

  /**
   * Why that mon can't pick the move this turn, whatever it would aim at. Null when nothing bars it (it
   * may still find no target), or once its action of the turn is spent.
   */
  moveBlockReason(pokemonId: string, moveId: string): MoveBlockReason | null {
    const pokemon = this.state.pokemon.get(pokemonId);
    const move = this.moveRegistry.get(moveId);
    const hasActed = this.turnState.hasActed && pokemonId === this.getCurrentActorId();
    return pokemon && move && !hasActed ? this.moveBlockReader(pokemon)(move) : null;
  }

  /** Reads once what holds for the whole move list, then judges the moves one by one. */
  private moveBlockReader(
    pokemon: PokemonInstance,
  ): (move: MoveDefinition) => MoveBlockReason | null {
    const volatileOf = (type: StatusType) =>
      pokemon.volatileStatuses.find((status) => status.type === type);
    const isAsleep = pokemon.statusEffects.some((status) => status.type === StatusType.Asleep);
    const isTaunted = volatileOf(StatusType.Taunted) !== undefined;
    const disabledMoveId = volatileOf(StatusType.Disabled)?.moveId;
    const encoredMoveId = volatileOf(StatusType.Encored)?.moveId;
    // Veste de Combat (assault-vest): the holder may not select status-category moves.
    const forbidsStatusMoves =
      effectiveHeldItem(this.state, pokemon, this.itemRegistry)?.forbidsStatusMoves === true;
    const imprisonedMoveIds = collectImprisonedMoveIds(this.state, pokemon.playerId);
    const healBlocked = isHealBlocked(pokemon);
    // Gravité: a mon standing in a Gravity zone cannot launch airborne/jump moves (Vol, Rebond,
    // Pied Voltige…). Underground/underwater charge moves (Tunnel, Plongée) stay legal.
    const groundedByGravity = preventsAirborneMoves(this.state, pokemon);

    return (move) => {
      const isStatusMove = move.category === Category.Status;
      if (isFrozen(pokemon) && !this.canThawWith(pokemon, move)) {
        return MoveBlockReason.Frozen;
      }
      // Snore (B3): only usable while asleep; conversely a sleeping mon may use nothing else.
      if (isAsleep !== (move.requiresAsleep === true)) {
        return isAsleep ? MoveBlockReason.Asleep : MoveBlockReason.NotAsleep;
      }
      if (
        this.restrictActions &&
        this.resolveEffectiveMove(pokemon, move).targeting.kind === TargetingKind.Dash
      ) {
        return MoveBlockReason.Paralyzed;
      }
      if (isTormentBlocked(pokemon, move.id)) {
        return MoveBlockReason.Torment;
      }
      const missing = this.missingUsageCondition(pokemon, move);
      if (missing !== null) {
        return missing;
      }
      if (isTaunted && isStatusMove) {
        return MoveBlockReason.Taunt;
      }
      if (forbidsStatusMoves && isStatusMove) {
        return MoveBlockReason.HeldItem;
      }
      if (groundedByGravity && isAirborneMove(move)) {
        return MoveBlockReason.Gravity;
      }
      // Possessif (imprison): a move shared with a living enemy that holds Imprisoning is sealed.
      if (imprisonedMoveIds.has(move.id)) {
        return MoveBlockReason.Imprison;
      }
      // Anti-Soin (Heal Block): a Heal-Blocked mon cannot select HP-restoring moves.
      if (healBlocked && isHealingMove(move)) {
        return MoveBlockReason.HealBlock;
      }
      if (move.id === disabledMoveId) {
        return MoveBlockReason.Disable;
      }
      // Rancune (grudge): a move sealed on this mon by an enemy's Rancune stays unusable all battle.
      if (pokemon.grudgeLockedMoveIds?.includes(move.id) === true) {
        return MoveBlockReason.Grudge;
      }
      if (encoredMoveId !== undefined && move.id !== encoredMoveId) {
        return MoveBlockReason.Encore;
      }
      // Lock-in multi-turn (plan 149): a mid-rampage mon may only repeat the locked move.
      if (pokemon.lockInMoveId !== undefined && move.id !== pokemon.lockInMoveId) {
        return MoveBlockReason.LockIn;
      }
      if (
        pokemon.lockedMoveId !== undefined &&
        move.id !== pokemon.lockedMoveId &&
        !this.isChoiceLockSuspended(pokemon)
      ) {
        return MoveBlockReason.ChoiceLock;
      }
      // Bluff / Escarmouche (plan 150): usable only on the user's first action of the battle.
      if (move.firstActionOnly === true && pokemon.lastActedAtAction !== undefined) {
        return MoveBlockReason.FirstActionOnly;
      }
      // Last Resort (B3): only usable once every other move has been used at least once.
      if (move.requiresAllOtherMovesUsed === true) {
        const otherMoveIds = effectiveMoveIds(pokemon).filter((id) => id !== move.id);
        const allOthersUsed =
          otherMoveIds.length > 0 &&
          otherMoveIds.every((id) => pokemon.usedMoveIds?.includes(id) === true);
        if (!allOthersUsed) {
          return MoveBlockReason.OtherMovesFirst;
        }
      }
      return null;
    };
  }

  /**
   * Resolve an action and return everything it produced.
   *
   * Thin wrapper over {@link applyAction} so the reveal bookkeeping (plan 176) has ONE funnel: the
   * resolution path has 17 success exits, and marking each of them would be a standing invitation to
   * miss the next one. Everything an item or ability did during this action is named in the returned
   * events, so this is exactly the set the player watched.
   */
  submitAction(playerId: string, action: Action): ActionResult {
    this.noteWhoIsAboveHalf();
    const result = this.applyAction(playerId, action);
    // Frontière de résolution (plan 191) : le verdict de fin, resté révisable pendant toute la
    // résolution, est émis ici. `applyAction` est son unique appelant, donc c'est le seul endroit à
    // brancher — et les `handleKo` des effets de fin de tour vivent dans son arbre d'appel.
    this.finalizeEliminations(result.events);
    this.finalizeBattleEnd(result.events);
    // Le drapeau est propre à une résolution : sans cette remise à zéro, un move à auto-K.O. rendrait
    // les court-circuits permissifs pour toutes les actions suivantes.
    this.selfKoPending = false;
    applyRevealsFromEvents(this.state, result.events);
    return result;
  }

  /**
   * Nombre d'actions déjà enregistrées (plan 201, décision D3).
   *
   * C'est le compteur que deux pairs comparent : l'émetteur annonce le sien **avant** de soumettre,
   * le destinataire le confronte au sien. Un décalage dit « nous ne sommes pas au même point » au lieu
   * d'appliquer une action au mauvais acteur — détecteur de désync du pauvre, en attendant la somme
   * de contrôle du Lot B4.
   *
   * Un accesseur plutôt que `exportReplay().actions.length` : ce dernier recopie tout le journal, et
   * on le lirait à chaque action reçue.
   */
  get actionLogLength(): number {
    return this.recordedActions.length;
  }

  /** Nombre d'abandons déjà enregistrés (plan 243) — le pendant d'`actionLogLength`, sans copie. */
  get forfeitLogLength(): number {
    return this.recordedForfeits.length;
  }

  /**
   * Un camp abandonne : toute son équipe tombe d'un coup (plan 201, Lot B2).
   *
   * Le multijoueur en a besoin sur deux chemins — l'abandon volontaire et le camp dont les actions ne
   * concordent plus avec notre moteur — et le core n'en avait aucun. Ce n'est **pas** une `Action` :
   * un abandon n'attend pas son tour, donc il n'a ni acteur courant ni place dans `recordedActions`.
   * Il est enregistré à part, avec sa position dans le journal (`recordedForfeits`, plan 243), pour
   * que le replay et la reprise le rejouent au même instant.
   *
   * 🔴 **Ce que cette méthode ne fait PAS, et c'est le point** : elle ne décide pas de la fin du
   * combat. Elle suit le patron de Lien du Destin (`handleKo`) et laisse `checkVictory` trancher, qui
   * ne conclut que si `playersAlive.size <= 1`. À trois camps, l'abandon d'un seul ne termine rien et
   * le combat continue entre les autres. Écrire un second chemin de résolution « abandon » ferait
   * mentir l'API sur les formats jusqu'à `12v1`, et il ne serait couvert par aucun des tests de fin
   * de partie existants.
   */
  forfeit(playerId: string, reason?: ForfeitReason): ActionResult {
    if (this.battleOver) {
      return { success: false, events: [], error: ActionError.BattleOver };
    }
    const standing = [...this.state.pokemon.values()].filter(
      (pokemon) => pokemon.playerId === playerId && pokemon.currentHp > 0,
    );
    if (standing.length === 0) {
      // Camp déjà éliminé, ou inconnu. Rien à abandonner, et surtout pas un verdict à reposer.
      return { success: false, events: [], error: ActionError.InvalidAction };
    }

    // Le camp qui part n'est pas « éliminé » : `PlayerForfeited` le dit, et une seconde ligne de
    // journal derrière « quitte la partie » n'apprendrait rien.
    this.announcedEliminations.add(playerId);
    const events: BattleEvent[] = [];
    // En TÊTE, avant les K.O. qu'il entraîne : ce qui observe le flux doit pouvoir les qualifier
    // d'abandon au lieu de les compter comme des dégâts (la télémétrie s'en sert exactement ainsi).
    const forfeitEvent: BattleEvent = {
      type: BattleEventType.PlayerForfeited,
      playerId,
      // Transportée, jamais interprétée : `forfeit` se comporte pareil dans les trois cas. Sans elle,
      // le journal annonçait « les parties ne concordent plus » à un joueur qui venait d'appuyer sur
      // « Abandonner » (retour de recette 2026-09-09).
      ...(reason === undefined ? {} : { reason }),
    };
    this.emit(forfeitEvent);
    events.push(forfeitEvent);
    for (const pokemon of standing) {
      if (pokemon.currentHp <= 0) {
        // Une cascade (Lien du Destin, Rancune) a pu l'emporter depuis le relevé.
        continue;
      }
      pokemon.currentHp = 0;
      const koEvent: BattleEvent = {
        type: BattleEventType.PokemonKo,
        pokemonId: pokemon.id,
        countdownStart: 0,
      };
      this.emit(koEvent);
      events.push(koEvent);
      this.handleKo(pokemon.id, events, Departure.Forfeit);
    }

    // Même garde-fou que l'auto-K.O. d'une action : le joueur suivant ne doit jamais hériter d'un
    // acteur mort. `handleKo` a déjà sorti les tombés de l'ordonnanceur.
    const active = this.state.pokemon.get(this.state.activePokemonId);
    if (!this.battleOver && active && active.currentHp <= 0) {
      this.advanceTurn(events);
    }

    // Frontière de résolution (plan 191), comme `submitAction` : le verdict resté révisable pendant
    // les cascades est émis ici, une fois.
    this.finalizeEliminations(events);
    this.finalizeBattleEnd(events);
    this.recordedForfeits.push({
      afterAction: this.recordedActions.length,
      playerId,
      ...(reason === undefined ? {} : { reason }),
    });
    return { success: true, events };
  }

  private applyAction(playerId: string, action: Action): ActionResult {
    if (this.battleOver) {
      return { success: false, events: [], error: ActionError.BattleOver };
    }

    const currentPokemonId = this.getCurrentActorId();
    const currentPokemon = this.state.pokemon.get(currentPokemonId);

    if (!currentPokemon || currentPokemon.playerId !== playerId) {
      return { success: false, events: [], error: ActionError.NotYourTurn };
    }

    if (action.pokemonId !== currentPokemonId) {
      return { success: false, events: [], error: ActionError.WrongPokemon };
    }

    const confusionEvents: BattleEvent[] = [];
    // A Mega Evolution comes before everything the turn may hold: neither fear nor confusion stops it.
    if (!this.confusionChecked && action.kind !== ActionKind.MegaEvolve) {
      this.confusionChecked = true;
      this.processFlinch(currentPokemon, confusionEvents);
      this.processConfusion(currentPokemon, confusionEvents);
    }

    if (
      this.flinchedThisTurn &&
      (action.kind === ActionKind.Move ||
        action.kind === ActionKind.UseMove ||
        action.kind === ActionKind.UndoMove)
    ) {
      return { success: false, events: confusionEvents, error: ActionError.InvalidAction };
    }

    const isUseMove = action.kind === ActionKind.UseMove;
    if (!isUseMove || currentPokemon.pendingCalledMove?.sourceMoveId !== action.moveId) {
      currentPokemon.pendingCalledMove = undefined;
    }
    if (isUseMove && action.copiedMonId !== undefined) {
      this.prepareReceivedAction(action);
    }

    let result: ActionResult;

    switch (action.kind) {
      case ActionKind.EndTurn:
        result = this.executeEndTurn(action.pokemonId, action.direction);
        break;
      case ActionKind.Move: {
        if (this.confusedThisTurn) {
          result = this.executeConfusedMove(currentPokemon);
        } else {
          result = this.executeMove(currentPokemon, action.path);
        }
        break;
      }
      case ActionKind.UseMove: {
        if (this.confusedThisTurn) {
          result = this.executeConfusedUseMove(
            currentPokemon,
            action.moveId,
            action.targetPosition,
          );
        } else {
          result = this.executeUseMove(
            currentPokemon,
            action.moveId,
            action.targetPosition,
            action.retreatPosition,
          );
        }
        break;
      }
      case ActionKind.UndoMove:
        result = this.executeUndoMove(currentPokemon);
        break;
      case ActionKind.MegaEvolve:
        result = this.executeMegaEvolve(currentPokemon);
        break;
      case ActionKind.UseItem:
      case ActionKind.ThrowBall:
        result = this.executeTrainerAction(currentPokemon, action);
        break;
    }

    if (confusionEvents.length > 0) {
      result = { ...result, events: [...confusionEvents, ...result.events] };
    }

    if (result.success) {
      this.recordedActions.push(action);
    }

    // If the actor's own action left it fainted (self-KO move — Vœu Soin, Explosion, Souvenir — or
    // lethal recoil / terrain), its turn ends immediately: a KO'd mon cannot keep acting. Advance to
    // the next living actor so the player/AI never controls a corpse (getLegalActions would otherwise
    // still offer the dead actor Move/EndTurn — the plan 159 anomaly).
    if (
      result.success &&
      !this.battleOver &&
      action.kind !== ActionKind.EndTurn &&
      this.state.activePokemonId === currentPokemonId
    ) {
      const actor = this.state.pokemon.get(currentPokemonId);
      if (actor && actor.currentHp <= 0) {
        this.rememberTeamAction(actor);
        this.advanceTurn(result.events);
      }
    }

    if (result.success) {
      this.dropLostChoiceLocks();
    }

    return result;
  }

  on(eventType: string, handler: EventHandler): void {
    let handlers = this.listeners.get(eventType);
    if (!handlers) {
      handlers = new Set();
      this.listeners.set(eventType, handlers);
    }
    handlers.add(handler);
  }

  off(eventType: string, handler: EventHandler): void {
    const handlers = this.listeners.get(eventType);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  private emit(event: BattleEvent): void {
    const handlers = this.listeners.get(event.type);
    if (handlers) {
      for (const handler of handlers) {
        handler(event);
      }
    }
  }

  /**
   * Full airborne status on `position` (default: the mon's tile). Gravité (zone) / Anti-Air
   * (smack-down) ground the mon, a Zone Magique suppresses its Ballon, for terrain, entry-hazards,
   * knockback and movement traversal (the type-chart Ground immunity is overridden separately in the
   * damage calc).
   */
  private airborneAt(pokemon: PokemonInstance, position: Position = pokemon.position): boolean {
    return isAirborneAt(this.state, pokemon, this.effectiveTypesOf(pokemon), position);
  }

  /**
   * Per-tile movement profile lookup, cached for one path search (plan 249): every rule of a move
   * (enter, climb, stop, terrain penalty, Magma, entry hazards) reads the mon's status on the tile
   * concerned, so a Gravité or Zone Magique crossed mid-path counts.
   */
  private movementProfiles(pokemon: PokemonInstance): (position: Position) => MovementProfile {
    const cache = new Map<string, MovementProfile>();
    const types = this.effectiveTypesOf(pokemon);
    return (position) => {
      const key = `${position.x},${position.y}`;
      const cached = cache.get(key);
      if (cached) {
        return cached;
      }
      const isFlying = isAirborneAt(this.state, pokemon, types, position);
      const terrainTypes = terrainTypesAt(this.state, pokemon, types, position);
      const profile: MovementProfile = {
        isFlying,
        terrainTypes,
        immuneTerrains: getImmuneTerrains(terrainTypes, isFlying),
      };
      cache.set(key, profile);
      return profile;
    };
  }

  /**
   * One step of a path. The tile entered is judged by the mon's status there; flying over a height
   * gap or an obstacle needs the mon airborne on BOTH tiles (no take-off from inside a Gravité).
   */
  private canStep(
    from: MovementProfile,
    to: MovementProfile,
    fromPosition: Position,
    toTile: { height: number; terrain: TerrainType },
    isGhost: boolean,
  ): boolean {
    const fromTile = this.grid.getTile(fromPosition);
    return canTraverse({
      fromHeight: fromTile?.height ?? 0,
      toHeight: toTile.height,
      fromTerrain: fromTile?.terrain ?? TerrainType.Normal,
      toTerrain: toTile.terrain,
      isFlying: from.isFlying && to.isFlying,
      isGhost,
      immuneTerrains: to.immuneTerrains,
    });
  }

  private airborneMonIds(): Set<string> {
    const ids = new Set<string>();
    for (const [id, mon] of this.state.pokemon) {
      if (mon.currentHp > 0 && this.airborneAt(mon)) {
        ids.add(id);
      }
    }
    return ids;
  }

  /**
   * Apply entry-hazards + terrain the instant a zone grounds a mon (Gravité grounds every flyer,
   * Zone Magique a Ballon holder), so a formerly-airborne mon caught over lava or a hazard suffers it
   * immediately rather than escaping on its next turn. Only mons airborne before the cast and
   * grounded after it are re-evaluated; grounded mons already take their terrain on the end-turn tick.
   */
  private applyZoneGroundingOnCast(
    airborneBefore: ReadonlySet<string>,
    events: BattleEvent[],
  ): void {
    for (const id of airborneBefore) {
      const mon = this.state.pokemon.get(id);
      if (!mon || mon.currentHp <= 0 || this.airborneAt(mon)) {
        continue;
      }
      this.applyGroundingTerrainTick(mon, events);
      if (this.battleOver) {
        return;
      }
    }
  }

  /**
   * Apply a freshly-grounded mon's tile hazards + terrain damage immediately (Gravité zone cast /
   * Anti-Air smack-down), so it can't escape the tick by acting first. Mirrors the end-turn terrain
   * tick but fired at grounding time.
   */
  private applyGroundingTerrainTick(mon: PokemonInstance, events: BattleEvent[]): void {
    this.applyEntryHazardsOnPath(mon, [{ ...mon.position }], events);
    if (mon.currentHp <= 0) {
      return;
    }
    const terrainResult = this.terrainTickHandler(mon.id, this.state);
    for (const event of terrainResult.events) {
      this.emit(event);
      events.push(event);
    }
    if (mon.currentHp <= 0) {
      this.handleKo(mon.id, events);
    }
  }

  private takeEntryForms(): void {
    for (const pokemon of this.state.pokemon.values()) {
      if (pokemon.currentHp > 0) {
        this.announceEntryForm(pokemon, this.takeEntryForm(pokemon));
      }
    }
  }

  /** The test bench edits the HP once the battle is built: only the form that comes of it is told. */
  private announceEntryForm(pokemon: PokemonInstance, events: readonly BattleEvent[]): void {
    if (events.length === 0) {
      return;
    }
    const abilityId = effectiveAbilityId(pokemon);
    this.startupEvents = this.startupEvents.filter(
      (event) =>
        !(event.type === BattleEventType.FormChanged && event.pokemonId === pokemon.id) &&
        !(
          event.type === BattleEventType.AbilityActivated &&
          event.pokemonId === pokemon.id &&
          event.abilityId === abilityId
        ),
    );
    if (pokemon.definitionId !== startingDefinitionId(pokemon)) {
      this.startupEvents.push(...events);
    }
  }

  private takeEntryForm(pokemon: PokemonInstance): BattleEvent[] {
    const ability = this.abilityRegistry?.getForPokemon(pokemon);
    return changeBattleForm(pokemon, ability?.entryForm?.(pokemon), ability?.id);
  }

  private triggerBattleStart(): void {
    if (!this.abilityRegistry) {
      return;
    }
    const weatherSummons: WeatherSummon[] = [];
    for (const pokemon of this.state.pokemon.values()) {
      const ability = this.abilityRegistry.getForPokemon(pokemon);
      if (!ability) {
        continue;
      }
      if (ability.onBattleStart) {
        const events = ability.onBattleStart({
          self: pokemon,
          state: this.state,
          pokemonTypesMap: this.pokemonTypesMap,
          abilityRegistry: this.abilityRegistry ?? undefined,
        });
        this.startupEvents.push(...events);
      }
      if (ability.weatherAutoSetter && pokemon.currentHp > 0) {
        const { weather, turns } = ability.weatherAutoSetter;
        weatherSummons.push({ setter: pokemon, weather, baseTurns: turns });
      }
    }
    this.startupEvents.push(...summonWeathersBySpeed(this.speedContext(), weatherSummons));
    // After the weather: Météo and Don Floral pick their form from it.
    for (const pokemon of this.state.pokemon.values()) {
      const ability = this.abilityRegistry.getForPokemon(pokemon);
      if (!ability) {
        continue;
      }
      if (ability.onAuraCheck) {
        this.startupEvents.push(...ability.onAuraCheck(this.auraCheckContext(pokemon)));
      }
      this.startupEvents.push(...this.postOwnTerrain(pokemon, ability));
    }
    this.settleParadoxStats();
  }

  private postOwnTerrain(pokemon: PokemonInstance, ability: AbilityHandler): BattleEvent[] {
    if (ability.terrainAutoSetter === undefined || pokemon.currentHp <= 0) {
      return [];
    }
    const zone = postFieldTerrain(this.state, pokemon, ability.terrainAutoSetter);
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: pokemon.id,
        abilityId: ability.id,
        targetIds: [pokemon.id],
      },
      fieldTerrainPosted(zone),
    ];
  }

  /** A talent that comes up in the middle of the battle acts as it does on entry; the auras follow. */
  private playEntryTalent(pokemon: PokemonInstance): BattleEvent[] {
    const ability = this.abilityRegistry?.getForPokemon(pokemon);
    if (ability === undefined) {
      return [];
    }
    const events =
      ability.onBattleStart?.({
        self: pokemon,
        state: this.state,
        pokemonTypesMap: this.pokemonTypesMap,
        abilityRegistry: this.abilityRegistry ?? undefined,
      }) ?? [];
    if (ability.weatherAutoSetter !== undefined) {
      const { weather, turns } = ability.weatherAutoSetter;
      events.push(
        ...summonWeather(this.speedContext(), { setter: pokemon, weather, baseTurns: turns }),
      );
    }
    events.push(...this.postOwnTerrain(pokemon, ability));
    return events;
  }

  /** Paléosynthèse and Charge Quantique wake last, once every other talent has had its say. */
  private settleParadoxStats(): void {
    const weather = this.getEffectiveWeather();
    for (const pokemon of this.state.pokemon.values()) {
      pokemon.paradoxStat = undefined;
      settleParadoxStat(this.state, pokemon, weather);
    }
  }

  /** What a step, a blow or a KO changes for the talents and the traps that depend on who stands where. */
  private emitPositionLinkedChecks(events: BattleEvent[]): void {
    for (const event of [
      ...this.recomputeGasSuppression(),
      ...this.settleStrongWinds(),
      ...checkPositionLinkedStatuses(this.state),
    ]) {
      this.emit(event);
      events.push(event);
    }
    if (this.abilityRegistry) {
      for (const pokemon of this.state.pokemon.values()) {
        if (pokemon.currentHp <= 0) {
          continue;
        }
        const ability = this.abilityRegistry.getForPokemon(pokemon);
        if (!ability?.onAuraCheck) {
          continue;
        }
        const auraEvents = ability
          .onAuraCheck(this.auraCheckContext(pokemon))
          .map((event) => withStatOrigin(event, StatChangeOrigin.Aura));
        for (const event of auraEvents) {
          this.emit(event);
          events.push(event);
        }
        if (this.applyStatChangeItems(auraEvents, events)) {
          // Sac Fuite took someone out of the aura: every link is worth another look.
          this.emitPositionLinkedChecks(events);
          return;
        }
      }
    }
    this.applyDistortionItems(events);
    this.restoreLoweredStats(events);
  }

  /** Herbe Blanche looks at every holder once a step, a move or a turn has settled. */
  private restoreLoweredStats(events: BattleEvent[]): void {
    for (const pokemon of this.state.pokemon.values()) {
      if (pokemon.currentHp > 0) {
        this.report(
          restoreLoweredStats(this.state, pokemon, this.itemRegistry ?? undefined),
          events,
        );
      }
    }
  }

  /** Sac Fuite and Feuille Copieuse answer the stat changes just resolved. True if one did. */
  private applyStatChangeItems(resolved: readonly BattleEvent[], events: BattleEvent[]): boolean {
    const actor = this.state.pokemon.get(this.state.activePokemonId);
    const reactions = statChangeItemReactions(
      {
        state: this.state,
        grid: this.grid,
        itemRegistry: this.itemRegistry,
        abilityRegistry: this.abilityRegistry,
        typesOf: (pokemon) => this.effectiveTypesOf(pokemon),
        threat: actor?.position ?? { x: 0, y: 0 },
      },
      resolved,
    );
    const isSomeoneSentHome = reactions.some((event) => event.type === BattleEventType.Teleported);
    for (const event of [
      ...reactions,
      ...(isSomeoneSentHome ? this.recomputeGasSuppression() : []),
    ]) {
      this.emit(event);
      events.push(event);
    }
    return reactions.length > 0;
  }

  /** Repli Tactique and Escampette look at who was above half its HP before the step being played. */
  private noteWhoIsAboveHalf(): void {
    this.aboveHalfIds = new Set(
      [...this.state.pokemon.values()].filter(isAboveHalf).map((mon) => mon.id),
    );
  }

  /**
   * Repli Tactique, Escampette: the damage of the step just played (`fresh`) took the holder to half
   * its HP, it goes home. HP it paid or shared (Clonage, Balance…) don't count.
   */
  private settleWithdrawals(fresh: readonly BattleEvent[], events: BattleEvent[]): void {
    const sparedIds = monIdsSparedWithdrawal(fresh);
    const leaving = [...this.state.pokemon.values()].filter(
      (mon) =>
        mon.currentHp > 0 &&
        !sparedIds.has(mon.id) &&
        this.aboveHalfIds.has(mon.id) &&
        !isAboveHalf(mon) &&
        this.abilityRegistry?.getForPokemon(mon)?.withdrawsAtHalfHp === true,
    );
    this.noteWhoIsAboveHalf();
    if (this.battleOver) {
      return;
    }
    const threat = this.state.pokemon.get(this.state.activePokemonId)?.position ?? { x: 0, y: 0 };
    let hasLeft = false;
    for (const mon of leaving) {
      const abilityId = effectiveAbilityId(mon);
      // Bouton Fuite, Sac Fuite… already sent it home.
      const isSentHome = events.some(
        (event) => event.type === BattleEventType.Teleported && event.pokemonId === mon.id,
      );
      if (abilityId === undefined || isSentHome) {
        continue;
      }
      const types = this.effectiveTypesOf(mon);
      const teleported = ejectToSpawn(this.state, this.grid, mon, types, threat);
      if (teleported !== null) {
        hasLeft = true;
        this.report([abilityActivatedOn(mon, mon, abilityId), teleported], events);
      }
    }
    if (hasLeft) {
      this.report(this.recomputeGasSuppression(), events);
      this.emitPositionLinkedChecks(events);
    }
  }

  /** What waits for a step to be over: the items it used up, then who it drove home. */
  private settleStep(events: BattleEvent[]): void {
    const fresh = events.filter((event) => !this.settledEvents.has(event));
    this.report(spentItemReactions(this.state, fresh, this.itemRegistry), events);
    for (const event of events) {
      this.settledEvents.add(event);
    }
    this.settleWithdrawals(fresh, events);
  }

  private report(news: readonly BattleEvent[], events: BattleEvent[]): void {
    for (const event of news) {
      this.emit(event);
      events.push(event);
    }
  }

  /** `applyStatChangeItems` on what `events` holds from `start` on, then the links it may have moved. */
  private settleStatChanges(start: number, events: BattleEvent[]): void {
    if (this.applyStatChangeItems(events.slice(start), events)) {
      this.emitPositionLinkedChecks(events);
    }
  }

  /** Chariot Distordu: spent as soon as its holder stands in a Distorsion zone. */
  private applyDistortionItems(events: BattleEvent[]): void {
    for (const pokemon of this.state.pokemon.values()) {
      const item = effectiveHeldItem(this.state, pokemon, this.itemRegistry);
      if (
        item?.onDistortion === undefined ||
        pokemon.currentHp <= 0 ||
        !isInDistortionZone(this.state, pokemon.position)
      ) {
        continue;
      }
      const result = item.onDistortion(pokemon);
      for (const event of result.events) {
        this.emit(event);
        events.push(event);
      }
      if (result.consumeItem) {
        consumeHeldItem(pokemon);
      }
      // Contestation turns the drop into a rise, which Feuille Copieuse may copy.
      this.applyStatChangeItems(result.events, events);
    }
  }

  /** Météo and Don Floral drop their form as soon as the weather ends, not after the next action. */
  private refreshFormsIfWeatherCleared(
    tickEvents: readonly BattleEvent[],
    events: BattleEvent[],
  ): void {
    if (tickEvents.some((event) => event.type === BattleEventType.WeatherCleared)) {
      this.emitPositionLinkedChecks(events);
    }
  }

  private getValidTargetPositions(pokemon: PokemonInstance, move: MoveDefinition): Position[] {
    // `move` is the already-resolved effective move (see the getLegalActions call site), so its
    // targeting reflects any caster-type override (Malédiction) via `resolveEffectiveMove`.
    const targeting = move.targeting;
    switch (targeting.kind) {
      case TargetingKind.Self:
        return [pokemon.position];
      case TargetingKind.Zone:
      case TargetingKind.Cross:
        return [pokemon.position];
      case TargetingKind.Single: {
        // Ranged moves (max > 1) can reach farther downhill: widen the candidate set by the height
        // bonus cap so those tiles are offered; resolveTargeting applies the exact per-tile gate.
        const rangeExtension = targeting.range.max > 1 ? HEIGHT_RANGE_BONUS_CAP : 0;
        const tiles = this.grid.getTilesInRange(
          pokemon.position,
          targeting.range.min,
          targeting.range.max + rangeExtension,
        );
        if (move.targetsAlly === true) {
          return tiles.filter((position) => this.isAdjacentAllyTile(pokemon, position));
        }
        if (move.targetsAllyOrSelf === true) {
          const allyTiles = tiles.filter((position) => this.isAdjacentAllyTile(pokemon, position));
          return [{ ...pokemon.position }, ...allyTiles];
        }
        if (move.targetsFaintedAlly === true) {
          return tiles.filter((position) => this.canRaiseAllyAt(pokemon, position));
        }
        return tiles;
      }
      case TargetingKind.Cone:
      case TargetingKind.Line:
      case TargetingKind.Slash:
        return this.getFourDirectionPositions(pokemon.position);
      case TargetingKind.Dash:
        return this.getDashPositions(pokemon.position, targeting.maxDistance);
      case TargetingKind.Blast:
        // The blast's aimed centre can be lobbed farther downhill; widen the candidate centres by
        // the height bonus cap. resolveTargeting applies the exact per-tile gate + interception.
        return this.grid.getTilesInRange(
          pokemon.position,
          targeting.range.min,
          targeting.range.max + HEIGHT_RANGE_BONUS_CAP,
        );
      case TargetingKind.Teleport: {
        const allTiles = this.grid.getTilesInRange(
          pokemon.position,
          targeting.range.min,
          targeting.range.max,
        );
        const casterTypes = this.effectiveTypesOf(pokemon);
        return allTiles.filter((position) => {
          const tile = this.grid.getTile(position);
          if (!tile) {
            return false;
          }
          if (this.grid.getOccupant(position) !== null) {
            return false;
          }
          if (
            !isTerrainPassable(tile.terrain) &&
            !isTerrainImmune(
              tile.terrain,
              terrainTypesAt(this.state, pokemon, casterTypes, position),
              this.airborneAt(pokemon, position),
            )
          ) {
            return false;
          }
          return true;
        });
      }
      case TargetingKind.HitAndRun:
        return this.grid.getTilesInRange(
          pokemon.position,
          targeting.hitRange.min,
          targeting.hitRange.max,
        );
      case TargetingKind.GroundTarget:
        return this.grid.getTilesInRange(
          pokemon.position,
          targeting.range.min,
          targeting.range.max,
        );
    }
  }

  private isAdjacentAllyTile(caster: PokemonInstance, position: Position): boolean {
    const occupantId = this.grid.getOccupant(position);
    if (occupantId === null || occupantId === caster.id) {
      return false;
    }
    const occupant = this.state.pokemon.get(occupantId);
    if (!occupant || occupant.currentHp <= 0) {
      return false;
    }
    return occupant.playerId === caster.playerId;
  }

  /** Second Souffle: a fainted ally lies there, on ground that would not kill it again. */
  private canRaiseAllyAt(caster: PokemonInstance, position: Position): boolean {
    const ally = faintedAllyAt(this.state, caster, position);
    return ally !== undefined && !this.isLethalLanding(ally, position);
  }

  private isSelfTile(caster: PokemonInstance, position: Position): boolean {
    return isSamePosition(caster.position, position);
  }

  private getFourDirectionPositions(origin: Position): Position[] {
    return [
      { x: origin.x, y: origin.y - 1 },
      { x: origin.x, y: origin.y + 1 },
      { x: origin.x - 1, y: origin.y },
      { x: origin.x + 1, y: origin.y },
    ].filter((p) => this.grid.isInBounds(p));
  }

  private getDashPositions(origin: Position, maxDistance: number): Position[] {
    const positions: Position[] = [];
    for (const direction of [Direction.North, Direction.South, Direction.East, Direction.West]) {
      for (let step = 1; step <= maxDistance; step++) {
        const position = stepInDirection(origin, direction, step);
        if (!this.grid.isInBounds(position)) {
          break;
        }
        positions.push(position);
      }
    }
    return positions;
  }

  private executeUseMove(
    pokemon: PokemonInstance,
    moveId: string,
    targetPosition: Position,
    retreatPosition?: Position,
    /** A confused dash goes no further than the ally it is thrown at. */
    dashReach?: number,
  ): ActionResult {
    if (this.turnState.hasActed) {
      return { success: false, events: [], error: ActionError.AlreadyActed };
    }

    const move = this.moveRegistry.get(moveId);
    if (!move) {
      return { success: false, events: [], error: ActionError.UnknownMove };
    }

    if (!effectiveMoveIds(pokemon).includes(moveId)) {
      return { success: false, events: [], error: ActionError.MoveNotInMoveset };
    }

    // Gravité: airborne/jump moves are illegal from within a Gravity zone — defensive guard
    // mirroring getLegalActions. Emits GravityMoveBlocked for log feedback.
    if (preventsAirborneMoves(this.state, pokemon) && isAirborneMove(move)) {
      const gravityBlockedEvent: BattleEvent = {
        type: BattleEventType.GravityMoveBlocked,
        pokemonId: pokemon.id,
        moveId,
      };
      this.emit(gravityBlockedEvent);
      return { success: false, events: [gravityBlockedEvent], error: ActionError.InvalidAction };
    }

    const isTaunted = pokemon.volatileStatuses.some((v) => v.type === StatusType.Taunted);
    if (isTaunted && move.category === Category.Status) {
      const tauntBlockedEvent: BattleEvent = {
        type: BattleEventType.TauntBlocked,
        pokemonId: pokemon.id,
        moveId,
      };
      this.emit(tauntBlockedEvent);
      return {
        success: false,
        events: [tauntBlockedEvent],
        error: ActionError.InvalidAction,
      };
    }

    const disabledMoveId = pokemon.volatileStatuses.find(
      (v) => v.type === StatusType.Disabled,
    )?.moveId;
    if (disabledMoveId !== undefined && moveId === disabledMoveId) {
      const disableBlockedEvent: BattleEvent = {
        type: BattleEventType.DisableBlocked,
        pokemonId: pokemon.id,
        moveId,
      };
      this.emit(disableBlockedEvent);
      return { success: false, events: [disableBlockedEvent], error: ActionError.InvalidAction };
    }

    const encoredMoveId = pokemon.volatileStatuses.find(
      (v) => v.type === StatusType.Encored,
    )?.moveId;
    if (encoredMoveId !== undefined && moveId !== encoredMoveId) {
      const encoreBlockedEvent: BattleEvent = {
        type: BattleEventType.EncoreBlocked,
        pokemonId: pokemon.id,
        moveId,
      };
      this.emit(encoreBlockedEvent);
      return { success: false, events: [encoreBlockedEvent], error: ActionError.InvalidAction };
    }

    // Whatever else bars the move in getLegalActions bars it here, with no event of its own.
    if (this.moveBlockReader(pokemon)(move) !== null) {
      return { success: false, events: [], error: ActionError.InvalidAction };
    }

    this.turnState.lastMoveBaseCost = this.moveCtBaseCost(pokemon, move);

    if (this.ignoresOrder(pokemon)) {
      const ignored: BattleEvent = { type: BattleEventType.OrderIgnored, pokemonId: pokemon.id };
      this.emit(ignored);
      pokemon.pendingCalledMove = undefined;
      this.state.lastLandedMoveId = undefined;
      this.turnState.hasActed = true;
      this.turnState.lastMoveId = moveId;
      this.preMoveSnapshot = null;
      return { success: true, events: [ignored] };
    }

    const isFiringCharged =
      pokemon.chargingMove?.moveId === moveId && !this.isStillBiding(pokemon, moveId);
    // Herbe Pouvoir (power-herb): the charge turn is skipped once; the herb is spent below, once the
    // target is validated, so an illegal target does not waste it.
    let skipDueToPowerHerb = false;
    let skipDueToWeather = false;
    if (move.twoTurnCharge && !isFiringCharged) {
      skipDueToWeather = this.isSpedUpByWeather(pokemon, move);
      skipDueToPowerHerb = !skipDueToWeather && this.isSpedUpByHerb(pokemon, move);
      if (!skipDueToWeather && !skipDueToPowerHerb) {
        const stored = pokemon.chargingMove?.stored;
        pokemon.chargingMove = {
          moveId,
          targetPosition: pokemon.position,
          ...(move.chargeReaction === undefined ? {} : { reaction: move.chargeReaction }),
          ...(move.chargeReaction === ChargeReaction.Bide
            ? {
                stored: {
                  damage: 0,
                  ...stored,
                  turnsLeft: (stored?.turnsLeft ?? BIDE_WAIT_TURNS) - 1,
                },
              }
            : {}),
        };
        pokemon.lockedMoveId = moveId;
        this.state.lastLandedMoveId = undefined;
        // Reactive-charge family (plan 150): start the wait window with clean reaction flags so a
        // prior charge can't leak state into this one.
        pokemon.focusInterrupted = undefined;
        pokemon.shellTrapArmed = undefined;
        if (move.semiInvulnerableState !== undefined) {
          pokemon.semiInvulnerableState = move.semiInvulnerableState;
        }
        const chargingEvent: BattleEvent = {
          type: BattleEventType.MoveCharging,
          pokemonId: pokemon.id,
          moveId,
        };
        const chargeEventsAccumulator: BattleEvent[] = [];
        this.takeMoveForm(pokemon, move, chargeEventsAccumulator);
        this.report([chargingEvent], chargeEventsAccumulator);

        for (const event of this.applyChargeEffects(pokemon, move)) {
          this.emit(event);
          chargeEventsAccumulator.push(event);
        }
        this.settleStatChanges(0, chargeEventsAccumulator);

        this.turnState.hasActed = true;
        this.turnState.hasMoved = true;
        this.turnState.lastMoveId = moveId;
        this.preMoveSnapshot = null;
        recordLastUsedMove(pokemon, move);
        return { success: true, events: chargeEventsAccumulator };
      }
    }

    // Move-copy (plan 144): a call-move without a pending resolution (direct submit by AI / tests,
    // or a renderer that skipped the preview step) resolves the called move here, anchored on the
    // occupant of the chosen tile for the target-last source (Mimique). A failed resolution (nothing
    // to copy) fizzles but still consumes the turn.
    if (move.callMove !== undefined && pokemon.pendingCalledMove?.sourceMoveId !== moveId) {
      const occupantId = this.grid.getOccupant(targetPosition);
      const prepared = this.prepareCalledMove(pokemon.id, moveId, occupantId ?? undefined);
      if ("failed" in prepared) {
        const failEvent: BattleEvent = {
          type: BattleEventType.MoveCopyFailed,
          pokemonId: pokemon.id,
          moveId,
        };
        this.emit(failEvent);
        this.state.lastLandedMoveId = undefined;
        this.turnState.hasActed = true;
        this.turnState.lastMoveId = moveId;
        this.preMoveSnapshot = null;
        recordLastUsedMove(pokemon, move);
        return { success: true, events: [failEvent] };
      }
    }

    // B4 morphs (Nature Power full swap, Expanding Force targeting override, Grassy Glide range)
    // resolved from the caster's current tile. PP is still spent on the original move id.
    const aimedId = this.grid.getOccupant(targetPosition);
    const aimed = aimedId === null ? undefined : this.state.pokemon.get(aimedId);
    const resolvedMove = this.resolveMoveAgainst(pokemon, move, aimed);
    const effectiveMove = this.withStrikesAt(
      pokemon,
      dashReach !== undefined && resolvedMove.targeting.kind === TargetingKind.Dash
        ? { ...resolvedMove, targeting: { ...resolvedMove.targeting, maxDistance: dashReach } }
        : resolvedMove,
      targetPosition,
    );
    // A called dash is only known here: held in place, the mon can't play it.
    if (this.restrictActions && effectiveMove.targeting.kind === TargetingKind.Dash) {
      return { success: false, events: [], error: ActionError.InvalidAction };
    }
    // A zone (Gravité, Zone Magique) or a changed talent may ground mons on the spot: remember who was
    // airborne before the move lands.
    const airborneBefore = this.airborneMonIds();
    const inMidAirBefore = new Set(
      [...this.state.pokemon.values()]
        .filter((mon) => mon.semiInvulnerableState === SemiInvulnerableState.Flying)
        .map((mon) => mon.id),
    );

    const startingItemId = pokemon.heldItemId;

    const affectedTiles = this.affectedTilesOf(pokemon, effectiveMove, targetPosition);
    if (affectedTiles.length === 0) {
      return { success: false, events: [], error: ActionError.InvalidTarget };
    }

    if (effectiveMove.targetsAlly === true && !this.isAdjacentAllyTile(pokemon, targetPosition)) {
      return { success: false, events: [], error: ActionError.InvalidTarget };
    }

    if (
      effectiveMove.targetsFaintedAlly === true &&
      !this.canRaiseAllyAt(pokemon, targetPosition)
    ) {
      return { success: false, events: [], error: ActionError.InvalidTarget };
    }

    if (
      effectiveMove.targetsAllyOrSelf === true &&
      !this.isAdjacentAllyTile(pokemon, targetPosition) &&
      !this.isSelfTile(pokemon, targetPosition)
    ) {
      return { success: false, events: [], error: ActionError.InvalidTarget };
    }

    const brokenCharge = isFiringCharged ? this.brokenCharge(pokemon, move) : null;
    if (isFiringCharged) {
      pokemon.chargingMove = undefined;
      pokemon.lockedMoveId = undefined;
      pokemon.semiInvulnerableState = undefined;
    }

    const events: BattleEvent[] = [];
    if (isFrozen(pokemon)) {
      pokemon.statusEffects = pokemon.statusEffects.filter(
        (status) => status.type !== StatusType.Frozen,
      );
      const thawed: BattleEvent = {
        type: BattleEventType.StatusRemoved,
        targetId: pokemon.id,
        status: StatusType.Frozen,
      };
      this.emit(thawed);
      events.push(thawed);
    }
    if (skipDueToPowerHerb) {
      consumeHeldItem(pokemon);
      const herbActivated: BattleEvent = {
        type: BattleEventType.HeldItemActivated,
        pokemonId: pokemon.id,
        itemId: HeldItemId.PowerHerb,
        targetIds: [pokemon.id],
      };
      const herbConsumed: BattleEvent = {
        type: BattleEventType.HeldItemConsumed,
        pokemonId: pokemon.id,
        itemId: HeldItemId.PowerHerb,
      };
      for (const event of [herbActivated, herbConsumed]) {
        this.emit(event);
        events.push(event);
      }
    }
    if (skipDueToPowerHerb || skipDueToWeather) {
      // The skipped charge turn still grants its effects (Coud'Krâne's Defense boost).
      for (const event of this.applyChargeEffects(pokemon, move)) {
        this.emit(event);
        events.push(event);
      }
    }

    const isSelfTarget =
      pokemon.position.x === targetPosition.x && pokemon.position.y === targetPosition.y;
    if (!isSelfTarget) {
      pokemon.orientation = directionFromTo(pokemon.position, targetPosition);
    }

    this.takeMoveForm(pokemon, effectiveMove, events);
    const didMorph = effectiveMove.id !== move.id;
    const moveStarted: BattleEvent = {
      type: BattleEventType.MoveStarted,
      attackerId: pokemon.id,
      moveId,
      direction: pokemon.orientation,
      targetPosition: { ...targetPosition },
      affectedTiles: affectedTiles.map((tile) => ({ ...tile })),
      ...(didMorph ? { resolvedMoveId: effectiveMove.id } : {}),
      ...(effectiveMove.type === this.moveRegistry.get(effectiveMove.id)?.type
        ? {}
        : { resolvedType: effectiveMove.type }),
    };
    this.emit(moveStarted);
    events.push(moveStarted);

    // Protéen (protean): the holder takes the type of the move it is about to use, once per battle
    // (rule since Gen 9, once per switch-in, and nobody switches out on the grid).
    const protean = this.abilityRegistry?.getForPokemon(pokemon);
    if (protean !== undefined && this.isAboutToAdoptMoveType(pokemon)) {
      const currentTypes = this.effectiveTypesOf(pokemon);
      if (currentTypes.length !== 1 || currentTypes[0] !== effectiveMove.type) {
        pokemon.abilityFirstTriggered = true;
        const proteanEvents: BattleEvent[] = [
          {
            type: BattleEventType.AbilityActivated,
            pokemonId: pokemon.id,
            abilityId: protean.id,
            targetIds: [pokemon.id],
          },
          ...applyTypeOverride(pokemon, [effectiveMove.type], TypeChangeReason.Ability),
        ];
        for (const event of proteanEvents) {
          this.emit(event);
          events.push(event);
        }
      }
    }

    const hasLockedOn = pokemon.volatileStatuses.some(({ type }) => type === StatusType.LockedOn);
    const targets: PokemonInstance[] = [];
    // Miroir Magik (magic-bounce): a zone reaching several holders comes back once, from the first.
    let bouncer: PokemonInstance | undefined;
    // A called move (Métronome, Photocopie…) skips the selection gates: when its conditions aren't
    // met it fizzles below, so it reaches nobody: no accuracy roll, no bounce, no theft.
    const conditionsMet = this.meetsUsageConditions(pokemon, effectiveMove);
    const dashesAtNobody = this.dashesAtNobody(pokemon, effectiveMove, targetPosition);

    for (const tile of conditionsMet ? affectedTiles : []) {
      const occupantId = this.grid.getOccupant(tile);
      if (occupantId === null || occupantId === pokemon.id) {
        continue;
      }
      const target = this.state.pokemon.get(occupantId);
      if (!target || target.currentHp <= 0) {
        continue;
      }

      if (this.isOutOfReach(pokemon, target, effectiveMove)) {
        continue;
      }

      const screened = this.screenTargetByAbility(
        pokemon,
        target,
        effectiveMove,
        this.impactOf(pokemon, effectiveMove, targetPosition),
      );
      if (screened !== null) {
        for (const event of screened.events) {
          this.emit(event);
          events.push(event);
        }
        if (screened.bounces) {
          bouncer ??= target;
        }
        continue;
      }

      // OHKO family (K.O. en un coup): special immunities are resolved BEFORE the accuracy roll so an
      // immune target reports "no effect" / Fermeté (not a random "missed"). On hit, damage = max HP
      // is injected in handle-damage; everything else (Protection/Ténacité/Baie Ceinture/Clone) flows
      // through the normal damage path.
      if (effectiveMove.isOhko) {
        const immunity = this.ohkoImmunityAgainst(
          pokemon,
          effectiveMove,
          target,
          this.effectiveTypesOf(target),
        );
        if (immunity === "sturdy") {
          const sturdyEvent: BattleEvent = {
            type: BattleEventType.AbilityActivated,
            pokemonId: target.id,
            abilityId: "sturdy",
            targetIds: [target.id],
          };
          this.emit(sturdyEvent);
          events.push(sturdyEvent);
          continue;
        }
        if (immunity) {
          const noEffect: BattleEvent = {
            type: BattleEventType.DamageDealt,
            targetId: target.id,
            amount: 0,
            effectiveness: 0,
          };
          this.emit(noEffect);
          events.push(noEffect);
          continue;
        }
        const hits =
          neverMisses(this.abilityRegistry ?? undefined, pokemon, target) ||
          hasLockedOn ||
          isExposed(target) ||
          this.random() * 100 < ohkoAccuracy(effectiveMove, this.effectiveTypesOf(pokemon));
        if (hits) {
          targets.push(target);
        } else {
          const missEvent: BattleEvent = {
            type: BattleEventType.MoveMissed,
            attackerId: pokemon.id,
            targetId: target.id,
          };
          this.emit(missEvent);
          events.push(missEvent);
        }
        continue;
      }

      if (this.landsOn(pokemon, target, effectiveMove)) {
        targets.push(target);
      } else {
        const missEvent: BattleEvent = {
          type: BattleEventType.MoveMissed,
          attackerId: pokemon.id,
          targetId: target.id,
        };
        this.emit(missEvent);
        events.push(missEvent);
      }
    }

    if (targets.length > 0) {
      spendLockedOn(pokemon);
    }

    // Assurance Échec (blunder-policy): a miss on accuracy wakes the holder's item; a one-hit KO
    // move's miss does not (Showdown).
    if (
      effectiveMove.isOhko !== true &&
      events.some(
        (event) => event.type === BattleEventType.MoveMissed && event.attackerId === pokemon.id,
      )
    ) {
      events.push(...this.missedMoveItemReaction(pokemon));
    }

    // Moiteur (damp): relational, not field-wide. An explosion move (Destruction) fizzles entirely
    // when a living Moiteur holder is among its targets. The move still counts as used (CT paid) but
    // ALL its effects are skipped — including the self-KO Recoil (a self-effect that would otherwise
    // still cost the caster ~1 HP even with the damage zeroed out).
    // Reactive-charge T2 gate (plan 150): a Mitra-Poing whose focus was broken during the charge, or
    // a Carapiège that was never armed by a physical hit, fizzles on its strike turn (0 damage, CT
    // paid). Bec-Canon has no gate (it always fires; its burn was applied reactively at charge time).
    if (isFiringCharged && move.chargeReaction !== undefined) {
      if (brokenCharge !== null) {
        const failEvent: BattleEvent = {
          type: BattleEventType.MoveFailed,
          attackerId: pokemon.id,
          moveId,
          reason: brokenCharge,
        };
        this.emit(failEvent);
        events.push(failEvent);
        targets.length = 0;
      }
      pokemon.focusInterrupted = undefined;
      pokemon.shellTrapArmed = undefined;
    }

    // Coup Bas (sucker-punch, plan 150): fizzles unless the target's LAST action was offensive
    // (`lastOffensiveActionAtAction === lastActedAtAction`). Reinterprets canon "fails if the target
    // isn't attacking" on the sequential CT timeline, with freshness (avoids the sticky
    // "attacked once, forever aggressive" of lastUsedMoveId).
    if (effectiveMove.failsUnlessTargetAggressive === true && targets.length > 0) {
      const suckerTarget = targets[0];
      if (suckerTarget === undefined || !hasJustAttacked(suckerTarget)) {
        const failEvent: BattleEvent = {
          type: BattleEventType.MoveFailed,
          attackerId: pokemon.id,
          moveId,
        };
        this.emit(failEvent);
        events.push(failEvent);
        targets.length = 0;
      }
    }

    // Relâche / Avale (spit-up / swallow, plan 162): fizzle (CT paid) with no stockpile layer.
    const lacksStockpile = this.lacksStockpileFor(pokemon, effectiveMove);
    if (lacksStockpile) {
      const failEvent: BattleEvent = {
        type: BattleEventType.MoveFailed,
        attackerId: pokemon.id,
        moveId,
      };
      this.emit(failEvent);
      events.push(failEvent);
      targets.length = 0;
    }

    /*
     * Auto-K.O. en attente (plan 191) : ce move fera tomber son propre lanceur plus bas dans cette
     * même résolution. Les court-circuits « quelqu'un a gagné, j'arrête » situés ENTRE le K.O. de la
     * cible et ce bloc doivent donc le laisser passer, sinon le lanceur survit à sa propre Explosion
     * quand elle tue le dernier ennemi — et le match nul reste inatteignable (cause racine mesurée,
     * garde-fou de `applyMoveEffects` juste après `handleKo`).
     *
     * `selfKoOnConnect` est inclus sans attendre de savoir si le move a touché : le drapeau ne fait
     * qu'autoriser la poursuite de la résolution, et le bloc d'auto-K.O. revérifie ses conditions.
     */
    this.selfKoPending =
      effectiveMove.isExplosion === true ||
      effectiveMove.selfKo === true ||
      effectiveMove.selfKoOnConnect === true;

    let isStifled = false;
    if (effectiveMove.isExplosion === true || effectiveMove.stoppedByDamp === true) {
      const dampHolder = findDampInTargets(pokemon, targets, effectiveMove);
      if (dampHolder) {
        isStifled = true;
        const failEvent: BattleEvent = {
          type: BattleEventType.MoveFailed,
          attackerId: pokemon.id,
          moveId,
        };
        this.emit(failEvent);
        events.push(failEvent);
        const dampEvent: BattleEvent = {
          type: BattleEventType.AbilityActivated,
          pokemonId: dampHolder.id,
          abilityId: "damp",
          targetIds: [pokemon.id],
        };
        this.emit(dampEvent);
        events.push(dampEvent);
        targets.length = 0;
      }
    }

    const auraGuarded = conditionsMet ? this.perishAuraScreenOf(pokemon, effectiveMove) : null;
    if (auraGuarded !== null) {
      isStifled = true;
      for (const event of [...moveFailed(pokemon.id, effectiveMove), ...auraGuarded]) {
        this.emit(event);
        events.push(event);
      }
    }

    // Esprit Frappeur and Métalliroue: what they need is judged on each target.
    const lacking = targets.filter((target) =>
      lacksTargetRequirement(this.state, effectiveMove, target),
    );
    if (lacking.length > 0) {
      const met = targets.filter((target) => !lacking.includes(target));
      targets.length = 0;
      targets.push(...met);
      if (met.length === 0) {
        this.report(moveFailed(pokemon.id, effectiveMove), events);
      }
    }
    if (effectiveMove.requiresTargetItem === true) {
      for (const { id, heldItemId } of targets) {
        if (heldItemId !== undefined) {
          const shown: BattleEvent = {
            type: BattleEventType.HeldItemActivated,
            pokemonId: id,
            itemId: heldItemId,
            targetIds: [id],
            turnsOnHolder: true,
          };
          this.report([shown], events);
        }
      }
    }

    // Dream Eater (B2): the move fails unless the target is asleep. Drop awake targets; if that
    // leaves nothing to hit, the move fizzles (no damage / no drain) but still counts as used.
    if (effectiveMove.requiresTargetAsleep === true && targets.length > 0) {
      const asleepTargets = targets.filter((target) =>
        target.statusEffects.some((status) => status.type === StatusType.Asleep),
      );
      if (asleepTargets.length === 0) {
        const failEvent: BattleEvent = {
          type: BattleEventType.MoveFailed,
          attackerId: pokemon.id,
          moveId,
        };
        this.emit(failEvent);
        events.push(failEvent);
      }
      targets.length = 0;
      targets.push(...asleepTargets);
    }

    // Flamme Ultime (burn-up) needs the user's type. Fizzles here, before damage, like a called move
    // whose conditions aren't met.
    if (!conditionsMet || !this.hasRequiredType(pokemon, effectiveMove)) {
      for (const failEvent of moveFailed(pokemon.id, effectiveMove)) {
        this.emit(failEvent);
        events.push(failEvent);
      }
      targets.length = 0;
    }

    const snatcher =
      conditionsMet && !lacksStockpile ? this.findSnatcher(pokemon, effectiveMove) : undefined;

    const attackerTypes = this.effectiveTypesOf(pokemon);
    const targetTypesMap = new Map<string, PokemonType[]>();
    for (const target of targets) {
      targetTypesMap.set(target.id, this.effectiveTypesOf(target));
    }

    const impact = this.impactOf(pokemon, effectiveMove, targetPosition);
    const placement = this.placementModifiers(pokemon, targets, effectiveMove, impact);

    if (effectiveMove.targeting.kind === TargetingKind.Dash) {
      this.dashMoveCaster(pokemon, targetPosition, effectiveMove.targeting.maxDistance, events);
    }

    // Don Naturel (natural-gift) spends the berry before it strikes: even stopped or dodged.
    if (conditionsMet && effectiveMove.typeFromHeldItem === HeldItemTypeSource.Berry) {
      const berryId = pokemon.heldItemId;
      consumeHeldItem(pokemon);
      if (berryId !== undefined) {
        const berrySpent: BattleEvent = {
          type: BattleEventType.HeldItemConsumed,
          pokemonId: pokemon.id,
          itemId: berryId,
          isUneaten: true,
        };
        this.emit(berrySpent);
        events.push(berrySpent);
      }
    }

    const effectEvents =
      // A dash can knock out its own user (wall, fall, hazard) before it reaches anyone.
      isStifled || !conditionsMet || snatcher !== undefined || pokemon.currentHp <= 0
        ? []
        : processEffects({
            attacker: pokemon,
            targets,
            move: effectiveMove,
            state: this.state,
            typeChart: this.typeChart,
            attackerTypes,
            targetTypesMap,
            typesOf: (other) => this.effectiveTypesOf(other),
            moveTypeOf: (id) => this.moveRegistry.get(id)?.type,
            targetPosition: impact,
            hasLockedOn,
            random: this.random,
            ...placement,
            statusRules: this.statusRules,
            abilityRegistry: this.abilityRegistry ?? undefined,
            itemRegistry: this.itemRegistry ?? undefined,
          });

    // Écho (echoed-voice): the damage above was worked out at this very step.
    if (effectiveMove.dynamicPower?.kind === DynamicPowerKind.EchoCrescendo) {
      this.state.echoStreak = {
        ...this.state.echoStreak,
        [pokemon.playerId]: nextEchoStreak(this.state, pokemon.playerId, effectiveMove.id),
      };
    }

    for (const event of effectEvents) {
      this.emit(event);
      events.push(event);
    }

    for (const event of effectEvents) {
      // Vœu Soin (healing-wish): a KO'd ally brought back to the field must re-enter the CT scheduler
      // (a merely-healed living occupant is already scheduled — no-op there).
      if (event.type === BattleEventType.PokemonRevived && event.revived) {
        this.chargeTimeTurnSystem.onPokemonRevived(event.pokemonId);
        // Somebody may have crossed its tile meanwhile and left it empty.
        const raised = this.state.pokemon.get(event.pokemonId);
        if (raised) {
          this.grid.setOccupant(raised.position, raised.id);
          this.report(this.takeEntryForm(raised), events);
        }
        continue;
      }
      if (event.type === BattleEventType.PokemonKo) {
        this.handleKo(event.pokemonId, events);
        // Keep going: another victim of the same hit may drag its killer down (Lien du Destin).
        if (this.battleOver && !this.selfKoPending) {
          continue;
        }
        const target = this.state.pokemon.get(event.pokemonId);
        this.report(this.boostForKo(pokemon, effectiveMove, target), events);
        const attackerAbility = this.abilityRegistry?.getForPokemon(pokemon);
        if (
          pokemon.currentHp > 0 &&
          attackerAbility?.onAfterKO &&
          target &&
          target.isTrainer !== true
        ) {
          const koEvents = attackerAbility.onAfterKO({
            self: pokemon,
            target,
            move: effectiveMove,
            state: this.state,
          });
          for (const e of koEvents) {
            this.emit(e);
            events.push(e);
          }
        }
      }
    }
    this.applyLandingHazards(effectEvents, events);
    if (this.battleOver && !this.selfKoPending) {
      return { success: true, events };
    }

    if (
      bouncer !== undefined &&
      !this.battleOver &&
      pokemon.currentHp > 0 &&
      bouncer.currentHp > 0
    ) {
      this.useBorrowedMove(bouncer, [pokemon], effectiveMove, pokemon.position, events);
    }

    if (snatcher !== undefined) {
      this.snatchMove(snatcher, pokemon, effectiveMove, targetPosition, events);
    }

    // Gravité / Zone Magique: the instant the zone is posted, mons it grounds are grounded NOW — apply
    // their tile's entry-hazards + terrain immediately (a flyer over lava melts at once instead of
    // escaping on its next turn). Only mons that were airborne (and are now grounded) are re-evaluated.
    if (effectiveMove.effects.some((effect) => effect.kind === EffectKind.PostFieldGlobal)) {
      this.applyZoneGroundingOnCast(airborneBefore, events);
      if (this.battleOver && !this.selfKoPending) {
        return { success: true, events };
      }
    }

    // Anti-Air (smack-down): the target it just grounded takes its tile's hazards + terrain NOW
    // (mirror of the Gravité on-cast tick), so it can't escape the tick by acting on its own turn.
    // One that already stood on the ground has nothing to suffer.
    const smackedTargetIds: string[] = [];
    for (const event of events) {
      if (
        event.type === BattleEventType.SmackedDown &&
        (airborneBefore.has(event.targetId) || inMidAirBefore.has(event.targetId))
      ) {
        smackedTargetIds.push(event.targetId);
      }
    }
    for (const targetId of smackedTargetIds) {
      const smacked = this.state.pokemon.get(targetId);
      if (smacked && smacked.currentHp > 0) {
        this.applyGroundingTerrainTick(smacked, events);
        if (this.battleOver && !this.selfKoPending) {
          return { success: true, events };
        }
      }
    }

    // Ability manip (plan 153): suppressing/replacing/swapping away Lévitation grounds a floating mon
    // NOW (mirror of Anti-Air above) — a de-levitated mon standing over lava/deep water drowns/burns
    // this instant instead of escaping until its next terrain tick. A mon already on the ground is left
    // alone, whatever its talent becomes.
    const abilityChangedIds = new Set<string>();
    for (const event of events) {
      if (event.type === BattleEventType.AbilityChanged && airborneBefore.has(event.pokemonId)) {
        abilityChangedIds.add(event.pokemonId);
      }
    }
    for (const changedId of abilityChangedIds) {
      const changed = this.state.pokemon.get(changedId);
      if (changed && changed.currentHp > 0 && !this.airborneAt(changed)) {
        this.applyGroundingTerrainTick(changed, events);
        if (this.battleOver && !this.selfKoPending) {
          return { success: true, events };
        }
      }
    }

    // Interversion (ally-switch, plan 155): both swapped mons take their new tile's terrain NOW
    // (mirror of Anti-Air / ability-manip grounding tick), so a grounded mon swapped onto lava/deep
    // water burns/drowns this instant; a levitating mon (Vol Magnétik) floats over it.
    const swappedIds: string[] = [];
    for (const event of events) {
      if (event.type === BattleEventType.AlliesSwapped) {
        swappedIds.push(event.casterId, event.allyId);
      }
    }
    for (const swappedId of swappedIds) {
      const swapped = this.state.pokemon.get(swappedId);
      if (swapped && swapped.currentHp > 0 && !this.airborneAt(swapped)) {
        this.applyGroundingTerrainTick(swapped, events);
        if (this.battleOver && !this.selfKoPending) {
          return { success: true, events };
        }
      }
    }

    // Whether the move landed a real (non-recoil, non-self, super-effective-or-neutral) hit. Shared by
    // Tout ou Rien's conditional self-KO and the crash-on-miss recoil below (single source of truth).
    const moveConnected = hasStruckSomeone(pokemon.id, effectEvents);

    // Sacrifice / Self-KO family (plan 147): `sacrificesItsUser` says when.
    // Emit the self-damage (recoil) first so the renderer animates the HP bar down before the KO.
    if (
      sacrificesItsUser(effectiveMove, pokemon.id, effectEvents, isStifled) &&
      pokemon.currentHp > 0
    ) {
      const selfDamage = pokemon.currentHp;
      pokemon.currentHp = 0;
      const selfDamageEvent: BattleEvent = {
        type: BattleEventType.DamageDealt,
        targetId: pokemon.id,
        amount: selfDamage,
        effectiveness: 1,
        recoil: true,
      };
      this.emit(selfDamageEvent);
      events.push(selfDamageEvent);
      const selfKoEvent: BattleEvent = {
        type: BattleEventType.PokemonKo,
        pokemonId: pokemon.id,
        countdownStart: 0,
      };
      this.emit(selfKoEvent);
      events.push(selfKoEvent);
      this.handleKo(pokemon.id, events);
      if (this.battleOver) {
        return { success: true, events };
      }
    }

    if (
      effectiveMove.crashOnMiss &&
      !dashesAtNobody &&
      pokemon.currentHp > 0 &&
      this.suffersIndirectDamage(pokemon)
    ) {
      if (!moveConnected) {
        const crashDamage = Math.max(
          1,
          Math.floor(pokemon.maxHp * effectiveMove.crashOnMiss.fraction),
        );
        pokemon.currentHp = Math.max(0, pokemon.currentHp - crashDamage);
        const crashEvent: BattleEvent = {
          type: BattleEventType.DamageDealt,
          targetId: pokemon.id,
          amount: crashDamage,
          effectiveness: 1,
          recoil: true,
        };
        this.emit(crashEvent);
        events.push(crashEvent);
        if (pokemon.currentHp <= 0) {
          const koEvent: BattleEvent = {
            type: BattleEventType.PokemonKo,
            pokemonId: pokemon.id,
            countdownStart: 0,
          };
          this.emit(koEvent);
          events.push(koEvent);
          this.handleKo(pokemon.id, events);
          if (this.battleOver) {
            return { success: true, events };
          }
        }
      }
    }

    if (effectiveMove.turnsUserForm === true && moveConnected && pokemon.currentHp > 0) {
      this.report(turnBattleForm(pokemon, effectiveMove.id), events);
    }

    this.playDancers(pokemon, effectiveMove, targets, effectEvents, events);
    if (this.battleOver) {
      return { success: true, events };
    }

    if (!rewritesStatStages(effectiveMove)) {
      this.applyStatChangeItems([...events], events);
    }

    const repositionStart = events.length;
    if (effectiveMove.targeting.kind === TargetingKind.Teleport) {
      this.teleportMoveCaster(pokemon, targetPosition, events);
    }

    // Sent home by an item, the user of Demi-Tour has already left.
    const isSentHome = events.some(
      (event) => event.type === BattleEventType.Teleported && event.pokemonId === pokemon.id,
    );
    if (
      effectiveMove.targeting.kind === TargetingKind.HitAndRun &&
      pokemon.currentHp > 0 &&
      !isSentHome
    ) {
      this.hitAndRunMoveCaster(
        pokemon,
        effectiveMove.targeting.retreatRange,
        retreatPosition,
        this.staysAfterHitAndRun(effectiveMove, targets, effectEvents, moveConnected),
        targets.every((target) => target.playerId === pokemon.playerId)
          ? Arrival.OffTeammate
          : Arrival.Fresh,
        events,
      );
    }
    this.settleStatChanges(repositionStart, events);
    this.settleStep(events);

    // Once everyone is where the move leaves them.
    this.emitPositionLinkedChecks(events);
    // A trapper that fell, moved or lost its ability frees its neighbours now, not at the next step.
    for (const trapEvent of this.recomputeArenaTraps()) {
      this.emit(trapEvent);
      events.push(trapEvent);
    }

    // A Choice item received on the way (Symbiose, Larcin…) only locks the next move.
    if (pokemon.heldItemId === startingItemId) {
      this.applyChoiceLock(pokemon, moveId);
    }

    // Charge (B3): a Charge'd Electric move consumes the volatile after dealing its boosted hit.
    if (effectiveMove.type === PokemonType.Electric && moveId !== "charge") {
      this.removeChargedVolatile(pokemon);
    }

    this.turnState.hasActed = true;
    this.turnState.lastMoveId = moveId;
    recordLastUsedMove(pokemon, move);
    // Lock-in multi-turn (plan 149): advance the rampage counter — locks on the first cast, ticks
    // down each turn, self-confuses (Mania / Danse Fleurs / Colère / Grand Courroux) or wakes/blocks
    // sleep (Brouhaha) as it resolves. Runs whatever the cast's outcome (a miss still burns a turn).
    // Called by another move, a rampage lasts one turn: its user may not know the move to repeat.
    if (isLockInMove(move) && pokemon.currentHp > 0) {
      this.turnState.hasWornLockIn = true;
      for (const event of resolveLockIn(
        pokemon,
        move,
        this.random,
        this.state,
        this.effectiveTypesOf(pokemon),
      )) {
        events.push(event);
        this.emit(event);
      }
    }
    // Move-copy (plan 144): `lastUsedMoveId` stays on the source move (recordLastUsedMove above), but
    // the GLOBAL last move (Photocopie) records the move actually executed — never a metamove.
    if (effectiveMove.callMove === undefined) {
      this.state.lastMoveUsedGlobally = effectiveMove.id;
    }
    // Consume / release the call-move resolution: the action is done (the matching pending was just
    // fired, or any abandoned pending from this turn is dropped).
    pokemon.pendingCalledMove = undefined;
    if (pokemon.usedMoveIds === undefined) {
      pokemon.usedMoveIds = [];
    }
    if (!pokemon.usedMoveIds.includes(moveId)) {
      pokemon.usedMoveIds.push(moveId);
    }
    // Track move failure for Stomping Tantrum: a damaging move that connected with no target
    // (missed / immune / fully blocked) counts as failed. Status/self moves never "fail" here.
    if (isOffensiveMove(effectiveMove)) {
      const connectedWithTarget = effectEvents.some(
        (event) =>
          (event.type === BattleEventType.DamageDealt &&
            event.targetId !== pokemon.id &&
            event.recoil !== true &&
            (event.effectiveness ?? 0) > 0) ||
          // Cadeau (present) that healed its target did connect.
          (event.type === BattleEventType.HpRestored && event.pokemonId !== pokemon.id),
      );
      pokemon.lastMoveFailed = !connectedWithTarget;
    } else {
      pokemon.lastMoveFailed = false;
    }
    this.state.lastLandedMoveId = pokemon.lastMoveFailed ? undefined : effectiveMove.id;
    this.turnState.lastTargetIds = targets.map((t) => t.id);
    this.preMoveSnapshot = null;

    // Absentéisme (truant): every move is followed by a loafing turn, the recharge lock.
    const holderAbility = this.abilityRegistry?.getForPokemon(pokemon);
    const loafs = holderAbility?.loafsAfterMove === true;
    if (holderAbility && loafs && pokemon.currentHp > 0 && !effectiveMove.recharge) {
      const truantEvent: BattleEvent = {
        type: BattleEventType.AbilityActivated,
        pokemonId: pokemon.id,
        abilityId: holderAbility.id,
        targetIds: [pokemon.id],
      };
      this.emit(truantEvent);
      events.push(truantEvent);
    }
    if ((effectiveMove.recharge || loafs) && pokemon.currentHp > 0) {
      pokemon.recharging = true;
      const rechargeEvent: BattleEvent = {
        type: BattleEventType.RechargeStarted,
        pokemonId: pokemon.id,
      };
      this.emit(rechargeEvent);
      events.push(rechargeEvent);
    }

    return { success: true, events };
  }

  /** A stagger of one or two tiles at random, cut short by whatever would stop a normal move. */
  private executeConfusedMove(pokemon: PokemonInstance): ActionResult {
    if (this.turnState.hasMoved) {
      return { success: false, events: [], error: ActionError.AlreadyMoved };
    }

    const directions = [Direction.North, Direction.South, Direction.East, Direction.West];
    const direction = directions[Math.floor(this.random() * directions.length)] ?? Direction.North;
    const steps = Math.floor(this.random() * 2) + 1;
    const isGhost = this.effectiveTypesOf(pokemon).includes(PokemonType.Ghost);
    const profileAt = this.movementProfiles(pokemon);

    const path: Position[] = [];
    let reached = 0;
    let from = pokemon.position;
    for (let step = 1; step <= steps; step++) {
      const next = stepInDirection(from, direction, 1);
      const tile = this.grid.getTile(next);
      const there = profileAt(next);
      if (
        !tile ||
        this.grid.getOccupant(next) !== null ||
        !this.canStep(profileAt(from), there, from, tile, isGhost)
      ) {
        break;
      }
      path.push(next);
      if (canStopOn(tile.terrain, there.isFlying, there.immuneTerrains)) {
        reached = path.length;
      }
      from = next;
    }

    if (reached === 0) {
      this.turnState.hasMoved = true;
      return { success: true, events: [] };
    }
    return this.walk(pokemon, path.slice(0, reached));
  }

  /** Une attaque déjà lancée sur plusieurs tours se poursuit sans nouvel ordre, comme dans les jeux. */
  private ignoresOrder(pokemon: PokemonInstance): boolean {
    const cap = this.state.adventure?.obedienceCaps?.[pokemon.id];
    return (
      cap !== undefined &&
      pokemon.chargingMove === undefined &&
      pokemon.lockInMoveId === undefined &&
      ignoresOrder(pokemon.level, cap, this.random)
    );
  }

  private executeConfusedUseMove(
    pokemon: PokemonInstance,
    moveId: string,
    targetPosition: Position,
  ): ActionResult {
    const move = this.moveRegistry.get(moveId);
    if (!move) {
      return this.executeUseMove(pokemon, moveId, targetPosition);
    }

    const targeting = move.targeting;
    const isSelfTargeting =
      targeting.kind === TargetingKind.Self ||
      targeting.kind === TargetingKind.Zone ||
      targeting.kind === TargetingKind.Cross;
    const isSelfOnly = targeting.kind === TargetingKind.Self;
    const isSelfBuff =
      isSelfOnly &&
      move.effects.every(
        (e) => e.kind === EffectKind.StatChange && "target" in e && e.target === EffectTarget.Self,
      );

    if (isSelfBuff || isSelfOnly) {
      return this.executeUseMove(pokemon, moveId, targetPosition);
    }

    // Resolve a call-move (Mimique) before anything is judged on it: its local player already did, and
    // every peer must judge the same move.
    if (move.callMove !== undefined && pokemon.pendingCalledMove?.sourceMoveId !== moveId) {
      this.prepareCalledMove(
        pokemon.id,
        moveId,
        this.grid.getOccupant(targetPosition) ?? undefined,
      );
    }

    // Off the map or behind a wall, the move would have no tile to hit and be refused.
    const effectiveMove = this.resolveEffectiveMove(pokemon, move);
    const tilesHitFrom = (aim: Position, targeting: TargetingPattern): Position[] =>
      this.affectedTilesOf(pokemon, { ...effectiveMove, targeting }, aim);
    const canReachAlly = ({ position }: PokemonInstance): boolean => {
      const pattern = effectiveMove.targeting;
      const tiles = tilesHitFrom(
        position,
        // A dash runs through allies: stop it at this one to see whether it gets that far.
        pattern.kind === TargetingKind.Dash
          ? { ...pattern, maxDistance: manhattanDistance(pokemon.position, position) }
          : pattern,
      );
      return tiles.some((tile) => tile.x === position.x && tile.y === position.y);
    };

    const isDirectional =
      targeting.kind === TargetingKind.Cone ||
      targeting.kind === TargetingKind.Line ||
      targeting.kind === TargetingKind.Slash;

    if (isDirectional || isSelfTargeting) {
      const directions = [Direction.North, Direction.South, Direction.East, Direction.West].filter(
        (direction) =>
          tilesHitFrom(stepInDirection(pokemon.position, direction, 1), effectiveMove.targeting)
            .length > 0,
      );
      const randomDirection =
        directions[Math.floor(this.random() * directions.length)] ?? Direction.North;
      const redirectedTarget = stepInDirection(pokemon.position, randomDirection, 1);

      const events: BattleEvent[] = [];
      const redirectEvent: BattleEvent = {
        type: BattleEventType.ConfusionRedirected,
        pokemonId: pokemon.id,
        originalDirection: directionFromTo(pokemon.position, targetPosition),
        newDirection: randomDirection,
      };
      this.emit(redirectEvent);
      events.push(redirectEvent);

      const result = this.executeUseMove(pokemon, moveId, redirectedTarget);
      if (result.error === ActionError.InvalidTarget) {
        return this.failConfusedMove(pokemon, events);
      }
      return {
        success: result.success,
        events: [...events, ...result.events],
        error: result.error,
      };
    }

    const allies: PokemonInstance[] = [];
    for (const [, p] of this.state.pokemon) {
      if (p.playerId === pokemon.playerId && p.id !== pokemon.id && p.currentHp > 0) {
        if (targeting.kind === TargetingKind.Single) {
          const distance = manhattanDistance(pokemon.position, p.position);
          if (distance >= targeting.range.min && distance <= targeting.range.max) {
            allies.push(p);
          }
        } else if (targeting.kind === TargetingKind.Dash) {
          const distance = manhattanDistance(pokemon.position, p.position);
          if (distance <= targeting.maxDistance) {
            const dx = p.position.x - pokemon.position.x;
            const dy = p.position.y - pokemon.position.y;
            if (dx === 0 || dy === 0) {
              allies.push(p);
            }
          }
        } else if (targeting.kind === TargetingKind.Blast) {
          const distance = manhattanDistance(pokemon.position, p.position);
          if (distance >= targeting.range.min && distance <= targeting.range.max) {
            allies.push(p);
          }
        }
      }
    }

    const reachableAllies = allies.filter(canReachAlly);
    if (reachableAllies.length === 0) {
      return this.failConfusedMove(pokemon, []);
    }

    const randomAlly = reachableAllies[Math.floor(this.random() * reachableAllies.length)];
    if (!randomAlly) {
      this.turnState.hasActed = true;
      this.preMoveSnapshot = null;
      return { success: true, events: [] };
    }
    const events: BattleEvent[] = [];
    const redirectEvent: BattleEvent = {
      type: BattleEventType.ConfusionRedirected,
      pokemonId: pokemon.id,
      originalTarget: `${targetPosition.x},${targetPosition.y}`,
      newTarget: randomAlly.id,
    };
    this.emit(redirectEvent);
    events.push(redirectEvent);

    const result = this.executeUseMove(
      pokemon,
      moveId,
      randomAlly.position,
      undefined,
      manhattanDistance(pokemon.position, randomAlly.position),
    );
    if (result.error === ActionError.InvalidTarget) {
      return this.failConfusedMove(pokemon, events);
    }
    return {
      success: result.success,
      events: [...events, ...result.events],
      error: result.error,
    };
  }

  /**
   * A confused move with nowhere to go still spends the action. Refusing it once the redirection has
   * been rolled would leave the peers, who never hear of refused actions, one roll behind.
   */
  private failConfusedMove(pokemon: PokemonInstance, events: BattleEvent[]): ActionResult {
    const failEvent: BattleEvent = {
      type: BattleEventType.ConfusionFailed,
      pokemonId: pokemon.id,
      reason: "no_ally_in_range",
    };
    this.emit(failEvent);
    this.turnState.hasActed = true;
    this.preMoveSnapshot = null;
    return { success: true, events: [...events, failEvent] };
  }

  /** The attacker as it stands when its move lands: a dash strikes from its last tile. */
  private strikerOf(
    attacker: PokemonInstance,
    move: MoveDefinition,
    aim: Position,
  ): PokemonInstance {
    if (move.targeting.kind !== TargetingKind.Dash) {
      return attacker;
    }
    // A foe's threat is read without an aim: off its axes or too far, a dash reaches nothing.
    const isAligned = attacker.position.x === aim.x || attacker.position.y === aim.y;
    const { maxDistance } = move.targeting;
    const isWithinReach = manhattanDistance(attacker.position, aim) <= maxDistance;
    const landing =
      isAligned && isWithinReach ? this.dashRun(attacker, aim, maxDistance).destination : null;
    return landing === null ? attacker : { ...attacker, position: landing };
  }

  /** Where a dash ends (null when it can't leave its tile), and what stopped it. */
  private dashRun(pokemon: PokemonInstance, aim: Position, maxDistance: number): DashResolution {
    return resolveDash(pokemon, aim, maxDistance, this.grid, this.dashTraversal(pokemon));
  }

  private dashMoveCaster(
    pokemon: PokemonInstance,
    targetPosition: Position,
    maxDistance: number,
    events: BattleEvent[],
  ): void {
    const direction = directionFromTo(pokemon.position, targetPosition);
    const isFlying = this.airborneAt(pokemon);
    const { destination, wallHeightDiff, barrierAt } = this.dashRun(
      pokemon,
      targetPosition,
      maxDistance,
    );

    // Psychic barrier: announce the repel and deal wall-impact damage via the SAME resolver as a
    // height wall (applyImpactDamage → calculateFallDamage), with a synthetic impact height.
    const applyPsychicBarrier = (): void => {
      if (!barrierAt) {
        return;
      }
      const blockEvent: BattleEvent = {
        type: BattleEventType.DashBlockedByPsychicTerrain,
        pokemonId: pokemon.id,
        blockedAt: barrierAt,
      };
      this.emit(blockEvent);
      events.push(blockEvent);
      for (const event of applyImpactDamage(pokemon, PSYCHIC_BARRIER_IMPACT_HEIGHT)) {
        this.emit(event);
        events.push(event);
      }
    };

    if (destination === null) {
      if (wallHeightDiff > 0 && !isFlying) {
        for (const event of applyImpactDamage(pokemon, wallHeightDiff)) {
          this.emit(event);
          events.push(event);
        }
      }
      applyPsychicBarrier();
      if (pokemon.currentHp <= 0) {
        this.handleKo(pokemon.id, events);
      }
      return;
    }

    const origin = pokemon.position;
    const originHeight = this.grid.getTile(origin)?.height ?? 0;
    const destHeight = this.grid.getTile(destination)?.height ?? 0;
    this.grid.setOccupant(origin, null);
    this.grid.setOccupant(destination, pokemon.id);
    pokemon.position = destination;
    pokemon.movedThisTurn = true;
    pokemon.orientation = direction;

    const moveEvent: BattleEvent = {
      type: BattleEventType.PokemonMoved,
      pokemonId: pokemon.id,
      path: [destination],
    };
    this.emit(moveEvent);
    events.push(moveEvent);

    if (wallHeightDiff > 0 && !isFlying) {
      for (const event of applyImpactDamage(pokemon, wallHeightDiff)) {
        this.emit(event);
        events.push(event);
      }
    }

    applyPsychicBarrier();

    const dashHeightDiff = originHeight - destHeight;
    if (dashHeightDiff > 0 && pokemon.currentHp > 0) {
      if (!isFlying) {
        const fallDamage = calculateFallDamage(dashHeightDiff, pokemon.maxHp);
        if (fallDamage > 0) {
          pokemon.currentHp = Math.max(0, pokemon.currentHp - fallDamage);
          const fallEvent: BattleEvent = {
            type: BattleEventType.FallDamageDealt,
            pokemonId: pokemon.id,
            amount: fallDamage,
            heightDiff: dashHeightDiff,
          };
          this.emit(fallEvent);
          events.push(fallEvent);
          if (pokemon.currentHp <= 0) {
            const koEvent: BattleEvent = {
              type: BattleEventType.PokemonKo,
              pokemonId: pokemon.id,
              countdownStart: 0,
            };
            this.emit(koEvent);
            events.push(koEvent);
          }
        }
      }
    }

    if (pokemon.currentHp > 0) {
      this.applyEntryHazardsOnPath(pokemon, [destination], events);
    } else {
      this.handleKo(pokemon.id, events);
    }
  }

  private teleportMoveCaster(
    pokemon: PokemonInstance,
    targetPosition: Position,
    events: BattleEvent[],
  ): void {
    const origin = { ...pokemon.position };

    if (origin.x === targetPosition.x && origin.y === targetPosition.y) {
      return;
    }

    this.grid.setOccupant(origin, null);
    this.grid.setOccupant(targetPosition, pokemon.id);
    pokemon.position = { ...targetPosition };
    pokemon.movedThisTurn = true;

    const teleportedEvent: BattleEvent = {
      type: BattleEventType.Teleported,
      pokemonId: pokemon.id,
      fromPosition: origin,
      toPosition: { ...targetPosition },
      targetTile: { ...targetPosition },
    };
    this.emit(teleportedEvent);
    events.push(teleportedEvent);

    this.applyLandingTerrainEffects(pokemon, targetPosition, events);
    if (pokemon.currentHp > 0) {
      this.applyEntryHazardsOnPath(pokemon, [{ ...targetPosition }], events);
    }
  }

  /** True when `pokemon` would be knocked out by the terrain of `position` (lava, deep water, wall…). */
  isLethalLanding(pokemon: PokemonInstance, position: Position): boolean {
    const terrain = this.grid.getTile(position)?.terrain;
    return (
      terrain !== undefined &&
      !isTerrainPassable(terrain) &&
      !isTerrainImmune(
        terrain,
        terrainTypesAt(this.state, pokemon, this.effectiveTypesOf(pokemon), position),
        this.airborneAt(pokemon, position),
      )
    );
  }

  private applyLandingTerrainEffects(
    pokemon: PokemonInstance,
    landingPosition: Position,
    events: BattleEvent[],
  ): void {
    const landingTile = this.grid.getTile(landingPosition);
    if (!landingTile || !this.isLethalLanding(pokemon, landingPosition)) {
      return;
    }

    pokemon.currentHp = 0;
    const lethalEvent: BattleEvent = {
      type: BattleEventType.LethalTerrainKo,
      pokemonId: pokemon.id,
      terrain: landingTile.terrain,
    };
    this.emit(lethalEvent);
    events.push(lethalEvent);

    const koEvent: BattleEvent = {
      type: BattleEventType.PokemonKo,
      pokemonId: pokemon.id,
      countdownStart: 0,
    };
    this.emit(koEvent);
    events.push(koEvent);
    this.handleKo(pokemon.id, events);
  }

  /**
   * Trigger entry hazards for every trapped tile a Pokemon ENTERS along `path` (plan 131). The path
   * never includes the start tile, so a hazard posted under a stationary mon doesn't fire. Damage
   * (Picots / Pièges de Roc) and Speed drops (Toile Gluante) stack per distinct trapped tile; poison
   * (Pics Toxik) is idempotent. Team-agnostic — any mon entering a trapped tile is affected. KO
   * mid-path stops the traversal (mirror of the Magma loop).
   */
  /** A mon pushed, slid or sent away sets off the traps of the tile it lands on, not of its way. */
  private applyLandingHazards(effectEvents: readonly BattleEvent[], events: BattleEvent[]): void {
    const landed = new Set<string>();
    for (const event of effectEvents) {
      if (
        event.type === BattleEventType.KnockbackApplied ||
        event.type === BattleEventType.IceSlideApplied ||
        event.type === BattleEventType.Teleported
      ) {
        landed.add(event.pokemonId);
      }
    }
    for (const id of landed) {
      const pokemon = this.state.pokemon.get(id);
      if (pokemon && !this.battleOver) {
        this.applyEntryHazardsOnPath(pokemon, [{ ...pokemon.position }], events);
      }
    }
  }

  private applyEntryHazardsOnPath(
    pokemon: PokemonInstance,
    path: Position[],
    events: BattleEvent[],
  ): void {
    if (this.state.entryHazards.length === 0) {
      return;
    }
    const types = this.effectiveTypesOf(pokemon);
    for (const step of path) {
      if (pokemon.currentHp <= 0) {
        return;
      }
      const isFlying = this.airborneAt(pokemon, step);
      for (const cell of getEntryHazardsAt(this.state, step)) {
        if (isGroundedOnlyHazard(cell.kind) && isFlying) {
          continue;
        }
        this.triggerEntryHazardCell(pokemon, cell, types, events);
        if (pokemon.currentHp <= 0) {
          const koEvent: BattleEvent = {
            type: BattleEventType.PokemonKo,
            pokemonId: pokemon.id,
            countdownStart: 0,
          };
          this.emit(koEvent);
          events.push(koEvent);
          this.handleKo(pokemon.id, events);
          return;
        }
      }
    }
  }

  private ignoresEntryHazards(pokemon: PokemonInstance): boolean {
    return effectiveHeldItem(this.state, pokemon, this.itemRegistry)?.ignoresEntryHazards === true;
  }

  private entryHazardDamage(
    pokemon: PokemonInstance,
    cell: EntryHazardCell,
    types: PokemonType[],
  ): number {
    if (!this.suffersIndirectDamage(pokemon) || this.ignoresEntryHazards(pokemon)) {
      return 0;
    }
    switch (cell.kind) {
      case EntryHazardKind.Spikes:
        return spikesDamage(pokemon.maxHp, cell.layers);
      case EntryHazardKind.StealthRock:
        return stealthRockDamage(
          pokemon.maxHp,
          getTypeEffectiveness(PokemonType.Rock, types, this.calmTypeChart),
        );
      default:
        return 0;
    }
  }

  private triggerEntryHazardCell(
    pokemon: PokemonInstance,
    cell: EntryHazardCell,
    types: PokemonType[],
    events: BattleEvent[],
  ): void {
    // Un dresseur de l'Aventure ne craint pas les pièges (plan 255).
    if (pokemon.isTrainer === true) {
      return;
    }
    switch (cell.kind) {
      case EntryHazardKind.Spikes:
      case EntryHazardKind.StealthRock: {
        const damage = this.entryHazardDamage(pokemon, cell, types);
        if (damage > 0) {
          this.dealEntryHazardDamage(pokemon, cell, damage, events);
        }
        return;
      }
      case EntryHazardKind.ToxicSpikes: {
        if (absorbsToxicSpikes(cell.kind, types)) {
          removeEntryHazardCell(this.state, cell);
          const absorbedEvent: BattleEvent = {
            type: BattleEventType.EntryHazardAbsorbed,
            pokemonId: pokemon.id,
            tile: { ...cell.tile },
          };
          this.emit(absorbedEvent);
          events.push(absorbedEvent);
          return;
        }
        const status = cell.layers >= 2 ? StatusType.BadlyPoisoned : StatusType.Poisoned;
        if (isImmuneToStatusByType(types, status) || this.ignoresEntryHazards(pokemon)) {
          return;
        }
        if (pokemon.statusEffects.some((s) => isMajorStatus(s.type))) {
          return;
        }
        const abilityBlock = this.abilityBlockOf(pokemon, status);
        const blockEvents = abilityBlock.blocked
          ? abilityBlock.events
          : (flowerVeilBlock(
              { state: this.state, target: pokemon, targetTypes: types, source: null },
              status,
            ) ?? this.fieldBlockOfHazardStatus(pokemon, types, status));
        if (blockEvents !== undefined) {
          this.report(blockEvents, events);
          return;
        }
        pokemon.statusEffects.push({ type: status, remainingTurns: null });
        if (status === StatusType.BadlyPoisoned) {
          pokemon.toxicCounter = 0;
        }
        const statusEvent: BattleEvent = {
          type: BattleEventType.EntryHazardTriggered,
          pokemonId: pokemon.id,
          kind: cell.kind,
          tile: { ...cell.tile },
          status,
        };
        this.emit(statusEvent);
        events.push(statusEvent);
        return;
      }
      case EntryHazardKind.StickyWeb: {
        if (!this.ignoresEntryHazards(pokemon)) {
          this.applyStickyWeb(pokemon, cell, types, events);
        }
        return;
      }
    }
  }

  /** Champ Brumeux and Rune Protect keep the poison of Pics Toxik away; undefined when neither does. */
  private fieldBlockOfHazardStatus(
    pokemon: PokemonInstance,
    types: PokemonType[],
    status: StatusType,
  ): BattleEvent[] | undefined {
    const safeguard = findActiveAurasProtectingTarget(this.state, pokemon, AuraKind.Safeguard)[0];
    if (safeguard !== undefined) {
      return [
        {
          type: BattleEventType.StatusBlocked,
          pokemonId: pokemon.id,
          status,
          reason: ProtectionReason.Safeguard,
          protectingCasterId: safeguard.casterPokemonId,
        },
      ];
    }
    return isOnFieldTerrain(this.state, pokemon, types, FieldTerrain.Misty)
      ? [
          {
            type: BattleEventType.StatusBlocked,
            pokemonId: pokemon.id,
            status,
            reason: ProtectionReason.MistyTerrain,
          },
        ]
      : undefined;
  }

  /**
   * Toile Gluante: a trap belongs to nobody, so its victim stands as its own source. Corps Sain and
   * Talisman Sain hold the drop, Contestation turns it; Armure Miroir has nobody to send it back to.
   */
  private applyStickyWeb(
    pokemon: PokemonInstance,
    cell: EntryHazardCell,
    types: PokemonType[],
    events: BattleEvent[],
  ): void {
    const abilityRegistry = this.abilityRegistry ?? undefined;
    const stages = abilityScaledStages(abilityRegistry, pokemon, pokemon, -1);
    const block =
      stages < 0
        ? resolveOpponentStatDropBlock({
            state: this.state,
            abilityRegistry,
            itemRegistry: this.itemRegistry ?? undefined,
            target: pokemon,
            targetTypes: types,
            source: pokemon,
            sourceTypes: types,
            stat: StatName.Speed,
            stages,
            isBounced: true,
          })
        : undefined;
    if (block?.blocked) {
      this.report(block.events, events);
      return;
    }
    const { events: statEvents, actualChange } = applyStatStage(pokemon, StatName.Speed, stages);
    if (actualChange < 0) {
      this.report(
        [
          {
            type: BattleEventType.EntryHazardTriggered,
            pokemonId: pokemon.id,
            kind: cell.kind,
            tile: { ...cell.tile },
            speedStages: actualChange,
          },
        ],
        events,
      );
      return;
    }
    this.report(statEvents, events);
  }

  private dealEntryHazardDamage(
    pokemon: PokemonInstance,
    cell: EntryHazardCell,
    damage: number,
    events: BattleEvent[],
  ): void {
    pokemon.currentHp = Math.max(0, pokemon.currentHp - damage);
    const event: BattleEvent = {
      type: BattleEventType.EntryHazardTriggered,
      pokemonId: pokemon.id,
      kind: cell.kind,
      tile: { ...cell.tile },
      damage,
    };
    this.emit(event);
    events.push(event);
  }

  /**
   * Demi-Tour needs a hit that lands, on a Clone too: Abri, an immunity or Absorbe-Eau keep its user in
   * place, as in the games; Dernier Mot, a status move, needs a stat that really moved, up
   * included (Contestation). Armure Miroir sends the drop back but lets the user go, as in the games.
   */
  private staysAfterHitAndRun(
    move: MoveDefinition,
    targets: readonly PokemonInstance[],
    effectEvents: readonly BattleEvent[],
    hasConnected: boolean,
  ): HitAndRunRetreatFallbackReason | null {
    if (targets.length === 0) {
      return HitAndRunRetreatFallbackReason.Miss;
    }
    if (move.category !== Category.Status) {
      const hasStruck =
        hasConnected ||
        effectEvents.some((event) => event.type === BattleEventType.SubstituteDamaged);
      return hasStruck ? null : HitAndRunRetreatFallbackReason.NoEffect;
    }
    const targetIds = new Set(targets.map((target) => target.id));
    const hasWorked = effectEvents.some(
      (event) =>
        (event.type === BattleEventType.StatChanged &&
          event.stages !== 0 &&
          targetIds.has(event.targetId)) ||
        (event.type === BattleEventType.AbilityActivated &&
          event.abilityId === "mirror-armor" &&
          targetIds.has(event.pokemonId)),
    );
    return hasWorked ? null : HitAndRunRetreatFallbackReason.NoEffect;
  }

  private hitAndRunMoveCaster(
    pokemon: PokemonInstance,
    retreatRange: RangeConfig,
    retreatPosition: Position | undefined,
    whyItStays: HitAndRunRetreatFallbackReason | null,
    arrival: Arrival,
    events: BattleEvent[],
  ): void {
    if (whyItStays !== null) {
      this.emitHitAndRunFallback(pokemon, whyItStays, events);
      return;
    }

    if (retreatPosition === undefined) {
      this.emitHitAndRunFallback(pokemon, HitAndRunRetreatFallbackReason.Missing, events);
      return;
    }

    if (
      !isValidHitAndRunRetreat(pokemon.position, retreatPosition, retreatRange, this.grid) ||
      this.isLethalLanding(pokemon, retreatPosition)
    ) {
      this.emitHitAndRunFallback(pokemon, HitAndRunRetreatFallbackReason.Invalid, events);
      return;
    }

    const origin = { ...pokemon.position };
    this.grid.setOccupant(origin, null);
    this.grid.setOccupant(retreatPosition, pokemon.id);
    pokemon.position = { ...retreatPosition };
    pokemon.movedThisTurn = true;
    pokemon.arrival = arrival;

    const retreatEvent: BattleEvent = {
      type: BattleEventType.HitAndRunRetreat,
      pokemonId: pokemon.id,
      fromPosition: origin,
      toPosition: { ...retreatPosition },
    };
    this.emit(retreatEvent);
    events.push(retreatEvent);

    this.applyEntryHazardsOnPath(pokemon, [{ ...retreatPosition }], events);
    this.emitPositionLinkedChecks(events);
  }

  private emitHitAndRunFallback(
    pokemon: PokemonInstance,
    reason: HitAndRunRetreatFallbackReason,
    events: BattleEvent[],
  ): void {
    const fallbackEvent: BattleEvent = {
      type: BattleEventType.HitAndRunRetreatFallback,
      pokemonId: pokemon.id,
      reason,
    };
    this.emit(fallbackEvent);
    events.push(fallbackEvent);
  }

  private getReachableTiles(
    pokemon: PokemonInstance,
    from: Position = pokemon.position,
  ): ReachableTile[] {
    // Stop tiles by key (null = examined, cannot stop there). Among equally short paths, the one
    // through the mildest terrain is kept, so a mon walks around a puddle when it costs no extra step.
    const stops = new Map<string, { reachable: ReachableTile; movementFactor: number } | null>();
    // Best factor a tile was queued with. Steps all cost 1 and the queue is FIFO, so an earlier
    // visit with a factor at least as good dominates: a tile is re-queued only if its factor improves.
    const bestFactor = new Map<string, number>();
    const posKey = (p: Position): string => `${p.x},${p.y}`;
    const isGhost = this.effectiveTypesOf(pokemon).includes(PokemonType.Ghost);
    const profileAt = this.movementProfiles(pokemon);

    const queue: BfsNode[] = [{ position: from, path: [], movementFactor: 1 }];
    bestFactor.set(posKey(from), 1);

    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) {
        break;
      }

      const currentKey = posKey(current.position);
      const knownStop = stops.get(currentKey);
      const here = profileAt(current.position);
      if (current.path.length > 0 && knownStop === undefined) {
        const occupant = this.grid.getOccupant(current.position);
        const currentTile = this.grid.getTile(current.position);
        const canStop =
          occupant === null &&
          currentTile !== null &&
          canStopOn(currentTile.terrain, here.isFlying, here.immuneTerrains);
        stops.set(
          currentKey,
          canStop
            ? {
                reachable: { position: current.position, path: current.path },
                movementFactor: current.movementFactor,
              }
            : null,
        );
      } else if (
        knownStop &&
        knownStop.reachable.path.length === current.path.length &&
        current.movementFactor > knownStop.movementFactor
      ) {
        knownStop.reachable.path = current.path;
        knownStop.movementFactor = current.movementFactor;
      }

      for (const neighbor of this.grid.getNeighbors(current.position)) {
        const there = profileAt(neighbor.position);
        if (!this.canStep(here, there, current.position, neighbor, isGhost)) {
          continue;
        }

        const occupant = neighbor.occupantId;
        if (occupant !== null) {
          const occupantPokemon = this.state.pokemon.get(occupant);
          if (
            occupantPokemon &&
            occupantPokemon.currentHp > 0 &&
            occupantPokemon.playerId !== pokemon.playerId
          ) {
            continue;
          }
        }

        const movementFactor = Math.min(
          current.movementFactor,
          getMovementFactor(neighbor.terrain, there.terrainTypes, there.isFlying),
        );
        if (
          current.path.length + 1 >
          getMovementBudget(pokemon.derivedStats.movement, movementFactor)
        ) {
          continue;
        }

        const neighborKey = posKey(neighbor.position);
        if ((bestFactor.get(neighborKey) ?? 0) >= movementFactor) {
          continue;
        }

        bestFactor.set(neighborKey, movementFactor);
        queue.push({
          position: neighbor.position,
          path: [...current.path, neighbor.position],
          movementFactor,
        });
      }
    }

    return [...stops.values()].flatMap((stop) => (stop ? [stop.reachable] : []));
  }

  private executeMove(pokemon: PokemonInstance, path: Position[]): ActionResult {
    if (this.turnState.hasMoved) {
      return { success: false, events: [], error: ActionError.AlreadyMoved };
    }

    const validationError = this.validateMovePath(pokemon, path);
    if (validationError) {
      return { success: false, events: [], error: validationError };
    }

    this.preMoveSnapshot = {
      team: [...this.state.pokemon.values()].map(disposableCopy),
      entryHazards: this.state.entryHazards.map((cell) => ({ ...cell })),
    };
    return this.walk(pokemon, path);
  }

  /** Walk a path already known to be free, with what its tiles do to the walker. */
  private walk(pokemon: PokemonInstance, path: Position[]): ActionResult {
    const origin = { ...pokemon.position };
    const events: BattleEvent[] = [];
    const profileAt = this.movementProfiles(pokemon);

    this.grid.setOccupant(origin, null);
    const destination = path[path.length - 1] as Position;
    this.grid.setOccupant(destination, pokemon.id);
    pokemon.position = destination;
    pokemon.movedThisTurn = true;

    const from = path.length > 1 ? (path[path.length - 2] as Position) : origin;
    pokemon.orientation = directionFromTo(from, destination);

    const moveEvent: BattleEvent = {
      type: BattleEventType.PokemonMoved,
      pokemonId: pokemon.id,
      path,
    };
    this.emit(moveEvent);
    events.push(moveEvent);

    const canBurn =
      pokemon.isTrainer !== true && !pokemon.statusEffects.some((s) => isMajorStatus(s.type));
    if (canBurn) {
      // Status judged per tile: a Magma tile flown over does not spare a later one in a zone.
      const isBurntAt = (step: Position): boolean => {
        const there = profileAt(step);
        return (
          this.grid.getTile(step)?.terrain === TerrainType.Magma &&
          !isTerrainImmune(TerrainType.Magma, there.terrainTypes, there.isFlying)
        );
      };
      for (const step of path) {
        if (!isBurntAt(step)) {
          continue;
        }
        const item = effectiveHeldItem(this.state, pokemon, this.itemRegistry);
        const terrainResult = item?.onTerrainTick?.({ pokemon, terrain: TerrainType.Magma });
        if (terrainResult?.blocked) {
          events.push(...terrainResult.events);
          break;
        }
        const abilityBlock = this.abilityBlockOf(pokemon, StatusType.Burned);
        if (abilityBlock.blocked) {
          // Stopping on Magma, the end of the turn announces the ability: here, it would say it twice.
          for (const event of isBurntAt(destination) ? [] : abilityBlock.events) {
            this.emit(event);
            events.push(event);
          }
          break;
        }
        pokemon.statusEffects.push({ type: StatusType.Burned, remainingTurns: null });
        const statusEvent: BattleEvent = {
          type: BattleEventType.TerrainStatusApplied,
          pokemonId: pokemon.id,
          terrain: TerrainType.Magma,
          status: StatusType.Burned,
        };
        this.emit(statusEvent);
        events.push(statusEvent);
        break;
      }
    }

    this.applyEntryHazardsOnPath(pokemon, path, events);
    this.applyStatChangeItems([...events], events);

    this.turnState.hasMoved = true;

    this.emitPositionLinkedChecks(events);
    this.settleStep(events);
    // Sac Fuite sent someone home, the walker or a foe it intimidated: the step can't be taken back.
    if (events.some((event) => event.type === BattleEventType.Teleported)) {
      this.preMoveSnapshot = null;
    }

    return { success: true, events };
  }

  /**
   * The Mega Evolution that mon can go for, or could if something didn't stand in its way. Null for
   * whoever holds no stone of its species, isn't in the form that takes it, and for a Mega.
   */
  megaOfferOf(pokemonId: string): MegaOffer | null {
    const pokemon = this.state.pokemon.get(pokemonId);
    const mega = pokemon?.megaEvolution;
    if (
      pokemon === undefined ||
      mega === undefined ||
      (mega.heldItemId !== undefined && pokemon.heldItemId !== mega.heldItemId) ||
      pokemon.definitionId === mega.definitionId ||
      (mega.fromDefinitionId !== undefined && pokemon.definitionId !== mega.fromDefinitionId) ||
      pokemon.currentHp <= 0
    ) {
      return null;
    }
    const evolved = disposableCopy(pokemon);
    changeBattleForm(evolved, mega.definitionId);
    return {
      definitionId: mega.definitionId,
      blockedBy: this.megaBlockReason(pokemon),
      isFatal:
        this.isLethalLanding(evolved, pokemon.position) ||
        (this.airborneAt(pokemon) && !this.airborneAt(evolved) && this.faintsOnceGrounded(evolved)),
    };
  }

  /** Would what lies on its tile, traps then ground, take all the HP of that copy brought down there? */
  private faintsOnceGrounded(copy: PokemonInstance): boolean {
    const types = this.effectiveTypesOf(copy);
    for (const cell of getEntryHazardsAt(this.state, copy.position)) {
      copy.currentHp -= this.entryHazardDamage(copy, cell, types);
    }
    if (copy.currentHp > 0) {
      this.terrainTickHandler(copy.id, disposableState(this.state, [copy]));
    }
    return copy.currentHp <= 0;
  }

  private megaBlockReason(pokemon: PokemonInstance): MegaBlockReason | null {
    if (this.state.megaEvolvedPlayerIds?.includes(pokemon.playerId) === true) {
      return MegaBlockReason.TeamSpent;
    }
    if (pokemon.transformState !== undefined) {
      return MegaBlockReason.Transformed;
    }
    return this.turnState.hasActed || pokemon.id !== this.state.activePokemonId
      ? MegaBlockReason.TooLate
      : null;
  }

  private executeMegaEvolve(pokemon: PokemonInstance): ActionResult {
    const mega = pokemon.megaEvolution;
    if (mega === undefined || this.megaOfferOf(pokemon.id)?.blockedBy !== null) {
      return { success: false, events: [], error: ActionError.InvalidAction };
    }
    // The step made before it can't be taken back any more.
    this.preMoveSnapshot = null;
    this.state.megaEvolvedPlayerIds = [
      ...(this.state.megaEvolvedPlayerIds ?? []),
      pokemon.playerId,
    ];
    // Méga-Dracaufeu X no longer flies: it takes the tile it hovered over.
    const airborneBefore = this.airborneMonIds();
    const events: BattleEvent[] = [];
    this.report(
      [
        {
          type: BattleEventType.MegaEvolved,
          pokemonId: pokemon.id,
          definitionId: mega.definitionId,
          ...(mega.heldItemId === undefined ? {} : { heldItemId: mega.heldItemId }),
        },
        ...changeBattleForm(pokemon, mega.definitionId),
      ],
      events,
    );
    this.report(this.recomputeGasSuppression(), events);
    this.report(this.playEntryTalent(pokemon), events);
    this.settleStatChanges(0, events);
    this.emitPositionLinkedChecks(events);
    this.applyZoneGroundingOnCast(airborneBefore, events);
    this.settleStep(events);
    return { success: true, events };
  }

  private executeUndoMove(pokemon: PokemonInstance): ActionResult {
    if (!this.preMoveSnapshot) {
      return { success: false, events: [], error: ActionError.InvalidAction };
    }

    const events: BattleEvent[] = [];
    const currentPosition = { ...pokemon.position };

    const { team, entryHazards } = this.preMoveSnapshot;
    this.grid.setOccupant(currentPosition, null);
    const givenBack: BattleEvent[] = [];
    for (const before of team) {
      const mon = this.state.pokemon.get(before.id);
      if (mon) {
        if (mon.id !== pokemon.id) {
          givenBack.push(...stageChanges(mon, before));
        }
        if (mon.definitionId !== before.definitionId || mon.formId !== before.formId) {
          givenBack.push(formChanged(before));
        }
        // Left as is for `recomputeArenaTraps` to tell who is trapped or freed again.
        const { arenaTrapped } = mon;
        this.restoreMon(mon, before);
        mon.arenaTrapped = arenaTrapped;
      }
    }
    this.grid.setOccupant(pokemon.position, pokemon.id);
    this.state.entryHazards = entryHazards;

    this.turnState.hasMoved = false;

    const cancelEvent: BattleEvent = {
      type: BattleEventType.MoveCancelled,
      pokemonId: pokemon.id,
      position: { ...pokemon.position },
    };
    this.emit(cancelEvent);
    events.push(cancelEvent);
    // The foes the step had intimidated, the forms it had changed: the cancelled move only speaks for
    // the way its walker went.
    for (const event of givenBack) {
      this.emit(event);
      events.push(event);
    }

    this.preMoveSnapshot = null;

    // Nothing else runs again: an aura or a veil would act a second time on what was just given back.
    for (const trapEvent of this.recomputeArenaTraps()) {
      this.emit(trapEvent);
      events.push(trapEvent);
    }

    return { success: true, events };
  }

  private restoreMon(pokemon: PokemonInstance, before: PokemonInstance): void {
    // A field added since is missing from the copy: it goes too.
    for (const key of Object.keys(pokemon)) {
      if (!(key in before)) {
        Reflect.deleteProperty(pokemon, key);
      }
    }
    Object.assign(pokemon, before);
  }

  private validateMovePath(pokemon: PokemonInstance, path: Position[]): ActionError | null {
    if (path.length === 0) {
      return ActionError.EmptyPath;
    }

    const isGhost = this.effectiveTypesOf(pokemon).includes(PokemonType.Ghost);
    const profileAt = this.movementProfiles(pokemon);

    let movementFactor = 1;
    let currentPosition = pokemon.position;
    for (const [stepIndex, step] of path.entries()) {
      if (manhattanDistance(currentPosition, step) !== 1) {
        return ActionError.NonAdjacentStep;
      }

      if (!this.grid.isInBounds(step)) {
        return ActionError.OutOfBounds;
      }

      const tile = this.grid.getTile(step);
      if (!tile) {
        return ActionError.ImpassableTile;
      }

      const there = profileAt(step);
      if (!canEnterTerrain(tile.terrain, there.isFlying, isGhost, there.immuneTerrains)) {
        return ActionError.ImpassableTile;
      }

      if (!this.canStep(profileAt(currentPosition), there, currentPosition, tile, isGhost)) {
        return ActionError.JumpTooHigh;
      }

      const isLastStep = step === path[path.length - 1];
      if (isLastStep && !canStopOn(tile.terrain, there.isFlying, there.immuneTerrains)) {
        return ActionError.ImpassableTile;
      }

      movementFactor = Math.min(
        movementFactor,
        getMovementFactor(tile.terrain, there.terrainTypes, there.isFlying),
      );
      if (stepIndex + 1 > getMovementBudget(pokemon.derivedStats.movement, movementFactor)) {
        return ActionError.PathTooLong;
      }

      const occupant = tile.occupantId;
      if (occupant !== null && occupant !== pokemon.id) {
        const occupantPokemon = this.state.pokemon.get(occupant);
        if (occupantPokemon && occupantPokemon.currentHp > 0) {
          if (occupantPokemon.playerId !== pokemon.playerId) {
            return ActionError.BlockedByEnemy;
          }
          if (isLastStep) {
            return ActionError.DestinationOccupied;
          }
        } else if (isLastStep) {
          return ActionError.DestinationOccupied;
        }
      }

      currentPosition = step;
    }

    return null;
  }

  private executeEndTurn(pokemonId: string, direction: Direction): ActionResult {
    const pokemon = this.state.pokemon.get(pokemonId);
    if (pokemon) {
      pokemon.orientation = direction;
    }
    const events: BattleEvent[] = [];

    if (pokemon?.recharging && !this.turnState.hasActed) {
      pokemon.recharging = false;
      const rechargeEndEvent: BattleEvent = {
        type: BattleEventType.RechargeEnded,
        pokemonId,
      };
      this.emit(rechargeEndEvent);
      events.push(rechargeEndEvent);
    }

    if (pokemon && pokemon.chargingMove !== undefined && !this.turnState.hasActed) {
      this.abandonCharge(pokemon, events);
    }

    // Move-copy (plan 144): a call-move resolution prepared but never fired (player ended the turn
    // instead of placing it) is dropped here — no carry-over to the next turn.
    if (pokemon !== undefined) {
      pokemon.pendingCalledMove = undefined;
    }

    this.endCurrentTurn(pokemonId, events);
    return { success: true, events };
  }

  private abandonCharge(pokemon: PokemonInstance, events: BattleEvent[]): void {
    pokemon.chargingMove = undefined;
    pokemon.lockedMoveId = undefined;
    pokemon.semiInvulnerableState = undefined;
    // Reactive-charge family (plan 150): drop the reaction flags with the abandoned charge.
    pokemon.focusInterrupted = undefined;
    pokemon.shellTrapArmed = undefined;
    const cancelEvent: BattleEvent = {
      type: BattleEventType.MoveCancelled,
      pokemonId: pokemon.id,
      position: { ...pokemon.position },
    };
    this.emit(cancelEvent);
    events.push(cancelEvent);
  }

  private reserveCalledMoveRoll(actor = this.state.pokemon.get(this.state.activePokemonId)): void {
    if (actor !== undefined && this.knowsRandomCallMove(actor)) {
      this.calledMoveRoll ??= this.random();
    }
  }

  private knowsRandomCallMove(pokemon: PokemonInstance): boolean {
    return effectiveMoveIds(pokemon).some((id) => {
      const source = this.moveRegistry.get(id)?.callMove;
      return (
        source !== undefined &&
        source !== CallMoveSourceKind.TargetLast &&
        source !== CallMoveSourceKind.GlobalLast
      );
    });
  }

  /**
   * Start-of-action bookkeeping for the action clock (B3): tick the monotonic counter and clear
   * the actor's "fresh stat boost" flag (it cashes in its setup by acting). Runs in both loops.
   */
  private beginActorTurn(pokemonId: string): void {
    this.state.actionCounter = (this.state.actionCounter ?? 0) + 1;
    const startingPokemon = this.state.pokemon.get(pokemonId);
    if (startingPokemon !== undefined) {
      startingPokemon.hasFreshStatBoost = false;
      startingPokemon.arrival = undefined;
      startingPokemon.justSpentItemId = undefined;
    }
    this.calledMoveRoll = undefined;
    this.reserveCalledMoveRoll(startingPokemon);
    // Affilage: remember whether the crit was already armed before this action (see endCurrentTurn).
    this.critArmedAtActionStart = startingPokemon?.guaranteedCritArmed === true;
  }

  /**
   * Asleep exception (B3): a sleeping mon normally skips its turn, but if it holds a usable
   * requiresAsleep move (snore) it gets a restricted turn (that move or wait — no displacement).
   */
  private canActWhileAsleep(pokemonId: string): boolean {
    const pokemon = this.state.pokemon.get(pokemonId);
    if (pokemon === undefined || !pokemon.statusEffects.some((s) => s.type === StatusType.Asleep)) {
      return false;
    }
    return effectiveMoveIds(pokemon).some((moveId) => {
      const move = this.moveRegistry.get(moveId);
      return move?.requiresAsleep === true;
    });
  }

  /** Flamme Ultime thaws nobody but a Fire type: it fails for the others. */
  private canThawWith(pokemon: PokemonInstance, move: MoveDefinition): boolean {
    return thawsItsUser(move) && this.hasRequiredType(pokemon, move);
  }

  /** The active mon, frozen, keeps its turn for a move that thaws it, as long as it may use one. */
  private canActWhileFrozen(pokemonId: string): boolean {
    const pokemon = this.state.pokemon.get(pokemonId);
    return (
      pokemon !== undefined &&
      isFrozen(pokemon) &&
      this.getLegalActions(pokemon.playerId).some((action) => action.kind === ActionKind.UseMove)
    );
  }

  /** Remove the Charge volatile after the user fires an Electric move (B3). */
  private removeChargedVolatile(pokemon: PokemonInstance): void {
    const index = pokemon.volatileStatuses.findIndex((v) => v.type === StatusType.Charged);
    if (index !== -1) {
      pokemon.volatileStatuses.splice(index, 1);
    }
  }

  /** The team's last action, a move or not, for the moves that follow up on it (the pledges, Echoed Voice). */
  private rememberTeamAction({ playerId }: PokemonInstance): void {
    this.state.lastTeamActionMoveId ??= {};
    this.state.lastTeamActionMoveId[playerId] = this.turnState.lastMoveId ?? undefined;
  }

  private endCurrentTurn(pokemonId: string, events: BattleEvent[]): void {
    // Action clock (B3): stamp this actor's completed action and record the team's last move so
    // "since my last action" / "team previous action" conditions resolve on later turns.
    const actingPokemon = this.state.pokemon.get(pokemonId);
    if (actingPokemon !== undefined) {
      actingPokemon.lastActedAtAction = this.state.actionCounter ?? 0;
      actingPokemon.previousTurnMoveId = this.turnState.lastMoveId ?? undefined;
      // Coup Bas fraîcheur (plan 150): stamp this action as offensive when the move used was a
      // damaging move. Sucker-punch reads `lastOffensiveActionAtAction === lastActedAtAction`.
      const lastMoveUsed = this.turnState.lastMoveId
        ? this.moveRegistry.get(this.turnState.lastMoveId)
        : undefined;
      if (lastMoveUsed !== undefined && (lastMoveUsed.power > 0 || isOffensiveMove(lastMoveUsed))) {
        actingPokemon.lastOffensiveActionAtAction = this.state.actionCounter ?? 0;
      }
      // Affilage (laser-focus): the one-shot guaranteed crit is spent after the caster's NEXT action
      // (whether it attacked or wasted the focus on a status move). Only clear when it was armed
      // BEFORE this action — never on the arming action itself.
      if (this.critArmedAtActionStart && actingPokemon.guaranteedCritArmed === true) {
        actingPokemon.guaranteedCritArmed = undefined;
      }
      this.rememberTeamAction(actingPokemon);
    }

    const turnEnded: BattleEvent = { type: BattleEventType.TurnEnded, pokemonId };
    this.emit(turnEnded);
    events.push(turnEnded);

    const endTurnStart = events.length;
    const endTurnResult = this.turnPipeline.executeEndTurn(pokemonId, this.state);
    for (const event of endTurnResult.events) {
      this.emit(event);
      events.push(event);
    }
    this.refreshFormsIfWeatherCleared(endTurnResult.events, events);

    this.handleEndTurnKos(endTurnResult.events, events);
    if (this.battleOver) {
      return;
    }

    this.runEndTurnHooks(pokemonId, events);
    if (!this.battleOver) {
      this.settleStatChanges(endTurnStart, events);
      this.restoreLoweredStats(events);
      this.settleStep(events);
      this.payCtActionCost(pokemonId, events);
      this.settleStep(events);
      this.advanceTurn(events);
    }
  }

  /**
   * What closes a turn, played or skipped (sleep, freeze, infatuation): one-turn boosts, Prescience,
   * held item, then ability.
   */
  private runEndTurnHooks(pokemonId: string, events: BattleEvent[]): void {
    const pokemon = this.state.pokemon.get(pokemonId);
    // Baie Micle (micle-berry): the accuracy boost lasts until the end of the eater's turn.
    if (pokemon !== undefined) {
      pokemon.micleBoost = undefined;
      pokemon.hasFreshStatDrop = undefined;
    }

    // Coup d'Main (helping-hand): the buff lasts until the end of the buffed mon's turn. Whatever it
    // did (offensive move already boosted in handle-damage, or wasted on a status move), clear it now.
    if (pokemon !== undefined && pokemon.helpingHand === true) {
      pokemon.helpingHand = undefined;
      const consumed: BattleEvent = {
        type: BattleEventType.HelpingHandConsumed,
        pokemonId: pokemon.id,
      };
      this.emit(consumed);
      events.push(consumed);
    }

    // Prescience (future-sight): the strike counts down on its caster's own turns; resolve here.
    this.resolveFutureSightStrikes(pokemonId, events);
    if (this.battleOver) {
      return;
    }

    const activePokemon = this.state.pokemon.get(pokemonId);
    if (activePokemon === undefined || activePokemon.currentHp <= 0) {
      return;
    }
    // Zone Magique (magic-room): a holder inside the zone has its end-of-turn item effects (Restes
    // regen, terrain seeds…) suppressed while it stands inside.
    const item = effectiveHeldItem(this.state, activePokemon, this.itemRegistry);
    // Tension (unnerve): a living enemy with Tension blocks end-of-turn berry consumption.
    const berryBlocked = item?.isBerry === true && areBerriesSuppressed(this.state, activePokemon);
    if (item?.onEndTurn && !berryBlocked) {
      const selfTypes = this.effectiveTypesOf(activePokemon);
      const itemEvents = this.withCheekPouch(
        item.onEndTurn({
          pokemon: activePokemon,
          state: this.state,
          selfTypes,
          abilityRegistry: this.abilityRegistry ?? undefined,
        }),
      );
      for (const event of itemEvents) {
        this.emit(event);
        events.push(event);
      }
      if (activePokemon.currentHp <= 0) {
        const koEvent: BattleEvent = {
          type: BattleEventType.PokemonKo,
          pokemonId: activePokemon.id,
          countdownStart: 0,
        };
        this.emit(koEvent);
        events.push(koEvent);
        this.handleKo(activePokemon.id, events);
      }
    }

    const types = this.effectiveTypesOf(activePokemon);
    if (!this.turnState.hasWornLockIn) {
      this.report(
        wearLockIn(activePokemon, this.moveRegistry, this.random, this.state, types),
        events,
      );
    }
    const isOnMisty = isOnFieldTerrain(this.state, activePokemon, types, FieldTerrain.Misty);
    this.report(chewAgain(this.state, activePokemon, this.itemRegistry, isOnMisty), events);

    const ability = this.abilityRegistry?.getForPokemon(activePokemon);
    if (ability?.onEndTurn && activePokemon.currentHp > 0) {
      const abilityEvents = ability.onEndTurn({
        self: activePokemon,
        state: this.state,
        random: this.random,
        ...this.weatherFor(activePokemon),
      });
      for (const event of abilityEvents) {
        this.emit(event);
        events.push(event);
      }
      // A KO from an end-of-turn ability (Mauvais Rêve on a foe, Force Soleil on itself).
      this.handleEndTurnKos(abilityEvents, events);
    }
  }

  private applyChargeEffects(pokemon: PokemonInstance, move: MoveDefinition): BattleEvent[] {
    if (!move.chargeEffects || move.chargeEffects.length === 0) {
      return [];
    }

    for (const effect of move.chargeEffects) {
      if ("target" in effect && effect.target !== EffectTarget.Self) {
        throw new Error(
          `chargeEffects only support EffectTarget.Self (move "${move.id}", kind "${effect.kind}")`,
        );
      }
    }

    const syntheticMove: MoveDefinition = { ...move, effects: move.chargeEffects };
    const attackerTypes = this.effectiveTypesOf(pokemon);
    const targetTypesMap = new Map<string, PokemonType[]>();
    targetTypesMap.set(pokemon.id, attackerTypes);

    return processEffects({
      attacker: pokemon,
      targets: [pokemon],
      move: syntheticMove,
      state: this.state,
      typeChart: this.typeChart,
      attackerTypes,
      targetTypesMap,
      typesOf: (other) => this.effectiveTypesOf(other),
      moveTypeOf: (id) => this.moveRegistry.get(id)?.type,
      targetPosition: pokemon.position,
      random: this.random,
      heightModifierMap: new Map(),
      terrainModifier: 1,
      facingModifierMap: new Map(),
      statusRules: this.statusRules,
      abilityRegistry: this.abilityRegistry ?? undefined,
      itemRegistry: this.itemRegistry ?? undefined,
    });
  }

  private processFlinch(pokemon: PokemonInstance, events: BattleEvent[]): void {
    const flinchIndex = pokemon.volatileStatuses.findIndex((v) => v.type === StatusType.Flinch);
    if (flinchIndex === -1) {
      return;
    }
    pokemon.volatileStatuses.splice(flinchIndex, 1);
    this.flinchedThisTurn = true;

    const flinchEvent: BattleEvent = {
      type: BattleEventType.Flinched,
      pokemonId: pokemon.id,
    };
    this.emit(flinchEvent);
    events.push(flinchEvent);

    const removedEvent: BattleEvent = {
      type: BattleEventType.StatusRemoved,
      targetId: pokemon.id,
      status: StatusType.Flinch,
    };
    this.emit(removedEvent);
    events.push(removedEvent);

    const ability = this.abilityRegistry?.getForPokemon(pokemon);
    if (ability?.onFlinch && pokemon.currentHp > 0) {
      const flinchEvents = ability.onFlinch({ self: pokemon, state: this.state });
      for (const event of flinchEvents) {
        this.emit(event);
        events.push(event);
      }
    }
  }

  private processConfusion(pokemon: PokemonInstance, events: BattleEvent[]): void {
    const confusionIndex = pokemon.volatileStatuses.findIndex(
      (v) => v.type === StatusType.Confused,
    );
    if (confusionIndex === -1) {
      return;
    }

    const confusion = pokemon.volatileStatuses[confusionIndex];
    if (!confusion) {
      return;
    }
    confusion.remainingTurns--;

    if (confusion.remainingTurns <= 0) {
      pokemon.volatileStatuses.splice(confusionIndex, 1);
      const removedEvent: BattleEvent = {
        type: BattleEventType.StatusRemoved,
        targetId: pokemon.id,
        status: StatusType.Confused,
      };
      this.emit(removedEvent);
      events.push(removedEvent);
      return;
    }

    const roll = this.random();
    if (roll < 0.5) {
      this.confusedThisTurn = true;
      const triggeredEvent: BattleEvent = {
        type: BattleEventType.ConfusionTriggered,
        pokemonId: pokemon.id,
      };
      this.emit(triggeredEvent);
      events.push(triggeredEvent);
    } else {
      const resistedEvent: BattleEvent = {
        type: BattleEventType.ConfusionResisted,
        pokemonId: pokemon.id,
      };
      this.emit(resistedEvent);
      events.push(resistedEvent);
    }
  }

  private auraCheckContext(pokemon: PokemonInstance): AuraCheckContext {
    return {
      self: pokemon,
      state: this.state,
      pokemonTypesMap: this.pokemonTypesMap,
      abilityRegistry: this.abilityRegistry ?? undefined,
      itemRegistry: this.itemRegistry ?? undefined,
      readWeather: () => this.getEffectiveWeather(),
      readFeltWeather: () => this.weatherFor(pokemon).feltWeather,
    };
  }

  private weatherFor(
    pokemon: PokemonInstance,
  ): Pick<AbilityEndTurnContext, "weather" | "feltWeather"> {
    const weather = this.getEffectiveWeather();
    const feltWeather = weatherUnder(activeHeldItemId(this.state, pokemon), weather);
    return { weather, feltWeather };
  }

  /** The weather that mon uses its moves under. */
  private weatherOfMovesOf(pokemon: PokemonInstance): Weather {
    return weatherOfMoves(this.abilityRegistry?.getForPokemon(pokemon), this.getEffectiveWeather());
  }

  /** The chart as Vent mystérieux bends it. Piège de Roc strikes through: it reads the calm one. */
  private get typeChart(): TypeChart {
    return this.state.weather === Weather.StrongWinds &&
      this.getEffectiveWeather() === Weather.StrongWinds
      ? shelteringFliers(this.calmTypeChart)
      : this.calmTypeChart;
  }

  /** Vent mystérieux falls with the last holder of Souffle Delta, or once its talent is gone. */
  private settleStrongWinds(): BattleEvent[] {
    if (this.state.weather !== Weather.StrongWinds) {
      return [];
    }
    const blowers = [...this.state.pokemon.values()].filter(
      (mon) =>
        mon.currentHp > 0 &&
        this.abilityRegistry?.getForPokemon(mon)?.weatherAutoSetter?.weather ===
          Weather.StrongWinds,
    );
    if (blowers.length === 0) {
      return clearWeather(this.state);
    }
    if (!blowers.some(({ id }) => id === this.state.weatherSetterPokemonId)) {
      this.state.weatherSetterPokemonId = blowers[0]?.id;
    }
    return [];
  }

  getEffectiveWeather(): Weather {
    return effectiveWeather(this.state, (target) => {
      if (target.currentHp <= 0) {
        return false;
      }
      const handler = this.abilityRegistry?.getForPokemon(target);
      return handler?.suppressesWeatherEffects === true;
    });
  }

  private emitFieldAbilityActivation(pokemonId: string, events: BattleEvent[]): void {
    const pokemon = this.state.pokemon.get(pokemonId);
    if (!pokemon || pokemon.currentHp <= 0) {
      return;
    }
    const handler = this.abilityRegistry?.getForPokemon(pokemon);
    if (!handler) {
      return;
    }
    const activeWeather = this.getEffectiveWeather();
    const hasWeather = activeWeather !== Weather.None;
    const matchesSpeed =
      hasWeather && weatherSpeedMultiplier(this.speedContext(), pokemon, activeWeather) !== 1;
    const matchesEvasion = hasWeather && handler.weatherEvasionBoost?.weather === activeWeather;
    if (
      !matchesSpeed &&
      !matchesEvasion &&
      terrainSpeedMultiplier(this.speedContext(), pokemon) === 1
    ) {
      return;
    }
    const event: BattleEvent = {
      type: BattleEventType.AbilityActivated,
      pokemonId: pokemon.id,
      abilityId: handler.id,
      targetIds: [],
    };
    this.emit(event);
    events.push(event);
  }

  /** The end of a turn can knock out others than its owner: Suintement kills the sower of a seed. */
  private handleEndTurnKos(endTurnEvents: readonly BattleEvent[], events: BattleEvent[]): void {
    for (const event of endTurnEvents) {
      if (event.type === BattleEventType.PokemonKo) {
        this.handleKo(event.pokemonId, events);
      }
    }
  }

  /** Bajoues (cheek-pouch): the berries eaten in these events also heal their eater, told right after. */
  private withCheekPouch(events: BattleEvent[]): BattleEvent[] {
    return [
      ...events,
      ...cheekPouchHeals([...this.state.pokemon.values()], events, this.itemRegistry),
    ];
  }

  private missedMoveItemReaction(pokemon: PokemonInstance): BattleEvent[] {
    const item = effectiveHeldItem(this.state, pokemon, this.itemRegistry ?? undefined);
    if (item?.onMoveMissed === undefined) {
      return [];
    }
    const result = item.onMoveMissed(pokemon);
    for (const event of result.events) {
      this.emit(event);
    }
    if (result.consumeItem) {
      consumeHeldItem(pokemon, { isBerry: item.isBerry });
    }
    return result.events;
  }

  /** Objet ou ball du dresseur (Aventure, plan 255). */
  private executeTrainerAction(
    trainer: PokemonInstance,
    action: Extract<Action, { kind: typeof ActionKind.UseItem | typeof ActionKind.ThrowBall }>,
  ): ActionResult {
    if (trainer.isTrainer !== true || this.turnState.hasActed) {
      return { success: false, events: [], error: ActionError.InvalidAction };
    }
    const events: BattleEvent[] = [];
    let captured: PokemonInstance | null = null;
    if (action.kind === ActionKind.UseItem) {
      const itemEvents = applyAdventureItem(
        this.state,
        trainer,
        action.itemId,
        action.targetPosition,
      );
      if (itemEvents === null) {
        return { success: false, events: [], error: ActionError.InvalidAction };
      }
      events.push(...itemEvents);
    } else {
      const thrown = throwAdventureBall(
        this.state,
        trainer,
        action.itemId,
        action.targetPosition,
        this.random,
      );
      if (thrown === null) {
        return { success: false, events: [], error: ActionError.InvalidAction };
      }
      events.push(...thrown.events);
      captured = thrown.captured;
      if (captured !== null) {
        captured.currentHp = 0;
        this.grid.setOccupant(captured.position, null);
      }
    }
    for (const event of events) {
      this.emit(event);
    }
    if (captured !== null) {
      this.handleKo(captured.id, events, Departure.Capture);
    }
    this.turnState.hasActed = true;
    // Un objet ou une ball engage le tour : le déplacement d'avant ne s'annule plus.
    this.preMoveSnapshot = null;
    return { success: true, events };
  }

  /**
   * Décompte des dresseurs à terre : chaque tour d'un adversaire vivant les rapproche du retour, à
   * tous leurs coups (TRAINER_HITS), sur leur case ou la case libre la plus proche (decision-1214).
   */
  private tickTrainerReturns(actorId: string, events: BattleEvent[]): void {
    const adventure = this.state.adventure;
    const actor = this.state.pokemon.get(actorId);
    if (adventure === undefined || actor === undefined) {
      return;
    }
    for (const [trainerId, remaining] of Object.entries(adventure.trainerKoCountdown)) {
      const trainer = this.state.pokemon.get(trainerId);
      if (
        trainer === undefined ||
        trainer.playerId === actor.playerId ||
        actor.isTrainer === true
      ) {
        continue;
      }
      if (remaining > 1) {
        adventure.trainerKoCountdown[trainerId] = remaining - 1;
        continue;
      }
      const tile = this.findFreeTileNear(trainer.position);
      if (tile === null) {
        continue;
      }
      delete adventure.trainerKoCountdown[trainerId];
      const previous = this.grid.getOccupant(trainer.position);
      if (previous === trainer.id) {
        this.grid.setOccupant(trainer.position, null);
      }
      trainer.position = tile;
      this.grid.setOccupant(tile, trainer.id);
      trainer.currentHp = TRAINER_HITS;
      trainer.statusEffects = [];
      trainer.volatileStatuses = [];
      this.chargeTimeTurnSystem.onPokemonRevived(trainer.id);
      const returned: BattleEvent = {
        type: BattleEventType.TrainerReturned,
        pokemonId: trainer.id,
        hp: trainer.currentHp,
        position: { ...tile },
      };
      this.emit(returned);
      events.push(returned);
    }
  }

  /** La case libre (sans occupant vivant) la plus proche, en anneaux de Manhattan croissants. */
  private findFreeTileNear(origin: Position): Position | null {
    const height = this.state.grid.length;
    const width = this.state.grid[0]?.length ?? 0;
    for (let radius = 0; radius < width + height; radius++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const rest = radius - Math.abs(dx);
        for (const dy of rest === 0 ? [0] : [-rest, rest]) {
          const position = { x: origin.x + dx, y: origin.y + dy };
          const tile = this.grid.getTile(position);
          if (tile === null || !isTerrainPassable(tile.terrain)) {
            continue;
          }
          const occupantId = this.grid.getOccupant(position);
          const occupant = occupantId === null ? undefined : this.state.pokemon.get(occupantId);
          if (occupant === undefined || occupant.currentHp <= 0) {
            return position;
          }
        }
      }
    }
    return null;
  }

  /**
   * A Pokémon leaves the battle: what it carried and what held on to it goes. Only a real K.O. wakes
   * what answers one; a captured Pokémon was not knocked out.
   */
  private handleKo(
    pokemonId: string,
    events: BattleEvent[],
    departure: Departure = Departure.Ko,
  ): void {
    const pokemon = this.state.pokemon.get(pokemonId);
    if (!pokemon) {
      return;
    }

    // Sacrifice family (plan 147): resolve Lien du Destin / Rancune while the KO'd mon still carries
    // its volatiles and `lastHitBy` (both cleared below). Read the killing-blow attribution once.
    const killedBy = departure === Departure.Capture ? undefined : pokemon.lastHitBy;
    const talentAtFall = effectiveAbilityId(pokemon);
    const hasDestinyBond = pokemon.volatileStatuses.some((v) => v.type === StatusType.DestinyBond);
    const hasGrudge = pokemon.volatileStatuses.some((v) => v.type === StatusType.Grudge);
    if (killedBy) {
      const killer = this.state.pokemon.get(killedBy.attackerId);
      // Rancune: permanently seal the killing move on its attacker (the attacker survives).
      if (hasGrudge && killer && killer.currentHp > 0) {
        const locked = killer.grudgeLockedMoveIds ?? [];
        if (!locked.includes(killedBy.moveId)) {
          killer.grudgeLockedMoveIds = [...locked, killedBy.moveId];
        }
        const grudgeEvent: BattleEvent = {
          type: BattleEventType.GrudgeTriggered,
          casterId: pokemonId,
          attackerId: killer.id,
          moveId: killedBy.moveId,
        };
        this.emit(grudgeEvent);
        events.push(grudgeEvent);
      }
      // Lien du Destin: drag the living killer down too (recursive KO). The "killer alive" guard also
      // prevents A↔B ping-pong: a mon already at 0 HP cannot be dragged again.
      if (hasDestinyBond && killer && killer.currentHp > 0) {
        const bondEvent: BattleEvent = {
          type: BattleEventType.DestinyBondTriggered,
          casterId: pokemonId,
          victimId: killer.id,
        };
        this.emit(bondEvent);
        events.push(bondEvent);
        killer.currentHp = 0;
        const koEvent: BattleEvent = {
          type: BattleEventType.PokemonKo,
          pokemonId: killer.id,
          countdownStart: 0,
        };
        this.emit(koEvent);
        events.push(koEvent);
        this.handleKo(killer.id, events);
      }
    }

    // Ghost clock: a KO'd mon that set environmental effects (weather / field zones) stays in the
    // CT scheduler so those durations keep counting down on its would-be turns (advanceTurn). Auras
    // (team barriers) die with their caster — removeAurasOfCaster below — so they grant no ghost.
    if (this.hasEnvironmentalEffectSetBy(pokemonId)) {
      this.chargeTimeTurnSystem.keepClockOf(pokemonId);
    } else {
      this.chargeTimeTurnSystem.onPokemonKO(pokemonId);
    }

    // Action clock (B3): record the faint for Retaliate ("ally fainted since my last action").
    if (departure !== Departure.Capture && pokemon.isTrainer !== true) {
      this.state.lastAllyFaintAtAction ??= {};
      this.state.lastAllyFaintAtAction[pokemon.playerId] = this.state.actionCounter ?? 0;
    }

    this.report(returnToStartingForm(pokemon), events);
    clearVolatileState(pokemon);

    for (const other of this.state.pokemon.values()) {
      const lifted = other.volatileStatuses.filter(
        ({ type, sourceId }) => ENDS_WITH_ITS_CASTER.has(type) && sourceId === pokemonId,
      );
      if (lifted.length === 0) {
        continue;
      }
      other.volatileStatuses = other.volatileStatuses.filter((status) => !lifted.includes(status));
      for (const { type } of lifted) {
        const removedEvent: BattleEvent = {
          type: BattleEventType.StatusRemoved,
          targetId: other.id,
          status: type,
        };
        this.emit(removedEvent);
        events.push(removedEvent);
      }
    }

    this.emitPositionLinkedChecks(events);

    const removedAuras = removeAurasOfCaster(this.state, pokemonId);
    for (const aura of removedAuras) {
      const dissipatedEvent: BattleEvent = {
        type: BattleEventType.AuraDissipated,
        casterId: pokemonId,
        kind: aura.kind,
        reason: AuraDissipatedReason.CasterKo,
      };
      this.emit(dissipatedEvent);
      events.push(dissipatedEvent);
    }

    const eliminatedEvent: BattleEvent = {
      type: BattleEventType.PokemonEliminated,
      pokemonId,
    };
    this.emit(eliminatedEvent);
    events.push(eliminatedEvent);

    if (departure === Departure.Ko) {
      if (pokemon.isTrainer !== true) {
        this.report(soulHeartBoosts(this.state, pokemonId), events);
      }
      const received = receiveTalent(
        this.state,
        pokemon,
        talentAtFall,
        this.abilityRegistry ?? undefined,
      );
      this.report(received, events);
      // An aura works from the moment it is received, a KO by poison included.
      if (received.length > 0) {
        this.emitPositionLinkedChecks(events);
      }
    }

    if (pokemon.isTrainer === true && this.state.adventure !== undefined) {
      const foes = [...this.state.pokemon.values()].filter(
        (other) => other.playerId !== pokemon.playerId && countsForSide(other),
      ).length;
      this.state.adventure.trainerKoCountdown[pokemonId] =
        Math.max(1, foes) * TRAINER_KO_TURNS_PER_FOE;
    }

    this.checkVictory();
  }

  /**
   * Verdict de fin de combat, RÉVISABLE tant que la résolution en cours n'est pas terminée
   * (plan 191).
   *
   * Avant ce plan, ce verdict était scellé ET émis au premier K.O. individuel, ce qui rendait le
   * match nul inatteignable : le premier combattant à tomber laissait l'autre camp seul vivant, et
   * le garde-fou qui suit ce `handleKo` sortait de la résolution avant que l'auto-K.O. du lanceur
   * (Explosion et compagnie) ait la moindre chance de s'appliquer.
   *
   * `battleOver` reste posé IMMÉDIATEMENT — les garde-fous de refus d'entrée en dépendent, et les
   * court-circuits de résolution conservent ainsi leur comportement partout où aucun auto-K.O. n'est
   * en attente. Seuls le verdict et son émission sont retardés jusqu'à `submitAction`, ce qui permet
   * à un second K.O. de la même résolution de le **dégrader** en nul.
   */
  private checkVictory(): void {
    const playersAlive = new Set<string>();
    for (const pokemon of this.state.pokemon.values()) {
      // Un dresseur debout ne fait pas durer un camp sans Pokémon (decision-1214).
      if (countsForSide(pokemon)) {
        playersAlive.add(pokemon.playerId);
      }
    }
    if (playersAlive.size > 1) {
      return;
    }

    // size 1 → ce joueur gagne ; size 0 → K.O. mutuel, match nul (`winnerId` null).
    const winnerId = playersAlive.size === 1 ? ([...playersAlive][0] as string) : null;
    if (this.pendingBattleEnd !== null) {
      // Révision : un verdict déjà pris ne peut que se DÉGRADER en nul, jamais changer de vainqueur.
      if (winnerId === null) {
        this.pendingBattleEnd = { winnerId: null };
      }
      return;
    }
    this.battleOver = true;
    this.pendingBattleEnd = { winnerId };
  }

  /**
   * Annonce les camps qui viennent de perdre leur dernier Pokemon (plan 210, lot D1).
   *
   * 🔴 **À la frontière de la résolution, et pas dans `checkVictory`**, pour la même raison que le
   * verdict (plan 191) : `checkVictory` tourne depuis `handleKo`, donc au MILIEU d'une résolution
   * qu'un effet ultérieur peut encore renverser. Annoncer là, c'était dire « tu as perdu » à un camp
   * que Vœu Soin ramène trois lignes plus loin — et démentir ensuite. Ici, tout ce qui pouvait
   * arriver pendant la résolution est arrivé.
   *
   * 🔴 **Toujours appelé AVANT `finalizeBattleEnd`**, aux deux frontières : le dernier camp tombé et
   * le vainqueur sont décidés au même instant, et un ordre inversé ferait annoncer une défaite après
   * la fin du combat.
   *
   * L'ordre des annonces suit l'ordre d'insertion de `state.pokemon`, identique sur tous les pairs
   * puisque l'état est construit par le même appel : les journaux des douze machines concordent.
   */
  private finalizeEliminations(events: BattleEvent[]): void {
    const standing = new Set<string>();
    const camps = new Set<string>();
    for (const pokemon of this.state.pokemon.values()) {
      camps.add(pokemon.playerId);
      if (countsForSide(pokemon)) {
        standing.add(pokemon.playerId);
      }
    }
    for (const playerId of this.announcedEliminations) {
      if (standing.has(playerId)) {
        this.announcedEliminations.delete(playerId);
      }
    }
    for (const playerId of camps) {
      if (standing.has(playerId) || this.announcedEliminations.has(playerId)) {
        continue;
      }
      this.announcedEliminations.add(playerId);
      const eliminatedEvent: BattleEvent = { type: BattleEventType.PlayerEliminated, playerId };
      this.emit(eliminatedEvent);
      events.push(eliminatedEvent);
    }
  }

  /**
   * Émet le verdict retardé, une fois et une seule, à la frontière de la résolution.
   *
   * Invariant : `BattleEnded` est émis **au plus une fois par combat**, et le journal ne montre
   * jamais un vainqueur qu'il faudrait ensuite corriger — c'est toute la raison du report.
   */
  private finalizeBattleEnd(events: BattleEvent[]): void {
    if (this.pendingBattleEnd === null) {
      return;
    }
    if (this.battleEndEmitted) {
      // L'invariant du §4 du plan 191, gardé et non seulement documenté : un verdict déjà émis ne
      // peut pas l'être une seconde fois, quel que soit le chemin qui a reposé un `pendingBattleEnd`.
      this.pendingBattleEnd = null;
      return;
    }
    const endEvent: BattleEvent = {
      type: BattleEventType.BattleEnded,
      winnerId: this.pendingBattleEnd.winnerId,
    };
    this.pendingBattleEnd = null;
    this.battleEndEmitted = true;
    this.emit(endEvent);
    events.push(endEvent);
  }

  /**
   * What places a mon in the turn order, its stages, its item and the wind left out: its base Speed, and
   * the share of tempo its status, its talent and the field give or take. For the AI.
   */
  getTurnOrderSpeed(pokemon: PokemonInstance): { baseSpeed: number; tempo: number } {
    return {
      baseSpeed: turnOrderBaseSpeed(pokemon),
      tempo: speedTempoMultiplier(speedTempoStages(this.speedContext(), pokemon)),
    };
  }

  private speedContext(): SpeedContext {
    return {
      state: this.state,
      abilityRegistry: this.abilityRegistry ?? undefined,
      itemRegistry: this.itemRegistry ?? undefined,
      statusRules: this.statusRules,
    };
  }

  /** The Speed the panel shows, its item left out. */
  getDisplaySpeed(pokemon: PokemonInstance): number {
    return speedWithoutItem(this.speedContext(), pokemon);
  }

  /** True if `setter` can replace the standing weather, whose setter is read as `asSeen` tells it. */
  canImposeWeather(
    setter: PokemonInstance,
    asSeen: (pokemon: PokemonInstance) => PokemonInstance,
  ): boolean {
    const rival = weatherSetter(this.state);
    return canImposeWeather(this.speedContext(), setter, rival && asSeen(rival));
  }

  private getCtGainForPokemon(pokemonId: string): number {
    const pokemon = this.state.pokemon.get(pokemonId);
    if (!pokemon) {
      return 0;
    }
    const baseStat = turnOrderBaseSpeed(pokemon);
    const stages = pokemon.statStages[StatName.Speed] ?? 0;
    // Trick Room ("Distorsion"): inside a zone the tempo is reflected — feed an inverted base Speed
    // (and inverted Speed stages) through the usual curve so slow mons act first while the gain stays
    // in the normal magnitude band (no zone-wide speed-up).
    const inDistortion = isInDistortionZone(this.state, pokemon.position);
    const base = inDistortion
      ? computeCtGain(invertedDistortionSpeed(baseStat), -stages)
      : computeCtGain(baseStat, stages);
    // Glissade, Délestage, paralysis and the like multiply the gain past the curve. The zone turns them
    // around too: the slowed act more often there.
    const speedStages = speedTempoStages(this.speedContext(), pokemon);
    const speedTempo = speedTempoMultiplier(inDistortion ? -speedStages : speedStages);
    // Vent Arrière (tailwind): a mon aligned with the wind gains ×1.5 tempo, applied AFTER the
    // Distorsion inversion so a mon both in a zone and aligned still gets the wind boost on its
    // (already inverted) gain.
    const windMultiplier = tailwindSpeedMultiplier(this.state, pokemon);
    // Zone Magique (magic-room) suppresses held-item effects while the holder stands inside it.
    const item = speedHeldItem(this.state, pokemon, this.itemRegistry);
    const modifier = item?.onCtGainModify?.({ pokemon }) ?? 1.0;
    return Math.round(base * speedTempo * windMultiplier * modifier);
  }

  /**
   * Charge Time cost a move would bill (plan 178) — the figure behind the UI's 5-step tempo gauge.
   *
   * `targetIds` is optional because the two callers know different things: the attack submenu has no
   * target picked yet, so it gets the base cost alone, while the confirm-phase forecast passes the
   * focused targets and gets the Pression surcharge folded in (it is per-target and stacks on an AoE
   * — see `computePressureBonus`). Never estimates a surcharge it cannot know.
   */
  /**
   * Contexte de puissance/précision d'un move pour un lanceur donné, SANS cible (plan 192).
   *
   * Même motif que {@link previewMoveCtCost} juste en dessous : l'infobulle a besoin d'un chiffre
   * que seul le moteur peut résoudre correctement (il détient le registre de talents, donc Cran et
   * les talents qui neutralisent la météo), et le faire passer par ici évite d'exposer ce registre.
   * Retourne `null` si le move ou le lanceur est inconnu.
   */
  previewCasterMoveContext(pokemonId: string, moveId: string): CasterMoveContext | null {
    const pokemon = this.state.pokemon.get(pokemonId);
    const move = this.moveRegistry.get(moveId);
    if (!pokemon || !move) {
      return null;
    }
    const shaped = this.shapedByCaster(pokemon, withUserFormType(move, pokemon));
    const converted = this.convertedByAbility(pokemon, shaped);
    const context = resolveCasterMoveContext(
      this.state,
      pokemon,
      withIonDelugeType(this.state, pokemon, converted),
      this.effectiveTypesOf(pokemon),
      this.abilityRegistry ?? undefined,
    );
    const abilityId = effectiveAbilityId(pokemon);
    return converted === shaped || abilityId === undefined
      ? context
      : { ...context, causes: [{ kind: "ability", abilityId }, ...context.causes] };
  }

  previewMoveCtCost(
    moveId: string,
    targetIds: readonly string[] = [],
  ): { base: number; pressureBonus: number; total: number } {
    const move = this.moveRegistry.get(moveId);
    if (!move) {
      return { base: CT_START, pressureBonus: 0, total: CT_START };
    }
    const base = this.moveCtBaseCost(this.state.pokemon.get(this.state.activePokemonId), move);
    const pressureBonus = this.pressureBonusOf(move, targetIds);
    return { base, pressureBonus, total: base + pressureBonus };
  }

  /** Pression (pressure): what the targets add to the cost of the active mon's move. */
  private pressureBonusOf(move: MoveDefinition, targetIds: readonly string[]): number {
    return targetIds.length === 0
      ? 0
      : computePressureBonus(
          this.state.activePokemonId,
          move,
          targetIds,
          this.state,
          this.abilityRegistry,
        );
  }

  /**
   * The Charge Time cost of `move` for `pokemon`, before any Pression surcharge: the move's own cost,
   * cut by Farceur (prankster) on a status move, raised by Frein (stall) on every move. Calling a move
   * that sets its own cost (Second Souffle) costs at least as much. Shared by the billing, its preview,
   * the timeline and the AI.
   */
  moveCtBaseCost(pokemon: PokemonInstance | undefined, move: MoveDefinition): number {
    const own = moveOwnCost(move);
    if (pokemon === undefined) {
      return own;
    }
    const base = Math.max(own, this.calledMoveOf(pokemon, move)?.ctCost ?? 0);
    const ability = this.abilityRegistry?.getForPokemon(pokemon);
    // Frein (stall): no priority bracket on the grid, so every move costs more CT.
    const allMoves = ability?.moveCtMultiplier ?? 1;
    const statusOnly =
      move.category === Category.Status ? (ability?.statusMoveCtMultiplier ?? 1) : 1;
    const conditional = ability?.moveCtMultiplierFor?.(pokemon, move) ?? 1;
    const multiplier = allMoves * statusOnly * conditional;
    return multiplier === 1 ? base : Math.floor(base * multiplier);
  }

  /**
   * The move `move` calls: the prepared one, or the one Photocopie is about to copy. Mimique's is
   * unknown until its target is picked.
   */
  private calledMoveOf(pokemon: PokemonInstance, move: MoveDefinition): MoveDefinition | undefined {
    const pending = pokemon.pendingCalledMove;
    if (pending?.sourceMoveId === move.id) {
      return this.moveRegistry.get(pending.calledMoveId);
    }
    return move.callMove === CallMoveSourceKind.GlobalLast && this.canCopyLastMove(pokemon.id)
      ? this.moveRegistry.get(this.state.lastMoveUsedGlobally ?? "")
      : undefined;
  }

  private computeCurrentMoveCost(): number {
    if (!this.turnState.hasActed || !this.turnState.lastMoveId) {
      return 0;
    }
    const move = this.moveRegistry.get(this.turnState.lastMoveId);
    return (
      this.turnState.lastMoveBaseCost +
      (move === undefined ? 0 : this.pressureBonusOf(move, this.turnState.lastTargetIds))
    );
  }

  private syncCtSnapshot(): void {
    if (this.chargeTimeTurnSystem) {
      this.state.ctSnapshot = this.chargeTimeTurnSystem.getCtSnapshot();
    }
  }

  predictCtTimeline(count: number, moveId?: string): CtTimelineEntry[] {
    if (count <= 0) {
      return [];
    }

    const activePokemonId = this.state.activePokemonId;
    if (!activePokemonId) {
      return [];
    }

    let actionCost: number;
    if (moveId === undefined) {
      actionCost = computeCtActionCost(
        this.turnState.hasMoved,
        this.turnState.hasActed,
        this.computeCurrentMoveCost(),
      );
    } else {
      const move = this.moveRegistry.get(moveId);
      const moveCost = move
        ? this.moveCtBaseCost(this.state.pokemon.get(activePokemonId), move)
        : CT_START;
      actionCost = computeCtActionCost(this.turnState.hasMoved, true, moveCost);
    }

    // Simulée sur une copie du planificateur : la frise suit exactement ses règles, cadence des
    // dresseurs comprise (plan 255).
    const simulation = this.chargeTimeTurnSystem.clone();
    // Dépit: a one-time tax on the next turn each of its victims ends.
    const taxes = new Map(
      [...this.state.pokemon.values()].map((mon) => [mon.id, mon.pendingCtPenalty ?? 0]),
    );
    const endTurnOf = (pokemonId: string, cost: number): void => {
      simulation.onActionComplete(pokemonId, cost + (taxes.get(pokemonId) ?? 0));
      taxes.delete(pokemonId);
    };
    endTurnOf(activePokemonId, actionCost);
    this.applyPendingOrder(simulation);
    for (const pokemon of this.state.pokemon.values()) {
      if (pokemon.currentHp <= 0) {
        simulation.onPokemonKO(pokemon.id);
      }
    }

    const result: CtTimelineEntry[] = [];
    while (result.length < count && simulation.hasActors()) {
      const nextId = simulation.getNextActorId();
      result.push({ pokemonId: nextId, ct: simulation.ctOf(nextId) });
      endTurnOf(nextId, CT_WAIT);
    }

    return result;
  }

  /**
   * Après Vous (after-you, plan 155) and À la Queue (quash) act before the next actor is picked. The
   * cost of the turn that just ended is already paid, so promoting the ally to max+1 makes it strictly
   * the next actor without disturbing anyone else's gauge.
   */
  private applyPendingOrder(ctSystem: ChargeTimeTurnSystem): void {
    const mons = [...this.state.pokemon.values()];
    for (const mon of mons) {
      if (mon.pendingCtPromotion === true) {
        ctSystem.promoteToImmediateNext(mon.id);
      }
    }
    for (const mon of mons) {
      if (mon.pendingCtDemotion === true) {
        ctSystem.demoteBehind(
          mon.id,
          mons.filter((other) => other.id !== mon.id && other.currentHp > 0).map(({ id }) => id),
        );
      }
    }
  }

  private advanceTurn(events: BattleEvent[]): void {
    const ctSystem = this.chargeTimeTurnSystem;

    // Gaz Inhibiteur (plan 163): refresh the r2 suppression each turn so it tracks movement and KOs.
    this.report(this.recomputeGasSuppression(), events);

    this.applyPendingOrder(ctSystem);
    for (const mon of this.state.pokemon.values()) {
      mon.pendingCtPromotion = undefined;
      mon.pendingCtDemotion = undefined;
    }

    const MAX_SKIP_ITERATIONS = 50;
    let iterations = 0;

    while (iterations < MAX_SKIP_ITERATIONS) {
      const nextPokemonId = ctSystem.getNextActorId();

      // Ghost clock: a KO'd mon still in the scheduler set persistent environmental effects
      // (weather / field zones). It never takes a turn — on its would-be turn we count its
      // durations down, pay a wait-sized CT cost, and drop it once nothing of its remains.
      const candidate = this.state.pokemon.get(nextPokemonId);
      if (candidate && candidate.currentHp <= 0) {
        this.tickGhostTurn(nextPokemonId, events);
        if (this.battleOver) {
          return;
        }
        ctSystem.onActionComplete(nextPokemonId, CT_WAIT);
        if (!this.hasEnvironmentalEffectSetBy(nextPokemonId)) {
          ctSystem.onPokemonKO(nextPokemonId);
        }
        this.syncCtSnapshot();
        iterations++;
        continue;
      }

      this.turnState = {
        hasMoved: false,
        hasActed: false,
        lastMoveId: null,
        lastMoveBaseCost: 0,
        lastTargetIds: [],
        hasWornLockIn: false,
      };
      this.preMoveSnapshot = null;
      this.restrictActions = false;
      this.confusedThisTurn = false;
      this.confusionChecked = false;
      this.flinchedThisTurn = false;

      this.tickTrainerReturns(nextPokemonId, events);

      this.state.activePokemonId = nextPokemonId;
      this.syncCtSnapshot();

      this.beginActorTurn(nextPokemonId);

      const turnStarted: BattleEvent = {
        type: BattleEventType.TurnStarted,
        pokemonId: nextPokemonId,
      };
      this.emit(turnStarted);
      events.push(turnStarted);

      this.emitFieldAbilityActivation(nextPokemonId, events);

      const startTurnResult = this.turnPipeline.executeStartTurn(nextPokemonId, this.state);
      for (const event of startTurnResult.events) {
        this.emit(event);
        events.push(event);
      }

      // Vol Magnétik (magnet-rise, plan 154): when levitation expires this start-turn, a mon left
      // standing over lava / deep water / hazards takes its tile's terrain NOW (mirror of Anti-Air),
      // so it can't use its own turn to walk off scot-free.
      for (const event of startTurnResult.events) {
        if (event.type === BattleEventType.MagnetRiseEnded) {
          const landed = this.state.pokemon.get(event.pokemonId);
          if (landed && landed.currentHp > 0 && !this.airborneAt(landed)) {
            this.applyGroundingTerrainTick(landed, events);
            if (this.battleOver) {
              return;
            }
          }
        }
      }

      if (startTurnResult.pokemonFainted) {
        this.handleKo(nextPokemonId, events);
        if (this.battleOver) {
          return;
        }
      }
      // Fainted from a tick, or from the tile it fell onto: the turn goes to the next mon.
      if ((this.state.pokemon.get(nextPokemonId)?.currentHp ?? 0) <= 0) {
        ctSystem.onActionComplete(nextPokemonId, CT_START);
        this.syncCtSnapshot();
        iterations++;
        continue;
      }
      this.settleStep(events);

      const isLovestruck = startTurnResult.events.some(
        (event) => event.type === BattleEventType.InfatuationTriggered,
      );
      if (
        startTurnResult.skipAction &&
        (isLovestruck ||
          !(this.canActWhileAsleep(nextPokemonId) || this.canActWhileFrozen(nextPokemonId)))
      ) {
        const skippedPokemon = this.state.pokemon.get(nextPokemonId);
        // Patience does not survive a lost turn: its user falls asleep, freezes, is lovestruck.
        if (skippedPokemon?.chargingMove?.stored !== undefined) {
          this.abandonCharge(skippedPokemon, events);
        }

        const skipEnded: BattleEvent = {
          type: BattleEventType.TurnEnded,
          pokemonId: nextPokemonId,
        };
        this.emit(skipEnded);
        events.push(skipEnded);

        // Action clock (B3): a skipped turn (sleep / freeze / infatuation) still consumes the
        // actor's turn, so stamp lastActedAtAction — otherwise its "since my last action" stamps
        // would stay stale and falsely trigger Avalanche / Revenge / Assurance later.
        if (skippedPokemon !== undefined) {
          skippedPokemon.lastActedAtAction = this.state.actionCounter ?? 0;
          skippedPokemon.previousTurnMoveId = undefined;
        }

        const endTurnStart = events.length;
        const endTurnResult = this.turnPipeline.executeEndTurn(nextPokemonId, this.state);
        for (const event of endTurnResult.events) {
          this.emit(event);
          events.push(event);
        }
        this.refreshFormsIfWeatherCleared(endTurnResult.events, events);
        this.handleEndTurnKos(endTurnResult.events, events);
        if (this.battleOver) {
          return;
        }

        this.runEndTurnHooks(nextPokemonId, events);
        if (this.battleOver) {
          return;
        }
        this.settleStatChanges(endTurnStart, events);
        this.restoreLoweredStats(events);
        this.settleStep(events);

        ctSystem.onActionComplete(nextPokemonId, CT_START);
        this.syncCtSnapshot();
        iterations++;
        continue;
      }

      if (startTurnResult.restrictActions) {
        this.restrictActions = true;
      }

      const nextPokemon = this.state.pokemon.get(nextPokemonId);
      if (nextPokemon) {
        this.processFlinch(nextPokemon, events);
        this.processConfusion(nextPokemon, events);
        this.confusionChecked = true;
      }

      break;
    }
  }

  /** Abri, Garde Large or Vigilance: this status move does nothing to `target`. */
  private stopsStatusMove(
    caster: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
    impact: Position,
  ): boolean {
    return (
      shieldAgainst(caster, target, move, impact, this.state) !== null ||
      isUnderCraftyShield(caster, target, move, impact, this.state)
    );
  }

  /** Corps Coloré and its likes keep this priority move away from `target`: what is announced, or `null`. */
  private priorityScreenOf(
    caster: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
    readsTargetAbility: boolean,
    readsHiddenGuards: boolean,
  ): BattleEvent[] | null {
    const guard = priorityGuardOf(
      this.state,
      this.abilityRegistry ?? undefined,
      caster,
      target,
      move,
    );
    if (
      guard === undefined ||
      !(
        readsHiddenGuards ||
        (readsTargetAbility && guard.id === target.id) ||
        guard.revealedAbility
      )
    ) {
      return null;
    }
    const abilityId = effectiveAbilityId(guard);
    return abilityId === undefined ? [] : [abilityActivatedOn(guard, caster, abilityId)];
  }

  /**
   * Requiem aims at its own user, so no target screens it: made a priority move by Farceur, it fails
   * whole when its aura would reach a foe under such a guard.
   */
  private perishAuraScreenOf(
    caster: PokemonInstance,
    move: MoveDefinition,
    readsAbilityOf: (mon: PokemonInstance) => boolean = () => true,
    readsHiddenGuards = true,
  ): BattleEvent[] | null {
    const aura = move.effects.find(
      (effect): effect is Extract<Effect, { kind: typeof EffectKind.PostPerishSong }> =>
        effect.kind === EffectKind.PostPerishSong,
    );
    if (aura === undefined) {
      return null;
    }
    for (const mon of this.state.pokemon.values()) {
      if (mon.currentHp > 0 && manhattanDistance(mon.position, caster.position) <= aura.radius) {
        const screen = this.priorityScreenOf(
          caster,
          mon,
          move,
          readsAbilityOf(mon),
          readsHiddenGuards,
        );
        if (screen !== null) {
          return screen;
        }
      }
    }
    return null;
  }

  /** Requiem would fail on a guard the AI can know of. Read-only. */
  isPerishAuraScreened(
    caster: PokemonInstance,
    move: MoveDefinition,
    knowsAbilityOf: (mon: PokemonInstance) => boolean,
  ): boolean {
    return this.perishAuraScreenOf(caster, move, knowsAbilityOf, false) !== null;
  }

  /**
   * Talents that take a target out of a move before the accuracy roll, or `null` when the
   * target stays in. Miroir Magik and the move Reflet Magik bounce an enemy's reflectable status move
   * (`bounces`), Farceur's status moves have no effect on a Dark-type enemy, Télépathe ignores an
   * ally's damaging move, Corps Coloré and its likes keep priority moves away from their side.
   */
  private screenTargetByAbility(
    caster: PokemonInstance,
    target: PokemonInstance,
    move: MoveDefinition,
    impact: Position,
    readsTargetAbility = true,
    /** False for a dry run: what a teammate of the target hides stays hidden. */
    readsHiddenGuards = true,
  ): { events: BattleEvent[]; bounces: boolean } | null {
    const registry = this.abilityRegistry ?? undefined;
    const targetAbility = readsTargetAbility
      ? resolveDefensiveAbility(registry, target, caster, move)
      : undefined;
    const isEnemy = target.playerId !== caster.playerId;
    const guarded = this.priorityScreenOf(
      caster,
      target,
      move,
      readsTargetAbility,
      readsHiddenGuards,
    );
    if (guarded !== null) {
      return { events: guarded, bounces: false };
    }

    if (move.category === Category.Status) {
      if (!isEnemy) {
        return null;
      }
      // A trap aimed at the ground lands on its tile: only a move aimed at a Pokemon bounces.
      // Abri and Vigilance stop it before it can bounce.
      if (
        move.flags?.reflectable === true &&
        move.targeting.kind !== TargetingKind.GroundTarget &&
        !this.stopsStatusMove(caster, target, move, impact)
      ) {
        if (target.volatileStatuses.some((volatile) => volatile.type === StatusType.MagicCoat)) {
          return {
            events: [
              {
                type: BattleEventType.MoveBounced,
                pokemonId: target.id,
                attackerId: caster.id,
                moveId: move.id,
              },
            ],
            bounces: true,
          };
        }
        if (targetAbility?.reflectsStatusMoves === true) {
          return { events: [abilityActivatedOn(target, caster, targetAbility.id)], bounces: true };
        }
      }
      if (
        registry?.getForPokemon(caster)?.statusMovesFailOnDark === true &&
        this.effectiveTypesOf(target).includes(PokemonType.Dark)
      ) {
        return {
          events: [
            { type: BattleEventType.DamageDealt, targetId: target.id, amount: 0, effectiveness: 0 },
          ],
          bounces: false,
        };
      }
      return null;
    }

    if (!isEnemy) {
      if (targetAbility?.ignoresAllyMoves === true) {
        return { events: [abilityActivatedOn(target, caster, targetAbility.id)], bounces: false };
      }
    }
    return null;
  }

  /**
   * Saisie (snatch): the enemy of `caster` waiting to steal this support move. Self-KO moves are left
   * alone: the thief would faint in the user's place.
   */
  private findSnatcher(caster: PokemonInstance, move: MoveDefinition): PokemonInstance | undefined {
    if (move.flags?.snatch !== true || move.selfKo === true) {
      return undefined;
    }
    return [...this.state.pokemon.values()].find(
      (candidate) =>
        candidate.currentHp > 0 &&
        candidate.playerId !== caster.playerId &&
        candidate.volatileStatuses.some((volatile) => volatile.type === StatusType.Snatching) &&
        manhattanDistance(candidate.position, caster.position) <= SNATCH_RADIUS &&
        this.meetsUsageConditions(candidate, move),
    );
  }

  /**
   * Danseuse: each holder around repeats the dance, aimed by `danceTargetsOf`. It plays it as its own:
   * the type of Danse Éveil and an Électrisation stay with the performer.
   */
  private playDancers(
    performer: PokemonInstance,
    performed: MoveDefinition,
    danceTargets: readonly PokemonInstance[],
    danceEvents: readonly BattleEvent[],
    events: BattleEvent[],
  ): void {
    const dance = this.moveRegistry.get(performed.id) ?? performed;
    for (const dancer of dancersAnswering(this.state, performer, dance, danceEvents)) {
      const own = this.resolveEffectiveMove(dancer, dance);
      const isSelfDance = own.targeting.kind === TargetingKind.Self;
      const aimed = isSelfDance ? [] : this.danceTargetsOf(dancer, performer, own, danceTargets);
      const [first] = aimed;
      if (
        this.battleOver ||
        dancer.currentHp <= 0 ||
        (!isSelfDance && first === undefined) ||
        this.isKeptFromDancing(dancer, own, events)
      ) {
        continue;
      }
      this.report([abilityActivatedOn(dancer, first ?? dancer, "dancer")], events);
      const exposed = aimed.filter((target) => {
        const screen = this.screenTargetByAbility(dancer, target, own, target.position);
        if (screen === null || screen.bounces) {
          return true;
        }
        this.report(screen.events, events);
        return false;
      });
      const reached = exposed.filter((target) => this.landsOn(dancer, target, own));
      if (reached.length > 0) {
        spendLockedOn(dancer);
      }
      const missed = exposed.filter((target) => !reached.includes(target));
      this.report(
        missed.map((target) => ({
          type: BattleEventType.MoveMissed,
          attackerId: dancer.id,
          targetId: target.id,
        })),
        events,
      );
      if (isSelfDance || reached.length > 0) {
        this.useBorrowedMove(
          dancer,
          reached,
          aimed.length > 1 ? withoutSecondStrike(own) : own,
          (first ?? dancer).position,
          events,
        );
      }
    }
  }

  /**
   * A status dance that sweeps (Danse-Folle) sweeps around the dancer, friends included. Any other is
   * aimed at the performer, or at the foes its performing teammate aimed at.
   */
  private danceTargetsOf(
    dancer: PokemonInstance,
    performer: PokemonInstance,
    dance: MoveDefinition,
    danceTargets: readonly PokemonInstance[],
  ): PokemonInstance[] {
    if (dance.category === Category.Status && dance.targeting.kind === TargetingKind.Zone) {
      return this.affectedTilesOf(dancer, dance, dancer.position).flatMap((tile) => {
        const mon = this.state.pokemon.get(this.grid.getOccupant(tile) ?? "");
        return mon === undefined || mon.id === dancer.id || mon.currentHp <= 0 ? [] : [mon];
      });
    }
    const aimed = dancer.playerId === performer.playerId ? danceTargets : [performer];
    return aimed.filter((mon) => mon.currentHp > 0 && mon.playerId !== dancer.playerId);
  }

  /**
   * What stops a move stops a repeated dance. Dancing out of its turn, the holder uses up none of it:
   * neither its fear, nor a turn of recharge, Provoc or confusion.
   */
  private isKeptFromDancing(
    dancer: PokemonInstance,
    dance: MoveDefinition,
    events: BattleEvent[],
  ): boolean {
    const volatileOf = (type: StatusType) =>
      dancer.volatileStatuses.find((status) => status.type === type);
    const isLockedElsewhere =
      dancer.chargingMove === undefined &&
      dancer.lockedMoveId !== undefined &&
      dancer.lockedMoveId !== dance.id;
    if (
      dancer.recharging === true ||
      isLockedElsewhere ||
      volatileOf(StatusType.Flinch) !== undefined ||
      volatileOf(StatusType.Disabled)?.moveId === dance.id ||
      (dance.category === Category.Status && volatileOf(StatusType.Taunted) !== undefined) ||
      collectImprisonedMoveIds(this.state, dancer.playerId).has(dance.id)
    ) {
      return true;
    }
    // As on its own turn, confusion only leads astray a dance aimed at somebody.
    const isAimed =
      dance.targeting.kind !== TargetingKind.Self && dance.targeting.kind !== TargetingKind.Zone;
    if (isAimed && volatileOf(StatusType.Confused) !== undefined && this.random() < 0.5) {
      this.report([{ type: BattleEventType.ConfusionTriggered, pokemonId: dancer.id }], events);
      return true;
    }
    const sourceId = volatileOf(StatusType.Infatuated)?.sourceId;
    const isInLove = sourceId !== undefined && this.state.pokemon.get(sourceId)?.currentHp !== 0;
    if (isInLove && this.random() < 0.5) {
      this.report(
        [{ type: BattleEventType.InfatuationTriggered, pokemonId: dancer.id, sourceId }],
        events,
      );
      return true;
    }
    // On the grid, paralysis stops the legs: only a dance that dashes (Danse Aquatique) needs them.
    return (
      dance.targeting.kind === TargetingKind.Dash &&
      dancer.statusEffects.some(({ type }) => type === StatusType.Paralyzed) &&
      this.random() < this.statusRules.paralysis.skipRate
    );
  }

  private snatchMove(
    snatcher: PokemonInstance,
    caster: PokemonInstance,
    move: MoveDefinition,
    targetPosition: Position,
    events: BattleEvent[],
  ): void {
    snatcher.volatileStatuses = snatcher.volatileStatuses.filter(
      (volatile) => volatile.type !== StatusType.Snatching,
    );
    const snatchedEvent: BattleEvent = {
      type: BattleEventType.MoveSnatched,
      snatcherId: snatcher.id,
      casterId: caster.id,
      moveId: move.id,
    };
    this.emit(snatchedEvent);
    events.push(snatchedEvent);
    const forAlly = move.targetsAlly === true || move.targetsAllyOrSelf === true;
    this.useBorrowedMove(snatcher, forAlly ? [snatcher] : [], move, targetPosition, events);
  }

  /**
   * `user` plays a move somebody else launched: bounced by Miroir Magik or Reflet Magik at its caster
   * alone, stolen by Saisie, or repeated by Danseuse, which rolls its accuracy first. It can't be
   * bounced or stolen again.
   */
  private useBorrowedMove(
    user: PokemonInstance,
    targets: PokemonInstance[],
    move: MoveDefinition,
    targetPosition: Position,
    events: BattleEvent[],
  ): void {
    const borrowed = processEffects({
      attacker: user,
      targets,
      move,
      state: this.state,
      typeChart: this.typeChart,
      attackerTypes: this.effectiveTypesOf(user),
      targetTypesMap: new Map(targets.map((target) => [target.id, this.effectiveTypesOf(target)])),
      typesOf: (other) => this.effectiveTypesOf(other),
      moveTypeOf: (id) => this.moveRegistry.get(id)?.type,
      targetPosition: { ...targetPosition },
      random: this.random,
      ...this.placementModifiers(user, targets, move, targetPosition),
      statusRules: this.statusRules,
      abilityRegistry: this.abilityRegistry ?? undefined,
      itemRegistry: this.itemRegistry ?? undefined,
    });
    for (const event of borrowed) {
      this.emit(event);
      events.push(event);
      if (event.type === BattleEventType.PokemonKo) {
        this.handleKo(event.pokemonId, events);
      }
    }
  }

  /** Tir Vif (quick-draw): Vive Griffe as a talent, drawn only on a turn that ended on an attack. */
  private drawsQuickly(pokemon: PokemonInstance): boolean {
    const chance = this.abilityRegistry?.getForPokemon(pokemon)?.attackCtHalveChance;
    const { hasActed, lastMoveId } = this.turnState;
    const move = hasActed && lastMoveId ? this.moveRegistry.get(lastMoveId) : undefined;
    return (
      chance !== undefined &&
      pokemon.currentHp > 0 &&
      move !== undefined &&
      move.category !== Category.Status &&
      this.random() < chance
    );
  }

  /** Charge the acting mon's CT for the action it just completed (move / move-only / wait). */
  private payCtActionCost(pokemonId: string, events: BattleEvent[]): void {
    const moveCost = this.computeCurrentMoveCost();
    let actionCost = computeCtActionCost(
      this.turnState.hasMoved,
      this.turnState.hasActed,
      moveCost,
    );

    const pokemon = this.state.pokemon.get(pokemonId);

    // Vive Griffe (quick-claw): a chance that this turn's cost is halved, drawn from the seeded
    // random so both peers agree. Not in the predicted timeline (it cannot know the draw).
    const item =
      pokemon?.heldItemId !== undefined && pokemon.currentHp > 0
        ? effectiveHeldItem(this.state, pokemon, this.itemRegistry)
        : undefined;
    // Baie Chérim (custap-berry): a pinch condition instead of a chance, and the berry is eaten.
    if (
      pokemon !== undefined &&
      item?.ctHalveWhen?.(pokemon) === true &&
      !(item.isBerry === true && areBerriesSuppressed(this.state, pokemon))
    ) {
      actionCost = Math.floor(actionCost / 2);
      consumeHeldItem(pokemon, { isBerry: item.isBerry === true });
      const custapEvents: BattleEvent[] = [
        {
          type: BattleEventType.HeldItemActivated,
          pokemonId: pokemon.id,
          itemId: item.id,
          targetIds: [pokemon.id],
        },
        { type: BattleEventType.HeldItemConsumed, pokemonId: pokemon.id, itemId: item.id },
      ];
      for (const event of this.withCheekPouch(custapEvents)) {
        this.emit(event);
        events.push(event);
      }
    } else if (
      pokemon !== undefined &&
      item?.ctHalveChance !== undefined &&
      this.random() < item.ctHalveChance
    ) {
      actionCost = Math.floor(actionCost / 2);
      const activated: BattleEvent = {
        type: BattleEventType.HeldItemActivated,
        pokemonId: pokemon.id,
        itemId: item.id,
        targetIds: [pokemon.id],
      };
      this.emit(activated);
      events.push(activated);
    } else if (pokemon !== undefined && this.drawsQuickly(pokemon)) {
      actionCost = Math.floor(actionCost / 2);
      const activated = abilityActivatedOn(pokemon, pokemon, "quick-draw");
      this.emit(activated);
      events.push(activated);
    }

    // Baie Mepo (leppa-berry): eaten after a costly turn, which then costs less. Tension blocks it.
    const refund = item?.ctRefundOnCostlyAction;
    if (
      pokemon !== undefined &&
      item !== undefined &&
      refund !== undefined &&
      actionCost >= refund.minCost &&
      !(item.isBerry === true && areBerriesSuppressed(this.state, pokemon))
    ) {
      actionCost -= refund.refund * berryPotency(pokemon);
      consumeHeldItem(pokemon, { isBerry: item.isBerry });
      const consumed: BattleEvent = {
        type: BattleEventType.HeldItemConsumed,
        pokemonId: pokemon.id,
        itemId: item.id,
      };
      for (const event of this.withCheekPouch([consumed])) {
        this.emit(event);
        events.push(event);
      }
    }

    // Dépit (spite): consume the one-shot CT tax on this mon's next completed action.
    if (pokemon?.pendingCtPenalty !== undefined) {
      actionCost += pokemon.pendingCtPenalty;
      pokemon.pendingCtPenalty = undefined;
    }

    this.chargeTimeTurnSystem.onActionComplete(pokemonId, actionCost);
    this.syncCtSnapshot();
  }

  /** True when this mon set an environmental effect still alive (weather it set, or a field zone). */
  private hasEnvironmentalEffectSetBy(pokemonId: string): boolean {
    const ownsWeather =
      this.state.weather !== Weather.None &&
      this.state.weatherTurnsRemaining > 0 &&
      this.state.weatherSetterPokemonId === pokemonId;
    const ownsField = this.state.fieldTerrains.some((zone) => zone.casterId === pokemonId);
    const ownsDistortion = this.state.distortionZones.some((zone) => zone.casterId === pokemonId);
    const ownsFieldGlobal = this.state.fieldGlobalZones.some((zone) => zone.casterId === pokemonId);
    const ownsTailwind = this.state.tailwind?.setterPokemonId === pokemonId;
    const ownsPendingStrike = this.state.pendingStrikes.some(
      (strike) => strike.casterId === pokemonId,
    );
    return (
      ownsWeather ||
      ownsField ||
      ownsDistortion ||
      ownsFieldGlobal ||
      ownsTailwind ||
      ownsPendingStrike
    );
  }

  /**
   * Resolves Prescience (future-sight) strikes owned by `pokemonId` on its turn (live or ghost):
   * counts each down by one and lands those reaching 0 as an AoE around the locked tile. Mutates HP
   * (done in the system), emits the strike + KO events, and runs KO cleanup. Returns early if the
   * battle ends from a landing KO.
   */
  private resolveFutureSightStrikes(pokemonId: string, events: BattleEvent[]): void {
    const landings = tickFutureSightStrikesForCaster(this.state, pokemonId, {
      typeChart: this.typeChart,
      pokemonTypesMap: this.pokemonTypesMap,
      random: this.random,
      abilityRegistry: this.abilityRegistry ?? undefined,
    });
    for (const landing of landings) {
      for (const shellEvent of landing.shellEvents) {
        this.emit(shellEvent);
        events.push(shellEvent);
      }
      const struck: BattleEvent = {
        type: BattleEventType.FutureSightStruck,
        casterId: landing.strike.casterId,
        tile: landing.strike.centerPosition,
        hits: landing.hits.map((hit) => ({
          pokemonId: hit.pokemonId,
          damage: hit.damage,
          fainted: hit.fainted,
        })),
      };
      this.emit(struck);
      events.push(struck);
      for (const hit of landing.hits) {
        if (!hit.fainted) {
          continue;
        }
        const koEvent: BattleEvent = {
          type: BattleEventType.PokemonKo,
          pokemonId: hit.pokemonId,
          countdownStart: 0,
        };
        this.emit(koEvent);
        events.push(koEvent);
        this.handleKo(hit.pokemonId, events);
      }
      if (this.battleOver) {
        return;
      }
    }
  }

  /**
   * Ghost turn (post-KO setter): count down the weather, wind and zones it set, emitting
   * the same expiry events the live pipeline would. Auras are never ghosted — they died at KO.
   */
  private tickGhostTurn(pokemonId: string, events: BattleEvent[]): void {
    if (this.state.weather !== Weather.None && this.state.weatherSetterPokemonId === pokemonId) {
      const weatherEvents = decrementWeatherTimer(this.state);
      for (const event of weatherEvents) {
        this.emit(event);
        events.push(event);
      }
      this.refreshFormsIfWeatherCleared(weatherEvents, events);
    }
    for (const entry of decrementFieldTerrainsTimer(this.state, pokemonId)) {
      const event: BattleEvent = {
        type: BattleEventType.FieldTerrainExpired,
        casterId: entry.casterId,
        kind: entry.kind,
      };
      this.emit(event);
      events.push(event);
    }
    for (const entry of decrementDistortionTimer(this.state, pokemonId)) {
      const event: BattleEvent = {
        type: BattleEventType.DistortionExpired,
        casterId: entry.casterId,
      };
      this.emit(event);
      events.push(event);
    }
    const { events: expiries } = fieldGlobalDecrementHandler(pokemonId, this.state);
    for (const event of [...expiries, ...tailwindDecrementHandler(pokemonId, this.state).events]) {
      this.emit(event);
      events.push(event);
    }
    // Prescience strikes owned by a KO'd caster keep landing on the caster's ghost turns.
    this.resolveFutureSightStrikes(pokemonId, events);
  }

  /** The lock of a Choice item, lifted with the move it holds: its holder is never stuck for good. */
  private applyChoiceLock(pokemon: PokemonInstance, moveId: string): void {
    const move = this.moveRegistry.get(moveId);
    if (move !== undefined && this.isSpentForGood(pokemon, move)) {
      pokemon.lockedMoveId = undefined;
      return;
    }
    if (pokemon.lockedMoveId !== undefined || pokemon.currentHp <= 0) {
      return;
    }
    const item = effectiveHeldItem(this.state, pokemon, this.itemRegistry);
    if (this.isLockedBy(pokemon, item)) {
      pokemon.lockedMoveId = moveId;
    }
  }

  private isLockedBy(pokemon: PokemonInstance, item: HeldItemDefinition | undefined): boolean {
    return (
      item?.onMoveLock?.() === true ||
      this.abilityRegistry?.getForPokemon(pokemon)?.locksMove === true
    );
  }

  /** The lock goes with the Choice item (Sabotage, Larcin) or the talent (Suc Digestif, Gaz Inhibiteur). */
  private dropLostChoiceLocks(): void {
    for (const mon of this.state.pokemon.values()) {
      const isLocked = mon.lockedMoveId !== undefined && mon.chargingMove === undefined;
      if (isLocked && !this.isLockedBy(mon, this.itemRegistry?.getForPokemon(mon))) {
        mon.lockedMoveId = undefined;
      }
    }
  }

  /** Zone Magique, Maladresse: the Choice item is still held, its lock only waits. */
  private isChoiceLockSuspended(pokemon: PokemonInstance): boolean {
    return (
      pokemon.chargingMove === undefined &&
      !this.isLockedBy(pokemon, effectiveHeldItem(this.state, pokemon, this.itemRegistry))
    );
  }
}

/**
 * Whose lost HP don't count for Repli Tactique: those who gave them away (Clonage, Balance…), and the
 * targets of a hit Sans Limite strengthens, which sets nothing off.
 */
function monIdsSparedWithdrawal(events: readonly BattleEvent[]): Set<string> {
  const sparedIds = new Set<string>();
  let sheerForceUserId: string | undefined;
  for (const event of events) {
    switch (event.type) {
      case BattleEventType.SubstitutePosted:
      case BattleEventType.BellyDrumUsed:
        sparedIds.add(event.pokemonId);
        break;
      case BattleEventType.Cursed:
        sparedIds.add(event.casterId);
        break;
      case BattleEventType.PainSplitApplied:
        sparedIds.add(event.casterId).add(event.targetId);
        break;
      case BattleEventType.AbilityActivated:
        if (event.abilityId === "sheer-force") {
          sheerForceUserId = event.pokemonId;
        } else if (event.abilityId === "dancer") {
          sheerForceUserId = undefined;
        }
        break;
      case BattleEventType.DamageDealt:
        if (
          event.isPaid === true ||
          (sheerForceUserId !== undefined && event.targetId !== sheerForceUserId)
        ) {
          sparedIds.add(event.targetId);
        }
        break;
      default:
        break;
    }
  }
  return sparedIds;
}

function isAboveHalf(pokemon: PokemonInstance): boolean {
  return pokemon.currentHp > pokemon.maxHp / 2;
}

function abilityActivatedOn(
  holder: PokemonInstance,
  caster: PokemonInstance,
  abilityId: string,
): BattleEvent {
  return {
    type: BattleEventType.AbilityActivated,
    pokemonId: holder.id,
    abilityId,
    targetIds: [caster.id],
  };
}
