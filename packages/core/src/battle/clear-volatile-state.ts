import { StatName } from "../enums/stat-name";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveBaseSpeed } from "./effective-base-speed";
import { computeMovement } from "./stat-modifier";

type OptionalField = {
  [Field in keyof PokemonInstance]-?: undefined extends PokemonInstance[Field] ? Field : never;
}[keyof PokemonInstance];

/** What a mon keeps through a K.O.; everything else it had goes. A new field has to pick its side. */
const OUTLIVES_KO: Record<OptionalField, boolean> = {
  // Who it is, what it holds, and what counts for the whole battle.
  spawnPosition: true,
  isTrainer: true,
  displayName: true,
  portraitId: true,
  catchRate: true,
  statSpread: true,
  abilityId: true,
  heldItemId: true,
  lockedHeldItemIds: true,
  formId: true,
  battleForms: true,
  megaEvolution: true,
  consumedItemId: true,
  ateBerryThisBattle: true,
  hasRevivedAlly: true,
  timesHit: true,

  abilityFirstTriggered: false,
  // Read off its item and the field: the engine works it out again.
  abilityShieldJammed: false,
  abilityIdOverride: false,
  abilitySuppressed: false,
  abilitySuppressedByGas: false,
  abilityTurnCounter: false,
  addedType: false,
  arenaTrapped: false,
  // Set by whoever brings it back: it arrives anew.
  arrival: false,
  // Back in its starting form, shell included (plan 314).
  disguiseBroken: false,
  iceFaceBroken: false,
  awaitsSnow: false,
  hasLeftHome: false,
  attackStatOverride: false,
  chargingMove: false,
  chewedBerry: false,
  critStageBoost: false,
  defenseStatOverride: false,
  drowsyTurns: false,
  focusInterrupted: false,
  grudgeLockedMoveIds: false,
  guaranteedCritArmed: false,
  hasAbsorbedFire: false,
  hasFreshStatBoost: false,
  hasFreshStatDrop: false,
  hasMadeLastStand: false,
  helpingHand: false,
  justSpentItemId: false,
  lastActedAtAction: false,
  lastDamagedAtAction: false,
  lastDamagedByEnemyAtAction: false,
  lastHitBy: false,
  lastMoveFailed: false,
  lastOffensiveActionAtAction: false,
  lastUsedMoveId: false,
  lockedMoveId: false,
  lockInMoveId: false,
  lockInTurnsRemaining: false,
  magnetRiseTurns: false,
  metronomeStreak: false,
  micleBoost: false,
  movedThisTurn: false,
  paradoxStat: false,
  pendingCalledMove: false,
  pendingCtDemotion: false,
  pendingCtPenalty: false,
  pendingCtPromotion: false,
  pendingWish: false,
  perishAura: false,
  previousTurnMoveId: false,
  quashedAtAction: false,
  revealedAbility: false,
  revealedItem: false,
  revealedTopMove: false,
  rolloutStreak: false,
  semiInvulnerableState: false,
  shellTrapArmed: false,
  smackedDown: false,
  spAttackStatOverride: false,
  spDefenseStatOverride: false,
  speedStatOverride: false,
  stockpileCount: false,
  stockpileDefBoost: false,
  stockpileSpDefBoost: false,
  substituteHp: false,
  transformState: false,
  typeOverride: false,
  unburdenActive: false,
  usedDefenseCurl: false,
  usedMinimize: false,
  usedMoveIds: false,
  weightReduction: false,
};

const FIELDS_LOST = (Object.keys(OUTLIVES_KO) as OptionalField[]).filter(
  (field) => !OUTLIVES_KO[field],
);

/** Nectar Mielleux and Synergie work once per battle, a K.O. in between included. */
const ONCE_PER_BATTLE_ABILITY_IDS: ReadonlySet<string | undefined> = new Set([
  "supersweet-syrup",
  "battle-bond",
]);

/**
 * Wipe all that a K.O. ends: statuses, stages, locks, streaks, overrides. Called when a mon falls, and
 * again when it is raised, since the action that felled it still writes on it afterwards.
 */
export function clearVolatileState(pokemon: PokemonInstance): void {
  const { abilityFirstTriggered } = pokemon;
  for (const field of FIELDS_LOST) {
    pokemon[field] = undefined;
  }
  if (ONCE_PER_BATTLE_ABILITY_IDS.has(pokemon.abilityId)) {
    pokemon.abilityFirstTriggered = abilityFirstTriggered;
  }
  pokemon.activeDefense = null;
  pokemon.lastEndureAtAction = null;
  pokemon.recharging = false;
  pokemon.toxicCounter = 0;
  pokemon.statusEffects = [];
  pokemon.volatileStatuses = [];
  for (const stat of Object.values(StatName)) {
    pokemon.statStages[stat] = 0;
  }
  pokemon.derivedStats.movement = computeMovement(effectiveBaseSpeed(pokemon), 0);
}
