import { BattleEventType } from "../../enums/battle-event-type";
import { StatusType } from "../../enums/status-type";
import type { BattleEvent } from "../../types/battle-event";
import type { BattleState } from "../../types/battle-state";
import type { PhaseHandler, PhaseResult } from "../turn-pipeline";

const UNTIL_NEXT_TURN_VOLATILES = [
  StatusType.DestinyBond,
  StatusType.Grudge,
  StatusType.Raging,
  StatusType.MagicCoat,
  StatusType.Snatching,
  StatusType.IonDeluge,
  StatusType.Exposed,
] as const;

/**
 * Lien du Destin, Rancune, Frénésie, Reflet Magik, Saisie, Déluge Plasmique and the opening left by
 * Charge Glaive are self-cast volatiles that last "until the caster's next turn". Unlike the enemy-cast
 * timed volatiles (ticked at end of turn), these are cleared at the START of the caster's own next turn —
 * the honest "1 turn of the caster" window. If the caster is KO'd before then, `handleKo` fires the
 * effect while the volatile still holds.
 */
export const untilNextTurnExpireHandler: PhaseHandler = (
  pokemonId: string,
  state: BattleState,
): PhaseResult => {
  const pokemon = state.pokemon.get(pokemonId);
  const events: BattleEvent[] = [];
  if (!pokemon) {
    return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
  }

  for (const type of UNTIL_NEXT_TURN_VOLATILES) {
    const index = pokemon.volatileStatuses.findIndex((v) => v.type === type);
    if (index !== -1) {
      pokemon.volatileStatuses.splice(index, 1);
      events.push({ type: BattleEventType.StatusRemoved, targetId: pokemonId, status: type });
    }
  }

  return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
};
