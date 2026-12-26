import { trainerDamage } from "../adventure/battle/adventure-battle-state";
import { holdsAbilityShield } from "../battle/ability-shield";
import {
  auraCastersNear,
  breaksScreens,
  computeBrickBreakInteraction,
  findAurasByCaster,
  isWithinAuraRadius,
} from "../battle/aura-system";
import type { BattleEngine } from "../battle/BattleEngine";
import { effectConditionHolds } from "../battle/condition-eval";
import { CT_SLOWEST_MOVE } from "../battle/ct-costs";
import { isStifling } from "../battle/damp-system";
import { DISTORTION_RADIUS, isInDistortionZone } from "../battle/distortion-system";
import { getEffectivePowerFloor } from "../battle/dynamic-power-system";
import { effectiveAbilityId } from "../battle/effective-ability";
import { effectiveBaseSpeed } from "../battle/effective-base-speed";
import { effectiveCombatStats } from "../battle/effective-combat-stats";
import { isAirborneAt, terrainTypesAt } from "../battle/effective-flying";
import { effectiveGender } from "../battle/effective-gender";
import { effectiveMoveIds } from "../battle/effective-move-ids";
import { maxLayersFor, sinksInLiquid } from "../battle/entry-hazard-system";
import { FacingZone, getFacingZone, getOppositeDirection } from "../battle/facing-modifier";
import {
  FIELD_GLOBAL_RADIUS,
  isHeldItemSuppressed,
  isInFieldGlobalZone,
} from "../battle/field-global-system";
import { FIELD_TERRAIN_RADIUS, getFieldTerrainAt } from "../battle/field-terrain-system";
import { hasStrikeOnTile } from "../battle/future-sight-system";
import { TRANSFERABLE_STATS } from "../battle/handlers/baton-pass-stats";
import { healByTargetStatAmount } from "../battle/handlers/handle-heal-by-target-stat";
import { MAX_STOCKPILE_LAYERS } from "../battle/handlers/stockpile/handle-stockpile";
import { swallowHealPercent } from "../battle/handlers/stockpile/handle-swallow-heal";
import { happenedSinceLastAction } from "../battle/happened-since-last-action";
import { isHealBlocked } from "../battle/heal-block-system";
import { healTargetShare } from "../battle/heal-target-share";
import { isHeldItemLocked } from "../battle/held-item-lock";
import { isBindingStatus } from "../battle/is-binding-status";
import { isPaidRecoil } from "../battle/paid-recoil";
import { isOffensiveMove } from "../battle/pressure";
import { isSaltedBy, saltShare } from "../battle/salt-share";
import { isSecondaryEffect } from "../battle/secondary-effect";
import { shieldOf } from "../battle/shields";
import { isRest } from "../battle/sleep-eligibility";
import { clampStages, isMajorStatus } from "../battle/stat-modifier";
import { hasSubstitute, ownLossOf, shouldSubstituteBlock } from "../battle/substitute-system";
import { hasJustAttacked, isKnownToLackRequirement } from "../battle/target-requirement";
import { isTerrainImmune } from "../battle/terrain-effects";
import { isFrozen, thawsWhatItWounds } from "../battle/thaw";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { CallMoveSourceKind } from "../enums/call-move-source-kind";
import { ChargeReaction } from "../enums/charge-reaction";
import { DefensiveKind } from "../enums/defensive-kind";
import { DynamicPowerKind } from "../enums/dynamic-power-kind";
import { EffectKind } from "../enums/effect-kind";
import { EffectTarget } from "../enums/effect-target";
import type { EntryHazardKind } from "../enums/entry-hazard-kind";
import { FieldGlobalKind } from "../enums/field-global-kind";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { HeldItemTypeSource } from "../enums/held-item-type-source";
import { PokemonGender } from "../enums/pokemon-gender";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { TargetingKind } from "../enums/targeting-kind";
import { TerrainType } from "../enums/terrain-type";
import type { Action } from "../types/action";
import type { AiProfile } from "../types/ai-profile";
import type { BattleState } from "../types/battle-state";
import type { DamageEstimate } from "../types/damage-estimate";
import type { Effect } from "../types/effect";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { directionFromTo } from "../utils/direction";
import { manhattanDistance } from "../utils/manhattan-distance";
import { abovePassing, FACING_THE_FOE, JUST_ABOVE_PASSING, UNTOUCHED_FROM } from "./above-passing";
import { campBiasFactors, campFactorOf } from "./camp-bias";
import { exchangeBetween } from "./exchange";
import {
  type FormReader,
  foeFormWorth,
  healedFormWorth,
  ownFormWorth,
  spitShare,
} from "./form-value";
import {
  asKnown,
  estimateKnownDamage,
  knownAbilityId,
  knownCloneHp,
  knownHeldItemId,
  withFoesAsKnown,
} from "./hidden-info";
import { isWorthMegaEvolving } from "./mega-value";
import { moveAsPlayed } from "./move-as-played";
import { getMoveMaxReach } from "./move-reach";
import { readNaiveDamage } from "./naive-damage";
import { BATTLE_STAT_STAGE_NAMES } from "./stat-stage-names";
import {
  abilityCopyValue,
  abilityNeutralizeValue,
  anyEnemyCanReachHidden,
  anyEnemyCanStrike,
  anyEnemyPhysicalStriker,
  bestEnemyDamageAgainst,
  bestGroundThreatFraction,
  enemyHasStatDecreaseMoveInRange,
  enemyHasStatusMoveInRange,
  highestThreatEnemy,
  isHealthyTarget,
  isImmuneToMoveType,
  isKnownToBeWasted,
  lastMoveIsLowValue,
  lastMoveIsThreat,
  occupantAt,
  statusMoveRatio,
  survivesLethalHit,
  worstBlowAgainst,
  wouldKoUs,
} from "./threat-detection";
import { weatherAdvantage } from "./weather-advantage";

const DANGEROUS_TERRAINS: ReadonlySet<TerrainType> = new Set([
  TerrainType.Magma,
  TerrainType.Lava,
  TerrainType.Swamp,
]);
const DANGEROUS_TERRAIN_PENALTY = 8;
/** What a two-turn attack keeps of its worth as it winds up: the foe in reach has a turn to step away. */
const WIND_UP_WORTH = 0.5;
/** The same out of reach in the air or underground, for a mon that would be knocked out otherwise. */
const SHELTERED_WIND_UP_WORTH = 0.9;
/**
 * The swamp only slows and poisons: worth a detour, never a wait. Counted in steps towards the foe and
 * kept under one, or a belt of swamp between two teams (Tourbière) leaves both passing their turns.
 */
const SWAMP_PENALTY_IN_STEPS = 0.5;

/**
 * Objets à fort impact tactique dont la manipulation (Sabotage / Tour de Magie / Passe-Passe / Gaz
 * Corrosif) vaut nettement plus que la moyenne (heuristique fine plan 142). Priver l'ennemi d'un objet
 * de survie (Ceinture Force, Bandana), d'un item Choix, d'un boost offensif (Orbe Vie) ou de sustain
 * (Restes) change réellement l'échange ; les catch-all « toute baie » (`-berry`, réactif/consommable)
 * comptent aussi. Les objets passifs stat-sticks (Charbon, Cape Noire…) restent au bonus générique.
 */
const HIGH_VALUE_MANIP_TARGET_ITEMS: ReadonlySet<HeldItemId> = new Set([
  HeldItemId.FocusSash,
  HeldItemId.FocusBand,
  HeldItemId.Leftovers,
  HeldItemId.BlackSludge,
  HeldItemId.LifeOrb,
  HeldItemId.ChoiceBand,
  HeldItemId.ChoiceSpecs,
  HeldItemId.ChoiceScarf,
  HeldItemId.AssaultVest,
  HeldItemId.Eviolite,
  HeldItemId.ToxicOrb,
  HeldItemId.FlameOrb,
]);
const HIGH_VALUE_MANIP_MULTIPLIER = 2;

/** True si retirer/échanger cet objet à l'ennemi a une valeur tactique supérieure à la moyenne. */
function isHighValueManipTarget(itemId: HeldItemId): boolean {
  return HIGH_VALUE_MANIP_TARGET_ITEMS.has(itemId) || itemId.endsWith("-berry");
}

/**
 * CT-aware scoring (plan 165). Coût CT de référence = coût minimum d'un move (500). Le facteur tempo
 * `min(1, CT_REFERENCE_COST / ctCost)` pénalise les moves lents (cost > 500) sans jamais bonifier les
 * rapides (pas d'inflation de score). Appliqué au chemin générique de dégâts/statut de `scoreUseMove`,
 * SAUF quand le move sécurise un KO (dégât direct ou ring-out létal) : un KO retire une menace
 * définitivement (step-change) et garde sa pleine valeur quel que soit le coût. `damageScore × factor`
 * reste ∝ dégâts-par-CT — les gros moves ne sont pas injustement pénalisés (leurs dégâts supérieurs sont
 * déjà dans `damageScore`).
 */
const CT_REFERENCE_COST = 500;

/** Portée à laquelle Patience rend ses coups. */
const BIDE_REACH = 3;
/** Ce que vaut l'attente de Patience, en part d'un K.O. : moins qu'une bonne attaque. */
const BIDE_WAIT_SHARE = 0.15;

/**
 * Applique le facteur tempo CT au score d'un move offensif générique. Les scores nuls/négatifs (friendly
 * fire, garde-fous) et les moves qui sécurisent un KO ne sont jamais re-scalés. Voir `CT_REFERENCE_COST`.
 */
function applyCtWeight(score: number, securesKo: boolean, ctCost: number): number {
  if (securesKo || score <= 0) {
    return score;
  }
  const ctFactor = Math.min(1, CT_REFERENCE_COST / ctCost);
  return score * ctFactor;
}

/**
 * Part de `killPotential` que vaut une cible à l'agonie, pour la capacité `focusFire`.
 *
 * 0,4 : assez pour départager deux cibles à dégâts comparables — ce qui est le but — sans approcher
 * le crédit d'un K.O. réel (`killPotential` plein), qui doit rester le choix dominant quand il est
 * disponible.
 */
const FOCUS_FIRE_SHARE = 0.4;

/**
 * Multiplicateur d'un setup quand une attaque porte déjà : on renonce à frapper pour se préparer.
 *
 * 0,4 — assez bas pour qu'une attaque même médiocre passe devant, assez haut pour qu'un setup
 * vraiment décisif (Danse-Lames sur un balayeur) reste jouable.
 */
const SETUP_WITH_OPENING = 0.4;

/**
 * Multiplicateur d'un setup quand aucune attaque ne porte : le tour serait perdu de toute façon, donc
 * autant s'armer. C'est le cas où la préparation est gratuite.
 */
const SETUP_FREE_TURN = 3;

/** The same for a boost given to an ally: half of one's own. */
const ALLY_BUFF_FREE_TURN = SETUP_FREE_TURN / 2;

/**
 * Portée en cases au-delà de laquelle un ennemi n'est plus compté comme une menace pour la case visée.
 *
 * 6 : la portée maximale d'une capacité du roster plus un déplacement ordinaire. Au-delà, l'ennemi ne
 * peut pas nous atteindre au prochain tour, et l'inclure ferait fuir des cases parfaitement sûres.
 */
const EXPOSURE_REACH = 6;

/**
 * Part de `killPotential` que pèse une case parfaitement mortelle.
 *
 * 0,6 : sensible — assez pour écarter une case qui nous tue — sans jamais dépasser le crédit d'un
 * K.O. qu'on infligerait nous-même, sinon l'IA fuirait au lieu d'achever.
 */
const EXPOSURE_SHARE = 0.6;

/**
 * CT "tours du lanceur": weather / field / barrier durations count down on the setter's OWN turns,
 * so a slower setter makes its effect last longer in wall-clock — its setup is worth more. Maps base
 * Speed (~30..130) to a multiplier of 2.0 (very slow) .. 1.0 (very fast), clamped at the ends, then
 * stretches it as much as paralysis or Glissade spaces out or brings closer the setter's turns.
 */
function setterDurabilityMultiplier(setter: PokemonInstance, engine: BattleEngine): number {
  const { baseSpeed, tempo } = engine.getTurnOrderSpeed(setter);
  const t = Math.max(0, Math.min(1, (baseSpeed - 30) / 100));
  return (2 - t) / tempo;
}

/** Negative when `a` acts less often than `b`: what weighs on the tempo outweighs the base Speed. */
function compareTurnOrder(
  a: { baseSpeed: number; tempo: number },
  b: { baseSpeed: number; tempo: number },
): number {
  return a.tempo - b.tempo || a.baseSpeed - b.baseSpeed;
}

/** What does not depend on the action weighed, worked out once per choice: flooding the map is slow. */
export interface ChoiceMemo {
  /** Steps from where the mon stands to its closest foe. */
  distanceToFoes?: number;
}

/** What `caster` does for its side reaches `mon`: up, on that side, and no trainer. */
function isHelpedWith(caster: PokemonInstance, mon: PokemonInstance): boolean {
  return mon.currentHp > 0 && mon.playerId === caster.playerId && mon.isTrainer !== true;
}

export function scoreAction(
  action: Action,
  state: BattleState,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  profile: AiProfile,
  /** The battle keeps coming back to this position: someone has to take the first risk. */
  isAtStandstill = false,
  /** Shared by every action weighed for one same choice. */
  choice: ChoiceMemo = {},
): number {
  const currentPokemonId = state.activePokemonId;
  const currentPokemon = currentPokemonId ? state.pokemon.get(currentPokemonId) : undefined;
  if (!currentPokemon) {
    return 0;
  }

  const enemies = getAliveEnemies(state, currentPokemon);
  const allies = getAliveAllies(state, currentPokemon);

  switch (action.kind) {
    case ActionKind.UseMove:
      return scoreUseMove(
        action,
        currentPokemon,
        enemies,
        allies,
        moveRegistry,
        engine,
        profile,
        state,
        undefined,
        isAtStandstill,
      );
    case ActionKind.Move:
      if (currentPokemon.isTrainer === true) {
        return scoreTrainerMove(action, currentPokemon, enemies, allies);
      }
      return scoreMove(
        action,
        currentPokemon,
        enemies,
        moveRegistry,
        engine,
        profile,
        isAtStandstill,
        choice,
      );
    case ActionKind.EndTurn:
      return scoreEndTurn(action, currentPokemon, enemies);
    case ActionKind.UndoMove:
      return 0;
    case ActionKind.MegaEvolve:
      return scoreMegaEvolve(currentPokemon, enemies, allies, moveRegistry, engine, profile);
    case ActionKind.UseItem:
      return scoreTrainerItem(action, currentPokemon, state);
    case ActionKind.ThrowBall:
      return 0;
  }
}

/**
 * Dresseur adverse (Aventure, plan 255) : soigne un allié sous 35 % de ses PV, une fois par
 * Pokémon et par combat (relecture game-designer du plan 255).
 */
function scoreTrainerItem(
  action: Extract<Action, { kind: typeof ActionKind.UseItem }>,
  trainer: PokemonInstance,
  state: BattleState,
): number {
  const { x, y } = action.targetPosition;
  const target = [...state.pokemon.values()].find(
    (pokemon) => pokemon.currentHp > 0 && pokemon.position.x === x && pokemon.position.y === y,
  );
  if (
    target === undefined ||
    target.playerId !== trainer.playerId ||
    target.isTrainer === true ||
    state.adventure?.healedIds.includes(target.id) === true
  ) {
    return -1;
  }
  const ratio = target.currentHp / target.maxHp;
  return ratio < 0.35 ? 60 * (1 - ratio) : -1;
}

/** Le dresseur reste derrière les siens : près de ses alliés, loin des adversaires. */
function scoreTrainerMove(
  action: Extract<Action, { kind: typeof ActionKind.Move }>,
  trainer: PokemonInstance,
  enemies: PokemonInstance[],
  allies: PokemonInstance[],
): number {
  const destination = action.path.at(-1);
  if (destination === undefined) {
    return 0;
  }
  const nearest = (list: PokemonInstance[], from: { x: number; y: number }) =>
    list.length === 0
      ? 0
      : Math.min(...list.map((other) => manhattanDistance(other.position, from)));
  const allyGain = nearest(allies, trainer.position) - nearest(allies, destination);
  const enemyGain = nearest(enemies, destination) - nearest(enemies, trainer.position);
  return Math.min(allyGain, 3) + enemyGain * 1.5;
}

