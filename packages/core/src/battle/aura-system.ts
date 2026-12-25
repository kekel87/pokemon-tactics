import { AuraKind } from "../enums/aura-kind";
import { Category } from "../enums/category";
import { HeldItemId } from "../enums/held-item-id";
import { StatusType } from "../enums/status-type";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import type { TeamAura } from "../types/team-aura";
import { effectiveAbilityId } from "./effective-ability";
import { activeHeldItemId } from "./field-global-system";

export const AURA_DEFAULT_DURATION = 5;
export const AURA_EXTENDED_DURATION = 8;
export const AURA_RADIUS = 3;

/** Auras that cut damage: extended by Lumargile, shattered by Casse-Brique. */
const DAMAGE_SCREENS: ReadonlySet<AuraKind> = new Set([
  AuraKind.Reflect,
  AuraKind.LightScreen,
  AuraKind.AuroraVeil,
]);

export function auraDurationForCaster(
  state: BattleState,
  caster: PokemonInstance,
  kind: AuraKind,
): number {
  if (DAMAGE_SCREENS.has(kind)) {
    return activeHeldItemId(state, caster) === HeldItemId.LightClay
      ? AURA_EXTENDED_DURATION
      : AURA_DEFAULT_DURATION;
  }
  return AURA_DEFAULT_DURATION;
}

export function manhattanDistance(a: Position, b: Position): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function isWithinAuraRadius(casterPos: Position, targetPos: Position): boolean {
  return manhattanDistance(casterPos, targetPos) <= AURA_RADIUS;
}

export function findActiveAurasProtectingTarget(
  state: BattleState,
  target: PokemonInstance,
  kindFilter?: AuraKind,
): TeamAura[] {
  const protecting: TeamAura[] = [];
  for (const aura of state.auras) {
    if (kindFilter !== undefined && aura.kind !== kindFilter) {
      continue;
    }
    const caster = state.pokemon.get(aura.casterPokemonId);
    if (!caster || caster.currentHp <= 0) {
      continue;
    }
    if (caster.playerId !== target.playerId) {
      continue;
    }
    if (!isWithinAuraRadius(caster.position, target.position)) {
      continue;
    }
    protecting.push(aura);
  }
  return protecting;
}

export function findAurasByCaster(state: BattleState, casterId: string): TeamAura[] {
  return state.auras.filter((aura) => aura.casterPokemonId === casterId);
}

export function postAura(state: BattleState, caster: PokemonInstance, kind: AuraKind): TeamAura {
  const existingIndex = state.auras.findIndex(
    (aura) => aura.casterPokemonId === caster.id && aura.kind === kind,
  );
  const aura: TeamAura = {
    kind,
    casterPokemonId: caster.id,
    remainingRounds: auraDurationForCaster(state, caster, kind),
    postedAtAction: state.actionCounter ?? 0,
  };
  if (existingIndex >= 0) {
    state.auras[existingIndex] = aura;
  } else {
    state.auras.push(aura);
  }
  return aura;
}

/** The foes of `pokemon` within `radius` of it that hold an aura up. */
export function auraCastersNear(
  state: BattleState,
  pokemon: PokemonInstance,
  radius: number,
): string[] {
  const casterIds = new Set(state.auras.map(({ casterPokemonId }) => casterPokemonId));
  return [...casterIds].filter((id) => {
    const caster = state.pokemon.get(id);
    return (
      caster !== undefined &&
      caster.playerId !== pokemon.playerId &&
      manhattanDistance(caster.position, pokemon.position) <= radius
    );
  });
}

export function removeAurasOfCaster(state: BattleState, casterId: string): TeamAura[] {
  const removed: TeamAura[] = [];
  for (let i = state.auras.length - 1; i >= 0; i--) {
    const aura = state.auras[i];
    if (aura && aura.casterPokemonId === casterId) {
      removed.unshift(aura);
      state.auras.splice(i, 1);
    }
  }
  return removed;
}

/** Brise-Barrière (screen-cleaner): Protection, Mur Lumière and Voile Aurore, whoever cast them. */
export function removeDamageScreens(state: BattleState): TeamAura[] {
  const screens = state.auras.filter((aura) => DAMAGE_SCREENS.has(aura.kind));
  state.auras = state.auras.filter((aura) => !DAMAGE_SCREENS.has(aura.kind));
  return screens;
}

/** Change-Côté: the auras of each of the two pass to the other, their timers untouched. */
export function swapAuras(
  state: BattleState,
  firstId: string,
  secondId: string,
): { aura: TeamAura; formerCasterId: string }[] {
  const traded: { aura: TeamAura; formerCasterId: string }[] = [];
  for (const aura of state.auras) {
    const formerCasterId = aura.casterPokemonId;
    if (formerCasterId === firstId || formerCasterId === secondId) {
      aura.casterPokemonId = formerCasterId === firstId ? secondId : firstId;
      traded.push({ aura, formerCasterId });
    }
  }
  return traded;
}

