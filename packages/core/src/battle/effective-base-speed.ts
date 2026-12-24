import { HeldItemId } from "../enums/held-item-id";
import type { PokemonInstance } from "../types/pokemon-instance";

const DITTO_DEFINITION_ID = "ditto";
const QUICK_POWDER_SPEED_MOD = 2;
const UNBURDEN_SPEED_MOD = 2;

/**
 * The raw Speed stat behind the turn order (ctGain curve). Priority (#656):
 * `speedStatOverride` (Permuvitesse / speed-swap) > `transformState.baseSpeed` (Morphing/Imposteur,
 * plan 157) > species `baseStats.speed`. Poudre Vite (`quick-powder`) then doubles it for an
 * untransformed Métamorph (species-locked, read directly from `heldItemId` — no registry on this
 * path). The InfoPanel base-stat display keeps reading `baseStats.speed` directly (decision #597).
 *
 * Zone Magique (magic-room) suppression is **deliberately not modelled here** (documented carve-out,
 * decision #714): threading `state` through the whole Speed path — including the derived-stat cache
 * recompute sites (`applyStatStage`) that have no `state` — would be a wide, invasive change, and the
 * suppression would be cache-cadence-approximate anyway (movement recomputes on stat change, not when
 * a mon walks in/out of a zone). The only affected case is an *untransformed* Métamorph standing in a
 * Zone Magique, which is practically unreachable (Métamorph transforms turn 1). Registry-driven items
 * ARE suppressed, via `effectiveHeldItem`; Pierrallégée is suppressed via `effectiveWeight(_, state)`.
 */
export function turnOrderBaseSpeed(pokemon: PokemonInstance): number {
  const base =
    pokemon.speedStatOverride ?? pokemon.transformState?.baseSpeed ?? pokemon.baseStats.speed;
  if (
    pokemon.heldItemId === HeldItemId.QuickPowder &&
    pokemon.definitionId === DITTO_DEFINITION_ID &&
    !pokemon.transformState
  ) {
    return base * QUICK_POWDER_SPEED_MOD;
  }
  return base;
}

/**
 * The raw Speed stat behind movement and whatever compares base Speeds: Délestage (unburden, plan 163)
 * doubles it once its holder has lost or eaten its item. In the turn order it weighs like the other
 * Speed talents instead (`speedTempoStages`).
 */
export function effectiveBaseSpeed(pokemon: PokemonInstance): number {
  return turnOrderBaseSpeed(pokemon) * (pokemon.unburdenActive ? UNBURDEN_SPEED_MOD : 1);
}