function scoreUseMove(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  currentPokemon: PokemonInstance,
  enemies: PokemonInstance[],
  allies: PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  profile: AiProfile,
  state: BattleState,
  isStriking = !engine.isWindingUp(currentPokemon.id, action.moveId),
  isAtStandstill = false,
): number {
  const listedMove = moveRegistry.get(action.moveId);
  const move = moveAsPlayed(currentPokemon, action.moveId, moveRegistry, engine);
  if (!listedMove || !move) {
    return 0;
  }
  if (!isStriking && move.chargeReaction === ChargeReaction.Bide) {
    return scoreBide(
      currentPokemon,
      enemies,
      moveRegistry,
      engine,
      profile.scoringWeights,
      profile.capabilities,
    );
  }
  if (!isStriking) {
    const strikes = engine.aimsOnceCharged(currentPokemon.id, move.id).map((targetPosition) =>
      scoreUseMove(
        { ...action, targetPosition },
        currentPokemon,
        // One that hides now strikes and is back next turn: two mons in hiding would miss for ever.
        enemies.filter((enemy) => enemy.semiInvulnerableState === undefined),
        allies,
        moveRegistry,
        engine,
        profile,
        state,
        true,
      ),
    );
    const best = Math.max(-1, ...strikes);
    if (best <= 0) {
      return -1;
    }
    const isSheltered =
      move.semiInvulnerableState !== undefined &&
      anyEnemyCanStrike(enemies, currentPokemon, moveRegistry) &&
      wouldKoUs(enemies, currentPokemon, engine, profile.capabilities) &&
      !anyEnemyCanReachHidden(
        enemies,
        move.semiInvulnerableState,
        moveRegistry,
        profile.capabilities,
      );
    if (best <= JUST_ABOVE_PASSING) {
      return best;
    }
    // A strike worth more than passing is worth winding up rather than passing.
    const share = isSheltered ? SHELTERED_WIND_UP_WORTH : WIND_UP_WORTH;
    const margin = Math.min(best, UNTOUCHED_FROM) - JUST_ABOVE_PASSING;
    return Math.max(best * share, JUST_ABOVE_PASSING + margin * share);
  }

  const weights = profile.scoringWeights;
  const capabilities = profile.capabilities;
  const isSelfTargeting = move.targeting.kind === TargetingKind.Self;
  const isWastedOn = (target: PokemonInstance): boolean =>
    isKnownToBeWasted(
      currentPokemon,
      target,
      move,
      engine,
      capabilities,
      undefined,
      action.targetPosition,
    );

  if (capabilities.readsDamage && engine.isBoundToFail(currentPokemon.id, action.moveId)) {
    return -1;
  }

  // One aimed target whose known ability shrugs the move off: whatever the move is worth, it's lost.
  // Not Draco-Flèches, which then goes for its neighbour.
  if (move.targeting.kind === TargetingKind.Single && move.splitsHits !== true) {
    const aimed = findAt([...enemies, ...allies], action.targetPosition);
    if (aimed !== undefined && isWastedOn(aimed)) {
      return -1;
    }
  }

  const hasDamageFloor = getEffectivePowerFloor(move) > 0;

  // Cognobidon guard-rail (belly-drum, plan 154): value it only at high HP with a low Attack stage;
  // hard negative when it would fail (HP ≤ 50% or Attack maxed) so the AI never suicides. Fine
  // valuation (win-condition behind a wall) deferred to the grouped AI pass.
  const bellyDrum = move.effects.find((effect) => effect.kind === EffectKind.BellyDrum);
  if (bellyDrum !== undefined) {
    return scoreBellyDrum(currentPokemon, enemies, bellyDrum, engine, weights, capabilities);
  }

  // Par Ici / Poudre Fureur (draw-attention, plan 155): guard-rail only — worthless with no enemy in
  // range to pivot, otherwise a small score scaled by the number of enemies exposed. Fine valuation
  // (setting up an ally's backstab) is deferred to the grouped AI pass.
  const drawAttention = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.DrawAttention }> =>
      effect.kind === EffectKind.DrawAttention,
  );
  if (drawAttention !== undefined) {
    return scoreDrawAttention(
      currentPokemon,
      enemies.filter(
        (enemy) =>
          !capabilities.readsDamage ||
          !engine.shrugsOffPowder(currentPokemon, asKnown(enemy, capabilities), move),
      ),
      allies,
      drawAttention.radius,
      moveRegistry,
      weights,
    );
  }

  // Malédiction (curse, plan 154 ; heuristique fine plan 159) : ciblage conditionnel par type du
  // lanceur. Spectre → DoT illimité sur un ennemi (rentable sur cible en forme, dangereux à bas PV) ;
  // non-Spectre → self-buff sans coût.
  if (move.effects.some((effect) => effect.kind === EffectKind.Curse)) {
    return scoreCurse(action, currentPokemon, enemies, engine, weights);
  }

  // Prescience, Vœu Destructeur : une seule frappe en attente par case.
  if (
    move.effects.some((effect) => effect.kind === EffectKind.PostFutureSight) &&
    hasStrikeOnTile(state, action.targetPosition)
  ) {
    return -1;
  }

  // Tour de Magie, Passe-Passe : un objet attaché à l'un des deux ne change pas de mains.
  if (move.effects.some((effect) => effect.kind === EffectKind.SwapItems)) {
    const target = findAt(enemies, action.targetPosition);
    if (
      target !== undefined &&
      isHeldItemLocked(currentPokemon.heldItemId, currentPokemon, target)
    ) {
      return -1;
    }
  }

  // Move-copy (Métronome / Blabla Dodo / Mimique / Photocopie, plan 144) : effects vides → scorés 0.
  // Valorisation minimale + garde-fous (Blabla Dodo hors sommeil, fizzle sans move-source).
  if (move.callMove !== undefined) {
    return scoreCallMove(move, currentPokemon, enemies, engine, weights);
  }

  // Vent Arrière (tailwind, plan 145) : ciblage GroundTarget → le chemin générique le rejetait (-1).
  if (move.effects.some((effect) => effect.kind === EffectKind.SetTailwind)) {
    return scoreTailwind(currentPokemon, allies, state, engine, weights);
  }

  // Change-Côté et Thérémonie : ce qu'on y gagne moins ce que l'adversaire y gagne.
  if (move.effects.some((effect) => effect.kind === EffectKind.SwapAuras)) {
    const target = findAt(enemies, action.targetPosition);
    return target === undefined ? -1 : scoreCourtChange(currentPokemon, target, state, weights);
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.EverybodyEatsBerry)) {
    return scoreTeatime(currentPokemon, enemies, allies, move, engine, weights, capabilities);
  }

  const sharedAbility = move.effects.find(
    (effect): effect is Extract<Effect, { kind: typeof EffectKind.ShareTargetAbility }> =>
      effect.kind === EffectKind.ShareTargetAbility,
  );
  if (sharedAbility !== undefined) {
    const target = findAt(enemies, action.targetPosition);
    return target === undefined
      ? -1
      : scoreDoodle(currentPokemon, target, allies, sharedAbility.radius, weights, capabilities);
  }

  // Manip talent (Soucigraine / Suc Digestif / Imitation / Échange, plan 153) : Statuts sans branche →
  // scorés 0. Valoriser selon le talent effectif de la cible.
  const abilityManip = isOffensiveMove(move)
    ? undefined
    : move.effects.find(
        (effect) =>
          effect.kind === EffectKind.SetAbility ||
          effect.kind === EffectKind.SuppressAbility ||
          effect.kind === EffectKind.CopyAbility ||
          effect.kind === EffectKind.SwapAbility,
      );
  if (abilityManip !== undefined) {
    return scoreAbilityManip(
      action,
      currentPokemon,
      enemies,
      abilityManip,
      engine,
      weights,
      capabilities,
    );
  }

  if (move.effects.some((effect) => RESHAPING_EFFECTS.has(effect.kind))) {
    return scoreReshaping(
      action,
      currentPokemon,
      enemies,
      allies,
      move,
      moveRegistry,
      engine,
      weights,
      capabilities,
    );
  }

  if (
    move.effects.some(
      (effect) =>
        effect.kind === EffectKind.Status &&
        "status" in effect &&
        effect.status === StatusType.Electrified,
    )
  ) {
    return scoreElectrify(
      action,
      currentPokemon,
      enemies,
      allies,
      move,
      moveRegistry,
      engine,
      weights,
      capabilities,
    );
  }

  if (move.effects.some((effect) => effect.kind === EffectKind.ImposeAbility)) {
    return scoreImposeAbility(
      action,
      currentPokemon,
      enemies,
      move,
      moveRegistry,
      engine,
      weights,
      capabilities,
    );
  }

  if (move.effects.some((effect) => effect.kind === EffectKind.TransferStatus)) {
    return scoreTransferStatus(
      action,
      currentPokemon,
      enemies,
      move,
      moveRegistry,
      engine,
      weights,
      capabilities,
    );
  }

  if (move.effects.some((effect) => effect.kind === EffectKind.ActLast)) {
    return scoreActLast(
      action,
      currentPokemon,
      enemies,
      allies,
      move,
      moveRegistry,
      engine,
      weights,
      capabilities,
    );
  }

  if (move.effects.some((effect) => effect.kind === EffectKind.GiveSubstitute)) {
    return scoreGiveSubstitute(
      action,
      currentPokemon,
      enemies,
      allies,
      move,
      moveRegistry,
      engine,
      weights,
      capabilities,
    );
  }

  // Bâillement (yawn, plan 154) : sommeil différé sur un ennemi.
  if (move.effects.some((effect) => effect.kind === EffectKind.Yawn)) {
    return scoreYawn(action, currentPokemon, enemies, move, engine, weights, capabilities);
  }

  // Acupression (acupressure, plan 154) : +2 stat aléatoire self/allié — intercepter AVANT le routage
  // targetsAllyOrSelf (le self-cast y était mal scoré -1).
  if (move.effects.some((effect) => effect.kind === EffectKind.RaiseRandomStat)) {
    return scoreAcupressure(action, currentPokemon, allies, enemies, state, moveRegistry, weights);
  }

  // Après Vous / Interversion (after-you / ally-switch, plan 155) : moves alliés sans branche → scorés 0.
  // Intercepter AVANT le routage targetsAlly générique.
  if (move.effects.some((effect) => effect.kind === EffectKind.ActAfterUser)) {
    return scoreAfterYou(
      action,
      currentPokemon,
      allies,
      enemies,
      moveRegistry,
      engine,
      weights,
      capabilities,
    );
  }
  if (move.effects.some((effect) => effect.kind === EffectKind.SwapAllyPositions)) {
    return scoreAllySwitch(action, currentPokemon, allies, enemies, engine, weights, capabilities);
  }

  // Tout ou Rien (final-gambit, plan 147) : dégâts = PV du lanceur, self-KO à la connexion.
  if (move.effects.some((effect) => effect.kind === EffectKind.FinalGambit)) {
    return scoreFinalGambit(action, currentPokemon, enemies, move, engine, weights, capabilities);
  }

  // Vœu Soin (healing-wish → ReviveOrHeal, plan 147) : cible une tuile alliée (KO → revive, blessé →
  // soin) + self-KO. Le chemin générique le rejetait (tuile alliée / allié KO invisibles).
  const reviveOrHeal = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.ReviveOrHeal }> =>
      effect.kind === EffectKind.ReviveOrHeal,
  );
  if (reviveOrHeal !== undefined) {
    return scoreReviveOrHeal(
      action,
      currentPokemon,
      enemies,
      state,
      engine,
      reviveOrHeal.revivePercent,
      move,
      weights,
      capabilities,
    );
  }

  // Souvenir (memento, plan 147) : self-KO + Atq/Atq Spé cible −2. Le générique ignore le coût de suicide.
  // (Vœu Soin, aussi selfKo, est déjà intercepté ci-dessus.)
  if (move.selfKo === true) {
    return scoreMemento(action, currentPokemon, enemies, engine, weights, capabilities);
  }

  // Croc Fatal (super-fang → HalveTargetHp, plan 152) : dégâts fixes ⌊PV/2⌋, pas de power floor → 0.
  if (move.effects.some((effect) => effect.kind === EffectKind.HalveTargetHp)) {
    return scoreHalveTargetHp(
      action,
      currentPokemon,
      enemies,
      move,
      engine,
      weights,
      profile.capabilities,
    );
  }

  if (move.stoppedByDamp === true) {
    const tiles = engine.tilesHitBy(currentPokemon.id, action.moveId, action.targetPosition);
    if (isStifledByDamp(currentPokemon, [...enemies, ...allies], move, tiles, capabilities)) {
      return -1;
    }
  }

  // Explosion / Destruction / Explo-Brume (isExplosion, plan 147) : le générique compte les KO mais
  // jamais le suicide du lanceur.
  if (move.isExplosion === true) {
    return scoreExplosion(
      action,
      currentPokemon,
      enemies,
      allies,
      move,
      engine,
      weights,
      capabilities,
    );
  }

  // Vol Magnétik (magnet-rise, plan 154) : lévitation temporaire — ne vaut que face à une menace Sol.
  if (move.effects.some((effect) => effect.kind === EffectKind.MagnetRise)) {
    return scoreMagnetRise(currentPokemon, enemies, engine, moveRegistry, weights, capabilities);
  }

  // Lien du Destin / Rancune (destiny-bond / grudge, plan 147) : outils de désespoir — ne valent que si
  // un ennemi peut nous mettre KO ce tour.
  if (
    move.effects.some(
      (effect) =>
        effect.kind === EffectKind.PostDestinyBond || effect.kind === EffectKind.PostGrudge,
    )
  ) {
    return scoreDestinyBondGrudge(currentPokemon, enemies, engine, weights, capabilities);
  }

  // Field global (Gravité / Zone Étrange / Zone Magique → PostFieldGlobal, plan 145) : zone diamant r3.
  const fieldGlobal = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.PostFieldGlobal }> =>
      effect.kind === EffectKind.PostFieldGlobal,
  );
  if (fieldGlobal !== undefined) {
    return scorePostFieldGlobal(
      currentPokemon,
      enemies,
      fieldGlobal.fieldGlobalKind,
      state,
      engine,
      weights,
      capabilities,
    );
  }

  // Buée Noire (haze → ResetStatStages zone, plan 146 ; heuristique fine plan 161) : reset team-agnostic
  // d'un diamant r3. Le chemin générique le voyait comme un move sans effet (0). Rentable quand on
  // efface plus de crans positifs ennemis (+ nos crans négatifs) qu'on ne perd des nôtres.
  const resetZone = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.ResetStatStages }> =>
      effect.kind === EffectKind.ResetStatStages && effect.area !== undefined,
  );
  if (resetZone?.area !== undefined) {
    return scoreHazeReset(currentPokemon, resetZone.area.radius, state, weights);
  }

  if (isSelfTargeting && !hasDamageFloor) {
    return scoreSelfMove(
      currentPokemon,
      enemies,
      allies,
      move,
      moveRegistry,
      engine,
      weights,
      capabilities,
      state,
    );
  }

  if (move.effects.some((effect) => effect.kind === EffectKind.VenomDrench)) {
    return scoreVenomDrench(action, currentPokemon, enemies, engine, weights, capabilities);
  }

  if (move.targetsAlly === true || move.targetsAllyOrSelf === true) {
    const ally = findAt(allies, action.targetPosition);
    if (ally !== undefined && isWastedOn(ally)) {
      return -1;
    }
    return scoreAllyTargetMove(
      action,
      currentPokemon,
      allies,
      enemies,
      move,
      moveRegistry,
      engine,
      weights,
    );
  }

  // Targeted heal (heal-pulse): heal a wounded ally; never waste it on a full ally or an enemy.
  const targetedHeal = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.HealTarget }> =>
      effect.kind === EffectKind.HealTarget && effect.radius === undefined,
  );
  if (!hasDamageFloor && targetedHeal !== undefined) {
    const healed = findAt(allies, action.targetPosition);
    const share =
      healed === undefined
        ? targetedHeal.percent
        : healTargetShare(state, currentPokemon, healed, targetedHeal);
    return scoreTargetedHeal(action, allies, enemies, share, weights);
  }

  // Purification : guérit un allié, et rend des PV au lanceur ; jamais un ennemi.
  const cure = move.effects.find((effect) => effect.kind === EffectKind.CureTargetStatus);
  if (!hasDamageFloor && cure !== undefined) {
    const ally = findAt(allies, action.targetPosition);
    if (ally === undefined || engine.outcomeOf(currentPokemon, ally, move, () => 0).hasFailed) {
      return -1;
    }
    const missing = 1 - currentPokemon.currentHp / currentPokemon.maxHp;
    const healed = Math.min(missing, cure.healsUser ?? 0);
    return weights.statChanges * 1.5 + healed * weights.killPotential * 0.9;
  }

  const hazardSetter = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.PostEntryHazard }> =>
      effect.kind === EffectKind.PostEntryHazard,
  );
  if (!hasDamageFloor && hazardSetter !== undefined) {
    return scoreEntryHazardSetter(action, enemies, allies, hazardSetter.hazardKind, weights, state);
  }

  // Balance (pain-split) / Effort (endeavor): HP manipulation, no power floor. Both shine when the
  // caster is low and the target is high — Balance steals HP, Effort chips the target down hard.
  const isHpManipulation = move.effects.some(
    (effect) => effect.kind === EffectKind.PainSplit || effect.kind === EffectKind.Endeavor,
  );
  if (isHpManipulation) {
    return scoreHpManipulation(
      action,
      currentPokemon,
      enemies,
      move,
      engine,
      weights,
      capabilities,
    );
  }

  // Stat-manip (plan 146 ; heuristique fine plan 161) : Boost copie / Renversement inverse / Permu*
  // échange les crans d'un ennemi. Sans power floor ni StatChange, le chemin générique les scorait 0.
  // Valoriser le gain net quand la manip favorise le lanceur, malus quand elle avantage la cible.
  const hasStatManip = move.effects.some(
    (effect) =>
      effect.kind === EffectKind.CopyStatStages ||
      effect.kind === EffectKind.InvertStatStages ||
      effect.kind === EffectKind.SwapStatStages ||
      effect.kind === EffectKind.SwapRawSpeed,
  );
  if (hasStatManip) {
    return scoreStatManip(action, currentPokemon, enemies, move, engine, weights, capabilities);
  }

  // OHKO guard-rail (plan 148): one-hit-KO moves carry no power floor → the generic damage path scores
  // them ~0 and the AI would never play them. Give a minimal valuation (accuracy × kill value, favouring
  // high-HP targets) and a hard negative on immune targets so the AI never plays into Fermeté / a type
  // or Ice immunity. Fine heuristics (setup denial, threat assessment) are deferred.
  if (move.isOhko === true) {
    return scoreOhko(action, currentPokemon, enemies, allies, move, engine, weights, capabilities);
  }

  // Morphing garde-fou (transform, plan 157, #657): the move carries no power floor and matches no
  // status branch → the generic path scores it 0, so on a tie-break the AI could spend the heaviest
  // CT tier (900) to copy a WEAKER mon. Value it only when the target's combat-stat total clearly
  // beats the caster's; otherwise a hard negative excludes it. Fine heuristics (threat/setup denial)
  // are deferred.
  const isTransform = move.effects.some((effect) => effect.kind === EffectKind.Transform);
  if (isTransform) {
    return scoreTransformApplication(
      action,
      currentPokemon,
      enemies,
      engine,
      weights,
      capabilities,
    );
  }

  // Dash into lava or deep water: the engine allows it, the dasher faints at the end of its turn.
  if (
    engine.previewDash(currentPokemon.id, action.moveId, action.targetPosition)?.isFatal === true
  ) {
    return -1;
  }

  const affectedTiles = engine.tilesHitBy(currentPokemon.id, action.moveId, action.targetPosition);
  const targetsHit = enemies.filter(
    (enemy) => isOnTiles(enemy.position, affectedTiles) && !isWastedOn(enemy),
  );
  const alliesHit = allies.filter(
    (ally) => isOnTiles(ally.position, affectedTiles) && !isWastedOn(ally),
  );

  if (targetsHit.length === 0) {
    return -1;
  }

  // Patience rend ses coups : rien d'autre à jouer ce tour, et sa cible est imposée.
  if (move.chargeReaction === ChargeReaction.Bide) {
    return weights.killPotential;
  }

  // Coup Bas guard-rail (sucker-punch, plan 150): the move fizzles (0 damage, CT paid) unless a hit
  // target's LAST action was offensive. Exclude it when no target satisfies the freshness gate so the
  // AI never throws the turn away. Fine valuation (punishing an identified attacker) is deferred.
  if (move.failsUnlessTargetAggressive === true) {
    if (!targetsHit.some(hasJustAttacked)) {
      return -1;
    }
  }

  // Esprit Frappeur, Métalliroue : perdues sur qui n'a pas ce qu'elles demandent, pour autant qu'on le sache.
  if (
    targetsHit.every((target) =>
      isKnownToLackRequirement(
        state,
        move,
        target,
        capabilities.seesHiddenInfo || target.revealedItem === true,
      ),
    )
  ) {
    return -1;
  }

  // Attraction guard-rail (attract, plan 154): fails on same-gender / genderless / already-infatuated
  // targets. Exclude it when no hit target is a valid infatuation candidate so the AI never wastes the
  // turn. Fine valuation (infatuate an identified sweeper) deferred.
  if (move.effects.some((effect) => effect.kind === EffectKind.Attract)) {
    const casterGender = effectiveGender(currentPokemon);
    const anyValid = targetsHit.some(
      (target) =>
        casterGender !== PokemonGender.Genderless &&
        effectiveGender(target) !== PokemonGender.Genderless &&
        effectiveGender(target) !== casterGender &&
        !isStatusBlocked(currentPokemon, target, move, StatusType.Infatuated, engine, capabilities),
    );
    if (!anyValid) {
      return -1;
    }
  }

  let score = 0;

  // CT-aware (plan 165) : un move qui sécurise un KO (dégât direct OU ring-out létal) garde sa pleine
  // valeur, jamais divisée par le facteur tempo. Voir `applyCtWeight`.
  let securesKo = false;

  let damageScore = 0;
  let typeMalus = 0;
  let isRaisable = false;
  if (getEffectivePowerFloor(move) > 0) {
    const damage = scoreDamagingMove(
      currentPokemon,
      targetsHit,
      move,
      action.targetPosition,
      engine,
      weights,
      campBiasFactors(state.pokemon.values(), currentPokemon.playerId),
      profile.capabilities,
    );
    damageScore = damage.score;
    typeMalus = damage.typeMalus;
    securesKo = damage.securesKo;
    isRaisable = damage.hurts && !damage.servesFoe && alliesHit.length === 0;
  }

  // Charge-réaction (Mitra-Poing / Bec-Canon / Carapiège, plan 150) : le générique voyait la pleine
  // puissance sans modéliser le risque d'interruption. Carapiège ne part QUE si un ennemi nous frappe
  // physiquement pendant la charge → tour gâché sinon (gate dur). Sinon décote/bonus selon l'agresseur.
  // Au second tour, `isBoundToFail` a déjà écarté la frappe perdue : elle vaut sa pleine note.
  const isWindUp = currentPokemon.chargingMove === undefined;
  if (
    isWindUp &&
    move.chargeReaction === ChargeReaction.Shell &&
    !anyEnemyPhysicalStriker(enemies, currentPokemon, moveRegistry)
  ) {
    return -1;
  }
  if (isWindUp && move.chargeReaction !== undefined) {
    const isExposed = anyEnemyCanStrike(enemies, currentPokemon, moveRegistry);
    damageScore = scoreChargeReaction(move, isExposed, damageScore, weights);
    isRaisable = isRaisable && !(isExposed && move.chargeReaction === ChargeReaction.Focus);
  }

  score += damageScore;

  if (alliesHit.length > 0) {
    score -= weights.killPotential * 0.3 * alliesHit.length;
  }

  const hasEnemyDebuff = move.effects.some(isEnemyDrop);
  const hasStatus = move.effects.some((effect) => effect.kind === EffectKind.Status);
  const isFlinchApplication = move.effects.some(
    (effect) =>
      effect.kind === EffectKind.Status &&
      "status" in effect &&
      effect.status === StatusType.Flinch,
  );
  const isTauntApplication = move.effects.some(
    (effect) =>
      effect.kind === EffectKind.Status &&
      "status" in effect &&
      effect.status === StatusType.Taunted,
  );
  const isDisableApplication = move.effects.some((effect) => effect.kind === EffectKind.Disable);
  const isEncoreApplication = move.effects.some((effect) => effect.kind === EffectKind.Encore);
  const isSpiteApplication = move.effects.some((effect) => effect.kind === EffectKind.SpiteCtTax);

  // Tout ce qui suit ne vaut que si l'attaque touche.
  const landingOn = (target: PokemonInstance) =>
    expectedHitChance(currentPokemon, move.id, target, engine, capabilities);
  const landing = Math.max(...targetsHit.map(landingOn));
  const oddsOn = (target: PokemonInstance, isWanted: (effect: Effect) => boolean) =>
    landingOn(target) *
    effectOdds(currentPokemon, target, move, isWanted, state, engine, capabilities);
  const statusOdds = Math.max(
    ...targetsHit.map((target) =>
      oddsOn(target, (effect) => effect.kind === EffectKind.Status && !isSelfEffect(effect)),
    ),
  );

  if (hasEnemyDebuff) {
    /*
     * 🔴 Symétrique du buff au plafond : un MALUS AU PLANCHER ne fait rien non plus.
     *
     * Trouvé en instrumentant les parties sans fin qui restaient après le premier correctif (plan
     * 214). Miroir de Lamantine : les deux camps à pleine vie, `Attaque = -6` des deux côtés. Ils
     * s'étaient mutuellement baissé l'Attaque jusqu'au plancher, plus personne ne pouvait infliger de
     * dégâts, et l'IA continuait de relancer des baisses d'Attaque qui ne changeaient plus rien.
     *
     * La marge est prise sur les cibles réellement touchées : baisser la Défense d'un ennemi déjà à
     * -6 vaut zéro, mais la baisser chez son voisin intact vaut plein tarif.
     */
    const drops = targetsHit.map(
      (target) => oddsOn(target, isEnemyDrop) * enemyDebuffHeadroom([target], move),
    );
    const averageDrop = drops.reduce((total, drop) => total + drop, 0) / drops.length;
    score += averageDrop * weights.statChanges * 1.5;
  }
  // Octoprise : sur Contestation, l'usure devient un renfort à chaque tour.
  if (
    !hasDamageFloor &&
    move.effects.some((effect) => effect.kind === EffectKind.Status && "dropsPerTurn" in effect) &&
    targetsHit.every((target) => knownAbilityId(target, capabilities) === "contrary")
  ) {
    return -1;
  }
  // Habanerage : la Défense qui tombe ne paie pas l'Attaque offerte à qui frappe au physique.
  if (
    !hasStatus &&
    move.effects.some(
      (effect) =>
        effect.kind === EffectKind.StatChange &&
        effect.target === EffectTarget.Targets &&
        effect.stat === StatName.Attack &&
        effect.stages > 0,
    ) &&
    anyEnemyPhysicalStriker(targetsHit, currentPokemon, moveRegistry)
  ) {
    return -1;
  }
  if (isDisableApplication) {
    score += landing * scoreDisableApplication(targetsHit, moveRegistry, weights);
  } else if (isEncoreApplication) {
    score += landing * scoreEncoreApplication(targetsHit, moveRegistry, weights);
  } else if (isTauntApplication) {
    score += statusOdds * scoreTauntApplication(targetsHit, moveRegistry, weights);
  } else if (move.effects.some((effect) => appliesStatus(effect, StatusType.SoundBlocked))) {
    const silenced = targetsHit.filter(
      (target) =>
        !target.volatileStatuses.some(({ type }) => type === StatusType.SoundBlocked) &&
        effectiveMoveIds(target).some((id) => moveRegistry.get(id)?.flags?.sound === true),
    );
    score += securesKo ? 0 : statusOdds * silenced.length * weights.statChanges;
  } else if (isSpiteApplication) {
    score += landing * scoreSpiteApplication(targetsHit, weights, state);
  } else if (isFlinchApplication) {
    // Bluff n'a que son premier tour : il vaut le tour qu'il prend, pas un rang parmi les menaces.
    const flinchOdds = Math.max(
      ...targetsHit.map((target) =>
        oddsOn(
          target,
          (effect) =>
            effect.kind === EffectKind.Status &&
            "status" in effect &&
            effect.status === StatusType.Flinch,
        ),
      ),
    );
    if (move.firstActionOnly !== true) {
      score +=
        flinchOdds *
        scoreFlinch(targetsHit, enemies, currentPokemon, engine, weights, capabilities);
    } else if (!securesKo) {
      score +=
        flinchOdds * scoreDeniedTurn(targetsHit, currentPokemon, engine, weights, capabilities);
    }
  } else if (move.effects.some((effect) => appliesStatus(effect, StatusType.Salted))) {
    // Un seul salé par lanceur : la nouvelle cible libère l'ancienne, dont le sel est perdu.
    const former = enemies.find((enemy) => isSaltedBy(enemy, currentPokemon.id));
    const lost = former === undefined ? 0 : saltValue(former, engine, weights, capabilities);
    for (const target of securesKo ? [] : targetsHit) {
      score +=
        oddsOn(target, (effect) => appliesStatus(effect, StatusType.Salted)) *
        (saltValue(target, engine, weights, capabilities) - lost);
    }
  } else if (move.effects.some((effect) => appliesStatus(effect, StatusType.SyrupCovered))) {
    const slowed = targetsHit.map(
      (target) =>
        oddsOn(target, (effect) => appliesStatus(effect, StatusType.SyrupCovered)) *
        syrupHeadroom(currentPokemon, asKnown(target, capabilities), move, engine, capabilities),
    );
    const averageSlowed = slowed.reduce((total, share) => total + share, 0) / slowed.length;
    score += averageSlowed * weights.statChanges * 1.5;
  } else if (hasStatus) {
    score += statusOdds * weights.statChanges;
  }

  // Coup Bas (sucker-punch, plan 150) : après le garde-fou de fraîcheur, frapper préemptivement la
  // menace n°1 agressive vaut cher (surtout si elle peut nous mettre KO).
  if (move.failsUnlessTargetAggressive === true) {
    score += scoreSuckerPunchDenial(
      targetsHit,
      enemies,
      currentPokemon,
      engine,
      weights,
      capabilities,
    );
  }

  // Ruse (feint, plan 152) : bypassProtect ne vaut que contre une cible protégée.
  if (move.bypassProtect === true) {
    for (const target of targetsHit) {
      if (target.activeDefense !== null) {
        score += weights.typeAdvantage;
      }
    }
  }

  // Anti-Air (smack-down, plan 152) : clouer un Volant non encore cloué (retire immunité Sol / annule
  // une esquive en cours) — non valorisé par le seul calcul de dégâts.
  if (move.effects.some((effect) => effect.kind === EffectKind.SmackDown)) {
    score += scoreSmackDown(targetsHit, engine, weights);
  }

  // Psycho-Croc, Taurogne et Casse-Brique : l'écran tombe aussi pour les coups d'après.
  if (breaksScreens(move)) {
    const screens = targetsHit.filter(
      (target) => computeBrickBreakInteraction(state, target, move).breakAuraCasterId !== null,
    );
    score += landing * screens.length * weights.statChanges;
  }

  // Cryo-Pirouette, Métalliroue : le champ posé par l'adversaire part, le nôtre aussi.
  if (move.effects.some((effect) => effect.kind === EffectKind.ClearFieldTerrain)) {
    const foeIds = new Set(enemies.map(({ id }) => id));
    const swept = state.fieldTerrains.filter(({ tiles }) =>
      targetsHit.some(({ position }) => isOnTiles(position, tiles)),
    );
    for (const { casterId } of swept) {
      score += landing * (foeIds.has(casterId) ? 1 : -1) * weights.statChanges;
    }
  }

  // Dard Mortel : l'achever arme le lanceur.
  if (securesKo && move.boostOnKo !== undefined) {
    const { stat, stages } = move.boostOnKo;
    const current = currentPokemon.statStages[stat];
    score +=
      ((clampStages(current, stages) - current) / stages) * landing * weights.statChanges * 1.5;
  }

  // Sanction Suprême : le talent tombe chez qui a agi depuis notre dernière action.
  if (
    move.effects.some(
      (effect) => effect.kind === EffectKind.SuppressAbility && effect.ifTargetActed === true,
    )
  ) {
    for (const target of targetsHit) {
      if (happenedSinceLastAction(target.lastActedAtAction, currentPokemon.lastActedAtAction)) {
        score += abilityNeutralizeValue(knownAbilityId(target, capabilities)) * weights.statChanges;
      }
    }
  }

  if (capabilities.readsDamage && exposesUser(move)) {
    score -=
      landing *
      exposureCost(currentPokemon, targetsHit, enemies, move, moveRegistry, engine, profile);
  }

  // Lock-in multi-tour (plan 149) : le verrou retire la flexibilité (+ auto-confusion sauf Brouhaha).
  // Si plus rien n'avance, mieux vaut se déchaîner que tourner en rond.
  if (move.lockIn !== undefined && !isAtStandstill) {
    score += scoreLockInCommitment(
      move,
      targetsHit,
      enemies,
      currentPokemon,
      engine,
      weights,
      capabilities,
    );
  }

  // Ball'Glace (rollout streak, plan 149) : bonus de continuité quand la boule de neige est lancée.
  if (move.dynamicPower?.kind === DynamicPowerKind.RolloutStreak) {
    score += Math.max(0, currentPokemon.rolloutStreak ?? 0) * weights.typeAdvantage * 0.5;
  }

  // Phazing (Cyclone / Hurlement / Projection → PhazeToSpawn, plans 146-147) : éjection vers le spawn =
  // board control + déni de setup (on éloigne un mon boosté / la menace n°1).
  if (move.effects.some((effect) => effect.kind === EffectKind.PhazeToSpawn)) {
    score += scorePhazing(targetsHit, enemies, currentPokemon, engine, weights, capabilities);
  }

  // Ring-out (plan 159) : un move à recul peut éjecter la cible dans le vide / le terrain létal
  // (« Le Mur »). On prédit l'issue et on crédite un KO par déplacement même quand les dégâts directs
  // ne tuent pas ; on pénalise durement l'éjection fatale d'un allié.
  const knockback = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.Knockback }> =>
      effect.kind === EffectKind.Knockback,
  );
  if (knockback !== undefined) {
    const ringOut = scoreKnockbackRingOut(
      currentPokemon,
      targetsHit,
      alliesHit,
      action.moveId,
      knockback.distance,
      enemies,
      engine,
      weights,
      profile.capabilities,
    );
    score += ringOut.score;
    securesKo = securesKo || ringOut.securesLethalKo;
  }

  // Manipulation d'objet (Sabotage / Larcin / Tour de Magie / Passe-Passe / Gaz Corrosif, plan 142) :
  // ne vaut le coup que si la cible porte réellement un objet, pondéré par sa valeur tactique.
  const hasItemManip = move.effects.some(
    (effect) =>
      effect.kind === EffectKind.StealItem ||
      effect.kind === EffectKind.RemoveItem ||
      effect.kind === EffectKind.SwapItems ||
      effect.kind === EffectKind.BurnTargetItem,
  );
  if (hasItemManip) {
    for (const target of targetsHit) {
      // Un palier aveuglé ne sait pas si la cible tient quoi que ce soit : pour lui, voler un objet
      // n'a pas de valeur identifiable tant qu'il n'en a pas vu un agir.
      const heldItemId = knownHeldItemId(target, capabilities);
      // Une Méga-Gemme ne quitte jamais son espèce.
      if (heldItemId !== undefined && heldItemId !== target.megaEvolution?.heldItemId) {
        // Heuristique fine (plan 142) : priver l'ennemi d'un objet à fort impact (survie / Choix /
        // Orbe Vie / Restes / baie réactive) vaut davantage que virer un stat-stick passif.
        const multiplier = isHighValueManipTarget(heldItemId) ? HIGH_VALUE_MANIP_MULTIPLIER : 1;
        score += landing * weights.statChanges * multiplier;
      }
    }
  }

  // Bain de Smog (clear-smog → ResetStatStages cible, plan 146 ; heuristique fine plan 161) : les dégâts
  // sont déjà scorés ; bonus si la cible perd des crans positifs. (Buée Noire, ResetStatStages en zone,
  // est routée en amont.)
  if (move.effects.some((effect) => effect.kind === EffectKind.ResetStatStages)) {
    for (const target of targetsHit) {
      score += landing * positiveStatStageSum(target) * weights.statChanges * 0.3;
    }
  }

  // Clepto-Mânes : les crans perdus par la cible passent au lanceur, donc le double de Bain de Smog.
  if (move.effects.some((effect) => effect.kind === EffectKind.StealStatBoosts)) {
    for (const target of targetsHit) {
      score += landing * positiveStatStageSum(target) * weights.statChanges * 0.6;
    }
  }

  // Attraction (attract, plan 154 ; heuristique fine plan 161) : le garde-fou de validité est passé plus
  // haut. Attract ne porte pas d'effet Status → aucun crédit générique ; on ne valorise que l'infatuation
  // de la menace n°1 (souvent un sweeper), les autres cibles restent à 0 (valorisation différée).
  if (move.effects.some((effect) => effect.kind === EffectKind.Attract)) {
    const threat = highestThreatEnemy(enemies, currentPokemon, engine, capabilities);
    if (targetsHit.some((target) => target.id === threat?.id)) {
      score += landing * weights.statChanges * 0.8;
    }
  }

  // Barrage / Regard Noir (block / mean-look → Trapped position-linked, plan trapping ; heuristique fine
  // plan 161) : le statut générique est déjà crédité ; bonus pour épingler la menace n°1 (l'empêcher de
  // se repositionner / fuir), inutile sur une cible déjà piégée.
  const isPureTrap = move.effects.some(
    (effect) =>
      effect.kind === EffectKind.Status &&
      "status" in effect &&
      effect.status === StatusType.Trapped &&
      "positionLinked" in effect &&
      effect.positionLinked === true,
  );
  if (isPureTrap) {
    const threat = highestThreatEnemy(enemies, currentPokemon, engine, capabilities);
    for (const target of targetsHit) {
      if (target.volatileStatuses.some((volatile) => volatile.type === StatusType.Trapped)) {
        continue;
      }
      if (target.id === threat?.id) {
        score += statusOdds * weights.statChanges;
      }
    }
  }

  // Tour Rapide, Toupie Éclat : se libérer de Vampigraine ou d'une entrave vaut son prix.
  if (
    move.effects.some((effect) => effect.kind === EffectKind.BreakFree) &&
    currentPokemon.volatileStatuses.some(isBindingStatus)
  ) {
    score += weights.statChanges * 1.5;
  }

  // Croque Fort : rester cloué à côté de sa proie ne vaut rien si l'ennemi peut nous mettre K.O.
  if (
    !securesKo &&
    move.effects.some((effect) => effect.kind === EffectKind.MutualTrap) &&
    wouldKoUs(enemies, currentPokemon, engine, capabilities)
  ) {
    score -= landing * weights.statChanges * 2;
  }

  // Vole-Force : le soin compte même quand la baisse d'Attaque ne prend pas.
  const siphon = move.effects.find((effect) => effect.kind === EffectKind.HealByTargetStat);
  const [siphoned] = targetsHit;
  if (siphon !== undefined && siphoned !== undefined && !isHealBlocked(currentPokemon)) {
    const healed = healByTargetStatAmount(currentPokemon, siphoned, siphon.stat);
    score += landing * (healed / currentPokemon.maxHp) * weights.killPotential * 0.9;
  }

  // Rebondifeu : les flammèches comptent aussi sur les coéquipiers de la cible, les nôtres compris.
  const splash = move.effects.find((effect) => effect.kind === EffectKind.SplashDamage);
  if (splash !== undefined) {
    for (const target of targetsHit) {
      const singed = [...enemies, ...allies, currentPokemon].filter(
        (mon) =>
          mon.id !== target.id &&
          mon.playerId === target.playerId &&
          mon.currentHp > 0 &&
          manhattanDistance(mon.position, target.position) <= splash.radius,
      ).length;
      const side = target.playerId === currentPokemon.playerId ? -1 : 1;
      score += landing * side * singed * splash.fraction * weights.killPotential;
    }
  }

  if (capabilities.readsDamage && hasDamageFloor) {
    const reader = formReader(currentPokemon, enemies, allies, moveRegistry, engine, capabilities);
    const turned = targetsHit.map(
      (target) => landingOn(target) * foeFormWorth(currentPokemon, target, move, reader),
    );
    score +=
      weights.killPotential *
      (landing * ownFormWorth(currentPokemon, move, reader) +
        turned.reduce((total, worth) => total + worth, 0));
  }

  // Dégommage et Don Naturel perdent l'objet pour de bon : jeter ses Restes pour 5 PV ne paie pas.
  if (spendsHeldItem(move)) {
    score -= weights.statChanges * FLUNG_ITEM_WORTH;
  }

  const onlyHinders = hasStatus || hasEnemyDebuff || isDisableApplication || isEncoreApplication;
  if (score === 0 && onlyHinders && getEffectivePowerFloor(move) === 0) {
    return -1;
  }
  const worth = applyCtWeight(score, securesKo, engine.moveCtBaseCost(currentPokemon, listedMove));
  // Only what the type chart took down is raised, never what a cost did: without the malus, the attack
  // must take more than it costs.
  return isRaisable && score + typeMalus > 0 ? abovePassing(worth) : worth;
}

