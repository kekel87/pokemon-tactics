import { FieldGlobalKind } from "../enums/field-global-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import type { BattleState } from "../types/battle-state";
import type { FieldGlobalZone } from "../types/field-global-zone";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { SemiInvulnerableState } from "../types/semi-invulnerable-state";
import { effectiveAbilityId } from "./effective-ability";
import { enumerateZoneTiles } from "./zone-tiles";

export const FIELD_GLOBAL_DEFAULT_DURATION = 5;
export const FIELD_GLOBAL_RADIUS = 3;
/** Gravité boosts the accuracy of attacks against a target standing in the zone (canon ×5/3). */
export const GRAVITY_ACCURACY_MULTIPLIER = 5 / 3;
const WATER_SPORT_FIRE_MULTIPLIER = 1 / 3;

function zoneContains(zone: FieldGlobalZone, position: Position): boolean {
  return zone.tiles.some((tile) => tile.x === position.x && tile.y === position.y);
}

/** True if any active field-global zone of `kind` covers `position`. */
export function isInFieldGlobalZone(
  state: BattleState,
  position: Position,
  kind: FieldGlobalKind,
): boolean {
  return state.fieldGlobalZones.some((zone) => zone.kind === kind && zoneContains(zone, position));
}

/** Tourniquet (water-sport): a Fire move with one end on `position` is cut to a third. */
export function waterSportMultiplier(
  state: BattleState,
  moveType: PokemonType,
  position: Position,
): number {
  return moveType === PokemonType.Fire &&
    isInFieldGlobalZone(state, position, FieldGlobalKind.WaterSport)
    ? WATER_SPORT_FIRE_MULTIPLIER
    : 1;
}

/**
 * Post a field-global zone centered on the caster's current tile (mirror of `postDistortion`):
 * zones of different kinds (or same kind at different epicenters) coexist, but posting the SAME kind
 * on the EXACT epicenter of an existing same-kind zone REPLACES it (refreshes the timer).
 */
export function postFieldGlobalZone(
  state: BattleState,
  caster: PokemonInstance,
  kind: FieldGlobalKind,
): FieldGlobalZone {
  const anchor: Position = { x: caster.position.x, y: caster.position.y };
  for (let i = state.fieldGlobalZones.length - 1; i >= 0; i--) {
    const existing = state.fieldGlobalZones[i];
    if (
      existing &&
      existing.kind === kind &&
      existing.anchor.x === anchor.x &&
      existing.anchor.y === anchor.y
    ) {
      state.fieldGlobalZones.splice(i, 1);
    }
  }
  const zone: FieldGlobalZone = {
    kind,
    casterId: caster.id,
    tiles: enumerateZoneTiles(state, anchor, FIELD_GLOBAL_RADIUS),
    anchor,
    remainingTurns: FIELD_GLOBAL_DEFAULT_DURATION,
  };
  state.fieldGlobalZones.push(zone);
  return zone;
}

export interface ExpiredFieldGlobalZone {
  kind: FieldGlobalKind;
  casterId: string;
}

/**
 * Decrement the timers of the field-global zones posted by `casterId` (CT "tours du lanceur" model:
 * counts down on the caster's own turns — or, after KO, on its ghost turns). Remove and report the
 * zones that reached zero.
 */
export function decrementFieldGlobalTimer(
  state: BattleState,
  casterId: string,
): ExpiredFieldGlobalZone[] {
  const expired: ExpiredFieldGlobalZone[] = [];
  for (const zone of state.fieldGlobalZones) {
    if (zone.casterId === casterId) {
      zone.remainingTurns -= 1;
    }
  }
  for (let i = state.fieldGlobalZones.length - 1; i >= 0; i--) {
    const zone = state.fieldGlobalZones[i];
    if (zone && zone.casterId === casterId && zone.remainingTurns <= 0) {
      expired.unshift({ kind: zone.kind, casterId: zone.casterId });
      state.fieldGlobalZones.splice(i, 1);
    }
  }
  return expired;
}

/** True if the held item of `pokemon` is suppressed on `position` (a Zone Magique covers it). */
export function isHeldItemSuppressed(
  state: BattleState,
  pokemon: PokemonInstance,
  position: Position = pokemon.position,
): boolean {
  // Maladresse (klutz): the holder's own item never works.
  return (
    effectiveAbilityId(pokemon) === "klutz" ||
    isInFieldGlobalZone(state, position, FieldGlobalKind.MagicRoom)
  );
}

/** The held item of `pokemon`, or `undefined` while a Zone Magique suppresses it. */
export function activeHeldItemId(
  state: BattleState,
  pokemon: PokemonInstance,
): HeldItemId | undefined {
  return isHeldItemSuppressed(state, pokemon) ? undefined : pokemon.heldItemId;
}

/**
 * True if `pokemon`, standing on `position`, is grounded by any effect that strips its airborne
 * status: a Gravité zone covering that tile, or having been hit by Anti-Air (smack-down). A grounded
 * Flying-type loses its Ground-move immunity and becomes vulnerable to grounded-only entry hazards.
 */
export function isEffectivelyGrounded(
  state: BattleState,
  pokemon: PokemonInstance,
  position: Position = pokemon.position,
): boolean {
  return (
    isInFieldGlobalZone(state, position, FieldGlobalKind.Gravity) ||
    pokemon.smackedDown === true ||
    // Balle Fer (iron-ball): the holder is grounded while the item works.
    activeHeldItemId(state, pokemon) === HeldItemId.IronBall
  );
}

/** Point de Mire (ring-target): the holder's types no longer make it immune to anything. */
export function losesTypeImmunities(state: BattleState, pokemon: PokemonInstance): boolean {
  return activeHeldItemId(state, pokemon) === HeldItemId.RingTarget;
}

/** Gravité and Anti-Air forbid airborne moves; Balle Fer grounds its holder but lets it use them. */
export function preventsAirborneMoves(state: BattleState, pokemon: PokemonInstance): boolean {
  return (
    isInFieldGlobalZone(state, pokemon.position, FieldGlobalKind.Gravity) ||
    pokemon.smackedDown === true
  );
}

/**
 * True if a move cannot be launched from within a Gravité zone: airborne charge moves (Vol / Rebond,
 * detected via their Flying semi-invulnerable state) and explicitly tagged jump/levitation moves
 * (Pied Voltige). Underground/underwater moves (Tunnel / Plongée) are NOT airborne and stay legal.
 */
export function isAirborneMove(move: MoveDefinition): boolean {
  return (
    move.disabledUnderGravity === true ||
    move.semiInvulnerableState === SemiInvulnerableState.Flying
  );
}
