import type { PokemonInstance } from "../types/pokemon-instance";
import { exchangeBetween } from "./exchange";
import type { FormReader } from "./form-value";

/** A teammate this much better served by the only Mega Evolution of the battle is worth waiting for. */
const WORTH_WAITING = 0.1;
/** Below this share of its HP, a teammate may fall before its turn comes. */
const LIKELY_TO_LAST = 0.5;

/** What Mega Evolving adds to one exchange of blows with the foes around, new weather included. */
function megaWorth(mon: PokemonInstance, reader: FormReader): number {
  const { foes, bystanders, moveRegistry, engine } = reader;
  const others = bystanders.filter((other) => other.id !== mon.id);
  const balanceOf = (fighter: PokemonInstance) =>
    foes.reduce(
      (sum, foe) =>
        sum + exchangeBetween(fighter, foe, others, moveRegistry, engine).balance / foes.length,
      0,
    );
  return engine.withMegaEvolved(mon, balanceOf) - balanceOf(mon);
}

/** True if `mon` should Mega Evolve now: it fights better so, and no teammate would by far. */
export function isWorthMegaEvolving(
  mon: PokemonInstance,
  allies: readonly PokemonInstance[],
  reader: FormReader,
): boolean {
  const worth = megaWorth(mon, reader);
  if (worth < 0) {
    return false;
  }
  return !allies.some(
    (ally) =>
      ally.currentHp >= ally.maxHp * LIKELY_TO_LAST &&
      ally.transformState === undefined &&
      reader.engine.megaOfferOf(ally.id)?.isFatal === false &&
      megaWorth(ally, reader) > worth + WORTH_WAITING,
  );
}