/** It costs nothing and helps all the rest of the turn: done first, or not at all. */
const MEGA_EVOLUTION_FIRST = 1000;

function scoreMegaEvolve(
  currentPokemon: PokemonInstance,
  enemies: PokemonInstance[],
  allies: PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  { capabilities }: AiProfile,
): number {
  if (engine.megaOfferOf(currentPokemon.id)?.isFatal !== false) {
    return -1;
  }
  const reader = formReader(currentPokemon, enemies, allies, moveRegistry, engine, capabilities);
  return !capabilities.readsDamage || isWorthMegaEvolving(currentPokemon, allies, reader)
    ? MEGA_EVOLUTION_FIRST
    : -1;
}

/** What changes of form are judged against: the foes near enough to matter, or all of them. */
function formReader(
  reader: PokemonInstance,
  enemies: readonly PokemonInstance[],
  allies: readonly PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  capabilities: AiProfile["capabilities"],
): FormReader {
  const known = enemies.map((enemy) => asKnown(enemy, capabilities));
  const near = known.filter(
    (enemy) => manhattanDistance(enemy.position, reader.position) <= EXPOSURE_REACH,
  );
  return {
    foes: near.length > 0 ? near : known,
    bystanders: [...allies, ...known],
    moveRegistry,
    engine,
    capabilities,
  };
}

/** What the end-of-turn loss of Malédiction is worth: a quarter of the max HP each time. */
const CURSE_WORTH = 0.8;
const CURSE_SHARE = 1 / 4;

/** Salaison: like Malédiction, in proportion to what it takes. */
function saltValue(
  target: PokemonInstance,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  if (knownAbilityId(target, capabilities) === "magic-guard") {
    return 0;
  }
  const share = saltShare(engine.getPokemonTypes(target.id)) / CURSE_SHARE;
  return (target.currentHp / target.maxHp) * weights.killPotential * CURSE_WORTH * share;
}

/** Bombe au Sirop is judged as Speed -2: the share of it the target can still lose. */
const SYRUP_STAGES = -2;

function syrupHeadroom(
  caster: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
  engine: BattleEngine,
  capabilities: AiProfile["capabilities"],
): number {
  if (
    !engine.canLowerStat(
      caster,
      target,
      move,
      StatName.Speed,
      SYRUP_STAGES,
      capabilities.readsDamage,
    )
  ) {
    return 0;
  }
  const { speed } = target.statStages;
  return (clampStages(speed, SYRUP_STAGES) - speed) / SYRUP_STAGES;
}

/** Charge Glaive: what the doubled blow of the worst foe left standing takes on top of its usual damage. */
function exposureCost(
  caster: PokemonInstance,
  targetsHit: readonly PokemonInstance[],
  enemies: readonly PokemonInstance[],
  move: MoveDefinition,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  { scoringWeights, capabilities }: AiProfile,
): number {
  const threats = enemies.filter((enemy) => {
    if (!targetsHit.includes(enemy)) {
      return anyEnemyCanStrike([enemy], caster, moveRegistry);
    }
    // The rush ends beside its target, which can strike back unless it falls.
    const estimate = estimateKnownDamage(engine, caster.id, move.id, enemy, capabilities);
    return (
      (estimate?.min ?? 0) < enemy.currentHp ||
      survivesLethalHit(enemy, capabilities, { attacker: caster, move })
    );
  });
  const usual = worstBlowAgainst(threats, caster, engine, capabilities, "likely");
  if (usual < caster.currentHp && usual * 2 >= caster.currentHp) {
    return scoringWeights.killPotential * faintingCost(caster, [], engine);
  }
  const surplus = Math.min(usual * 2, caster.currentHp) - Math.min(usual, caster.currentHp);
  return (surplus / caster.maxHp) * scoringWeights.killPotential * 0.5;
}

/**
 * Malédiction (curse) — heuristique fine (plan 159). Lanceur Spectre : DoT 25%/tour illimité contre un
 * ennemi, rentable sur une cible en forme (PV élevés), dangereux quand nous sommes bas (sacrifice 50%
 * PV max). Lanceur non-Spectre : self-buff sans coût (−1 Vit / +1 Atq / +1 Déf), meilleur loin des
 * ennemis (temps de setup).
 */
function scoreCurse(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
): number {
  const isGhost = engine.getPokemonTypes(caster.id).includes(PokemonType.Ghost);
  if (!isGhost) {
    if (caster.statStages.attack >= 6 && caster.statStages.defense >= 6) {
      return -1;
    }
    const nearest = closestEnemyManhattanDistance(caster.position, enemies as PokemonInstance[]);
    return nearest > 2 ? weights.statChanges * 2 : weights.statChanges;
  }
  const target = enemies.find(
    (enemy) =>
      enemy.position.x === action.targetPosition.x && enemy.position.y === action.targetPosition.y,
  );
  if (!target) {
    return -1;
  }
  const isAlreadyCursed = target.volatileStatuses.some(({ type }) => type === StatusType.Cursed);
  if (isAlreadyCursed || caster.currentHp / caster.maxHp <= 0.5) {
    return -1;
  }
  if (!isHealthyTarget(target)) {
    return 0;
  }
  return (target.currentHp / target.maxHp) * weights.killPotential * CURSE_WORTH;
}

/**
 * Ring-out par recul (plan 159). Par ennemi touché, on prédit le déplacement + glissade + chute : un KO
 * par éjection vaut `killPotential` (× 1.5 si c'est la menace n°1), sinon la chute partielle est
 * créditée au prorata. On saute les cibles déjà tuées par les dégâts directs (déjà comptées) et on
 * pénalise l'éjection fatale d'un allié.
 */
function scoreKnockbackRingOut(
  caster: PokemonInstance,
  targetsHit: readonly PokemonInstance[],
  alliesHit: readonly PokemonInstance[],
  moveId: string,
  distance: number,
  enemies: readonly PokemonInstance[],
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): { score: number; securesLethalKo: boolean } {
  let score = 0;
  let securesLethalKo = false;
  const threat = highestThreatEnemy(enemies, caster, engine, capabilities);
  for (const target of targetsHit) {
    const outcome = engine.predictKnockback(caster.id, target, distance);
    if (!outcome) {
      continue;
    }
    const direct = estimateKnownDamage(engine, caster.id, moveId, target, capabilities);
    if (direct && direct.min >= target.currentHp) {
      continue;
    }
    const hitChance = expectedHitChance(caster, moveId, target, engine, capabilities);
    if (outcome.lethal) {
      score += hitChance * weights.killPotential * (threat?.id === target.id ? 1.5 : 1);
      securesLethalKo = true;
    } else {
      score += hitChance * (outcome.damage / target.maxHp) * weights.killPotential * 0.5;
    }
  }
  for (const ally of alliesHit) {
    const outcome = engine.predictKnockback(caster.id, ally, distance);
    if (outcome?.lethal) {
      score -= weights.killPotential;
    }
  }
  return { score, securesLethalKo };
}

/** Le premier effet de recul du move (avec sa distance de poussée), ou `undefined`. */
function findKnockbackEffect(move: MoveDefinition): { distance: number } | undefined {
  return move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.Knockback }> =>
      effect.kind === EffectKind.Knockback,
  );
}

/**
 * Sécurité défensive du ring-out (plan 172, volet A4). Pénalise une destination candidate d'où un
 * ennemi porteur d'un move à recul pourrait m'éjecter **fatalement** (chute / glissade / terrain létal).
 * Coût borné : le scan `enemies × moves` est léger ; la prédiction `predictKnockback` + LoS (le poste
 * coûteux) ne tourne que quand un move à recul adverse atteint réellement la case. Pénalité non
 * cumulative (un seul risque mortel suffit à condamner la case) et déclenchée **uniquement** sur
 * éjection létale — pas d'évitement mou des bords quand le recul ne tue pas.
 */
function evaluateKnockbackVulnerability(
  self: PokemonInstance,
  fromPosition: Position,
  enemies: readonly PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
): number {
  const selfAtDestination: PokemonInstance = { ...self, position: fromPosition };
  for (const enemy of enemies) {
    for (const moveId of effectiveMoveIds(enemy)) {
      const move = moveRegistry.get(moveId);
      if (!move) {
        continue;
      }
      const knockback = findKnockbackEffect(move);
      if (knockback === undefined) {
        continue;
      }
      if (!engine.canHitFrom(enemy, moveId, selfAtDestination)) {
        continue;
      }
      const outcome = engine.predictKnockback(
        enemy.id,
        selfAtDestination,
        knockback.distance,
        enemy.position,
      );
      if (outcome?.lethal) {
        return -weights.killPotential;
      }
    }
  }
  return 0;
}

/**
 * Balance (pain-split) / Effort (endeavor): both want a low-HP caster and a high-HP target. Score by
 * the HP gap (target fraction − caster fraction); negative or tiny gaps return ~0 so the AI does not
 * waste the move when it has nothing to gain.
 */
function scoreHpManipulation(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  currentPokemon: PokemonInstance,
  enemies: readonly PokemonInstance[],
  move: MoveDefinition,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const target = enemies.find(
    (enemy) =>
      enemy.position.x === action.targetPosition.x && enemy.position.y === action.targetPosition.y,
  );
  // Effort compares raw HP and fails on a target that has no more than its user.
  const isEndeavor = move.effects.some((effect) => effect.kind === EffectKind.Endeavor);
  if (!target || (isEndeavor && target.currentHp <= currentPokemon.currentHp)) {
    return -1;
  }
  const shellLoss =
    isEndeavor && !shouldSubstituteBlock(currentPokemon, target, move)
      ? engine.shellLossOf(currentPokemon, asKnown(target, capabilities), move)
      : null;
  if (shellLoss !== null) {
    return (shellLoss / target.maxHp) * weights.killPotential;
  }
  if (isEndeavor && shouldSubstituteBlock(currentPokemon, target, move)) {
    const absorbed = Math.min(
      target.currentHp - currentPokemon.currentHp,
      knownCloneHp(engine, target, capabilities),
    );
    return (absorbed / target.maxHp) * weights.killPotential;
  }
  const gap = target.currentHp / target.maxHp - currentPokemon.currentHp / currentPokemon.maxHp;
  if (gap <= 0.1) {
    return 0;
  }
  return gap * weights.killPotential;
}

/**
 * OHKO garde-fou (plan 148): minimal valuation for one-hit-KO moves (they carry no power floor, so the
 * generic damage path would score them ~0). Per enemy actually caught by the move's pattern: accuracy ×
 * kill value, scaled up for high-HP targets (an OHKO shines when a normal hit wouldn't KO). Immune
 * targets (Fermeté / type / Ice) subtract kill value so the AI never plays into them. Allies caught by a
 * Line/Cone subtract kill value (friendly-fire KO risk). On a Clone, only what the Clone loses counts.
 * Fine heuristics (setup/threat) are deferred.
 */
function scoreOhko(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  currentPokemon: PokemonInstance,
  enemies: readonly PokemonInstance[],
  allies: readonly PokemonInstance[],
  move: MoveDefinition,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const affectedTiles = engine.tilesHitBy(currentPokemon.id, action.moveId, action.targetPosition);
  const isStopped = (target: PokemonInstance): boolean =>
    target.activeDefense?.kind === DefensiveKind.Endure ||
    isKnownToBeWasted(currentPokemon, target, move, engine, capabilities);
  const targetsHit = enemies.filter(
    (enemy) => isOnTiles(enemy.position, affectedTiles) && !isStopped(enemy),
  );
  if (targetsHit.length === 0) {
    return -1;
  }

  // Déni de menace (plan 159) : tuer d'un coup la menace n°1 vaut plus que le PV brut ; encore plus si
  // cette menace peut nous mettre KO.
  const threat = highestThreatEnemy(enemies, currentPokemon, engine, capabilities);
  const threatCanKoUs = threat !== null && wouldKoUs(enemies, currentPokemon, engine, capabilities);
  let score = 0;
  for (const target of targetsHit) {
    if (engine.ohkoImmunityAgainst(currentPokemon, move, target) !== null) {
      score -= weights.killPotential;
      continue;
    }
    if (shouldSubstituteBlock(currentPokemon, target, move)) {
      const cloneShare = knownCloneHp(engine, target, capabilities) / target.maxHp;
      score +=
        engine.hitChance(currentPokemon, move.id, target) *
        cloneShare *
        weights.killPotential *
        0.5;
      continue;
    }
    const hpFraction = target.currentHp / target.maxHp;
    const denialMultiplier = target.id === threat?.id ? (threatCanKoUs ? 2 : 1.5) : 1;
    const hitChance = engine.hitChance(currentPokemon, move.id, target);
    score +=
      hitChance *
      weights.killPotential *
      (0.5 + hpFraction) *
      denialMultiplier *
      targetShare(target);
  }

  const alliesHit = allies.filter((ally) => isOnTiles(ally.position, affectedTiles));
  for (const ally of alliesHit) {
    const share = shouldSubstituteBlock(currentPokemon, ally, move)
      ? ((ally.substituteHp ?? 0) / ally.maxHp) * 0.5
      : 1;
    score -= engine.hitChance(currentPokemon, move.id, ally) * share * weights.killPotential;
  }
  return score;
}

/**
 * Morphing garde-fou (transform, plan 157, #657): worth a heavy-CT cast only when copying a clearly
 * stronger mon. Scores by the offensive+defensive stat-total gap (target − caster, HP excluded since
 * the morph keeps its own HP). A gap of ≤10% returns a hard negative so the AI never wastes 900 CT
 * copying a weaker / comparable target; otherwise the gap scales `statChanges`.
 */
function scoreTransformApplication(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  currentPokemon: PokemonInstance,
  enemies: readonly PokemonInstance[],
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const target = enemies.find(
    (enemy) =>
      enemy.position.x === action.targetPosition.x && enemy.position.y === action.targetPosition.y,
  );
  if (!target || target.transformState) {
    return -1;
  }
  const statTotal = (mon: PokemonInstance): number => {
    const stats = effectiveCombatStats(mon);
    return stats.attack + stats.defense + stats.spAttack + stats.spDefense + stats.speed;
  };
  const casterTotal = statTotal(currentPokemon);
  if (casterTotal <= 0) {
    return -1;
  }
  const gap = (statTotal(target) - casterTotal) / casterTotal;
  if (gap <= 0.1) {
    return -1;
  }
  // À gap comparable, copier la menace n°1 (le sweeper adverse) vaut mieux qu'un tank équivalent.
  const threatBonus =
    highestThreatEnemy(enemies, currentPokemon, engine, capabilities)?.id === target.id ? 1.5 : 1;
  return gap * weights.statChanges * threatBonus;
}

/**
 * Cognobidon (belly-drum, plan 154), Dracacophonie, Décharnement: the HP cost makes it a potential blunder. Fail
 * cases (too little HP, stats already maxed) → hard negative; risky → neutral; safe → value the stages
 * really gained, a full bar of one stat being worth a K.O.
 */
function scoreBellyDrum(
  currentPokemon: PokemonInstance,
  enemies: readonly PokemonInstance[],
  { hpCostFraction, stats, stages }: Extract<Effect, { kind: typeof EffectKind.BellyDrum }>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const hpRatio = currentPokemon.currentHp / currentPokemon.maxHp;
  const gained = stats.reduce(
    (total, stat) => total + Math.min(stages, 6 - currentPokemon.statStages[stat]),
    0,
  );
  // Contestation would send them down.
  const isContrary = effectiveAbilityId(currentPokemon) === "contrary";
  if (hpRatio <= hpCostFraction || gained <= 0 || isContrary) {
    return -1;
  }
  // Des PV contre des crans (plan 161) : ne le jouer que si l'on survit au tour
  // pour en profiter — sinon on meurt avant d'avoir frappé, le boost est gâché.
  if (wouldKoUs(enemies, currentPokemon, engine, capabilities)) {
    return -1;
  }
  if (hpRatio < hpCostFraction + 0.2) {
    return 0;
  }
  return weights.killPotential * (gained / 6);
}

function sumStatStages(pokemon: PokemonInstance, stats: readonly StatName[]): number {
  let total = 0;
  for (const stat of stats) {
    total += pokemon.statStages[stat];
  }
  return total;
}

/**
 * Stat-manip (plan 146 ; heuristique fine plan 161) : valorise le gain net de crans pour le lanceur.
 * Boost (copie) / Renversement (inversion) / Permu* (échange) rapportent quand la cible est mieux lotie
 * que nous ; malus net quand la manip l'avantage. ×1.5 sur la menace n°1 (on lui vole/casse son setup).
 */