export interface ExpiredAuraEntry {
  casterId: string;
  kind: AuraKind;
}

/**
 * Decrement the timers of the auras posted by `casterId` (CT "tours du lanceur" model: an aura
 * counts down on its caster's own turns). Remove and report the ones that reached zero.
 */
export function decrementAurasTimer(state: BattleState, casterId: string): ExpiredAuraEntry[] {
  const expired: ExpiredAuraEntry[] = [];
  for (const aura of state.auras) {
    if (aura.casterPokemonId === casterId) {
      aura.remainingRounds -= 1;
    }
  }
  for (let i = state.auras.length - 1; i >= 0; i--) {
    const aura = state.auras[i];
    if (aura && aura.casterPokemonId === casterId && aura.remainingRounds <= 0) {
      expired.unshift({ casterId: aura.casterPokemonId, kind: aura.kind });
      state.auras.splice(i, 1);
    }
  }
  return expired;
}

function damageScreenMatchesCategory(kind: AuraKind, category: Category): boolean {
  if (category === Category.Physical) {
    return kind === AuraKind.Reflect || kind === AuraKind.AuroraVeil;
  }
  if (category === Category.Special) {
    return kind === AuraKind.LightScreen || kind === AuraKind.AuroraVeil;
  }
  return false;
}

export function computeScreenMultiplier(
  state: BattleState,
  attacker: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
): number {
  if (move.category === Category.Status) {
    return 1.0;
  }
  if (attacker.playerId === target.playerId) {
    return 1.0;
  }
  // Infiltration (infiltrator): the holder's moves pierce Mur Lumière / Protection.
  if (effectiveAbilityId(attacker) === "infiltrator") {
    return 1.0;
  }
  const protectingAuras = findActiveAurasProtectingTarget(state, target);
  for (const aura of protectingAuras) {
    if (damageScreenMatchesCategory(aura.kind, move.category)) {
      return 0.5;
    }
  }
  return 1.0;
}

/** The moves that go through the screens their target cast and shatter them, with what it adds to the hit. */
const SCREEN_BREAKERS: ReadonlyMap<string, number> = new Map([
  ["brick-break", 2],
  ["psychic-fangs", 1],
  ["raging-bull", 1],
]);

/** Casse-Brique, Psycho-Croc and Taurogne. */
export function breaksScreens(move: MoveDefinition): boolean {
  return SCREEN_BREAKERS.has(move.id);
}

export interface BrickBreakInteraction {
  multiplier: number;
  breakAuraCasterId: string | null;
}

export function computeBrickBreakInteraction(
  state: BattleState,
  target: PokemonInstance,
  move: MoveDefinition,
): BrickBreakInteraction {
  const multiplier = SCREEN_BREAKERS.get(move.id);
  if (multiplier === undefined) {
    return { multiplier: 1.0, breakAuraCasterId: null };
  }

  const targetAuras = findAurasByCaster(state, target.id).filter((aura) =>
    DAMAGE_SCREENS.has(aura.kind),
  );
  if (targetAuras.length > 0) {
    return { multiplier, breakAuraCasterId: target.id };
  }

  return { multiplier: 1.0, breakAuraCasterId: null };
}

const SAFEGUARD_BLOCKED_STATUSES = new Set<StatusType>([
  StatusType.Burned,
  StatusType.Paralyzed,
  StatusType.Poisoned,
  StatusType.BadlyPoisoned,
  StatusType.Asleep,
  StatusType.Frozen,
  StatusType.Confused,
]);

export interface AuraProtectionResult {
  protected: boolean;
  casterId?: string;
}

function resolveAuraProtection(
  state: BattleState,
  attacker: PokemonInstance,
  target: PokemonInstance,
  kind: AuraKind,
): AuraProtectionResult {
  if (attacker.id === target.id) {
    return { protected: false };
  }
  // Infiltration (infiltrator): the holder's moves pierce Voile Sacré (Safeguard) and Brume (Mist).
  if (effectiveAbilityId(attacker) === "infiltrator") {
    return { protected: false };
  }
  const auras = findActiveAurasProtectingTarget(state, target, kind);
  if (auras.length === 0) {
    return { protected: false };
  }
  return { protected: true, casterId: auras[0]?.casterPokemonId };
}

export function isProtectedFromStatDecrease(
  state: BattleState,
  attacker: PokemonInstance,
  target: PokemonInstance,
): AuraProtectionResult {
  return resolveAuraProtection(state, attacker, target, AuraKind.Mist);
}

export function isProtectedFromStatus(
  state: BattleState,
  attacker: PokemonInstance,
  target: PokemonInstance,
  status: StatusType,
): AuraProtectionResult {
  if (!SAFEGUARD_BLOCKED_STATUSES.has(status)) {
    return { protected: false };
  }
  return resolveAuraProtection(state, attacker, target, AuraKind.Safeguard);
}
