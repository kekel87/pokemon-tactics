import { EffectKind } from "../enums/effect-kind";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import type { RaisedMon } from "../types/raised-mon";
import { isSamePosition } from "../utils/is-same-position";
import { faintedAllyAt } from "./fainted-ally-at";
import { isFallen } from "./fighters";

/** Whom Vœu Soin or Second Souffle raises or heals on that tile, null when the move finds nobody there. */
export function raisedMon(
  state: BattleState,
  caster: PokemonInstance,
  move: MoveDefinition,
  tile: Position,
): RaisedMon | null {
  const effect = move.effects.find((candidate) => candidate.kind === EffectKind.ReviveOrHeal);
  if (effect?.kind !== EffectKind.ReviveOrHeal) {
    return null;
  }
  const occupants = [...state.pokemon.values()].filter((pokemon) =>
    isSamePosition(pokemon.position, tile),
  );
  // A living occupant wins over a buried KO'd one sharing the tile.
  const target =
    move.targetsFaintedAlly === true
      ? faintedAllyAt(state, caster, tile)
      : (occupants.find((pokemon) => pokemon.currentHp > 0) ??
        occupants.find((pokemon) => isFallen(state, pokemon)));
  if (target === undefined) {
    return null;
  }
  const isRevived = target.currentHp <= 0;
  /*
   * Un camp entièrement à terre ne se fait pas ramener (plan 210, lot D0, décision #1047).
   *
   * Le prédicat ne consulte AUCUN état « éliminé » ou « forfaité » : la cible K.O. n'est réanimable
   * que si son camp compte, hors elle-même, au moins un autre Pokemon vivant. Un camp qui a forfaité
   * y tombe tout seul — le forfait met déjà tous ses Pokemon à 0 PV — donc rien à mémoriser.
   *
   * Réanimer son propre dernier coéquipier reste permis : le lanceur est vivant et compte pour son
   * camp. Seul le ciblage d'un camp TIERS déjà rayé est fermé, ce qui remet le code en conformité
   * avec `docs/game-design.md` §9 (« ressuscite un allié KO »), plus étroit que « ally or enemy »
   * depuis toujours.
   */
  if (isRevived && state.reviveDefeatedCamps === false) {
    const campHasSurvivor = [...state.pokemon.values()].some(
      (pokemon) =>
        pokemon.playerId === target.playerId && pokemon.id !== target.id && pokemon.currentHp > 0,
    );
    if (!campHasSurvivor) {
      return null;
    }
  }

  const percent = isRevived ? effect.revivePercent : effect.healPercent;
  const hp = Math.min(target.maxHp, Math.max(1, Math.floor(target.maxHp * percent)));
  return { pokemon: target, hp, isRevived };
}