function scoreStatManip(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  move: MoveDefinition,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const target = enemies.find(
    (enemy) =>
      enemy.position.x === action.targetPosition.x && enemy.position.y === action.targetPosition.y,
  );
  if (!target) {
    return -1;
  }
  const penalty = -weights.statChanges;
  const threatMult =
    highestThreatEnemy(enemies, caster, engine, capabilities)?.id === target.id ? 1.5 : 1;
  const value = (gain: number): number =>
    gain <= 0 ? penalty : gain * weights.statChanges * 0.5 * threatMult;

  for (const effect of move.effects) {
    if (effect.kind === EffectKind.InvertStatStages) {
      // Inverser une cible boostée transforme ses crans positifs en malus ; sur une cible ≤ 0 c'est un
      // cadeau (on lui rend un buff) → malus.
      return value(sumStatStages(target, TRANSFERABLE_STATS));
    }
    if (effect.kind === EffectKind.CopyStatStages) {
      // Copier les crans d'une cible mieux boostée que nous = gain net de setup.
      return value(
        sumStatStages(target, TRANSFERABLE_STATS) - sumStatStages(caster, TRANSFERABLE_STATS),
      );
    }
    if (effect.kind === EffectKind.SwapStatStages) {
      return value(sumStatStages(target, effect.stats) - sumStatStages(caster, effect.stats));
    }
    if (effect.kind === EffectKind.SwapRawSpeed) {
      // Échanger la Vitesse brute avec une cible plus rapide nous vole son tempo.
      const gap = effectiveBaseSpeed(target) - effectiveBaseSpeed(caster);
      return gap <= 0 ? penalty : Math.min(3, gap / 30) * weights.statChanges * threatMult;
    }
  }
  return 0;
}

/**
 * Buée Noire (haze → ResetStatStages zone, plan 146 ; heuristique fine plan 161) : reset team-agnostic
 * d'un diamant r3 centré sur le lanceur. Bilan signé — on gagne à effacer les crans positifs ennemis et
 * nos propres crans négatifs, on perd à effacer nos crans positifs (et à nettoyer les malus ennemis).
 */
function scoreHazeReset(
  caster: PokemonInstance,
  radius: number,
  state: BattleState | undefined,
  weights: AiProfile["scoringWeights"],
): number {
  if (!state) {
    return 0;
  }
  let net = 0;
  for (const mon of state.pokemon.values()) {
    if (mon.currentHp <= 0 || manhattanDistance(mon.position, caster.position) > radius) {
      continue;
    }
    const sum = sumStatStages(mon, TRANSFERABLE_STATS);
    net += mon.playerId === caster.playerId ? -sum : sum;
  }
  return net <= 0 ? -1 : net * weights.statChanges * 0.5;
}

/**
 * Dépit (spite): a CT tempo tax. Worth more on a target about to act (high CT), wasted on a mon
 * behind a Substitute. Flat statChanges baseline, ×1.5 when the target's CT is near its threshold.
 */
const SPITE_HIGH_CT = 800;
function scoreSpiteApplication(
  targets: readonly PokemonInstance[],
  weights: AiProfile["scoringWeights"],
  state?: BattleState,
): number {
  let total = 0;
  for (const target of targets) {
    if (target.substituteHp !== undefined) {
      continue;
    }
    let score = weights.statChanges;
    const targetCt = state?.ctSnapshot?.[target.id];
    if (targetCt !== undefined && targetCt >= SPITE_HIGH_CT) {
      score *= 1.5;
    }
    total += score;
  }
  return total;
}

/**
 * Score placing an entry-hazard trap on the aimed tile (plan 131). The AI enumerates every tile in
 * range, so we reward tiles near enemies (likely to be traversed) and reject useless placements: on
 * an enemy's current tile (entry-only, no trigger), too far from any enemy, or stacking at cap. Since
 * traps are team-agnostic, a tile adjacent to one of our OWN mons is penalised (self-sabotage risk).
 */
function scoreEntryHazardSetter(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  enemies: readonly PokemonInstance[],
  allies: readonly PokemonInstance[],
  kind: EntryHazardKind,
  weights: AiProfile["scoringWeights"],
  state: BattleState,
): number {
  const livingEnemies = enemies.filter((enemy) => enemy.currentHp > 0);
  if (livingEnemies.length === 0) {
    return -1;
  }
  const tile = action.targetPosition;
  if (sinksInLiquid(state, kind, tile)) {
    return -1;
  }
  const nearest = Math.min(
    ...livingEnemies.map((enemy) => manhattanDistance(tile, enemy.position)),
  );
  // On an enemy = no entry trigger; beyond 3 tiles = unlikely to be walked over soon.
  const proximityScore = nearest === 0 ? 0 : Math.max(0, 4 - nearest);
  if (proximityScore === 0) {
    return -1;
  }
  // Team-agnostic traps also bite our own mons: don't lay one right next to an ally.
  const nearestAlly = allies
    .filter((ally) => ally.currentHp > 0)
    .reduce(
      (min, ally) => Math.min(min, manhattanDistance(tile, ally.position)),
      Number.POSITIVE_INFINITY,
    );
  if (nearestAlly <= 1) {
    return -1;
  }
  const existing = state.entryHazards.find(
    (cell) => cell.kind === kind && cell.tile.x === tile.x && cell.tile.y === tile.y,
  );
  if (existing && existing.layers >= maxLayersFor(kind)) {
    return -1;
  }
  let score = weights.statChanges * 0.6 * proximityScore;
  if (existing) {
    score *= 0.7;
  }
  return score;
}

function scoreDisableApplication(
  targets: readonly PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
  weights: AiProfile["scoringWeights"],
): number {
  let total = 0;
  for (const target of targets) {
    if (
      target.lastUsedMoveId === undefined ||
      target.volatileStatuses.some((v) => v.type === StatusType.Disabled)
    ) {
      continue;
    }
    let score = weights.statChanges;
    if (lastMoveIsThreat(target, moveRegistry)) {
      score *= 1.8;
    }
    const hpRatio = target.currentHp / target.maxHp;
    if (hpRatio < 0.3) {
      score *= 0.3;
    }
    total += score;
  }
  return total;
}

function scoreEncoreApplication(
  targets: readonly PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
  weights: AiProfile["scoringWeights"],
): number {
  let total = 0;
  for (const target of targets) {
    if (
      target.lastUsedMoveId === undefined ||
      target.volatileStatuses.some((v) => v.type === StatusType.Encored)
    ) {
      continue;
    }
    let score = weights.statChanges;
    if (lastMoveIsLowValue(target, moveRegistry)) {
      score *= 1.8;
    } else if (lastMoveIsThreat(target, moveRegistry)) {
      score *= 0.3;
    }
    total += score;
  }
  return total;
}

function scoreTauntApplication(
  targets: readonly PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
  weights: AiProfile["scoringWeights"],
): number {
  let total = 0;
  for (const target of targets) {
    if (target.volatileStatuses.some((v) => v.type === StatusType.Taunted)) {
      continue;
    }
    let score = weights.statChanges;
    const ratio = statusMoveRatio(target, moveRegistry);
    if (ratio >= 0.4) {
      score *= 1.8;
    }
    const hpRatio = target.currentHp / target.maxHp;
    if (hpRatio < 0.3) {
      score *= 0.3;
    }
    total += score;
  }
  return total;
}

/** Piège de Venin: three drops at once, but only on a poisoned target without a Clone. */
function scoreVenomDrench(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const target = findAt(enemies, action.targetPosition);
  const isPoisoned = target?.statusEffects.some(
    (status) => status.type === StatusType.Poisoned || status.type === StatusType.BadlyPoisoned,
  );
  if (
    target === undefined ||
    isPoisoned !== true ||
    hasSubstitute(target) ||
    knownAbilityId(target, capabilities) === "contrary"
  ) {
    return -1;
  }
  const lowerable = VENOM_DRENCHED_STATS.filter((stat) => target.statStages[stat] > -6);
  if (lowerable.length === 0) {
    return -1;
  }
  const hitChance = expectedHitChance(caster, action.moveId, target, engine, capabilities);
  const share = lowerable.length / VENOM_DRENCHED_STATS.length;
  return hitChance * share * weights.statChanges * 1.5;
}

/** An ally's boost with a foe within reach: just ahead of ending the turn, a real strike wins. */
function boostWithOpening(weights: AiProfile["scoringWeights"], boosts: number): number {
  return FACING_THE_FOE + weights.statChanges * 0.1 * boosts;
}

function scoreAllyTargetMove(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  currentPokemon: PokemonInstance,
  allies: PokemonInstance[],
  enemies: readonly PokemonInstance[],
  move: MoveDefinition,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
): number {
  // Vœu may also be made for oneself.
  const candidates = move.targetsAllyOrSelf === true ? [currentPokemon, ...allies] : allies;
  const target = findAt(candidates, action.targetPosition);
  if (!target) {
    return -1;
  }

  // Coup d'Main (helping-hand): buff an adjacent ally. Modest flat value; the payoff depends on the
  // ally landing an offensive move next, which the scorer cannot foresee, so keep it conservative.
  const hasHelpingHand = move.effects.some((effect) => effect.kind === EffectKind.HelpingHand);
  if (hasHelpingHand) {
    return hasOpeningToAttack(currentPokemon, enemies, moveRegistry)
      ? boostWithOpening(weights, 1)
      : weights.statChanges * 0.8;
  }

  // Cri Draconique (dragon-cheer): worth a stat boost given to an ally once it crits one time out of two,
  // as a Dragon does from the first cry. A single stage barely shows: no better than ending the turn when
  // there is someone to strike. Past the sure crit, it is wasted.
  const hasAllyCritBuff = move.effects.some(
    (effect) => effect.kind === EffectKind.RaiseCritStage && effect.target === EffectTarget.Targets,
  );
  if (hasAllyCritBuff) {
    const boost = target.critStageBoost ?? 0;
    if (boost >= 3) {
      return -1;
    }
    const isFaint = boost === 0 && !engine.getPokemonTypes(target.id).includes(PokemonType.Dragon);
    if (hasOpeningToAttack(currentPokemon, enemies, moveRegistry)) {
      return boostWithOpening(weights, isFaint ? 0 : 1);
    }
    return weights.statChanges * (isFaint ? 0.8 : ALLY_BUFF_FREE_TURN);
  }

  // Wish (delayed heal) and ally-targeted heal: value by the recipient's missing HP.
  const wishEffect = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.PostWish }> =>
      effect.kind === EffectKind.PostWish,
  );
  if (wishEffect !== undefined) {
    const missing = 1 - target.currentHp / target.maxHp;
    if (missing <= 0.1) {
      return 0;
    }
    return missing * weights.killPotential * 0.7;
  }
  const allyHeal = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.HealTarget }> =>
      effect.kind === EffectKind.HealTarget && effect.radius === undefined,
  );
  if (allyHeal !== undefined) {
    const missing = isHealBlocked(target) ? 0 : 1 - target.currentHp / target.maxHp;
    return missing <= 0.1 ? 0 : missing * weights.killPotential * 0.8;
  }

  // Coaching, Brume Capiteuse : un allié à Contraire y perdrait.
  if (statChangesToward(move, EffectTarget.Targets, "raise").length > 0) {
    const headroom = buffHeadroom(target, move, EffectTarget.Targets);
    const isWasted =
      headroom <= 0 ||
      effectiveAbilityId(target) === "contrary" ||
      shouldSubstituteBlock(currentPokemon, target, move);
    if (isWasted) {
      return -1;
    }
    return hasOpeningToAttack(currentPokemon, enemies, moveRegistry)
      ? boostWithOpening(weights, headroom)
      : weights.statChanges * ALLY_BUFF_FREE_TURN * headroom;
  }

  const hasTransfer = move.effects.some((effect) => effect.kind === EffectKind.TransferStatStages);
  if (!hasTransfer) {
    return 0;
  }

  let casterPositive = 0;
  let casterNegative = 0;
  let targetPositive = 0;
  for (const stat of TRANSFERABLE_STATS) {
    const cs = currentPokemon.statStages[stat];
    const ts = target.statStages[stat];
    if (cs > 0) {
      casterPositive += cs;
    } else {
      casterNegative += cs;
    }
    if (ts > 0) {
      targetPositive += ts;
    }
  }

  if (casterPositive === 0) {
    return -20;
  }

  let score = casterPositive * 4 + casterNegative * 2;
  if (targetPositive < casterPositive) {
    score += 8;
  }
  return score * (weights.statChanges / 10 + 1);
}

function scoreTargetedHeal(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  allies: PokemonInstance[],
  enemies: PokemonInstance[],
  percent: number,
  weights: AiProfile["scoringWeights"],
): number {
  const ally = allies.find(
    (candidate) =>
      candidate.position.x === action.targetPosition.x &&
      candidate.position.y === action.targetPosition.y,
  );
  if (ally !== undefined) {
    const missing = isHealBlocked(ally) ? 0 : 1 - ally.currentHp / ally.maxHp;
    return missing <= 0.1 ? 0 : Math.min(missing, percent) * weights.killPotential * 0.8;
  }
  // Healing an enemy (heal-pulse can reach foes) is always a mistake for the AI.
  const enemy = enemies.find(
    (candidate) =>
      candidate.position.x === action.targetPosition.x &&
      candidate.position.y === action.targetPosition.y,
  );
  return enemy === undefined ? -1 : -weights.killPotential;
}

/** Anti-Brume : une protection adverse de moins vaut un cran, un champ adverse aussi ; le nôtre coûte. */
function scoreBlowAway(
  user: PokemonInstance,
  move: MoveDefinition,
  state: BattleState,
  weights: AiProfile["scoringWeights"],
): number | undefined {
  const wind = move.effects.find((effect) => effect.kind === EffectKind.BlowAwayAuras);
  if (wind === undefined) {
    return undefined;
  }
  const casterIds = new Set(auraCastersNear(state, user, wind.radius));
  const broken = state.auras.filter(({ casterPokemonId }) => casterIds.has(casterPokemonId));
  const fields = state.fieldTerrains
    .filter(({ tiles }) => isOnTiles(user.position, tiles))
    .map(({ casterId }) => (state.pokemon.get(casterId)?.playerId === user.playerId ? -1 : 1));
  return (
    (broken.length * 1.5 + fields.reduce((total, value) => total + value, 0)) * weights.statChanges
  );
}

