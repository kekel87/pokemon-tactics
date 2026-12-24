import { type BattleEvent, BattleEventType } from "@pokemon-tactic/core";

function closesMove(event: BattleEvent): boolean {
  return event.type === BattleEventType.MoveStarted || event.type === BattleEventType.TurnEnded;
}

/** Les dégâts que l'attaque inflige à ses cibles, son contrecoup exclu. */
function isBlow(event: BattleEvent, attackerId: string): boolean {
  return (
    event.type === BattleEventType.DamageDealt &&
    event.recoil !== true &&
    event.targetId !== attackerId
  );
}

/**
 * L'ordre de présentation d'un lot : dans une attaque, les dégâts de toutes ses cibles s'affichent
 * avant les K.O. qu'ils provoquent (recette du 2026-12-11 : un Séisme qui met deux Pokémon K.O.
 * montrait la chute du premier, cri compris, avant le chiffre du second). Le moteur résout cible par
 * cible ; chaque K.O. de l'attaque est donc reporté juste après ses derniers dégâts, les K.O. gardant
 * leur ordre entre eux. Le reste du lot ne bouge pas.
 */
export function blowsBeforeFalls(events: readonly BattleEvent[]): BattleEvent[] {
  const ordered: BattleEvent[] = [];
  let cursor = 0;
  while (cursor < events.length) {
    const event = events[cursor];
    if (event === undefined) {
      break;
    }
    ordered.push(event);
    cursor++;
    if (event.type !== BattleEventType.MoveStarted) {
      continue;
    }
    let end = cursor;
    while (end < events.length) {
      const next = events[end];
      if (next === undefined || closesMove(next)) {
        break;
      }
      end++;
    }
    const segment = events.slice(cursor, end);
    let lastBlow = -1;
    segment.forEach((candidate, index) => {
      if (isBlow(candidate, event.attackerId)) {
        lastBlow = index;
      }
    });
    const deferred = segment.filter(
      (candidate, index) => candidate.type === BattleEventType.PokemonKo && index < lastBlow,
    );
    for (const [index, candidate] of segment.entries()) {
      if (!deferred.includes(candidate)) {
        ordered.push(candidate);
      }
      if (index === lastBlow) {
        ordered.push(...deferred);
      }
    }
    cursor = end;
  }
  return ordered;
}
