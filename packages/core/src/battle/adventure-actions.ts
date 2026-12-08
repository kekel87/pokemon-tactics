import { BALL_RANGE, ITEM_RANGE } from "../adventure/battle/adventure-battle-state";
import {
  ADVENTURE_ITEMS,
  type AdventureItemId,
  isAdventureItemId,
} from "../adventure/battle/adventure-item";
import { AdventureItemEffectKind } from "../adventure/battle/adventure-item-effect-kind";
import { captureProbability } from "../adventure/progression/capture";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { StatusType } from "../enums/status-type";
import type { Action } from "../types/action";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { directionFromTo } from "../utils/direction";
import { manhattanDistance } from "../utils/manhattan-distance";
import type { RandomFn } from "../utils/prng";

function bagOf(state: BattleState, playerId: string): Partial<Record<AdventureItemId, number>> {
  return state.adventure?.bags[playerId] ?? {};
}

/** Pokémon debout qui compte pour son camp : un dresseur (plan 255) ne fait ni gagner ni perdre. */
export function countsForSide(pokemon: PokemonInstance): boolean {
  return pokemon.currentHp > 0 && pokemon.isTrainer !== true;
}

/** Un objet de soin ou de statut sert-il à cette cible ? */
function itemHelps(itemId: AdventureItemId, target: PokemonInstance): boolean {
  const effect = ADVENTURE_ITEMS[itemId].effect;
  if (target.currentHp <= 0) {
    return false;
  }
  switch (effect.kind) {
    case AdventureItemEffectKind.Heal:
      return target.currentHp < target.maxHp;
    case AdventureItemEffectKind.Cure:
      return target.statusEffects.some((status) => effect.statuses.includes(status.type));
    case AdventureItemEffectKind.Ball:
    case AdventureItemEffectKind.Evolve:
      return false;
  }
}

/** Actions propres au dresseur : objets sur les alliés à portée, balls sur les sauvages à portée. */
export function listTrainerActions(state: BattleState, trainer: PokemonInstance): Action[] {
  const adventure = state.adventure;
  if (adventure === undefined) {
    return [];
  }
  const actions: Action[] = [];
  const bag = bagOf(state, trainer.playerId);
  for (const [itemId, count] of Object.entries(bag)) {
    if (!isAdventureItemId(itemId) || (count ?? 0) <= 0) {
      continue;
    }
    const effect = ADVENTURE_ITEMS[itemId].effect;
    for (const target of state.pokemon.values()) {
      if (target.currentHp <= 0 || target.isTrainer === true) {
        continue;
      }
      if (effect.kind === AdventureItemEffectKind.Ball) {
        if (
          adventure.wildPlayerIds.includes(target.playerId) &&
          manhattanDistance(trainer.position, target.position) <= BALL_RANGE
        ) {
          actions.push({
            kind: ActionKind.ThrowBall,
            pokemonId: trainer.id,
            itemId,
            targetId: target.id,
          });
        }
      } else if (
        target.playerId === trainer.playerId &&
        manhattanDistance(trainer.position, target.position) <= ITEM_RANGE &&
        itemHelps(itemId, target)
      ) {
        actions.push({
          kind: ActionKind.UseItem,
          pokemonId: trainer.id,
          itemId,
          targetId: target.id,
        });
      }
    }
  }
  return actions;
}

function spend(state: BattleState, playerId: string, itemId: AdventureItemId): boolean {
  const bag = state.adventure?.bags[playerId];
  const count = bag?.[itemId] ?? 0;
  if (bag === undefined || count <= 0) {
    return false;
  }
  bag[itemId] = count - 1;
  return true;
}

