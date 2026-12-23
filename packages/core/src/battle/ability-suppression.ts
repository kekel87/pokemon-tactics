import { Category } from "../enums/category";
import type { AbilityDefinition } from "../types/ability-definition";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { holdsAbilityShield } from "./ability-shield";
import { effectiveAbilityId } from "./effective-ability";

/** Brise Moule and its Gen 5 twins Téra-Voltage and TurboBrasier: same effect, different names. */
const MOLD_BREAKER_ABILITIES: ReadonlySet<string> = new Set([
  "mold-breaker",
  "teravolt",
  "turboblaze",
]);

/** Force Fongique: only the status moves of its holder see through abilities. */
const STATUS_MOLD_BREAKER_ABILITY = "mycelium-might";

/**
 * Does the attacker's Brise Moule see through a breakable ability of `holder`? Garde-Talent stops it.
 * `move` is what the attacker plays: without it, Force Fongique is not at work.
 */
export function ignoresBreakableAbilities(
  attacker: PokemonInstance,
  holder: PokemonInstance,
  move?: MoveDefinition,
): boolean {
  const abilityId = effectiveAbilityId(attacker);
  return (
    abilityId !== undefined &&
    (MOLD_BREAKER_ABILITIES.has(abilityId) ||
      (abilityId === STATUS_MOLD_BREAKER_ABILITY && move?.category === Category.Status)) &&
    !holdsAbilityShield(holder)
  );
}

/**
 * Resolves the defensive ability of `target` as seen by `attacker` during an attack.
 *
 * Brise Moule (mold-breaker) ignores the target's `breakable` abilities while attacking
 * (Lévitation, Fermeté, Isograisse, Écran Poudre, …). Reactive abilities that are not
 * breakable (Statik, Corps Ardent, …) still resolve normally and keep triggering.
 *
 * Mirrors the `scrappy` id-check pattern: call this instead of `registry.getForPokemon(target)`
 * at every defensive site where the target's ability is consulted during the attacker's move.
 */
export function resolveDefensiveAbility(
  registry: AbilityHandlerRegistry | undefined,
  target: PokemonInstance,
  attacker: PokemonInstance,
  move?: MoveDefinition,
): AbilityDefinition | undefined {
  const ability = registry?.getForPokemon(target);
  if (!ability) {
    return undefined;
  }
  if (ability.breakable && ignoresBreakableAbilities(attacker, target, move)) {
    return undefined;
  }
  return ability;
}