function scoreSelfMove(
  currentPokemon: PokemonInstance,
  enemies: PokemonInstance[],
  allies: readonly PokemonInstance[],
  move: MoveDefinition,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
  state?: BattleState,
): number {
  const hasSelfBuff = move.effects.some(
    (effect) =>
      effect.kind === EffectKind.StatChange &&
      effect.target === EffectTarget.Self &&
      effect.stages > 0,
  );

  // Recyclage (recycle → RecycleItem, plan 142 ; heuristique fine plan 161) : ne récupère un objet que
  // si le lanceur en a consommé un — sinon c'est un tour perdu.
  const hasRecycle = move.effects.some((effect) => effect.kind === EffectKind.RecycleItem);
  if (hasRecycle) {
    return currentPokemon.consumedItemId === undefined ? -1 : weights.statChanges;
  }

  const hazardRemoval = move.effects.find(
    (effect): effect is Extract<Effect, { kind: typeof EffectKind.RemoveEntryHazards }> =>
      effect.kind === EffectKind.RemoveEntryHazards,
  );
  // Grand Nettoyage : ce que le ménage rapporte en plus des crans.
  let cleaningValue = 0;
  if (hazardRemoval !== undefined) {
    if (!state) {
      return weights.statChanges;
    }
    const hazardNearby = state.entryHazards.some(
      (cell) => manhattanDistance(cell.tile, currentPokemon.position) <= hazardRemoval.radius,
    );
    const cleaning = hazardNearby ? weights.statChanges * 1.5 : 0;
    const blowing = scoreBlowAway(currentPokemon, move, state, weights);
    if (blowing !== undefined) {
      return cleaning + blowing > 0 ? cleaning + blowing : -1;
    }
    if (!hasSelfBuff) {
      return hazardNearby ? cleaning : -1;
    }
    cleaningValue = cleaning + scoreCloneRemoval(currentPokemon, move, state, weights);
  }

  // Requiem (perish-song): hits the caster too, so it is a desperation / mutual-KO tool. Value it only
  // when the caster is hurt and there are healthy enemies to drag down; skip if already counting down.
  const hasPerishSong = move.effects.some((effect) => effect.kind === EffectKind.PostPerishSong);
  if (hasPerishSong) {
    if (
      currentPokemon.perishAura !== undefined ||
      engine.isPerishAuraScreened(
        currentPokemon,
        move,
        (foe) => knownAbilityId(foe, capabilities) !== undefined,
      )
    ) {
      return -1;
    }
    const healthyEnemies = enemies.filter((enemy) => enemy.currentHp / enemy.maxHp > 0.6).length;
    if (healthyEnemies === 0) {
      return 0;
    }
    const desperation = 1 - currentPokemon.currentHp / currentPokemon.maxHp;
    return desperation * healthyEnemies * weights.killPotential * 0.5;
  }

  const weatherEffect = move.effects.find((effect) => effect.kind === EffectKind.SetWeather);
  if (weatherEffect !== undefined && state !== undefined) {
    if (canSecureKoNow(currentPokemon, enemies, moveRegistry, engine, capabilities)) {
      return -1;
    }
    const advantage = weatherAdvantage(
      weatherEffect.weather,
      currentPokemon,
      state,
      moveRegistry,
      engine,
      capabilities,
    );
    return advantage <= 0
      ? -1
      : weights.statChanges * setterDurabilityMultiplier(currentPokemon, engine) * advantage;
  }

  const postAuraEffect = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.PostAura }> =>
      effect.kind === EffectKind.PostAura,
  );
  if (postAuraEffect) {
    if (!state) {
      return weights.statChanges;
    }
    const alreadyHasSameKind = state.auras.some(
      (aura) => aura.casterPokemonId === currentPokemon.id && aura.kind === postAuraEffect.aura,
    );
    if (alreadyHasSameKind) {
      return -1;
    }
    let alliesInRadius = 0;
    for (const candidate of state.pokemon.values()) {
      if (!isHelpedWith(currentPokemon, candidate)) {
        continue;
      }
      if (candidate.id === currentPokemon.id) {
        continue;
      }
      if (isWithinAuraRadius(currentPokemon.position, candidate.position)) {
        alliesInRadius += 1;
      }
    }
    const earlyMultiplier = setterDurabilityMultiplier(currentPokemon, engine);

    let threatBonus = 1.0;
    if (postAuraEffect.aura === AuraKind.Mist) {
      threatBonus = enemyHasStatDecreaseMoveInRange(enemies, currentPokemon, 5) ? 1.5 : 1.0;
    } else if (postAuraEffect.aura === AuraKind.Safeguard) {
      threatBonus = enemyHasStatusMoveInRange(enemies, currentPokemon, 5) ? 1.5 : 1.0;
    }

    return weights.statChanges * earlyMultiplier * (1 + alliesInRadius) * threatBonus;
  }

  // Vigilance : n'arrête que les capacités de statut, inutile si aucun ennemi proche n'en a.
  if (
    move.effects.some(
      (effect) =>
        effect.kind === EffectKind.Defensive && effect.defenseKind === DefensiveKind.CraftyShield,
    )
  ) {
    return enemyHasStatusMoveInRange(enemies, currentPokemon, 5) ? weights.statChanges : -1;
  }

  // Bouclier Royal, Blocage, Piège de Fil, Rempart Brûlant : n'arrêtent que les attaques, et
  // punissent le contact, comme Blockhaus.
  const shield = move.effects.find((effect) => effect.kind === EffectKind.Defensive);
  const isStruck = () => anyEnemyCanStrike(enemies, currentPokemon, moveRegistry);
  if (shield !== undefined && shieldOf(shield.defenseKind)?.stopsStatusMoves === false) {
    const status = shieldOf(shield.defenseKind)?.contactCost?.status;
    const punishable =
      status === undefined
        ? enemies
        : enemies.filter((enemy) =>
            engine.canReceiveStatus(
              currentPokemon,
              asKnown(enemy, capabilities),
              move,
              status,
              capabilities.readsDamage,
            ),
          );
    const worth = isStruck()
      ? scorePunishingShield(
          currentPokemon,
          enemies,
          punishable,
          move,
          moveRegistry,
          engine,
          weights,
          capabilities,
        )
      : -1;
    if (worth <= 0 || !capabilities.readsDamage) {
      return worth;
    }
    // Exagide gets its Shield Forme back.
    const reader = formReader(currentPokemon, enemies, allies, moveRegistry, engine, capabilities);
    return worth + weights.killPotential * ownFormWorth(currentPokemon, move, reader);
  }
  if (shield?.defenseKind === DefensiveKind.BanefulBunker) {
    const poisonable = enemies.filter((enemy) =>
      engine.canReceiveStatus(
        currentPokemon,
        asKnown(enemy, capabilities),
        move,
        StatusType.Poisoned,
        capabilities.readsDamage,
      ),
    );
    return isStruck() || enemyHasStatusMoveInRange(enemies, currentPokemon, 5)
      ? scorePunishingShield(
          currentPokemon,
          enemies,
          poisonable,
          move,
          moveRegistry,
          engine,
          weights,
          capabilities,
        )
      : -1;
  }

  const postFieldTerrainEffect = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.PostFieldTerrain }> =>
      effect.kind === EffectKind.PostFieldTerrain,
  );
  if (postFieldTerrainEffect) {
    if (!state) {
      return weights.statChanges;
    }
    // Re-posting the same terrain on a tile already covered by it is wasteful.
    if (getFieldTerrainAt(state, currentPokemon.position) === postFieldTerrainEffect.terrain) {
      return -1;
    }
    let groundedAlliesInRadius = 0;
    for (const candidate of state.pokemon.values()) {
      if (!isHelpedWith(currentPokemon, candidate)) {
        continue;
      }
      const dx = Math.abs(candidate.position.x - currentPokemon.position.x);
      const dy = Math.abs(candidate.position.y - currentPokemon.position.y);
      if (dx + dy <= FIELD_TERRAIN_RADIUS) {
        groundedAlliesInRadius += 1;
        // Surf Caudal: a terrain that doubles its Speed is worth one more ally.
        if (
          postFieldTerrainEffect.terrain === FieldTerrain.Electric &&
          effectiveAbilityId(candidate) === "surge-surfer"
        ) {
          groundedAlliesInRadius += 1;
        }
      }
    }
    const earlyMultiplier = setterDurabilityMultiplier(currentPokemon, engine);
    let threatBonus = 1.0;
    if (
      postFieldTerrainEffect.terrain === FieldTerrain.Electric ||
      postFieldTerrainEffect.terrain === FieldTerrain.Misty
    ) {
      // Electric blocks sleep, Misty blocks status: more valuable under an enemy status threat.
      threatBonus = enemyHasStatusMoveInRange(enemies, currentPokemon, 5) ? 1.5 : 1.0;
    }
    return weights.statChanges * earlyMultiplier * groundedAlliesInRadius * threatBonus;
  }

  const hasPostDistortion = move.effects.some(
    (effect) => effect.kind === EffectKind.PostDistortion,
  );
  if (hasPostDistortion) {
    if (!state) {
      return weights.statChanges;
    }
    // Re-posting where the caster already stands inside a zone is wasteful (mirror field terrains).
    if (isInDistortionZone(state, currentPokemon.position)) {
      return -1;
    }
    // Distorsion pays off when our SLOW mons share the zone with faster enemies. Estimate the
    // benefit as the count of allies (incl. self) inside the zone radius that are slower than the
    // median enemy speed; no slow beneficiaries → no value.
    const enemySpeeds = withFoesAsKnown(currentPokemon, engine, capabilities, () =>
      enemies
        .filter((enemy) => enemy.currentHp > 0)
        .map((enemy) => engine.getTurnOrderSpeed(asKnown(enemy, capabilities)))
        .sort(compareTurnOrder),
    );
    const medianEnemySpeed = enemySpeeds[Math.floor(enemySpeeds.length / 2)];
    if (medianEnemySpeed === undefined) {
      return 0;
    }
    let slowBeneficiaries = 0;
    for (const candidate of state.pokemon.values()) {
      if (candidate.currentHp <= 0 || candidate.playerId !== currentPokemon.playerId) {
        continue;
      }
      const dx = Math.abs(candidate.position.x - currentPokemon.position.x);
      const dy = Math.abs(candidate.position.y - currentPokemon.position.y);
      if (
        dx + dy <= DISTORTION_RADIUS &&
        compareTurnOrder(engine.getTurnOrderSpeed(candidate), medianEnemySpeed) < 0
      ) {
        slowBeneficiaries += 1;
      }
    }
    if (slowBeneficiaries === 0) {
      return 0;
    }
    return (
      weights.statChanges * setterDurabilityMultiplier(currentPokemon, engine) * slowBeneficiaries
    );
  }

  const hasPostSubstitute = move.effects.some(
    (effect) => effect.kind === EffectKind.PostSubstitute,
  );
  if (hasPostSubstitute) {
    if (currentPokemon.substituteHp !== undefined) {
      return -1;
    }
    const hpRatio = currentPokemon.currentHp / currentPokemon.maxHp;
    if (hpRatio <= 0.25) {
      return 0;
    }
    let multiplier = 1.0;
    if (
      enemyHasStatusMoveInRange(enemies, currentPokemon, 5) ||
      enemyHasStatDecreaseMoveInRange(enemies, currentPokemon, 5)
    ) {
      multiplier *= 1.5;
    }
    if (state && (state.actionCounter ?? 0) <= 6) {
      multiplier *= 1.2;
    }
    if (hpRatio < 0.4) {
      multiplier *= 0.5;
    }
    return weights.statChanges * 1.5 * multiplier;
  }

  // Self-heal (recover, soft-boiled, slack-off): value by missing HP.
  const healSelf = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.HealSelf }> =>
      effect.kind === EffectKind.HealSelf,
  );
  if (healSelf !== undefined) {
    // Repos fails, healing included, when the user can't fall asleep.
    if (isRest(move) && engine.outcomeOf(currentPokemon, currentPokemon, move, () => 0).hasFailed) {
      return -1;
    }
    const missing = 1 - currentPokemon.currentHp / currentPokemon.maxHp;
    if (missing <= 0.1) {
      return 0;
    }
    const formWorth = capabilities.readsDamage
      ? healedFormWorth(
          currentPokemon,
          Math.floor(currentPokemon.maxHp * healSelf.percent),
          formReader(currentPokemon, enemies, allies, moveRegistry, engine, capabilities),
        )
      : 0;
    return (Math.min(missing, healSelf.percent) * 0.9 + formWorth) * weights.killPotential;
  }

  // Avale : le soin dépend des charges de Stockage, sans charge la capacité échoue.
  if (move.effects.some((effect) => effect.kind === EffectKind.SwallowHeal)) {
    const layers = currentPokemon.stockpileCount ?? 0;
    const missing = 1 - currentPokemon.currentHp / currentPokemon.maxHp;
    if (layers === 0 || missing <= 0.1 || isHealBlocked(currentPokemon)) {
      return -1;
    }
    return Math.min(missing, swallowHealPercent(layers)) * weights.killPotential * 0.9;
  }

  // Heal-over-time setup (ingrain, aqua-ring): worthwhile when hurt and not already active.
  const hotEffect = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.PostHealOverTime }> =>
      effect.kind === EffectKind.PostHealOverTime,
  );
  if (hotEffect !== undefined) {
    if (currentPokemon.volatileStatuses.some((v) => v.type === hotEffect.status)) {
      return -1;
    }
    const missing = 1 - currentPokemon.currentHp / currentPokemon.maxHp;
    return missing < 0.25 ? 0 : missing * weights.killPotential * 0.4;
  }

  // Life Dew (ally radius heal): sum of allies' missing HP within radius.
  const radiusHeal = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.HealTarget }> =>
      effect.kind === EffectKind.HealTarget && effect.radius !== undefined,
  );
  if (radiusHeal !== undefined) {
    if (!state) {
      return weights.killPotential * 0.5;
    }
    const radius = radiusHeal.radius ?? 0;
    let missingSum = 0;
    for (const candidate of state.pokemon.values()) {
      if (!isHelpedWith(currentPokemon, candidate)) {
        continue;
      }
      const dx = Math.abs(candidate.position.x - currentPokemon.position.x);
      const dy = Math.abs(candidate.position.y - currentPokemon.position.y);
      if (dx + dy <= radius && !isHealBlocked(candidate)) {
        missingSum += 1 - candidate.currentHp / candidate.maxHp;
      }
    }
    return missingSum <= 0.1 ? 0 : missingSum * weights.killPotential * 0.6;
  }

  // Grondement / Magné-Contrôle (radius ally stat buff): value by the count of qualifying allies
  // (incl. self) inside the radius. The move scores -1 when nobody in
  // range gains from it (gated ability missing, maxed stage, Contraire) — avoids a visible no-op.
  const radiusBuff = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.StatChange }> =>
      effect.kind === EffectKind.StatChange && effect.radius !== undefined && effect.stages > 0,
  );
  if (radiusBuff !== undefined) {
    if (!state) {
      return weights.statChanges;
    }
    const radius = radiusBuff.radius ?? 0;
    let beneficiaries = 0;
    for (const candidate of state.pokemon.values()) {
      if (!isHelpedWith(currentPokemon, candidate)) {
        continue;
      }
      if (manhattanDistance(candidate.position, currentPokemon.position) > radius) {
        continue;
      }
      if (radiusBuff.abilityGate !== undefined) {
        const ability = effectiveAbilityId(candidate);
        if (ability === undefined || !radiusBuff.abilityGate.includes(ability)) {
          continue;
        }
      }
      if (effectiveAbilityId(candidate) === "contrary") {
        beneficiaries -= 1;
        continue;
      }
      beneficiaries += buffHeadroom(candidate, move, radiusBuff.target);
    }
    if (beneficiaries <= 0) {
      return -1;
    }
    return hasOpeningToAttack(currentPokemon, enemies, moveRegistry)
      ? boostWithOpening(weights, beneficiaries)
      : beneficiaries * weights.statChanges;
  }

  // Aromatherapy (team status cure): value by allies carrying a major status in radius.
  const cureEffect = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.CureTeamStatus }> =>
      effect.kind === EffectKind.CureTeamStatus,
  );
  if (cureEffect !== undefined && !hasSelfBuff) {
    if (!state) {
      return weights.statChanges;
    }
    let statusedAllies = 0;
    for (const candidate of state.pokemon.values()) {
      if (!isHelpedWith(currentPokemon, candidate)) {
        continue;
      }
      const dx = Math.abs(candidate.position.x - currentPokemon.position.x);
      const dy = Math.abs(candidate.position.y - currentPokemon.position.y);
      if (dx + dy <= cureEffect.radius && candidate.statusEffects.length > 0) {
        statusedAllies += 1;
      }
    }
    return statusedAllies === 0 ? 0 : statusedAllies * weights.statChanges * 2;
  }

  // Possessif (imprison): worth it only when an enemy shares moves with us; best when it seals
  // several. -1 if already active or nothing to seal.
  const hasImprison = move.effects.some((effect) => effect.kind === EffectKind.PostImprison);
  if (hasImprison) {
    if (currentPokemon.volatileStatuses.some((v) => v.type === StatusType.Imprisoning)) {
      return -1;
    }
    const myMoves = new Set(effectiveMoveIds(currentPokemon));
    let maxShared = 0;
    for (const enemy of enemies) {
      if (enemy.currentHp <= 0) {
        continue;
      }
      const shared = effectiveMoveIds(enemy).filter((id) => myMoves.has(id)).length;
      if (shared > maxShared) {
        maxShared = shared;
      }
    }
    if (maxShared === 0) {
      return -1;
    }
    const base = weights.statChanges * maxShared;
    return maxShared >= 2 ? base * 1.5 : base;
  }

  // Puissance (focus-energy) / Affilage (laser-focus): crit setup. Guard against restacking a
  // boost that is already maxed / already armed; otherwise value it like a generic self-buff.
  const hasCritSetup = move.effects.some(
    (effect) =>
      (effect.kind === EffectKind.RaiseCritStage && effect.target === EffectTarget.Self) ||
      effect.kind === EffectKind.ArmGuaranteedCrit,
  );
  if (hasCritSetup) {
    if (currentPokemon.guaranteedCritArmed === true || (currentPokemon.critStageBoost ?? 0) >= 3) {
      return -1;
    }
    // Le crit ne paie que derrière une vraie frappe : sans move offensif au moveset, c'est du vent
    // (plan 159).
    const hasOffensiveMove = effectiveMoveIds(currentPokemon).some((moveId) => {
      const candidate = moveRegistry.get(moveId);
      return candidate !== undefined && getEffectivePowerFloor(candidate) > 0;
    });
    if (!hasOffensiveMove) {
      return -1;
    }
    const nearestEnemyDist = closestEnemyManhattanDistance(currentPokemon.position, enemies);
    return nearestEnemyDist > 2 ? weights.statChanges * 3 : weights.statChanges;
  }

  const isStockpile = move.effects.some((effect) => effect.kind === EffectKind.Stockpile);
  if (isStockpile && (currentPokemon.stockpileCount ?? 0) >= MAX_STOCKPILE_LAYERS) {
    return -1;
  }
  if (!hasSelfBuff && !isStockpile) {
    return 0;
  }

  /*
   * 🔴 Un buff AU PLAFOND ne fait RIEN, et c'est ce qui faisait tourner les parties en rond.
   *
   * Mesuré au plan 214 (`pnpm ai:bench`) : en miroir — mêmes équipes des deux côtés — jusqu'à
   * 8 parties sur 40 ne se terminaient JAMAIS, et les paliers montaient à +6 dans les SIX
   * affrontements, Facile contre Facile compris. Observé en direct : Racaillou à `Déf 120 ➜ 480`,
   * tout le monde à 100 % de PV, plus personne capable de blesser personne.
   *
   * La cause était ici : ce score ne regardait jamais le palier courant, donc relancer Armure
   * (`clampStages` ne bouge plus d'un cran) valait autant qu'au premier lancer. L'IA rejouait
   * indéfiniment un coup sans effet.
   *
   * `-1` et non `0` : le score doit être NÉGATIF pour que `pickScoredAction` écarte l'action de son
   * `topN` (il filtre sur `score >= 0`). À 0, elle restait candidate et pouvait être piochée.
   */
  // Extravaillance soigne aussi le statut de son lanceur, même quand ses crans ne montent plus.
  const curesItself = cureEffect !== undefined && currentPokemon.statusEffects.length > 0;
  const cureValue = curesItself ? weights.statChanges * 2 : 0;
  const isContrary = effectiveAbilityId(currentPokemon) === "contrary";
  const headroom = isStockpile
    ? stockpileHeadroom(currentPokemon)
    : buffHeadroom(currentPokemon, move, EffectTarget.Self);
  if (headroom <= 0 || isContrary) {
    const leftover = cureValue + cleaningValue;
    return leftover > 0 ? leftover : -1;
  }

  /*
   * 🔴 GARDE, et non un poids : on ne se renforce JAMAIS quand on peut mettre K.O. maintenant.
   *
   * Retour de l'humain après avoir joué contre Difficile (2026-09-17) : « il cherche encore à se setup
   * alors qu'il avait des ouvertures ». La cause est structurelle, pas numérique — `statChanges` et
   * `killPotential` vivent dans la MÊME somme, donc tout réglage qui rend le buff correct « en
   * moyenne » peut, sur un cas précis, dépasser une attaque qui aurait dû être imbattable.
   *
   * Baisser `statChanges` (ce qu'on avait fait) est un colmatage : il tient aujourd'hui et se
   * recassera au prochain ajustement de poids, sans que rien ne le signale avant le prochain banc.
   * Une garde, elle, survit à tous les réglages futurs parce qu'elle n'est plus une question
   * d'équilibrage.
   *
   * Le patron vient de `SimpleHeuristicsPlayer` (poke-env, la bibliothèque de référence des IA
   * Pokemon) : le buff n'y est pas mis en concurrence avec les attaques dans un score commun, il est
   * **conditionné** en amont — PV pleins ET matchup favorable, sinon on ne l'envisage même pas.
   */
  if (canSecureKoNow(currentPokemon, enemies, moveRegistry, engine, capabilities)) {
    return -1;
  }

  /*
   * 🔴 COÛT D'OPPORTUNITÉ : se préparer coûte un tour, et ce tour vaut ce qu'on aurait pu en faire.
   *
   * Le scorer note chaque action ISOLÉMENT — c'est son principe, et c'est aussi son angle mort. Un
   * buff valait donc autant qu'une ouverture soit disponible ou non. Retour de l'humain après avoir
   * joué contre Difficile (2026-09-17) : « il cherche encore à se setup alors qu'il avait des
   * ouvertures ».
   *
   * L'ancien critère — « aucun ennemi à moins de 2 cases » — mesurait la mauvaise chose : un Pokemon
   * porteur d'une capacité de portée 4 posté à 3 cases touchait le bonus de préparation ALORS QU'IL
   * POUVAIT FRAPPER. On demande maintenant ce qui compte vraiment : ai-je une attaque qui porte, tout
   * de suite ?
   */
  const hasOpening = hasOpeningToAttack(currentPokemon, enemies, moveRegistry);
  // Stockage se recharge après chaque Avale : à portée d'attaque, le cycle ne finirait jamais.
  if (isStockpile && hasOpening) {
    return -1;
  }
  // Ultime Bastion cloue son lanceur : hors de portée d'un ennemi, il n'en bougerait plus.
  if (!hasOpening && move.effects.some((effect) => effect.kind === EffectKind.MarkLastStand)) {
    return -1;
  }
  const base = hasOpening
    ? weights.statChanges * SETUP_WITH_OPENING
    : weights.statChanges * SETUP_FREE_TURN;
  // Le score suit le gain RÉEL : un move à +2 vaut moitié prix à +5, un move à +1 vaut plein tarif
  // jusqu'à +5 puis plus rien. Voir `buffHeadroom`.
  const total = base * headroom + cureValue + cleaningValue;
  return total > 0 ? total : -1;
}

/**
 * Peut-on mettre un ennemi K.O. dès ce tour, depuis là où on est ?
 *
 * `estimate.min` et non `max` : on ne renonce à se renforcer que pour un coup qui tue s'il touche, et
 * qui a plus de chances de toucher que de rater. Le même seuil que `scoreDamagingMove` emploie pour créditer un K.O., donc
 * la garde et le score parlent de la même chose.
 */
