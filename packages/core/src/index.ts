export * from "./adventure/index";
export {
  DEFAULT_AI_DIFFICULTY,
  EASY_PROFILE,
  HARD_PROFILE,
  MEDIUM_PROFILE,
  profileForDifficulty,
  resolveAiDifficulty,
} from "./ai/ai-profiles";
export { createHealingGuard, type HealingGuard } from "./ai/healing-guard";
export { pickAggressiveAction, pickRandomAction } from "./ai/index";
export { createRepetitionGuard, type RepetitionGuard } from "./ai/repetition-guard";
export { isSamePlay, pickScoredAction } from "./ai/scored-ai";
export { AbilityHandlerRegistry } from "./battle/ability-handler-registry";
export { abilityShieldBlock, holdsAbilityShield } from "./battle/ability-shield";
export { ballCaptureChance, countsForSide } from "./battle/adventure-actions";
export { applyStatStage } from "./battle/apply-stat-stage";
export {
  AURA_DEFAULT_DURATION,
  AURA_EXTENDED_DURATION,
  AURA_RADIUS,
  auraDurationForCaster,
  breaksScreens,
  computeBrickBreakInteraction,
  computeScreenMultiplier,
  decrementAurasTimer,
  findActiveAurasProtectingTarget,
  findAurasByCaster,
  isProtectedFromStatDecrease,
  isProtectedFromStatus,
  isWithinAuraRadius,
  manhattanDistance,
  postAura,
  removeAurasOfCaster,
  removeDamageScreens,
} from "./battle/aura-system";
export { BattleEngine, SNATCH_RADIUS } from "./battle/BattleEngine";
export {
  buildBattleForms,
  changeBattleForm,
  formsTurnedBy,
  startingDefinitionId,
  turnBattleForm,
} from "./battle/battle-form";
export { berryPotency } from "./battle/berry-potency";
export { canSufferStatus } from "./battle/can-suffer-status";
export {
  CT_SLOWEST_MOVE,
  CT_TEMPO_MAX,
  CT_THRESHOLD,
  CT_WAIT,
  computeMoveCost,
  ctTempoOfCost,
  moveOwnCost,
} from "./battle/ct-costs";
export {
  type CasterMoveContext,
  resolveCasterMoveContext,
} from "./battle/damage-context";
export { WIDE_GUARD_ALLY_RADIUS } from "./battle/defense-check";
export { tryDestinyKnot } from "./battle/destiny-knot";
export { type DisplayStat, effectiveDisplayStat } from "./battle/display-stat";
export {
  DISTORTION_DEFAULT_DURATION,
  DISTORTION_RADIUS,
  DISTORTION_SPEED_PIVOT,
  invertedDistortionSpeed,
  isInDistortionZone,
  postDistortion,
} from "./battle/distortion-system";
export {
  getEffectivePowerFloor,
  resolveDynamicPower,
  TARGET_HP_SCALED_DEFAULT_MAX,
} from "./battle/dynamic-power-system";
export type { EffectContext, EffectHandler, TypeChart } from "./battle/effect-handler-registry";
export { EffectHandlerRegistry } from "./battle/effect-handler-registry";
export { createDefaultEffectRegistry } from "./battle/effect-processor";
export { carriedAbilityId, effectiveAbilityId } from "./battle/effective-ability";
export { effectiveCombatStats } from "./battle/effective-combat-stats";
export { isEffectivelyFlying, resolveBaseTypes } from "./battle/effective-flying";
export { areOppositeGenders, effectiveGender } from "./battle/effective-gender";
export { effectiveHeldItem } from "./battle/effective-held-item";
export { effectiveMoveIds } from "./battle/effective-move-ids";
export {
  floatsOnLiquid,
  getEntryHazardsAt,
  HAZARD_REMOVAL_RADIUS,
  isGroundedOnlyHazard,
  maxLayersFor,
  postEntryHazard,
  removeEntryHazardsNear,
  sinksInLiquid,
} from "./battle/entry-hazard-system";
export {
  FIELD_GLOBAL_DEFAULT_DURATION,
  FIELD_GLOBAL_RADIUS,
  GRAVITY_ACCURACY_MULTIPLIER,
  isAirborneMove,
  isEffectivelyGrounded,
  isHeldItemSuppressed,
  isInFieldGlobalZone,
  postFieldGlobalZone,
} from "./battle/field-global-system";
export {
  FIELD_TERRAIN_RADIUS,
  getActiveZonesOfKind,
  getFieldTerrainAt,
  isOnFieldTerrain,
  postFieldTerrain,
} from "./battle/field-terrain-system";
export { fightersOf } from "./battle/fighters";
export { shrugsOffAddedFlinch } from "./battle/flinch-guard";
export { isHome } from "./battle/forced-teleport";
export { applyAbilityChange } from "./battle/handlers/ability-manip/apply-ability-change";
export { isAbilityUncopyable } from "./battle/handlers/ability-manip/is-ability-uncopyable";
export { isAbilityUntransferable } from "./battle/handlers/ability-manip/is-ability-untransferable";
export { applyStageWrite } from "./battle/handlers/stat-manip/apply-stage-write";
export { resetStatStages } from "./battle/handlers/stat-manip/reset-stat-stages";
export { abilityLeftByCopy, applyTransform } from "./battle/handlers/transform/apply-transform";
export { applyTypeOverride } from "./battle/handlers/type-change/apply-type-override";
export { isHealBlocked } from "./battle/heal-block-system";
export { canTraverse } from "./battle/height-traversal";
export { HeldItemHandlerRegistry } from "./battle/held-item-handler-registry";
export { isHeldItemLocked } from "./battle/held-item-lock";
export {
  consumeHeldItem,
  pickUpSpentItem,
  recycleConsumedItem,
  stealHeldItem,
} from "./battle/held-item-transfer";
export { hitsDefense } from "./battle/hits-defense";
export { inflictAbilityStatus } from "./battle/inflict-ability-status";
export { ION_DELUGE_RADIUS, isShroudedInPlasma } from "./battle/ion-deluge";
export { metronomeDamageMultiplier, pendingMetronomeSteps } from "./battle/metronome-streak";
export {
  applyNatureModifier,
  getNatureEffect,
  NATURE_BOOST_MULTIPLIER,
  NATURE_LOWER_MULTIPLIER,
} from "./battle/nature-modifier";
export type { OhkoImmunity } from "./battle/ohko";
export { applyOpponentStatDrop } from "./battle/opponent-stat-drop";
export type { PlacementResult } from "./battle/PlacementPhase";
export { PlacementError, PlacementPhase } from "./battle/PlacementPhase";
export { isDamageRecoil } from "./battle/paid-recoil";
export { settleParadoxStat } from "./battle/paradox-boost";
export { paysLifeOrb, silencesAfterEffects } from "./battle/pays-life-orb";
export { isImmuneToPowderMove } from "./battle/powder-immunity";
export { takesSetLoss } from "./battle/pressure";
export type { EngineFactory } from "./battle/replay-runner";
export { dueForfeit, type ReplayActionObserver, runReplay } from "./battle/replay-runner";
export { restoreHp } from "./battle/restore-hp";
export { rollGender } from "./battle/roll-gender";
export { rollNature } from "./battle/roll-nature";
export { isSecondaryEffect, moveHasSecondaryEffect } from "./battle/secondary-effect";
export {
  computeCombatStats,
  computeStatAtLevel,
  DEFAULT_BATTLE_LEVEL,
} from "./battle/stat-calculator";
export { withStatOrigin } from "./battle/stat-change-origin";
export { computeMovement, getEffectiveStat, isMajorStatus } from "./battle/stat-modifier";
export { validateStatSpread } from "./battle/stat-spread-validator";
export {
  battleStateChecksum,
  CHECKSUM_FLOAT_DIGITS,
  canonicalize,
  canonicalizeBattleState,
  checksumOf,
} from "./battle/state-checksum";
export { BIDE_WAIT_TURNS } from "./battle/stored-damage";
export {
  acrossCloneWear,
  freshCloneHp,
  hasSubstitute,
  ownLossOf,
} from "./battle/substitute-system";
export { summonWeather } from "./battle/summon-weather";
export {
  setTailwind,
  TAILWIND_DEFAULT_DURATION,
  TAILWIND_SPEED_MULTIPLIER,
  tailwindSpeedMultiplier,
} from "./battle/tailwind-system";
export { validateTeamSelection } from "./battle/team-validator";
export {
  getMovementFactor,
  getTerrainBonusType,
  getTerrainDotFraction,
  getTerrainImmuneTypes,
  getTerrainStatusOnStop,
} from "./battle/terrain-effects";
export type { PhaseHandler, PhaseResult } from "./battle/turn-pipeline";
export { TurnPipeline } from "./battle/turn-pipeline";
export {
  isUnderNoSleepAura,
  isUproarLocked,
  UPROAR_AURA_RADIUS,
} from "./battle/uproar-aura";
export type { ValidationResult } from "./battle/validate";
export { validateBattleData } from "./battle/validate";
export { validateMapDefinition } from "./battle/validate-map";
export { setVisualForm } from "./battle/visual-form";
export {
  applyWeatherWar,
  clearWeather,
  computeWeatherDamage,
  decrementWeatherTimer,
  effectiveWeather,
  effectiveWeatherTurns,
  getWeatherAccuracyOverride,
  getWeatherBallBp,
  getWeatherBallType,
  getWeatherBpModifier,
  getWeatherDefenseStatBoost,
  hasSuppressWeatherActive,
  isWeatherDamageImmune,
  setWeather,
  shouldBlockFreezeInSun,
  WEATHER_DAMAGE_FRACTION,
  WEATHER_DEFAULT_DURATION,
  WEATHER_EXTENDED_DURATION,
  weatherDealsDamage,
} from "./battle/weather-system";
export * from "./enums/index";
export { Grid } from "./grid/Grid";
export { hasLineOfSight } from "./grid/line-of-sight";
export type { TargetingMoveContext } from "./grid/targeting";
export {
  resolveBlastEpicenter,
  resolveBlastImpactTile,
  resolveTargeting,
} from "./grid/targeting";
export {
  enumerateHitAndRunRetreatTiles,
  isValidHitAndRunRetreat,
} from "./grid/validate-hit-and-run-retreat";
export * from "./team/index";
export { Arrival } from "./types/arrival";
export {
  AbilityChangeReason,
  AuraDissipatedReason,
  ProtectionReason,
  StatChangeOrigin,
  SubstituteFailedReason,
  TypeChangeReason,
} from "./types/battle-event";
export type * from "./types/index";
export type { NatureEffect } from "./types/nature-effect";
export type { SemiInvulnerableDisplay } from "./types/semi-invulnerable-display";
export { SemiInvulnerableState } from "./types/semi-invulnerable-state";
export { SP_PER_STAT_MAX, SP_TOTAL_MAX } from "./types/stat-spread";
export { DEFAULT_STATUS_RULES } from "./types/status-rules";
export * from "./utils/index";
