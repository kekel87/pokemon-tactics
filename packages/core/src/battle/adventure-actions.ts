import { BALL_RANGE, ITEM_RANGE } from "../adventure/battle/adventure-battle-state";
import {
  ADVENTURE_ITEMS,
  type AdventureItemId,
  isAdventureItemId,
  servesInBattle,
} from "../adventure/battle/adventure-item";
import { AdventureItemEffectKind } from "../adventure/battle/adventure-item-effect-kind";
import { captureProbability } from "../adventure/progression/capture";
import { ActionKind } from "../enums/action-kind";
import { BallOutcome } from "../enums/ball-outcome";
import { BattleEventType } from "../enums/battle-event-type";
import { StatusType } from "../enums/status-type";
import type { Action } from "../types/action";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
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
    case AdventureItemEffectKind.Repel:
    case AdventureItemEffectKind.Lure:
      return false;
  }
}

/** Le Pokémon debout sur cette case, s'il y en a un. */
function standingAt(state: BattleState, position: Position): PokemonInstance | undefined {
  for (const pokemon of state.pokemon.values()) {
    if (
      pokemon.currentHp > 0 &&
      pokemon.position.x === position.x &&
      pokemon.position.y === position.y
    ) {
      return pokemon;
    }
  }
  return undefined;
}

/**
 * Une case que le dresseur peut viser (plan 259), comme une attaque à distance : sur la carte, à
 * portée, pas la sienne. Une case vide se vise aussi : l'objet ou la ball y est perdu. Une ball ne
 * se lance pas sur un allié.
 */
function canAim(
  state: BattleState,
  trainer: PokemonInstance,
  itemId: AdventureItemId,
  position: Position,
): boolean {
  const ball = ADVENTURE_ITEMS[itemId].effect.kind === AdventureItemEffectKind.Ball;
  const distance = manhattanDistance(trainer.position, position);
  if (
    distance === 0 ||
    distance > (ball ? BALL_RANGE : ITEM_RANGE) ||
    state.grid[position.y]?.[position.x] === undefined
  ) {
    return false;
  }
  return !ball || standingAt(state, position)?.playerId !== trainer.playerId;
}

/** Les cases que l'objet peut viser autour du dresseur. */
function aimTiles(
  state: BattleState,
  trainer: PokemonInstance,
  itemId: AdventureItemId,
): Position[] {
  const targets: Position[] = [];
  const { x, y } = trainer.position;
  for (let dy = -BALL_RANGE; dy <= BALL_RANGE; dy++) {
    for (let dx = -BALL_RANGE; dx <= BALL_RANGE; dx++) {
      const position = { x: x + dx, y: y + dy };
      if (canAim(state, trainer, itemId, position)) {
        targets.push(position);
      }
    }
  }
  return targets;
}

/** Actions propres au dresseur : objets et balls sur les cases à portée (plan 259). */
export function listTrainerActions(state: BattleState, trainer: PokemonInstance): Action[] {
  if (state.adventure === undefined) {
    return [];
  }
  const actions: Action[] = [];
  const bag = bagOf(state, trainer.playerId);
  for (const [itemId, count] of Object.entries(bag)) {
    if (!isAdventureItemId(itemId) || (count ?? 0) <= 0 || !servesInBattle(itemId)) {
      continue;
    }
    const kind = ADVENTURE_ITEMS[itemId].effect.kind;
    const actionKind =
      kind === AdventureItemEffectKind.Ball ? ActionKind.ThrowBall : ActionKind.UseItem;
    for (const targetPosition of aimTiles(state, trainer, itemId)) {
      actions.push({ kind: actionKind, pokemonId: trainer.id, itemId, targetPosition });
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

/**
 * Utilise un objet du sac sur une case (plan 259) ; `null` si l'action est invalide. Il agit sur le
 * Pokémon de la case, quel que soit son camp, s'il lui sert ; sinon (case vide, rien à soigner,
 * dresseur) il est perdu sans effet.
 */
export function applyAdventureItem(
  state: BattleState,
  trainer: PokemonInstance,
  itemId: string,
  targetPosition: Position,
): BattleEvent[] | null {
  if (
    !isAdventureItemId(itemId) ||
    ADVENTURE_ITEMS[itemId].effect.kind === AdventureItemEffectKind.Ball ||
    !servesInBattle(itemId) ||
    !canAim(state, trainer, itemId, targetPosition) ||
    !spend(state, trainer.playerId, itemId)
  ) {
    return null;
  }
  trainer.orientation = directionFromTo(trainer.position, targetPosition);
  const target = standingAt(state, targetPosition);
  const used = {
    type: BattleEventType.AdventureItemUsed,
    userId: trainer.id,
    itemId,
    targetPosition,
  };
  if (target === undefined || target.isTrainer === true || !itemHelps(itemId, target)) {
    return [{ ...used, ...(target === undefined ? {} : { targetId: target.id }), hpRestored: 0 }];
  }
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
      ...used,
      targetId: target.id,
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
 * Lance une ball sur une case (plan 259). Un sauvage s'y capture ou s'échappe : le tirage suit les
 * quatre secousses de la 3e génération, chacune réussie avec la racine quatrième de la probabilité
 * totale, ce qui donne aussi le nombre de secousses vues. Une case vide gâche la ball ; un Pokémon de
 * dresseur la voit bloquée, et elle est perdue aussi, comme dans Rouge Feu.
 */
export function throwAdventureBall(
  state: BattleState,
  trainer: PokemonInstance,
  itemId: string,
  targetPosition: Position,
  random: RandomFn,
): { events: BattleEvent[]; captured: PokemonInstance | null } | null {
  const adventure = state.adventure;
  if (
    adventure === undefined ||
    !isAdventureItemId(itemId) ||
    ADVENTURE_ITEMS[itemId].effect.kind !== AdventureItemEffectKind.Ball ||
    !canAim(state, trainer, itemId, targetPosition) ||
    !spend(state, trainer.playerId, itemId)
  ) {
    return null;
  }
  trainer.orientation = directionFromTo(trainer.position, targetPosition);
  const target = standingAt(state, targetPosition);
  const thrown = {
    type: BattleEventType.BallThrown,
    throwerId: trainer.id,
    itemId,
    targetPosition,
  };
  if (target === undefined) {
    return { events: [{ ...thrown, outcome: BallOutcome.Missed, shakes: 0 }], captured: null };
  }
  if (target.isTrainer === true || !adventure.wildPlayerIds.includes(target.playerId)) {
    return {
      events: [{ ...thrown, targetId: target.id, outcome: BallOutcome.Blocked, shakes: 0 }],
      captured: null,
    };
  }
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
        ...thrown,
        targetId: target.id,
        outcome: captured ? BallOutcome.Captured : BallOutcome.BrokeFree,
        shakes: Math.min(shakes, 3),
      },
    ],
    captured: captured ? target : null,
  };
}