function canSecureKoNow(
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  capabilities: AiProfile["capabilities"],
): boolean {
  for (const moveId of effectiveMoveIds(caster)) {
    const candidate = moveAsPlayed(caster, moveId, moveRegistry, engine);
    if (candidate === undefined || getEffectivePowerFloor(candidate) <= 0) {
      continue;
    }
    if (candidate.cannotKo === true) {
      continue;
    }
    const reach = getMoveMaxReach(candidate.targeting);
    for (const enemy of enemies) {
      if (manhattanDistance(caster.position, enemy.position) > reach) {
        continue;
      }
      if (
        isKnownToBeWasted(caster, enemy, candidate, engine, capabilities) ||
        expectedHitChance(caster, moveId, enemy, engine, capabilities) <= 0.5
      ) {
        continue;
      }
      const estimate = capabilities.readsDamage
        ? estimateKnownDamage(engine, caster.id, moveId, enemy, capabilities)
        : readNaiveDamage(candidate, caster.level, enemy);
      if (
        estimate &&
        estimate.min >= enemy.currentHp &&
        !survivesLethalHit(enemy, capabilities, { attacker: caster, move: candidate }, estimate)
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Y a-t-il, MAINTENANT, une attaque qui atteint un ennemi depuis là où on est ?
 *
 * Approximation assumée : on compare la portée maximale du move à la distance de Manhattan, sans
 * vérifier la ligne de vue ni la forme exacte du patron. Une approximation généreuse est le bon sens
 * ici — elle fait renoncer à un setup dans quelques cas où l'attaque n'aurait pas porté, ce qui coûte
 * un tour ; l'inverse fait passer à côté d'une ouverture, ce que l'humain a vu en jouant.
 */
function hasOpeningToAttack(
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
): boolean {
  const nearest = closestEnemyManhattanDistance(caster.position, enemies as PokemonInstance[]);
  if (!Number.isFinite(nearest)) {
    return false;
  }
  return effectiveMoveIds(caster).some((moveId) => {
    const candidate = moveRegistry.get(moveId);
    if (candidate === undefined || getEffectivePowerFloor(candidate) <= 0) {
      return false;
    }
    return getMoveMaxReach(candidate.targeting) >= nearest;
  });
}

/**
 * Extrait les changements de stat d'un move vers une cible donnée, dans le bon sens.
 *
 * Prédicat de TYPE et non filtre nu : sans lui, `Array.filter` ne rétrécit pas le type de l'union
 * d'effets, et chaque appelant devait rouvrir un `if (effect.kind !== …) continue` que le runtime
 * n'atteignait jamais — trois branches mortes relevées en revue de code.
 */
function statChangesToward(
  move: MoveDefinition,
  target: EffectTarget,
  direction: "raise" | "lower",
): Extract<Effect, { kind: typeof EffectKind.StatChange }>[] {
  return move.effects.filter(
    (effect): effect is Extract<Effect, { kind: typeof EffectKind.StatChange }> =>
      effect.kind === EffectKind.StatChange &&
      effect.target === target &&
      (direction === "raise" ? effect.stages > 0 : effect.stages < 0),
  );
}

/** Dégommage and Don Naturel cost the user its item. */
function spendsHeldItem(move: MoveDefinition): boolean {
  return (
    move.typeFromHeldItem === HeldItemTypeSource.Berry ||
    move.effects.some((effect) => effect.kind === EffectKind.FlingItem)
  );
}

/** Surchauffe costs a stat, Dégommage an item, Charge Glaive its guard: the user comes out of it weaker. */
function weakensUser(move: MoveDefinition): boolean {
  return (
    spendsHeldItem(move) ||
    move.effects.some(
      (effect) =>
        effect.kind === EffectKind.StatChange &&
        effect.target === EffectTarget.Self &&
        effect.stages < 0,
    ) ||
    exposesUser(move)
  );
}

function appliesStatus(effect: Effect, status: StatusType): boolean {
  return effect.kind === EffectKind.Status && "status" in effect && effect.status === status;
}

/** Charge Glaive. */
function exposesUser(move: MoveDefinition): boolean {
  return move.effects.some((effect) => appliesStatus(effect, StatusType.Exposed));
}

function isEnemyDrop(
  effect: Effect,
): effect is Extract<Effect, { kind: typeof EffectKind.StatChange }> {
  return (
    effect.kind === EffectKind.StatChange &&
    effect.target === EffectTarget.Targets &&
    effect.stages < 0
  );
}

/** False when the profile knows that this effect of the move does nothing to the target. */
function canTakeHold(
  effect: Effect,
  caster: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
  engine: BattleEngine,
  capabilities: AiProfile["capabilities"],
): boolean {
  if (effect.kind === EffectKind.Status && effect.target !== EffectTarget.Self) {
    const statuses = "statuses" in effect ? effect.statuses : [effect.status];
    return statuses.some((status) =>
      engine.canReceiveStatus(caster, target, move, status, capabilities.readsDamage),
    );
  }
  return (
    !isEnemyDrop(effect) ||
    engine.canLowerStat(caster, target, move, effect.stat, effect.stages, capabilities.readsDamage)
  );
}

function isSelfEffect(effect: Effect): boolean {
  return "target" in effect && effect.target === EffectTarget.Self;
}

/** Chance that at least one of the wanted effects works on the target once the move has hit. */
function effectOdds(
  caster: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
  isWanted: (effect: Effect) => boolean,
  state: BattleState,
  engine: BattleEngine,
  capabilities: AiProfile["capabilities"],
): number {
  const known = asKnown(target, capabilities);
  const effects = withFoesAsKnown(caster, engine, capabilities, () =>
    move.effects.filter(
      (effect) =>
        isWanted(effect) && canTakeHold(effect, caster, known, move, engine, capabilities),
    ),
  );
  if (!capabilities.readsDamage) {
    return effects.length > 0 ? 1 : 0;
  }
  const ability = effectiveAbilityId(caster);
  const dealsDamage = isOffensiveMove(move);
  const isShielded = engine.blocksSecondaryEffects(caster, known);
  const groups = new Set<number>();
  let noneGoesOff = 1;
  for (const effect of effects) {
    const isSecondary = isSecondaryEffect(effect, dealsDamage);
    const condition = "appliesIf" in effect ? effect.appliesIf : undefined;
    if (
      (isSecondary && (ability === "sheer-force" || (isShielded && !isSelfEffect(effect)))) ||
      (condition !== undefined && !effectConditionHolds(condition, caster, target, state))
    ) {
      continue;
    }
    // Effects of one group share a single roll.
    const group = "chanceGroup" in effect ? effect.chanceGroup : undefined;
    if (group !== undefined) {
      if (groups.has(group)) {
        continue;
      }
      groups.add(group);
    }
    const chance = ("chance" in effect ? effect.chance : undefined) ?? 100;
    const boosted = isSecondary && ability === "serene-grace" ? chance * 2 : chance;
    noneGoesOff *= 1 - Math.min(100, boosted) / 100;
  }
  return 1 - noneGoesOff;
}

/**
 * Part des crans encore PERDABLES par les cibles, entre 0 et 1.
 *
 * 0 = tout le monde est déjà au plancher sur les stats visées, donc le move ne changerait rien.
 * Moyenne sur les couples (cible × stat visée) : un move qui vise deux ennemis dont un saturé vaut à
 * peu près la moitié, ce qui est exactement ce qu'il fait.
 *
 * Aucune cible touchée rend 0 et non 1 : un malus qui n'atteint personne ne vaut rien non plus.
 */
function enemyDebuffHeadroom(targets: readonly PokemonInstance[], move: MoveDefinition): number {
  const drops = statChangesToward(move, EffectTarget.Targets, "lower");
  if (drops.length === 0) {
    return 1;
  }
  if (targets.length === 0) {
    return 0;
  }
  let total = 0;
  for (const drop of drops) {
    for (const target of targets) {
      // Un dresseur ne subit aucun changement de stat (plan 255) : rien à gagner sur lui.
      if (target.isTrainer === true) {
        continue;
      }
      const current = target.statStages[drop.stat];
      total += (current - clampStages(current, drop.stages)) / -drop.stages;
    }
  }
  return total / (drops.length * targets.length);
}

/** Stockage raises Defense and Sp. Def by one stage each. */
function stockpileHeadroom(caster: PokemonInstance): number {
  const { defense, spDefense } = caster.statStages;
  return ((defense < 6 ? 1 : 0) + (spDefense < 6 ? 1 : 0)) / 2;
}

/**
 * Part des crans encore GAGNABLES par ce move sur son lanceur, entre 0 et 1.
 *
 * 0 = toutes les stats visées sont au plafond, donc le move est un tour perdu. Moyenne sur les stats
 * visées plutôt que maximum : un move qui monte deux stats dont une saturée vaut à peu près la moitié
 * de ce qu'il vaudrait sur deux stats fraîches, ce qui est exactement ce qu'il fait.
 *
 * ⚠️ **La décroissance n'est PROGRESSIVE que pour les moves à plus d'un cran**, relevé en revue de
 * code. Un move à +1 vaut plein tarif de 0 à +5 puis bascule à 0 : il n'y a pas de demi-cran à
 * gagner, donc rien à interpoler. La courbe n'est pas un lissage esthétique, c'est le gain réel.
 */
function buffHeadroom(receiver: PokemonInstance, move: MoveDefinition, side: EffectTarget): number {
  const raises = statChangesToward(move, side, "raise");
  if (raises.length === 0) {
    return 1;
  }
  let total = 0;
  for (const raise of raises) {
    const current = receiver.statStages[raise.stat];
    total += (clampStages(current, raise.stages) - current) / raise.stages;
  }
  return total / raises.length;
}

function findAt(list: readonly PokemonInstance[], position: Position): PokemonInstance | undefined {
  return list.find((mon) => mon.position.x === position.x && mon.position.y === position.y);
}

/** How the battle ends if the caster, last of its team, faints: undefined while a teammate stands. */
function endByFainting(
  caster: PokemonInstance,
  knockedOut: number,
  engine: BattleEngine,
): "defeat" | "draw" | undefined {
  const others = [...engine.getGameState(caster.playerId).pokemon.values()].filter(
    (mon) => mon.id !== caster.id && mon.currentHp > 0,
  );
  if (others.some((mon) => mon.playerId === caster.playerId)) {
    return undefined;
  }
  return knockedOut < others.length ? "defeat" : "draw";
}

const VENOM_DRENCHED_STATS = [StatName.Attack, StatName.SpAttack, StatName.Speed] as const;

/** What a held item is worth to its owner, on the scale of a stat boost. */
const FLUNG_ITEM_WORTH = 0.3;

/** A draw beats losing, never a plain K.O. that would win. */
const DRAW_WORTH = 0.5;

/** Coût de sacrifice d'un self-KO : proportionnel à la valeur du lanceur, annulé s'il mourait de toute façon. */
function sacrificeCost(
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  if (wouldKoUs(enemies, caster, engine, capabilities)) {
    return 0;
  }
  return weights.killPotential * (caster.currentHp / caster.maxHp);
}

/** Somme des crans de stats de combat POSITIFS d'un mon (déni de setup). */
function positiveStatStageSum(mon: PokemonInstance): number {
  let total = 0;
  for (const stat of BATTLE_STAT_STAGE_NAMES) {
    const stage = mon.statStages[stat];
    if (stage > 0) {
      total += stage;
    }
  }
  return total;
}

/**
 * Move-copy (plan 144) : valorisation minimale + garde-fous. Blabla Dodo ne vaut que endormi ; Mimique /
 * Photocopie sont inutiles sans move-source résoluble ; Métronome a une espérance offensive.
 */
function scoreCallMove(
  move: MoveDefinition,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
): number {
  switch (move.callMove) {
    case CallMoveSourceKind.RandomOwnAsleep:
      // Blabla Dodo : récupère un tour perdu par le sommeil → toujours bon quand endormi, sinon inutile.
      return caster.statusEffects.some((status) => status.type === StatusType.Asleep)
        ? weights.statChanges
        : -1;
    case CallMoveSourceKind.TargetLast:
      // Mimique : besoin d'un ennemi ayant déjà agi.
      return enemies.some((enemy) => enemy.currentHp > 0 && enemy.lastUsedMoveId !== undefined)
        ? weights.typeAdvantage * 0.5
        : -1;
    case CallMoveSourceKind.GlobalLast:
      return engine.canCopyLastMove(caster.id)
        ? weights.typeAdvantage *
            0.5 *
            Math.min(1, CT_SLOWEST_MOVE / engine.moveCtBaseCost(caster, move))
        : -1;
    default:
      // Métronome (RandomAll) : roll aléatoire d'espérance offensive.
      return weights.typeAdvantage * 0.5;
  }
}

/** Chaque Clone ennemi que Grand Nettoyage retire, moins chacun des nôtres. */
function scoreCloneRemoval(
  caster: PokemonInstance,
  move: MoveDefinition,
  state: BattleState,
  weights: AiProfile["scoringWeights"],
): number {
  const removal = move.effects.find(
    (effect): effect is Extract<Effect, { kind: typeof EffectKind.RemoveSubstitutes }> =>
      effect.kind === EffectKind.RemoveSubstitutes,
  );
  if (removal === undefined) {
    return 0;
  }
  let score = 0;
  for (const mon of state.pokemon.values()) {
    if (
      mon.currentHp > 0 &&
      hasSubstitute(mon) &&
      manhattanDistance(mon.position, caster.position) <= removal.radius
    ) {
      score += (mon.playerId === caster.playerId ? -1.5 : 1.5) * weights.statChanges;
    }
  }
  return score;
}

/** Décalquage : ce que chacun gagne au change, le lanceur et ses alliés proches. */
function scoreDoodle(
  caster: PokemonInstance,
  target: PokemonInstance,
  allies: readonly PokemonInstance[],
  radius: number,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  if (hasSubstitute(target)) {
    return -1;
  }
  const copied = abilityCopyValue(knownAbilityId(target, capabilities));
  const gain = [caster, ...allies]
    .filter(
      (mon) => mon.currentHp > 0 && manhattanDistance(mon.position, caster.position) <= radius,
    )
    .reduce((total, mon) => total + copied - abilityCopyValue(effectiveAbilityId(mon)), 0);
  return gain > 0 ? gain * weights.statChanges : -1;
}

function scoreCourtChange(
  caster: PokemonInstance,
  target: PokemonInstance,
  state: BattleState,
  weights: AiProfile["scoringWeights"],
): number {
  const aurasGained =
    findAurasByCaster(state, target.id).length - findAurasByCaster(state, caster.id).length;
  let windGained = 0;
  if (state.tailwind !== undefined) {
    const { direction } = state.tailwind;
    for (const mon of state.pokemon.values()) {
      if (mon.currentHp > 0) {
        const side = mon.playerId === caster.playerId ? 1 : -1;
        const isPushed = mon.orientation === direction;
        const willBePushed = mon.orientation === getOppositeDirection(direction);
        windGained += side * (Number(willBePushed) - Number(isPushed));
      }
    }
  }
  const score = aurasGained * weights.statChanges * 1.5 + windGained * weights.positioning;
  return score > 0 ? score : -1;
}

/** Ce que vaut une Baie qu'on garde pour plus tard, en part de `statChanges`. */
const KEPT_BERRY_WORTH = 0.4;

function scoreTeatime(
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  allies: readonly PokemonInstance[],
  move: MoveDefinition,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const radius = move.targeting.kind === TargetingKind.Zone ? move.targeting.radius : 0;
  let score = 0;
  for (const mon of [caster, ...allies, ...enemies]) {
    const isOurs = mon.playerId === caster.playerId;
    const berry =
      mon.currentHp > 0 &&
      mon.semiInvulnerableState === undefined &&
      manhattanDistance(mon.position, caster.position) <= radius &&
      (isOurs || knownHeldItemId(mon, capabilities) !== undefined)
        ? engine.previewOwnBerry(mon.id)
        : null;
    if (berry !== null) {
      const eaten = berry.hpShare * weights.killPotential * 0.8 + berry.perk * weights.statChanges;
      score += (isOurs ? 1 : -1) * (eaten - weights.statChanges * KEPT_BERRY_WORTH);
    }
  }
  return score > 0 ? score : -1;
}

/**
 * Vent Arrière (tailwind, plan 145) : le vent global booste le tempo de l'équipe orientée dans sa
 * direction. Valeur ∝ nb d'alliés vivants (self inclus), × durabilité du lanceur × bonus early ; −1 si
 * un vent est déjà actif (le recast ne fait que remplacer).
 */
function scoreTailwind(
  caster: PokemonInstance,
  allies: readonly PokemonInstance[],
  state: BattleState | undefined,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
): number {
  if (state?.tailwind !== undefined) {
    return -1;
  }
  const beneficiaries = 1 + allies.filter((ally) => ally.currentHp > 0).length;
  const early = state && (state.actionCounter ?? 0) <= 6 ? 1.3 : 1;
  return beneficiaries * weights.positioning * setterDurabilityMultiplier(caster, engine) * early;
}

/**
 * Manip talent (plan 153) : valoriser selon le talent effectif de la cible. Suc Digestif / Soucigraine
 * neutralisent un talent défensif ; Imitation copie un talent offensif sur soi ; Échange échange les deux.
 */
function scoreAbilityManip(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  effect: Effect,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const { kind } = effect;
  const target = findAt(enemies, action.targetPosition);
  if (!target) {
    return -1;
  }
  // Aveuglé, le palier ne sait pas quel talent il neutraliserait ou copierait : les branches
  // `SetAbility` / `CopyAbility` retombent alors sur leur cas « rien à y gagner ».
  const targetAbility = knownAbilityId(target, capabilities);
  // Garde-Talent: the ability it covers stays what it is.
  const changesTarget = kind !== EffectKind.CopyAbility;
  const changesCaster = kind === EffectKind.CopyAbility || kind === EffectKind.SwapAbility;
  if (
    (changesTarget && knownHeldItemId(target, capabilities) === HeldItemId.AbilityShield) ||
    (changesCaster && holdsAbilityShield(caster))
  ) {
    return -1;
  }
  const isThreat = highestThreatEnemy(enemies, caster, engine, capabilities)?.id === target.id;
  const threatMult = isThreat ? 1.5 : 1;

  if (kind === EffectKind.SetAbility || kind === EffectKind.SuppressAbility) {
    // Neutraliser un talent défensif. Soucigraine (SetAbility → insomnia) réveille : ne pas gâcher
    // notre propre sommeil adverse en cours. Elle échoue sur qui a déjà Insomnie.
    if (targetAbility === undefined) {
      return -1;
    }
    if (
      effect.kind === EffectKind.SetAbility &&
      (effect.abilityId === targetAbility ||
        target.statusEffects.some((status) => status.type === StatusType.Asleep))
    ) {
      return -1;
    }
    const value = abilityNeutralizeValue(targetAbility);
    return value === 0 ? 0 : value * weights.statChanges * threatMult;
  }

  if (kind === EffectKind.CopyAbility) {
    const gain = abilityCopyValue(targetAbility) - abilityCopyValue(effectiveAbilityId(caster));
    return gain <= 0 ? -1 : gain * weights.statChanges;
  }

  // SwapAbility (Échange) : on prend le talent de la cible, on lui donne le nôtre.
  const gain = abilityCopyValue(targetAbility) - abilityCopyValue(effectiveAbilityId(caster));
  if (gain <= 0) {
    return -1;
  }
  return (
    gain * weights.statChanges + abilityNeutralizeValue(targetAbility) * weights.statChanges * 0.3
  );
}

/** Moves that change a type, raw stats or a move slot for the rest of the battle. */
const RESHAPING_EFFECTS: ReadonlySet<EffectKind> = new Set([
  EffectKind.SoakType,
  EffectKind.AddType,
  EffectKind.ConvertSelfType,
  EffectKind.ConvertResistType,
  EffectKind.CopyTargetType,
  EffectKind.ConvertToTerrainType,
  EffectKind.GuardSplit,
  EffectKind.PowerSplit,
  EffectKind.SwapOwnAttackDefense,
  EffectKind.CopyMoveToSlot,
]);
/** Share of max HP one exchange of blows must gain: below, the turn is better spent otherwise. */
const RESHAPING_MIN_GAIN = 0.05;
/** The gain stops counting there, so that a decent attack always comes first. */
const RESHAPING_MAX_GAIN = 0.5;
const TYPE_COUNT = Object.values(PokemonType).length;

/** Conversion 2 draws among fewer types than there are: one draw per type reaches them all. */
function everyDrawnType<T extends { user: PokemonInstance }>(outcomeOf: (draw: number) => T): T[] {
  const byType = new Map<PokemonType | undefined, T>();
  for (let index = 0; index < TYPE_COUNT; index++) {
    const outcome = outcomeOf((index + 0.5) / TYPE_COUNT);
    byType.set(outcome.user.typeOverride?.[0], outcome);
  }
  return [...byType.values()];
}

/**
 * Détrempage, Halloween, Maléfice Sylvain, Conversion, Conversion 2, Copie-Type, Camouflage, Partage Garde, Partage Force, Astuce
 * Force, Copie: worth what they add to one exchange of blows with the foes around. A second cast that
 * would undo or repeat the first gains nothing by the same measure, so it is never played.
 */
function scoreReshaping(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  allies: readonly PokemonInstance[],
  move: MoveDefinition,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const aimed =
    move.targeting.kind === TargetingKind.Self ? undefined : findAt(enemies, action.targetPosition);
  if (move.targeting.kind !== TargetingKind.Self && aimed === undefined) {
    return -1;
  }
  // Facile reads neither types nor damage: it can't tell a good cast from a bad one.
  if (!capabilities.readsDamage) {
    return 0;
  }
  if (canSecureKoNow(caster, enemies, moveRegistry, engine, capabilities)) {
    return -1;
  }

  const target = aimed === undefined ? caster : asKnown(aimed, capabilities);
  const isDrawn = move.effects.some((effect) => effect.kind === EffectKind.ConvertResistType);
  const outcomes = isDrawn
    ? everyDrawnType((draw) => engine.outcomeOf(caster, target, move, () => draw))
    : [engine.outcomeOf(caster, target, move, () => 0)];
  if (
    outcomes.every(({ hasFailed }) => hasFailed) ||
    outcomes.some(({ user }) => engine.isLethalLanding(user, caster.position))
  ) {
    return -1;
  }
  const ownTypes = engine.getPokemonTypes(caster.id);
  const alreadyResists =
    isDrawn &&
    ownTypes.length === 1 &&
    outcomes.some(({ user }) => user.typeOverride?.[0] === ownTypes[0]);
  if (alreadyResists) {
    return -1;
  }

  const onlyChangesTarget = move.effects.some(
    ({ kind }) => kind === EffectKind.SoakType || kind === EffectKind.AddType,
  );
  const near = enemies.filter(
    (enemy) => manhattanDistance(enemy.position, caster.position) <= EXPOSURE_REACH,
  );
  const around = near.length > 0 ? near : enemies;
  const foes = (onlyChangesTarget && aimed !== undefined ? [aimed] : around).map((foe) =>
    asKnown(foe, capabilities),
  );
  const bystanders = [...allies, ...enemies.map((enemy) => asKnown(enemy, capabilities))];
  let gain = 0;
  for (const foe of foes) {
    const before = exchangeBetween(caster, foe, bystanders, moveRegistry, engine);
    for (const outcome of outcomes) {
      const foeAfter = foe.id === aimed?.id ? outcome.target : foe;
      const after = exchangeBetween(outcome.user, foeAfter, bystanders, moveRegistry, engine);
      if (after.isFatal) {
        return -1;
      }
      gain += (after.balance - before.balance) / (foes.length * outcomes.length);
    }
  }
  if (!(gain >= RESHAPING_MIN_GAIN)) {
    return -1;
  }
  const hitChance =
    aimed === undefined ? 1 : expectedHitChance(caster, move.id, aimed, engine, capabilities);
  const opportunity = hasOpeningToAttack(caster, enemies, moveRegistry) ? SETUP_WITH_OPENING : 1;
  return hitChance * Math.min(gain, RESHAPING_MAX_GAIN) * weights.killPotential * 0.5 * opportunity;
}

/** Électrisation: worth what the team around the foe is spared if its next blow is Electric. */
function scoreElectrify(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  allies: readonly PokemonInstance[],
  move: MoveDefinition,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const aimed = findAt(enemies, action.targetPosition);
  if (aimed === undefined) {
    return -1;
  }
  // Facile reads neither types nor damage: it can't tell a good cast from a bad one.
  if (!capabilities.readsDamage) {
    return 0;
  }
  const foe = asKnown(aimed, capabilities);
  const { target: electrified } = engine.outcomeOf(caster, foe, move, () => 0);
  if (electrified.volatileStatuses.length === foe.volatileStatuses.length) {
    return -1;
  }
  const team = [caster, ...allies].filter(
    (mate) =>
      mate.currentHp > 0 && manhattanDistance(mate.position, foe.position) <= EXPOSURE_REACH,
  );
  const bystanders = [...allies, ...enemies.map((enemy) => asKnown(enemy, capabilities))];
  let spared = 0;
  for (const mate of team) {
    const before = exchangeBetween(mate, foe, bystanders, moveRegistry, engine);
    const after = exchangeBetween(mate, electrified, bystanders, moveRegistry, engine);
    spared += (after.balance - before.balance) / team.length;
  }
  if (spared < RESHAPING_MIN_GAIN) {
    return -1;
  }
  const opportunity = hasOpeningToAttack(caster, enemies, moveRegistry) ? SETUP_WITH_OPENING : 1;
  return Math.min(spared, RESHAPING_MAX_GAIN) * weights.killPotential * 0.5 * opportunity;
}

/** Ten-Danse: swaps a good ability of the foe for a lesser one of ours. */
function scoreImposeAbility(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  move: MoveDefinition,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const target = findAt(enemies, action.targetPosition);
  if (target === undefined) {
    return -1;
  }
  const lost = knownAbilityId(target, capabilities);
  const given = effectiveAbilityId(caster);
  const outcome = engine.outcomeOf(caster, asKnown(target, capabilities), move, () => 0);
  if (given === lost || effectiveAbilityId(outcome.target) !== given) {
    return -1;
  }
  const worthOf = (abilityId: string | undefined): number =>
    Math.max(abilityNeutralizeValue(abilityId), abilityCopyValue(abilityId));
  const jamsItem = given === "klutz" && knownHeldItemId(target, capabilities) !== undefined;
  const gain = worthOf(lost) - worthOf(given) + (jamsItem ? KLUTZ_ON_HOLDER_WORTH : 0);
  if (gain <= 0) {
    return -1;
  }
  const isThreat = highestThreatEnemy(enemies, caster, engine, capabilities)?.id === target.id;
  const opportunity = hasOpeningToAttack(caster, enemies, moveRegistry) ? SETUP_WITH_OPENING : 1;
  return (
    expectedHitChance(caster, move.id, target, engine, capabilities) *
    gain *
    weights.statChanges *
    (isThreat ? 1.5 : 1) *
    opportunity
  );
}

/** Maladresse handed to a mon that holds an item, on the scale of `abilityNeutralizeValue`. */
const KLUTZ_ON_HOLDER_WORTH = 2;

const ABILITIES_FED_BY_ANY_STATUS: ReadonlySet<string> = new Set([
  "guts",
  "quick-feet",
  "marvel-scale",
]);
const ABILITIES_AT_EASE_POISONED: ReadonlySet<string> = new Set([
  "poison-heal",
  "toxic-boost",
  "magic-guard",
]);

/** True for a mon that the status serves, or at least doesn't hurt. */
function isAtEaseWith(status: StatusType, abilityId: string | undefined): boolean {
  if (abilityId === undefined) {
    return false;
  }
  const isPoison = status === StatusType.Poisoned || status === StatusType.BadlyPoisoned;
  return (
    ABILITIES_FED_BY_ANY_STATUS.has(abilityId) ||
    (isPoison && ABILITIES_AT_EASE_POISONED.has(abilityId))
  );
}

/** Échange Psy: a cure and a status in one turn, only if the status takes hold. */
function scoreTransferStatus(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  move: MoveDefinition,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const target = findAt(enemies, action.targetPosition);
  const status = caster.statusEffects.find((entry) => isMajorStatus(entry.type))?.type;
  if (
    target === undefined ||
    status === undefined ||
    isAtEaseWith(status, effectiveAbilityId(caster)) ||
    isAtEaseWith(status, knownAbilityId(target, capabilities)) ||
    isStatusBlocked(caster, target, move, status, engine, capabilities)
  ) {
    return -1;
  }
  const cureAndStatus = 2 + 1;
  const opportunity = hasOpeningToAttack(caster, enemies, moveRegistry) ? SETUP_WITH_OPENING : 1;
  return (
    expectedHitChance(caster, move.id, target, engine, capabilities) *
    weights.statChanges *
    cureAndStatus *
    opportunity
  );
}

/**
 * À la Queue: worth the allies it lets play before the foe. The caster itself gains nothing, the turn
 * it wins back is the one it spends here.
 */
function scoreActLast(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  allies: readonly PokemonInstance[],
  move: MoveDefinition,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const target = findAt(enemies, action.targetPosition);
  if (
    target === undefined ||
    engine.outcomeOf(caster, target, move, () => 0).target.pendingCtDemotion !== true
  ) {
    return -1;
  }
  const order = engine
    .predictCtTimeline(TIMELINE_LOOKAHEAD * (1 + allies.length + enemies.length), move.id)
    .map((entry) => entry.pokemonId);
  const targetTurn = order.indexOf(target.id);
  const playBefore = new Set(targetTurn === -1 ? order : order.slice(0, targetTurn));
  const overtaking = allies.filter(
    (ally) =>
      !playBefore.has(ally.id) &&
      manhattanDistance(ally.position, target.position) <= EXPOSURE_REACH,
  ).length;
  if (overtaking === 0) {
    return -1;
  }
  const helped = Math.min(2, overtaking);
  const isThreat = highestThreatEnemy(enemies, caster, engine, capabilities)?.id === target.id;
  const worth = hasOpeningToAttack(caster, enemies, moveRegistry)
    ? boostWithOpening(weights, helped)
    : weights.statChanges * helped * (isThreat ? 1.5 : 1);
  return worth * expectedHitChance(caster, move.id, target, engine, capabilities);
}

/** Turns looked ahead per mon to find when the foe plays next. */
const TIMELINE_LOOKAHEAD = 3;

/** Queulonage costs half the caster's HP: only for an ally with boosts to protect near the foes. */
function scoreGiveSubstitute(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  allies: readonly PokemonInstance[],
  move: MoveDefinition,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const ally = findAt(allies, action.targetPosition);
  if (ally === undefined || hasSubstitute(ally)) {
    return -1;
  }
  const outcome = engine.outcomeOf(caster, ally, move, () => 0);
  const boosts = positiveStatStageSum(ally);
  const isNearFoe = enemies.some(
    (enemy) => manhattanDistance(enemy.position, ally.position) <= EXPOSURE_REACH,
  );
  if (
    !hasSubstitute(outcome.target) ||
    boosts < BOOSTS_WORTH_A_SUBSTITUTE ||
    !isNearFoe ||
    hasOpeningToAttack(caster, enemies, moveRegistry) ||
    wouldKoUs(enemies, outcome.user, engine, capabilities)
  ) {
    return -1;
  }
  return (Math.min(4, boosts) / BOOSTS_WORTH_A_SUBSTITUTE) * weights.statChanges;
}

const BOOSTS_WORTH_A_SUBSTITUTE = 2;

/** True when the profile knows that `move` cannot put `status` on the target. */
function isStatusBlocked(
  caster: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
  status: StatusType,
  engine: BattleEngine,
  capabilities: AiProfile["capabilities"],
): boolean {
  const known = asKnown(target, capabilities);
  return withFoesAsKnown(
    caster,
    engine,
    capabilities,
    () => !engine.canReceiveStatus(caster, known, move, status, capabilities.readsDamage),
  );
}

/**
 * Bâillement (yawn, plan 154) : sommeil différé. Garde-fou (cible déjà endormie/statutée/somnolente),
 * puis fort contre la menace n°1, faible sur une cible à bas PV (autant la tuer).
 */
function scoreYawn(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  move: MoveDefinition,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const target = findAt(enemies, action.targetPosition);
  if (!target) {
    return -1;
  }
  if (target.drowsyTurns !== undefined && target.drowsyTurns > 0) {
    return -1;
  }
  if (isStatusBlocked(caster, target, move, StatusType.Asleep, engine, capabilities)) {
    return -1;
  }
  if (target.statusEffects.length > 0) {
    return -1;
  }
  let score =
    expectedHitChance(caster, move.id, target, engine, capabilities) * weights.statChanges;
  if (highestThreatEnemy(enemies, caster, engine, capabilities)?.id === target.id) {
    score *= 1.8;
  }
  if (target.currentHp / target.maxHp < 0.3) {
    score *= 0.3;
  }
  return score;
}

/**
 * Acupression (acupressure, plan 154) : +2 stat aléatoire self/allié. Corrige le self-cast (mal routé
 * -1). Buff gratuit → bon tôt sur un mon offensif sain à l'abri ; décroît avec les crans déjà posés.
 */
function scoreAcupressure(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  allies: readonly PokemonInstance[],
  enemies: readonly PokemonInstance[],
  state: BattleState | undefined,
  moveRegistry: Map<string, MoveDefinition>,
  weights: AiProfile["scoringWeights"],
): number {
  const target =
    action.targetPosition.x === caster.position.x && action.targetPosition.y === caster.position.y
      ? caster
      : findAt(allies, action.targetPosition);
  if (!target) {
    return -1;
  }
  const stages = sumStatStages(target, BATTLE_STAT_STAGE_NAMES);
  if (stages >= 30 || effectiveAbilityId(target) === "contrary") {
    return -1;
  }
  const headroom = Math.min(1, Math.max(0.2, 1 - stages / 20));
  if (hasOpeningToAttack(caster, enemies, moveRegistry)) {
    return boostWithOpening(weights, headroom);
  }
  let score = weights.statChanges * 0.8 * headroom;
  if (state && (state.actionCounter ?? 0) <= 6) {
    score *= 1.2;
  }
  return score;
}

/**
 * Après Vous (after-you, plan 155) : promeut un allié en prochain acteur. Ne vaut que si l'allié a une
 * frappe forte disponible tout de suite.
 */
function scoreAfterYou(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  allies: readonly PokemonInstance[],
  enemies: readonly PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const ally = findAt(allies, action.targetPosition);
  // Its strike is worth nothing to an ally underground or in the air: the call does not reach it.
  if (!ally || ally.id === caster.id || ally.semiInvulnerableState !== undefined) {
    return -1;
  }
  const strike = bestAllyStrikeValue(ally, enemies, moveRegistry, engine, weights, capabilities);
  return strike <= 0 ? -1 : strike;
}

/** Meilleure valeur de frappe immédiate d'un allié (miroir de `evaluateAttacksFromPosition`). */
function bestAllyStrikeValue(
  ally: PokemonInstance,
  enemies: readonly PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  let best = 0;
  for (const moveId of effectiveMoveIds(ally)) {
    const move = moveRegistry.get(moveId);
    if (!move || getEffectivePowerFloor(move) === 0) {
      continue;
    }
    const reach = getMoveMaxReach(move.targeting);
    for (const enemy of enemies) {
      if (enemy.currentHp <= 0 || manhattanDistance(ally.position, enemy.position) > reach) {
        continue;
      }
      if (isImmuneToMoveType(enemy, move, engine)) {
        continue;
      }
      const estimate = estimateKnownDamage(engine, ally.id, moveId, enemy, capabilities);
      if (!estimate) {
        continue;
      }
      const value =
        ownLossOf(estimate).min >= enemy.currentHp
          ? weights.killPotential
          : ((ownLossOf(estimate).likely + cloneLossOf(engine, enemy, estimate, capabilities)) /
              enemy.maxHp) *
            weights.killPotential *
            0.5;
      if (value > best) {
        best = value;
      }
    }
  }
  return best;
}

/**
 * Interversion (ally-switch, plan 155) : échange les positions lanceur↔allié. Esquive défensive quand
 * l'un des deux est menacé de KO et que l'échange l'éloigne de la menace n°1 (proxy distance).
 */
function scoreAllySwitch(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  allies: readonly PokemonInstance[],
  enemies: readonly PokemonInstance[],
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const ally = findAt(allies, action.targetPosition);
  if (!ally || ally.id === caster.id) {
    return -1;
  }
  // L'échange échoue si l'un des deux reste perché, et met K.O. celui qui arrive sur la lave ou l'eau profonde.
  if (
    engine.isStatusMoveIdleOn(caster.id, action.moveId, ally.id) ||
    engine.isLethalLanding(caster, ally.position) ||
    engine.isLethalLanding(ally, caster.position)
  ) {
    return -1;
  }
  const threat = highestThreatEnemy(enemies, caster, engine, capabilities);
  if (!threat) {
    return 0;
  }
  // Le lanceur arrive sur la case de l'allié et vice-versa.
  if (wouldKoUs(enemies, caster, engine, capabilities)) {
    const before = manhattanDistance(caster.position, threat.position);
    const after = manhattanDistance(ally.position, threat.position);
    if (after > before) {
      return weights.killPotential * 0.5;
    }
  }
  if (wouldKoUs(enemies, ally, engine, capabilities)) {
    const before = manhattanDistance(ally.position, threat.position);
    const after = manhattanDistance(caster.position, threat.position);
    if (after > before) {
      return weights.killPotential * 0.5;
    }
  }
  return 0;
}

/**
 * Tout ou Rien (final-gambit, plan 147) : dégâts fixes = PV du lanceur, sans faiblesse ni résistance,
 * self-KO à la connexion, sans effet sur une cible Spectre (immunité → pas de connexion).
 */
function scoreFinalGambit(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  move: MoveDefinition,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const target = findAt(enemies, action.targetPosition);
  if (!target) {
    return -1;
  }
  // Un palier qui n'estime pas les dégâts ne lit aucune efficacité : il jouera Tout ou Rien sur un
  // Spectre. Garder la garde ici aurait trahi, sur ce move précis, qu'il sait lire la table des types.
  const estimate = capabilities.readsDamage
    ? estimateKnownDamage(engine, caster.id, action.moveId, target, capabilities)
    : undefined;
  if (estimate?.effectiveness === 0) {
    return -1;
  }
  const dealt = caster.currentHp;
  const isOnClone = shouldSubstituteBlock(caster, target, move);
  const predicted = isOnClone
    ? Math.min(dealt, knownCloneHp(engine, target, capabilities))
    : trainerDamage(
        target,
        engine.shellLossOf(caster, asKnown(target, capabilities), move) ?? dealt,
      );
  const isFatal =
    !isOnClone &&
    predicted >= target.currentHp &&
    !survivesLethalHit(target, capabilities, { attacker: caster, move });
  const end = endByFainting(caster, isFatal ? 1 : 0, engine);
  if (end === "defeat") {
    return -weights.killPotential;
  }
  const cost = sacrificeCost(caster, enemies, engine, weights, capabilities);
  const threatMult =
    highestThreatEnemy(enemies, caster, engine, capabilities)?.id === target.id ? 1.5 : 1;
  const value = isFatal
    ? weights.killPotential * (end === "draw" ? DRAW_WORTH : threatMult)
    : (predicted / target.maxHp) * weights.killPotential * 0.5;
  // A miss spares the caster.
  return expectedHitChance(caster, action.moveId, target, engine, capabilities) * (value - cost);
}

/**
 * Vœu Soin (healing-wish → ReviveOrHeal, plan 147) : cible une tuile (allié KO → revive, allié blessé →
 * soin), self-KO. Second Souffle passe ici aussi, sans sacrifice. Jamais sur une tuile vide / un ennemi / un allié déjà plein.
 */
function scoreReviveOrHeal(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  state: BattleState,
  engine: BattleEngine,
  revivePercent: number,
  move: MoveDefinition,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const occupant = occupantAt(state, action.targetPosition);
  if (
    !occupant ||
    occupant.playerId !== caster.playerId ||
    occupant.id === caster.id ||
    occupant.isTrainer === true
  ) {
    return -weights.killPotential;
  }
  const cost =
    move.selfKo === true ? sacrificeCost(caster, enemies, engine, weights, capabilities) : 0;
  if (occupant.currentHp <= 0) {
    // Allié KO ressuscité : un mon rendu au combat vaut presque un KO, moins l'attente hors norme de
    // Second Souffle.
    const tempo = Math.min(1, CT_SLOWEST_MOVE / engine.moveCtBaseCost(caster, move));
    return weights.killPotential * (revivePercent + 0.3) * tempo - cost;
  }
  const missing = 1 - occupant.currentHp / occupant.maxHp;
  if (missing <= 0.1 || move.targetsFaintedAlly === true) {
    return -weights.killPotential;
  }
  return missing * weights.killPotential * 0.8 - cost;
}

/**
 * Souvenir (memento, plan 147) : self-KO + Atq/Atq Spé de la cible −2. Vaut d'autant plus que la cible
 * frappe fort ; inutile si elle est déjà au plancher. Coût de suicide déduit.
 */
function scoreMemento(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const target = findAt(enemies, action.targetPosition);
  if (!target) {
    return -1;
  }
  if (target.statStages[StatName.Attack] <= -6 && target.statStages[StatName.SpAttack] <= -6) {
    return -weights.killPotential;
  }
  if (endByFainting(caster, 0, engine) !== undefined) {
    return -weights.killPotential;
  }
  const threatFraction =
    bestEnemyDamageAgainst(target, caster, engine, capabilities) / Math.max(1, caster.maxHp);
  const threatMult =
    highestThreatEnemy(enemies, caster, engine, capabilities)?.id === target.id ? 1.5 : 1;
  return (
    Math.min(1, threatFraction) * weights.killPotential * threatMult -
    sacrificeCost(caster, enemies, engine, weights, capabilities)
  );
}

/**
 * Croc Fatal (super-fang → HalveTargetHp, plan 152) : dégâts fixes ⌊PV/2⌋, ne KO jamais. Excellent sur
 * une cible haute en PV ; ×1.5 sur la menace n°1.
 */
function scoreHalveTargetHp(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  move: MoveDefinition,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const target = findAt(enemies, action.targetPosition);
  if (!target) {
    return -1;
  }
  const half = Math.floor(target.currentHp / 2);
  const isBehindClone = shouldSubstituteBlock(caster, target, move);
  const firstBite = isBehindClone
    ? Math.min(half, knownCloneHp(engine, target, capabilities))
    : (engine.shellLossOf(caster, asKnown(target, capabilities), move) ?? half);
  const strikesTwice = engine
    .getEffectiveMove(caster.id, action.moveId)
    ?.effects.some((effect) => effect.kind === EffectKind.HalveTargetHp && effect.hits === 2);
  const hpLeft = target.currentHp - (isBehindClone ? 0 : firstBite);
  const predicted = firstBite + (strikesTwice === true ? Math.floor(hpLeft / 2) : 0);
  const threatMult =
    highestThreatEnemy(enemies, caster, engine, capabilities)?.id === target.id ? 1.5 : 1;
  const hitChance = expectedHitChance(caster, action.moveId, target, engine, capabilities);
  return hitChance * (predicted / target.maxHp) * weights.killPotential * threatMult;
}

/** Moiteur étouffe une explosion, ou Caboche-Kaboum, même depuis un Abri. */
function isStifledByDamp(
  caster: PokemonInstance,
  others: readonly PokemonInstance[],
  move: MoveDefinition,
  tiles: Position[],
  capabilities: AiProfile["capabilities"],
): boolean {
  return others.some(
    (pokemon) =>
      isOnTiles(pokemon.position, tiles) &&
      isStifling(asKnown(pokemon, capabilities), caster, move),
  );
}

/**
 * Explosion / Destruction / Explo-Brume (isExplosion, plan 147) : compter les KO réels dans la zone,
 * moins le coût de suicide du lanceur. Rejet net si aucun KO ou si un allié serait KO.
 */
function scoreExplosion(
  action: Extract<Action, { kind: typeof ActionKind.UseMove }>,
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  allies: readonly PokemonInstance[],
  move: MoveDefinition,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const tiles = engine.tilesHitBy(caster.id, action.moveId, action.targetPosition);
  const isAffected = (pokemon: PokemonInstance): boolean =>
    isOnTiles(pokemon.position, tiles) &&
    !isKnownToBeWasted(
      caster,
      pokemon,
      move,
      engine,
      capabilities,
      undefined,
      action.targetPosition,
    );
  const targetsHit = enemies.filter(isAffected);
  const alliesHit = allies.filter(isAffected);

  const threat = highestThreatEnemy(enemies, caster, engine, capabilities);
  if (isStifledByDamp(caster, [...enemies, ...allies], move, tiles, capabilities)) {
    return -1;
  }
  let koScore = 0;
  let koCount = 0;
  let areKosCertain = true;
  for (const target of targetsHit) {
    const estimate = estimateKnownDamage(engine, caster.id, move.id, target, capabilities);
    if (
      estimate &&
      estimate.min >= target.currentHp &&
      !survivesLethalHit(target, capabilities, { attacker: caster, move }, estimate)
    ) {
      // The caster faints even when it misses.
      const hitChance = engine.hitChance(caster, move.id, target);
      areKosCertain &&= hitChance === 1;
      koCount += 1;
      koScore += hitChance * weights.killPotential * (threat?.id === target.id ? 1.5 : 1);
    }
  }
  for (const ally of alliesHit) {
    const estimate = engine.estimateDamage(caster.id, move.id, ally.id);
    if (estimate && ownLossOf(estimate).min >= ally.currentHp) {
      return -weights.killPotential;
    }
  }
  const end = endByFainting(caster, areKosCertain ? koCount : 0, engine);
  if (koCount === 0 || end === "defeat") {
    return -weights.killPotential;
  }
  const value = end === "draw" ? weights.killPotential * DRAW_WORTH : koScore;
  return value - sacrificeCost(caster, enemies, engine, weights, capabilities);
}

/**
 * Vol Magnétik (magnet-rise, plan 154) : lévitation temporaire — annule les menaces Sol + le terrain
 * dangereux / pièges au sol. −1 si déjà actif ou cloué.
 */
function scoreMagnetRise(
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  engine: BattleEngine,
  moveRegistry: Map<string, MoveDefinition>,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  if ((caster.magnetRiseTurns ?? 0) > 0 || caster.smackedDown === true) {
    return -1;
  }
  const groundThreat = bestGroundThreatFraction(
    enemies,
    caster,
    engine,
    moveRegistry,
    capabilities,
  );
  let score = groundThreat * weights.killPotential * 0.6;
  const tile = engine.getTileAt(caster.position);
  if (tile && DANGEROUS_TERRAINS.has(tile.terrain)) {
    score += weights.statChanges;
  }
  return score;
}

/**
 * Lien du Destin / Rancune (destiny-bond / grudge, plan 147) : outils de désespoir — ne valent que si un
 * ennemi peut nous mettre KO ce tour. Croît avec notre détresse ; ×1.5 sur une menace n°1 qui frappe fort.
 */
function scoreDestinyBondGrudge(
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  if (!wouldKoUs(enemies, caster, engine, capabilities)) {
    return 0;
  }
  const desperation = 1 - caster.currentHp / caster.maxHp;
  const threat = highestThreatEnemy(enemies, caster, engine, capabilities);
  const threatMult =
    threat && bestEnemyDamageAgainst(threat, caster, engine, capabilities) >= caster.currentHp
      ? 1.5
      : 1;
  return desperation * weights.killPotential * 0.6 * threatMult;
}

/**
 * Field global (Gravité / Zone Étrange / Zone Magique, plan 145) : zone diamant r3 centrée sur le
 * lanceur. Valeur selon le nb d'ennemis en zone que l'effet pénalise ; −1 si déjà dans la zone.
 */
function scorePostFieldGlobal(
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  kind: FieldGlobalKind,
  state: BattleState | undefined,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  if (state && isInFieldGlobalZone(state, caster.position, kind)) {
    return -1;
  }
  const inZone = enemies.filter(
    (enemy) =>
      enemy.currentHp > 0 &&
      manhattanDistance(enemy.position, caster.position) <= FIELD_GLOBAL_RADIUS,
  );
  let beneficiaries = 0;
  for (const enemy of inZone) {
    if (kind === FieldGlobalKind.Gravity) {
      if (engine.isAirborneIgnoringGravity(enemy.id)) {
        beneficiaries += 1;
      }
    } else if (kind === FieldGlobalKind.WonderRoom) {
      const stats = effectiveCombatStats(enemy);
      if (Math.abs(stats.defense - stats.spDefense) >= 20) {
        beneficiaries += 1;
      }
    } else if (kind === FieldGlobalKind.MagicRoom) {
      if (knownHeldItemId(enemy, capabilities) !== undefined) {
        beneficiaries += 1;
      }
    }
  }
  return beneficiaries === 0
    ? 0
    : beneficiaries * weights.statChanges * setterDurabilityMultiplier(caster, engine);
}

/**
 * Par Ici / Poudre Fureur (draw-attention, plan 155) : garde-fou (−1 si personne en zone) + plancher
 * ×0.5, plus un bonus back-setup quand un allié offensif frappe le dos d'un ennemi réorienté vers nous.
 */
function scoreDrawAttention(
  caster: PokemonInstance,
  enemies: readonly PokemonInstance[],
  allies: readonly PokemonInstance[],
  radius: number,
  moveRegistry: Map<string, MoveDefinition>,
  weights: AiProfile["scoringWeights"],
): number {
  const exposed = enemies.filter(
    (enemy) => enemy.currentHp > 0 && manhattanDistance(enemy.position, caster.position) <= radius,
  );
  if (exposed.length === 0) {
    return -1;
  }
  let score = weights.statChanges * 0.5 * exposed.length;
  for (const enemy of exposed) {
    // Post-cast l'ennemi fait face au lanceur → son dos est à l'opposé.
    const reoriented: PokemonInstance = {
      ...enemy,
      orientation: directionFromTo(enemy.position, caster.position),
    };
    const backSetup = allies.some((ally) => {
      if (ally.currentHp <= 0) {
        return false;
      }
      if (getFacingZone(ally.position, reoriented) !== FacingZone.Back) {
        return false;
      }
      return effectiveMoveIds(ally).some((moveId) => {
        const move = moveRegistry.get(moveId);
        return move !== undefined && getEffectivePowerFloor(move) > 0;
      });
    });
    if (backSetup) {
      score += weights.typeAdvantage * 0.5;
    }
  }
  return score;
}

/**
 * Charge-réaction (plan 150). Mitra-Poing (Focus) est annulé si on est frappé pendant la charge → forte
 * décote quand un ennemi peut nous atteindre. Bec-Canon (Beak) frappe toujours (bonus brûlure au
 * contact). Carapiège (Shell) ne part QUE si un ennemi nous frappe physiquement → −1 sinon (renvoie ≤ −1
 * pour signaler le gating au caller).
 */
function scoreChargeReaction(
  move: MoveDefinition,
  isExposed: boolean,
  damageScore: number,
  weights: AiProfile["scoringWeights"],
): number {
  switch (move.chargeReaction) {
    case ChargeReaction.Focus:
      // Mitra-Poing : annulé si on est frappé pendant la charge → forte décote.
      return isExposed ? damageScore * 0.3 : damageScore;
    case ChargeReaction.Beak:
      // Bec-Canon : frappe garantie ; bonus brûlure si un attaquant au contact nous frappe.
      return isExposed ? damageScore + weights.statChanges : damageScore;
    default:
      // Carapiège (Shell) : le gate dur est appliqué en amont ; ici l'armement est acquis.
      return damageScore;
  }
}

/**
 * Bluff (fake-out → flinch, plan 150) : le flinch ne vaut que s'il prive un adversaire de son tour ; fort
 * sur la menace n°1 (×2.5 si elle peut nous mettre KO), sinon générique.
 */
function scoreFlinch(
  targetsHit: readonly PokemonInstance[],
  enemies: readonly PokemonInstance[],
  caster: PokemonInstance,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const threat = highestThreatEnemy(enemies, caster, engine, capabilities);
  const hitsThreat = targetsHit.some((target) => target.id === threat?.id);
  if (hitsThreat) {
    return weights.statChanges * (wouldKoUs(enemies, caster, engine, capabilities) ? 2.5 : 1.5);
  }
  return weights.statChanges * 0.8;
}

/**
 * Bluff (fake-out): a sure flinch spares its user the best blow of the target, or half a K.O. A foe
 * that recharges was not going to strike: the flinch wears off on that turn.
 */
function scoreDeniedTurn(
  targetsHit: readonly PokemonInstance[],
  caster: PokemonInstance,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const strikers = targetsHit.filter(({ recharging }) => recharging !== true);
  const blow = worstBlowAgainst(strikers, caster, engine, capabilities, "likely");
  const share = Math.min(1, blow / Math.max(1, caster.currentHp));
  return share * weights.killPotential * 0.5;
}

/**
 * Coup Bas (sucker-punch, plan 150) : bonus de frappe préemptive sur la menace n°1 agressive (le
 * garde-fou de fraîcheur a déjà validé la légalité en amont).
 */
function scoreSuckerPunchDenial(
  targetsHit: readonly PokemonInstance[],
  enemies: readonly PokemonInstance[],
  caster: PokemonInstance,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const threat = highestThreatEnemy(enemies, caster, engine, capabilities);
  const aggressiveThreat = targetsHit.some(
    (target) =>
      target.id === threat?.id &&
      target.lastActedAtAction !== undefined &&
      target.lastOffensiveActionAtAction === target.lastActedAtAction,
  );
  if (!aggressiveThreat) {
    return 0;
  }
  return weights.killPotential * (wouldKoUs(enemies, caster, engine, capabilities) ? 0.8 : 0.4);
}

/**
 * Anti-Air (smack-down, plan 152) : bonus si la cible est aéroportée et pas encore clouée (retire son
 * immunité Sol / annule une esquive en cours).
 */
function scoreSmackDown(
  targetsHit: readonly PokemonInstance[],
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
): number {
  let bonus = 0;
  for (const target of targetsHit) {
    if (target.smackedDown === true) {
      continue;
    }
    if (engine.isAirborneIgnoringGravity(target.id)) {
      bonus += weights.statChanges * 1.5;
      if (target.semiInvulnerableState !== undefined && target.semiInvulnerableState !== null) {
        bonus += weights.killPotential * 0.3;
      }
    }
  }
  return bonus;
}

/**
 * Lock-in multi-tour (plan 149) : malus d'engagement (le verrou retire la flexibilité ; auto-confusion
 * sauf Brouhaha). Brouhaha : bonus AoE si ≥2 cibles + bonus anti-sommeil.
 */
function scoreLockInCommitment(
  move: MoveDefinition,
  targetsHit: readonly PokemonInstance[],
  enemies: readonly PokemonInstance[],
  caster: PokemonInstance,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const confuses = move.lockIn?.confuseOnEnd === true;
  if (!confuses) {
    // Brouhaha : pas d'auto-confusion. Bonus AoE + anti-sommeil.
    let bonus = 0;
    if (targetsHit.length >= 2) {
      bonus += weights.typeAdvantage;
    }
    if (enemyHasStatusMoveInRange(enemies, caster, 3)) {
      bonus += weights.statChanges;
    }
    return bonus - weights.statChanges * 0.3;
  }
  // Familles à auto-confusion : malus d'engagement, aggravé si un ennemi peut nous punir.
  return wouldKoUs(enemies, caster, engine, capabilities)
    ? -weights.statChanges * 2
    : -weights.statChanges;
}

/**
 * Phazing (Cyclone / Hurlement / Projection → PhazeToSpawn, plans 146-147) : éjecter un ennemi vers son
 * spawn = board control + déni de setup (crans positifs) ; ×1.5 sur la menace n°1.
 */
function scorePhazing(
  targetsHit: readonly PokemonInstance[],
  enemies: readonly PokemonInstance[],
  caster: PokemonInstance,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  let score = 0;
  const threat = highestThreatEnemy(enemies, caster, engine, capabilities);
  for (const target of targetsHit) {
    let value = weights.positioning + positiveStatStageSum(target) * weights.statChanges;
    if (target.id === threat?.id) {
      value *= 1.5;
    }
    score += value;
  }
  return score;
}

/** Peau Dure (rough-skin) and Casque Brut (rocky-helmet), as shares of the attacker's max HP. */
const ROUGH_SKIN_RECOIL = 1 / 8;
/** Peau Dure and Épine de Fer. */
const ROUGH_SKIN_ABILITIES: ReadonlySet<string> = new Set(["rough-skin", "iron-barbs"]);
const ROCKY_HELMET_RECOIL = 1 / 6;

/** What an attack keeps of its value when it thaws a frozen foe without finishing it. */
const THAWING_HIT_SHARE = 0.5;

/** Average number of times the move touches one target. */
function averageHits(move: MoveDefinition): number {
  const damage = move.effects.find(
    (effect): effect is Extract<typeof effect, { kind: typeof EffectKind.Damage }> =>
      effect.kind === EffectKind.Damage,
  );
  const hits = damage?.escalatingHitPower?.length ?? damage?.hits ?? 1;
  return typeof hits === "number" ? hits : (hits.min + hits.max) / 2;
}

function drainedBy(
  attacker: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
  capabilities: AiProfile["capabilities"],
  damageDealt: number,
): number {
  const drain = move.effects.find((effect) => effect.kind === EffectKind.Drain);
  if (
    drain === undefined ||
    isHealBlocked(attacker) ||
    knownAbilityId(target, capabilities) === "liquid-ooze"
  ) {
    return 0;
  }
  return Math.floor(Math.min(target.currentHp, damageDealt) * drain.fraction);
}

/** HP that a drain costs its user on a known Suintement holder, unless Garde Magik spares it. */
function oozedBy(
  attacker: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
  engine: BattleEngine,
  capabilities: AiProfile["capabilities"],
  damageDealt: number,
): number {
  const drain = move.effects.find((effect) => effect.kind === EffectKind.Drain);
  if (
    drain === undefined ||
    knownAbilityId(target, capabilities) !== "liquid-ooze" ||
    !engine.suffersIndirectDamage(attacker)
  ) {
    return 0;
  }
  return Math.max(1, Math.floor(Math.min(target.currentHp, damageDealt) * drain.fraction));
}

/**
 * What the Clone of `target` takes from the hit: never more than the HP it is known to have left, nor
 * than what its holder doesn't take.
 */
function cloneLossOf(
  engine: BattleEngine,
  target: PokemonInstance,
  estimate: Pick<DamageEstimate, "likely" | "pastClone">,
  capabilities: AiProfile["capabilities"],
): number {
  return estimate.pastClone === undefined
    ? 0
    : Math.min(
        knownCloneHp(engine, target, capabilities),
        estimate.likely - estimate.pastClone.likely,
      );
}

/** A target an attack touches, with what the AI expects to happen to it. */
interface ExpectedHit {
  target: PokemonInstance;
  estimate: Pick<DamageEstimate, "min" | "max" | "likely" | "isStruckTwice">;
  knocksOut: boolean;
  hitChance: number;
}

const LIFE_ORB_RECOIL = 1 / 10;

/** Chance that a move touches its target. A profile that reads no damage trusts every move. */
function expectedHitChance(
  attacker: PokemonInstance,
  moveId: string,
  target: PokemonInstance,
  engine: BattleEngine,
  capabilities: AiProfile["capabilities"],
): number {
  return capabilities.readsDamage ? engine.hitChance(attacker, moveId, target) : 1;
}

/** HP the move takes from its own user (Martobois, Métalaser), as a share of its max HP. */
function moveRecoilShare(
  attacker: PokemonInstance,
  hits: readonly ExpectedHit[],
  move: MoveDefinition,
  engine: BattleEngine,
  capabilities: AiProfile["capabilities"],
  roll: "likely" | "max",
): number {
  const recoil = move.effects.find((effect) => effect.kind === EffectKind.Recoil);
  if (recoil === undefined || !engine.suffersMoveRecoil(attacker.id, isPaidRecoil(recoil))) {
    return 0;
  }
  if (recoil.ofMaxHp === true) {
    return recoil.fraction;
  }
  const dealt = hits.map(({ target, estimate }) => {
    const absorber = shouldSubstituteBlock(attacker, target, move)
      ? knownCloneHp(engine, target, capabilities)
      : target.currentHp;
    return Math.min(absorber, estimate[roll]);
  });
  return (Math.max(0, ...dealt) * recoil.fraction) / attacker.maxHp;
}

/** What touching `target` takes from the attacker, as a share of its max HP. */
function contactRecoilShare(
  attacker: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
  engine: BattleEngine,
  capabilities: AiProfile["capabilities"],
  isStruckTwice: boolean,
): number {
  if (!engine.suffersContactRetaliation(attacker.id, move.id, target)) {
    return 0;
  }
  const sharePerHit =
    (ROUGH_SKIN_ABILITIES.has(knownAbilityId(target, capabilities) ?? "") ? ROUGH_SKIN_RECOIL : 0) +
    (knownHeldItemId(target, capabilities) === HeldItemId.RockyHelmet ? ROCKY_HELMET_RECOIL : 0);
  return sharePerHit * (isStruckTwice ? 2 : averageHits(move));
}

/** Share of a K.O. a non-fatal recoil of 100 % of one's HP costs: chosen by the attacker, or suffered. */
const MOVE_RECOIL_WEIGHT = 0.25;
const CONTACT_RECOIL_WEIGHT = 0.5;

/** Fainting costs a K.O., half of one in a trade. The last of a team ends the battle with it. */
function faintingCost(
  attacker: PokemonInstance,
  hits: readonly ExpectedHit[],
  engine: BattleEngine,
): number {
  const knockedOut = hits.filter((hit) => hit.knocksOut).length;
  const others = [...engine.getGameState(attacker.playerId).pokemon.values()].filter(
    (mon) => mon.id !== attacker.id && mon.currentHp > 0,
  );
  if (others.some((mon) => mon.playerId === attacker.playerId)) {
    return knockedOut > 0 ? 0.5 : 1;
  }
  return knockedOut >= others.length ? 1 : 2;
}

/** What missing Pied Voltige costs, in shares of a K.O. */
function crashCost(attacker: PokemonInstance, move: MoveDefinition, engine: BattleEngine): number {
  if (move.crashOnMiss === undefined || !engine.suffersIndirectDamage(attacker)) {
    return 0;
  }
  const { fraction } = move.crashOnMiss;
  return fraction * attacker.maxHp >= attacker.currentHp
    ? faintingCost(attacker, [], engine)
    : fraction * MOVE_RECOIL_WEIGHT;
}

/** What an attack costs its user, in the currency of the damage it deals. */
function recoilCost(
  attacker: PokemonInstance,
  hits: readonly ExpectedHit[],
  move: MoveDefinition,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  if (!capabilities.readsDamage || hits.length === 0) {
    return 0;
  }
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  const contact = sum(
    hits.map(
      ({ target, estimate }) =>
        contactRecoilShare(
          attacker,
          target,
          move,
          engine,
          capabilities,
          estimate.isStruckTwice === true,
        ) + spitShare(attacker, target, move, engine),
    ),
  );
  const lifeOrb = engine.suffersLifeOrb(attacker, move) ? LIFE_ORB_RECOIL : 0;
  // Riposte et ses pareils ne rendent le coup que si leur porteur tient debout.
  const reflectedShare = (roll: "likely" | "max") =>
    sum(
      hits
        .filter(
          ({ target, knocksOut }) => !knocksOut && !shouldSubstituteBlock(attacker, target, move),
        )
        .map(({ target, estimate }) => {
          const ceiling = survivesLethalHit(target, capabilities, { attacker, move })
            ? estimate[roll]
            : target.currentHp - 1;
          const damage = Math.min(estimate[roll], ceiling);
          return engine.reflectedDamage(attacker, target, move, damage);
        }),
    ) / attacker.maxHp;
  const oozeShare = (roll: "likely" | "max") =>
    sum(
      hits.map(({ target, estimate }) =>
        oozedBy(attacker, target, move, engine, capabilities, estimate[roll]),
      ),
    ) / attacker.maxHp;
  const atWorst =
    contact +
    reflectedShare("max") +
    oozeShare("max") +
    lifeOrb +
    moveRecoilShare(attacker, hits, move, engine, capabilities, "max");
  const hitChance = Math.max(...hits.map((hit) => hit.hitChance));
  const missCost = (1 - hitChance) * crashCost(attacker, move, engine);
  // A drain heals before the target strikes back.
  const drained = sum(
    hits.map(({ target, estimate }) =>
      drainedBy(attacker, target, move, capabilities, estimate.min),
    ),
  );
  const hpAtRetaliation = Math.min(attacker.maxHp, attacker.currentHp + drained);
  if (atWorst > 0 && Math.ceil(atWorst * attacker.maxHp) >= hpAtRetaliation) {
    return weights.killPotential * (hitChance * faintingCost(attacker, hits, engine) + missCost);
  }
  const chosen = moveRecoilShare(attacker, hits, move, engine, capabilities, "likely");
  const suffered = contact + reflectedShare("likely") + oozeShare("likely");
  const hitCost = suffered * CONTACT_RECOIL_WEIGHT + (chosen + lifeOrb) * MOVE_RECOIL_WEIGHT;
  return weights.killPotential * (hitChance * hitCost + missCost);
}

function scoreDamagingMove(
  currentPokemon: PokemonInstance,
  targetsHit: PokemonInstance[],
  move: MoveDefinition,
  aim: Position,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  campFactors: ReadonlyMap<string, number>,
  capabilities: AiProfile["capabilities"],
): {
  score: number;
  /** What the foes' resistances took off `score`. */
  typeMalus: number;
  securesKo: boolean;
  hurts: boolean;
  /** Beyond its damage, the attack does the foe a favour: thaws it, boosts it, weakens the user. */
  servesFoe: boolean;
} {
  let totalScore = 0;
  let typeMalus = 0;
  let servesFoe = weakensUser(move);
  let securesKo = false;
  const hits: ExpectedHit[] = [];

  for (const target of targetsHit) {
    // Immunité de type non vue par estimateDamage (Sol vs aéroporté) → aucun crédit. Sautée pour un
    // palier qui n'estime pas les dégâts : il ne lit aucune table, donc il frappe dans le vide.
    if (capabilities.readsDamage && isImmuneToMoveType(target, move, engine)) {
      continue;
    }
    const estimate = capabilities.readsDamage
      ? estimateKnownDamage(engine, currentPokemon.id, move.id, target, capabilities, aim)
      : readNaiveDamage(move, currentPokemon.level, target);
    if (!estimate) {
      continue;
    }

    let targetScore = 0;
    let resistance = 0;

    // Faux-KO : un porteur Ceinture Force / Bandeau / Baie Sitrus / Fermeté survit à 1 PV, et Faux-Chage
    // (cannotKo) plafonne à 1 PV par conception. Ne pas créditer un KO plein (estimateDamage ignore ces
    // clamps) — dégât partiel plafonné à currentHp-1.
    const cannotKo =
      move.cannotKo === true ||
      survivesLethalHit(target, capabilities, { attacker: currentPokemon, move }, estimate);
    const knocksOut = estimate.min >= target.currentHp && !cannotKo;
    if (knocksOut) {
      targetScore += weights.killPotential;
      securesKo = true;
    } else {
      const { likely } = ownLossOf(estimate);
      const cappedMax = cannotKo ? Math.min(likely, target.currentHp - 1) : likely;
      const damageRatio =
        (Math.max(0, cappedMax) + cloneLossOf(engine, target, estimate, capabilities)) /
        target.maxHp;
      targetScore += damageRatio * weights.killPotential * 0.5;
      // Frapper un Pokémon en Patience sans l'achever, c'est se préparer le double en retour.
      if (
        target.chargingMove?.stored !== undefined &&
        manhattanDistance(currentPokemon.position, target.position) <= BIDE_REACH
      ) {
        targetScore -=
          Math.min(1, (2 * Math.max(0, cappedMax)) / Math.max(1, currentPokemon.currentHp)) *
          weights.killPotential;
      }
    }

    if (estimate.effectiveness > 1) {
      targetScore += weights.typeAdvantage;
    } else if (estimate.effectiveness < 1 && estimate.effectiveness > 0) {
      resistance = weights.typeAdvantage * 0.5;
      targetScore -= resistance;
    }

    /*
     * CONCENTRATION DU FEU (plan 214, capacité `focusFire`) : achever ce qui est déjà entamé.
     *
     * Pourquoi ça manquait alors que l'état est séquentiel — donc qu'une cible blessée par un allié a
     * déjà moins de PV quand l'unité suivante calcule : parce que `killPotential` est un quasi-
     * tout-ou-rien. Au-dessus du seuil de K.O. il donne 10 ; en dessous, un ratio de dégâts que
     * `typeAdvantage` et `positioning`, de magnitude comparable, noient aussitôt. Une cible à 15 % de
     * PV qu'on ne peut pas finir CE tour ne pesait donc pas plus qu'une cible intacte.
     *
     * Le bonus croît quand les PV restants descendent, et il est nul sur une cible intacte.
     */
    if (capabilities.focusFire) {
      const partManquante = 1 - target.currentHp / Math.max(1, target.maxHp);
      targetScore += partManquante * weights.killPotential * FOCUS_FIRE_SHARE;
    }

    /*
     * Pondération de camp en mêlée générale (plan 213, lot G), appliquée au sous-total de CETTE
     * cible et jamais au score de l'action.
     *
     * 🔴 La distinction n'est pas cosmétique : une attaque de zone peut toucher plusieurs camps à la
     * fois, et multiplier le total fausserait aussi la pénalité de tir ami et le poids CT calculés
     * plus haut. Carte vide — un seul camp adverse, ou tous à égalité — signifie facteur 1 partout,
     * donc score rigoureusement inchangé.
     */
    // Freeing a frozen foe gives it its turns back.
    const isThawing = !knocksOut && thawsWhatItWounds(move) && isFrozen(target);
    if (isThawing && targetScore > 0) {
      targetScore *= THAWING_HIT_SHARE;
    }
    servesFoe ||=
      isThawing ||
      (!knocksOut &&
        capabilities.readsDamage &&
        engine.provokes(currentPokemon, asKnown(target, capabilities), move));
    const hitChance = expectedHitChance(currentPokemon, move.id, target, engine, capabilities);
    const share = hitChance * targetShare(target) * campFactorOf(campFactors, target.playerId);
    totalScore += targetScore * share;
    typeMalus += resistance * share;
    hits.push({ target, estimate, knocksOut, hitChance });
  }

  return {
    score: totalScore - recoilCost(currentPokemon, hits, move, engine, weights, capabilities),
    typeMalus,
    securesKo,
    hurts: hits.some(({ estimate, hitChance }) => estimate.likely > 0 && hitChance > 0),
    servesFoe,
  };
}

/**
 * Ce que vaut un coup sur un dresseur face au même coup sur un Pokémon (plan 255) : le sonner le prive
 * de ses objets quelques tours, sans faire avancer la victoire, qui se joue sur les Pokémon.
 */
const TRAINER_TARGET_SHARE = 0.3;

function targetShare(target: PokemonInstance): number {
  return target.isTrainer === true ? TRAINER_TARGET_SHARE : 1;
}

/** Jamais deux tours de suite ; `punishable` : ceux que son contact atteint. */
function scorePunishingShield(
  currentPokemon: PokemonInstance,
  enemies: PokemonInstance[],
  punishable: PokemonInstance[],
  move: MoveDefinition,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  if (currentPokemon.previousTurnMoveId === move.id) {
    return -1;
  }
  const isInDanger = wouldKoUs(enemies, currentPokemon, engine, capabilities);
  const punishes = anyEnemyPhysicalStriker(punishable, currentPokemon, moveRegistry);
  return weights.statChanges * ((isInDanger ? 1 : 0.4) + (punishes ? 0.3 : 0));
}

/** Les coups reçus nourrissent Patience : il faut un ennemi à portée, et assez de PV pour attendre. */
function scoreBide(
  currentPokemon: PokemonInstance,
  enemies: PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  const alreadyStored = currentPokemon.chargingMove?.stored?.damage ?? 0;
  if (alreadyStored > 0) {
    return weights.killPotential * 0.5;
  }
  const isWorthWaiting =
    currentPokemon.currentHp > currentPokemon.maxHp / 2 &&
    anyEnemyCanStrike(enemies, currentPokemon, moveRegistry) &&
    !wouldKoUs(enemies, currentPokemon, engine, capabilities);
  return isWorthWaiting ? weights.killPotential * BIDE_WAIT_SHARE : -1;
}

function isOnTiles(position: Position, tiles: Position[]): boolean {
  return tiles.some((tile) => tile.x === position.x && tile.y === position.y);
}

const BERRIES_AGAINST_POISON: ReadonlySet<HeldItemId | undefined> = new Set([
  HeldItemId.PechaBerry,
  HeldItemId.LumBerry,
]);

/** Its item cancels the poison of the swamp, or cures it at once, as far as the profile knows. */
function holdsSwampRemedy(
  pokemon: PokemonInstance,
  destination: Position,
  enemies: readonly PokemonInstance[],
  state: BattleState,
  capabilities: AiProfile["capabilities"],
): boolean {
  if (isHeldItemSuppressed(state, pokemon, destination)) {
    return false;
  }
  return (
    pokemon.heldItemId === HeldItemId.HeavyDutyBoots ||
    (BERRIES_AGAINST_POISON.has(pokemon.heldItemId) &&
      !enemies.some((enemy) => knownAbilityId(enemy, capabilities) === "unnerve"))
  );
}

function dangerOf(
  terrain: TerrainType,
  pokemon: PokemonInstance,
  hasRemedy: boolean,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
): number {
  if (terrain !== TerrainType.Swamp) {
    return DANGEROUS_TERRAIN_PENALTY;
  }
  const isSpared =
    hasRemedy ||
    pokemon.statusEffects.some((status) => isMajorStatus(status.type)) ||
    isAtEaseWith(StatusType.Poisoned, effectiveAbilityId(pokemon)) ||
    engine.isShieldedByAbility(pokemon, StatusType.Poisoned);
  return isSpared ? 0 : SWAMP_PENALTY_IN_STEPS * weights.positioning;
}

function scoreMove(
  action: Extract<Action, { kind: typeof ActionKind.Move }>,
  currentPokemon: PokemonInstance,
  enemies: PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  profile: AiProfile,
  isAtStandstill: boolean,
  choice: ChoiceMemo,
): number {
  if (enemies.length === 0) {
    return 0;
  }

  const weights = profile.scoringWeights;
  const destination = action.path[action.path.length - 1] ?? currentPokemon.position;
  choice.distanceToFoes ??= closestDistanceToEnemies(
    currentPokemon.position,
    enemies,
    currentPokemon.id,
    engine,
  );
  const newDistance = closestDistanceToEnemies(destination, enemies, currentPokemon.id, engine);
  const improvement = choice.distanceToFoes - newDistance;

  let score = improvement > 0 ? improvement * weights.positioning : 0;

  const pokemonTypes = engine.getPokemonTypes(currentPokemon.id);
  const state = engine.getGameState(currentPokemon.playerId);
  const isFlying = isAirborneAt(state, currentPokemon, pokemonTypes, destination);
  const destinationTile = action.path.length > 0 ? engine.getTileAt(destination) : null;
  if (
    destinationTile &&
    DANGEROUS_TERRAINS.has(destinationTile.terrain) &&
    !isTerrainImmune(
      destinationTile.terrain,
      terrainTypesAt(state, currentPokemon, pokemonTypes, destination),
      isFlying,
    )
  ) {
    score -= dangerOf(
      destinationTile.terrain,
      currentPokemon,
      holdsSwampRemedy(currentPokemon, destination, enemies, state, profile.capabilities),
      engine,
      weights,
    );
  }

  const attackBonus = evaluateAttacksFromPosition(
    currentPokemon,
    destination,
    enemies,
    moveRegistry,
    engine,
    weights,
    profile.capabilities,
  );
  score += attackBonus;

  /*
   * PRÉPARATION DE L'ÉJECTION (volets A3/A4, plan 172) — désormais une CAPACITÉ (plan 214).
   *
   * Se déplacer pour préparer, ou pour fuir, une éjection fatale par recul est un raisonnement
   * avancé : c'est exactement le genre de considération qui rend une IA reconnaissable en jouant.
   * Facile et Moyenne ne l'ont plus ; elles jouent l'éjection quand elle tombe, sans la chercher.
   */
  if (profile.capabilities.ringOutSetup) {
    // Sécurité défensive du ring-out (plan 172, volet A4) : fuir une case d'où un ennemi à recul
    // m'éjecterait fatalement. Coût borné (cf. JSDoc de la fonction).
    score += evaluateKnockbackVulnerability(
      currentPokemon,
      destination,
      enemies,
      moveRegistry,
      engine,
      weights,
    );
  }

  /*
   * CONSCIENCE DU RISQUE (plan 214, capacité `riskAwareness`) : ne pas avancer sur une case d'où
   * l'adversaire nous met K.O.
   *
   * Le patron dominant du genre est une CARTE DE MENACE statique, pas une simulation : Wargroove
   * (« Threat Assessment »), XCOM (`MoveWeightProfiles`). La primitive existait déjà chez nous —
   * `worstBlowAgainst` aujourd'hui — mais n'était lue que pour le cas du recul. À l'inverse, l'IA de Fire
   * Emblem est connue et moquée pour ne JAMAIS évaluer son propre danger : elle attaque à dégât nul
   * en se faisant tuer au contre. C'était notre trou exact.
   *
   * La pénalité est NON LINÉAIRE en PV restants (« response curve ») : à pleine vie, encaisser un
   * coup est un coût ordinaire ; à 20 % de PV, la même case est mortelle. Un facteur linéaire
   * sous-pondérerait la panique quand elle est justifiée.
   */
  if (profile.capabilities.riskAwareness && !isAtStandstill) {
    score -= exposurePenalty(
      currentPokemon,
      destination,
      enemies,
      engine,
      weights,
      profile.capabilities,
    );
  }

  return score;
}

/**
 * Coût d'aller se poser sur `destination` : ce que le plus dangereux des ennemis peut y infliger,
 * amplifié quand il ne nous reste plus grand-chose.
 *
 * Lit l'état courant, ne simule rien — même classe de coût que le reste du scorer. La position des
 * ennemis n'est pas projetée : c'est une approximation assumée, celle que le genre emploie.
 */
function exposurePenalty(
  pokemon: PokemonInstance,
  destination: Position,
  enemies: readonly PokemonInstance[],
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  // Hors de portée de tout : une menace qui ne peut pas nous atteindre depuis là n'en est pas une.
  const menaces = enemies.filter(
    (enemy) => manhattanDistance(enemy.position, destination) <= EXPOSURE_REACH,
  );
  const pireDegat = worstBlowAgainst(menaces, pokemon, engine, capabilities, "likely");
  if (pireDegat <= 0) {
    return 0;
  }
  const partSubie = Math.min(1, pireDegat / Math.max(1, pokemon.currentHp));
  // Carré et non linéaire : une case qui nous coûte la moitié de nos PV restants est gênante, une
  // case qui nous en coûte la totalité est à fuir — l'écart entre les deux doit être franc.
  return partSubie * partSubie * weights.killPotential * EXPOSURE_SHARE;
}

/** Where to stop on the shortest walk to a tile an attack would hurt a foe from, null if none or already there. */
export function firstStopTowardsAnAttack(
  pokemon: PokemonInstance,
  state: BattleState,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  profile: AiProfile,
): Position | null {
  const enemies = getAliveEnemies(state, pokemon);
  return engine.firstStopTowards(
    pokemon.id,
    (position) =>
      evaluateAttacksFromPosition(
        pokemon,
        position,
        enemies,
        moveRegistry,
        engine,
        profile.scoringWeights,
        profile.capabilities,
      ) > 0,
  );
}

function evaluateAttacksFromPosition(
  pokemon: PokemonInstance,
  fromPosition: Position,
  enemies: PokemonInstance[],
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  weights: AiProfile["scoringWeights"],
  capabilities: AiProfile["capabilities"],
): number {
  let bestAttackScore = 0;
  const attacker = { ...pokemon, position: fromPosition };

  for (const moveId of effectiveMoveIds(pokemon)) {
    const move = moveAsPlayed(attacker, moveId, moveRegistry, engine);
    if (!move || getEffectivePowerFloor(move) === 0) {
      continue;
    }

    const knockback = findKnockbackEffect(move);

    for (const enemy of enemies) {
      if (!engine.canHitFrom(attacker, moveId, enemy)) {
        continue;
      }

      // L'immunité de type est une lecture de la table : un palier qui n'estime pas les dégâts ne la
      // voit pas, et ira donc frapper dans le vide — exprès (voir `readNaiveDamage`).
      if (
        (capabilities.readsDamage && isImmuneToMoveType(enemy, move, engine)) ||
        isKnownToBeWasted(pokemon, enemy, move, engine, capabilities, fromPosition)
      ) {
        continue;
      }

      // Estimate damage AS IF the mon stood on `fromPosition` (height / terrain from the destination).
      const estimate = capabilities.readsDamage
        ? estimateKnownDamage(
            engine,
            pokemon.id,
            moveId,
            enemy,
            capabilities,
            undefined,
            fromPosition,
          )
        : readNaiveDamage(move, pokemon.level, enemy);
      if (!estimate) {
        continue;
      }

      const cannotKo =
        move.cannotKo === true ||
        survivesLethalHit(enemy, capabilities, { attacker: pokemon, move }, estimate);
      const knocksOut = estimate.min >= enemy.currentHp && !cannotKo;
      let attackScore = 0;
      if (knocksOut) {
        attackScore = weights.killPotential;
      } else {
        const { likely } = ownLossOf(estimate);
        const cappedMax = cannotKo ? Math.min(likely, enemy.currentHp - 1) : likely;
        attackScore =
          ((Math.max(0, cappedMax) + cloneLossOf(engine, enemy, estimate, capabilities)) /
            enemy.maxHp) *
          weights.killPotential *
          0.5;
      }
      if (estimate.effectiveness > 1) {
        attackScore += weights.typeAdvantage;
      }
      const hitChance = expectedHitChance(attacker, moveId, enemy, engine, capabilities);
      attackScore *= hitChance;
      attackScore -= recoilCost(
        attacker,
        [{ target: enemy, estimate, knocksOut, hitChance }],
        move,
        engine,
        weights,
        capabilities,
      );

      // A3 : depuis cette case candidate, le recul éjecterait-il fatalement l'ennemi (chute / glissade /
      // terrain létal) ? La direction est calculée depuis `fromPosition` → bouger d'un côté ou de l'autre
      // de l'ennemi change l'issue, ce qui pousse l'IA à se placer pour aligner le vide. Lethal-only
      // (décision humaine) : le chip de chute partielle reste crédité depuis la position actuelle.
      if (knockback !== undefined) {
        const outcome = engine.predictKnockback(
          pokemon.id,
          enemy,
          knockback.distance,
          fromPosition,
        );
        if (outcome?.lethal) {
          // Asked for here only: it weighs every move of every foe, for each tile the mon may walk to.
          const isThreat =
            highestThreatEnemy(enemies, pokemon, engine, capabilities)?.id === enemy.id;
          const ringOutScore = weights.killPotential * (isThreat ? 1.5 : 1);
          attackScore = Math.max(attackScore, ringOutScore * hitChance);
        }
      }

      attackScore *= targetShare(enemy);
      if (attackScore > bestAttackScore) {
        bestAttackScore = attackScore;
      }
    }
  }

  return bestAttackScore * 0.8;
}

function scoreEndTurn(
  action: Extract<Action, { kind: typeof ActionKind.EndTurn }>,
  currentPokemon: PokemonInstance,
  enemies: PokemonInstance[],
): number {
  if (enemies.length === 0) {
    return 0;
  }

  const closestEnemy = findClosestEnemy(currentPokemon.position, enemies);
  const desiredDirection = directionFromTo(currentPokemon.position, closestEnemy);

  return action.direction === desiredDirection ? FACING_THE_FOE : 0;
}

function getAliveEnemies(state: BattleState, currentPokemon: PokemonInstance): PokemonInstance[] {
  return [...state.pokemon.values()].filter(
    (pokemon) => pokemon.playerId !== currentPokemon.playerId && pokemon.currentHp > 0,
  );
}

function getAliveAllies(state: BattleState, currentPokemon: PokemonInstance): PokemonInstance[] {
  return [...state.pokemon.values()].filter(
    (pokemon) =>
      pokemon.playerId === currentPokemon.playerId &&
      pokemon.id !== currentPokemon.id &&
      pokemon.currentHp > 0,
  );
}

function findClosestEnemy(from: Position, enemies: PokemonInstance[]): Position {
  let closest = enemies[0]?.position ?? from;
  let minDist = manhattanDistance(from, closest);
  for (let i = 1; i < enemies.length; i++) {
    const enemy = enemies[i];
    if (!enemy) {
      continue;
    }
    const dist = manhattanDistance(from, enemy.position);
    if (dist < minDist) {
      minDist = dist;
      closest = enemy.position;
    }
  }
  return closest;
}

function closestEnemyManhattanDistance(from: Position, enemies: PokemonInstance[]): number {
  let minDistance = Number.POSITIVE_INFINITY;
  for (const enemy of enemies) {
    const distance = manhattanDistance(from, enemy.position);
    if (distance < minDistance) {
      minDistance = distance;
    }
  }
  return minDistance;
}

function closestDistanceToEnemies(
  from: Position,
  enemies: PokemonInstance[],
  pokemonId: string,
  engine: BattleEngine,
): number {
  let minDistance = Number.POSITIVE_INFINITY;
  const targets = enemies.map((enemy) => enemy.position);
  const pathDistances = engine.computePathDistances(from, targets, pokemonId);
  for (const [index, target] of targets.entries()) {
    const pathDist = pathDistances[index] ?? Number.POSITIVE_INFINITY;
    const dist = pathDist === Number.POSITIVE_INFINITY ? manhattanDistance(from, target) : pathDist;
    if (dist < minDistance) {
      minDistance = dist;
    }
  }
  return minDistance;
}
