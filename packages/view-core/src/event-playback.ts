import { type BattleEvent, BattleEventType } from "@pokemon-tactic/core";

/**
 * The engine is a whole action ahead of the screen (a whole turn when the AI plays): these helpers
 * tell what the screen may show while the events of that action are still being played.
 */

/** HP each mon named by `event` shows once it is told, given what the screen showed just before. */
export function hpShownAfter(
  event: BattleEvent,
  shown: (pokemonId: string) => number,
): [pokemonId: string, hp: number][] {
  const change = (pokemonId: string, delta: number): [string, number] => [
    pokemonId,
    Math.max(0, shown(pokemonId) + delta),
  ];
  switch (event.type) {
    case BattleEventType.DamageDealt:
      return [change(event.targetId, (event.absorbedBySubstitute ?? 0) - event.amount)];
    case BattleEventType.HpRestored:
    case BattleEventType.WishHealed:
      return [change(event.pokemonId, event.amount)];
    case BattleEventType.WallImpactDealt:
    case BattleEventType.TerrainDamageDealt:
    case BattleEventType.FallDamageDealt:
    case BattleEventType.WeatherDamage:
      return [change(event.pokemonId, -event.amount)];
    case BattleEventType.EntryHazardTriggered:
      return event.damage === undefined ? [] : [change(event.pokemonId, -event.damage)];
    case BattleEventType.IceSlideCollision:
      return [change(event.sliderId, -event.damage), change(event.targetId, -event.damage)];
    case BattleEventType.CurseDamage:
      return [change(event.targetId, -event.amount)];
    case BattleEventType.Cursed:
      return [change(event.casterId, -event.hpLost)];
    case BattleEventType.BellyDrumUsed:
      return [change(event.pokemonId, -event.hpLost)];
    case BattleEventType.SubstitutePosted:
      return [change(event.pokemonId, -event.hp)];
    case BattleEventType.EndeavorApplied:
    case BattleEventType.SuperFangApplied:
    case BattleEventType.FinalGambitApplied:
      return [change(event.targetId, -event.damage)];
    case BattleEventType.FutureSightStruck:
      return event.hits.map((hit) => change(hit.pokemonId, -hit.damage));
    case BattleEventType.PainSplitApplied:
      return [
        [event.casterId, event.pooledHp],
        [event.targetId, event.pooledHp],
      ];
    case BattleEventType.PokemonRevived:
      return [[event.pokemonId, event.hp]];
    case BattleEventType.PokemonKo:
      return [[event.pokemonId, 0]];
    default:
      return [];
  }
}

/** The mons whose tile, facing, status or fall a coming event has yet to show. */
export interface PendingDisplay {
  tiles: ReadonlySet<string>;
  facings: ReadonlySet<string>;
  statuses: ReadonlySet<string>;
  faints: ReadonlySet<string>;
}

export function pendingDisplay(upcoming: readonly BattleEvent[]): PendingDisplay {
  const tiles = new Set<string>();
  const facings = new Set<string>();
  const statuses = new Set<string>();
  const faints = new Set<string>();
  for (const event of upcoming) {
    switch (event.type) {
      case BattleEventType.PokemonMoved:
      case BattleEventType.PokemonDashed:
      case BattleEventType.Teleported:
      case BattleEventType.HitAndRunRetreat:
      case BattleEventType.KnockbackApplied:
      case BattleEventType.IceSlideApplied:
      case BattleEventType.MoveCancelled:
        tiles.add(event.pokemonId);
        facings.add(event.pokemonId);
        break;
      case BattleEventType.AlliesSwapped:
        tiles.add(event.casterId).add(event.allyId);
        break;
      case BattleEventType.MoveStarted:
        facings.add(event.attackerId);
        break;
      case BattleEventType.StatusApplied:
      case BattleEventType.StatusRemoved:
        statuses.add(event.targetId);
        break;
      case BattleEventType.TerrainStatusApplied:
        statuses.add(event.pokemonId);
        break;
      case BattleEventType.EntryHazardTriggered:
        if (event.status !== undefined) {
          statuses.add(event.pokemonId);
        }
        break;
      case BattleEventType.PokemonKo:
      case BattleEventType.PokemonEliminated:
        faints.add(event.pokemonId);
        break;
      default:
        break;
    }
  }
  return { tiles, facings, statuses, faints };
}