/** Applique un objet du sac ; `null` si l'action est invalide. */
export function applyAdventureItem(
  state: BattleState,
  trainer: PokemonInstance,
  itemId: string,
  targetId: string,
): BattleEvent[] | null {
  const target = state.pokemon.get(targetId);
  if (
    !isAdventureItemId(itemId) ||
    target === undefined ||
    target.playerId !== trainer.playerId ||
    manhattanDistance(trainer.position, target.position) > ITEM_RANGE ||
    !itemHelps(itemId, target) ||
    !spend(state, trainer.playerId, itemId)
  ) {
    return null;
  }
  trainer.orientation = directionFromTo(trainer.position, target.position);
  const effect = ADVENTURE_ITEMS[itemId].effect;
  let hpRestored = 0;
  let curedStatus: string | undefined;
  if (effect.kind === AdventureItemEffectKind.Heal) {
    const before = target.currentHp;
    target.currentHp = Math.min(target.maxHp, target.currentHp + effect.hp);
    hpRestored = target.currentHp - before;
  } else if (effect.kind === AdventureItemEffectKind.Cure) {
    const cured = target.statusEffects.find((status) => effect.statuses.includes(status.type));
    curedStatus = cured?.type;
    target.statusEffects = target.statusEffects.filter(
      (status) => !effect.statuses.includes(status.type),
    );
    target.toxicCounter = 0;
  }
  state.adventure?.healedIds.push(target.id);
  return [
    {
      type: BattleEventType.AdventureItemUsed,
      userId: trainer.id,
      targetId: target.id,
      itemId,
      hpRestored,
      ...(curedStatus === undefined ? {} : { curedStatus }),
    },
  ];
}

function statusBonus(target: PokemonInstance): number {
  const types = target.statusEffects.map((status) => status.type);
  if (types.includes(StatusType.Asleep) || types.includes(StatusType.Frozen)) {
    return 2;
  }
  return types.length > 0 ? 1.5 : 1;
}

/**
 * La chance de capturer `target` avec cette ball, entre 0 et 1 (plan 258) : ce que le joueur voit en
 * visant, et ce que le lancer tire. 0 pour un objet qui n'est pas une ball.
 */
export function ballCaptureChance(target: PokemonInstance, itemId: string): number {
  if (!isAdventureItemId(itemId)) {
    return 0;
  }
  const effect = ADVENTURE_ITEMS[itemId].effect;
  if (effect.kind !== AdventureItemEffectKind.Ball) {
    return 0;
  }
  return captureProbability({
    maxHp: target.maxHp,
    currentHp: target.currentHp,
    catchRate: target.catchRate ?? 45,
    ballBonus: effect.ballBonus,
    statusBonus: statusBonus(target),
  });
}

/**
 * Lance une ball. Le tirage suit les quatre secousses de la 3e génération : chaque secousse réussit
 * avec la racine quatrième de la probabilité totale, ce qui donne aussi le nombre de secousses vues.
 */
export function throwAdventureBall(
  state: BattleState,
  trainer: PokemonInstance,
  itemId: string,
  targetId: string,
  random: RandomFn,
): { events: BattleEvent[]; captured: PokemonInstance | null } | null {
  const target = state.pokemon.get(targetId);
  const adventure = state.adventure;
  if (
    adventure === undefined ||
    !isAdventureItemId(itemId) ||
    target === undefined ||
    target.currentHp <= 0 ||
    target.isTrainer === true ||
    !adventure.wildPlayerIds.includes(target.playerId) ||
    manhattanDistance(trainer.position, target.position) > BALL_RANGE
  ) {
    return null;
  }
  const effect = ADVENTURE_ITEMS[itemId].effect;
  if (effect.kind !== AdventureItemEffectKind.Ball || !spend(state, trainer.playerId, itemId)) {
    return null;
  }
  trainer.orientation = directionFromTo(trainer.position, target.position);
  const probability = ballCaptureChance(target, itemId);
  const perShake = Math.sqrt(Math.sqrt(probability));
  let shakes = 0;
  while (shakes < 4 && random() < perShake) {
    shakes++;
  }
  const captured = shakes === 4;
  if (captured) {
    adventure.capturedIds.push(target.id);
  }
  return {
    events: [
      {
        type: BattleEventType.BallThrown,
        throwerId: trainer.id,
        targetId: target.id,
        itemId,
        captured,
        shakes: Math.min(shakes, 3),
      },
    ],
    captured: captured ? target : null,
  };
}
