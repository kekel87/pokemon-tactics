import type { BattleEngine } from "../battle/BattleEngine";
import { changeBattleForm, formsTurnedBy } from "../battle/battle-form";
import { disposableCopy } from "../battle/disposable-copy";
import { effectiveAbilityId } from "../battle/effective-ability";
import { shouldSubstituteBlock } from "../battle/substitute-system";
import { Category } from "../enums/category";
import { TargetingKind } from "../enums/targeting-kind";
import type { AiCapabilities } from "../types/ai-capabilities";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { exchangeBetween } from "./exchange";
import { asKnown, estimateKnownDamage } from "./hidden-info";

/*
 * What a change of form is worth (plan 314), in shares of a K.O.: what it adds to one exchange of blows
 * with the foes around. A talent of a foe counts only once it has been seen; its form always shows.
 */

/** Everything a change of form is judged against. `foes` and `bystanders` are as the reader knows them. */
export interface FormReader {
  readonly foes: readonly PokemonInstance[];
  readonly bystanders: readonly PokemonInstance[];
  readonly moveRegistry: Map<string, MoveDefinition>;
  readonly engine: BattleEngine;
  readonly capabilities: AiCapabilities;
}

const MAX_WORTH = 0.5;
/** An Exagide that would survive in its Shield Forme and falls in the other one. */
const DROPPED_GUARD_COST = 0.25;
/** A full beak answers the next hit. */
const FULL_BEAK_WORTH = 0.06;
/** Without its shell, a foe takes every hit to come. */
const BROKEN_SHELL_WORTH = 0.15;
/** Never as good as the same hit on a bare foe. */
const SHELL_HIT_CEILING = 0.4;
/** Dégobage: what the spit takes from the one who hits. */
const SPIT_SHARE = 1 / 4;

function inForm(mon: PokemonInstance, definitionId: string | undefined): PokemonInstance {
  const copy = disposableCopy(mon);
  changeBattleForm(copy, definitionId);
  return copy;
}

function clamp(worth: number): number {
  return Math.max(-MAX_WORTH, Math.min(MAX_WORTH, worth));
}

/** What `after` fights better than `before`, on average against the foes around. */
function gainBetween(before: PokemonInstance, after: PokemonInstance, reader: FormReader): number {
  const { foes, bystanders, moveRegistry, engine } = reader;
  if (before.definitionId === after.definitionId || foes.length === 0) {
    return 0;
  }
  const balanceOf = (mon: PokemonInstance, foe: PokemonInstance) =>
    exchangeBetween(mon, foe, bystanders, moveRegistry, engine).balance;
  const total = foes.reduce((sum, foe) => sum + balanceOf(after, foe) - balanceOf(before, foe), 0);
  return clamp(total / foes.length);
}

/** The worth, for its user, of the form `move` leaves it in once it has touched somebody. */
export function ownFormWorth(
  user: PokemonInstance,
  move: MoveDefinition,
  reader: FormReader,
): number {
  const cause = move.turnsUserForm === true ? move.id : effectiveAbilityId(user);
  const [first, second] = cause === undefined ? [] : formsTurnedBy(cause, user);
  if (first === undefined || second === undefined || user.transformState !== undefined) {
    return 0;
  }
  const isInFirst = user.definitionId === first.definitionId;
  const other = (isInFirst ? second : first).definitionId;
  if (move.turnsUserForm === true) {
    return gainBetween(user, inForm(user, other), reader);
  }
  switch (cause) {
    case "zero-to-hero":
      return isInFirst && move.targeting.kind === TargetingKind.HitAndRun
        ? gainBetween(user, inForm(user, other), reader)
        : 0;
    case "gulp-missile":
      return isInFirst && move.id === "surf" ? FULL_BEAK_WORTH : 0;
    case "stance-change":
      if (move.id === "kings-shield") {
        return isInFirst ? 0 : Math.max(0, gainBetween(user, inForm(user, other), reader));
      }
      return isInFirst && move.category !== Category.Status && isLeftOpen(user, other, reader)
        ? -DROPPED_GUARD_COST
        : 0;
    default:
      return 0;
  }
}

/** One of the foes knocks it out in that form, and none does in the one it is in. */
function isLeftOpen(user: PokemonInstance, definitionId: string, reader: FormReader): boolean {
  const { foes, bystanders, moveRegistry, engine } = reader;
  const falls = (mon: PokemonInstance) =>
    foes.some((foe) => exchangeBetween(mon, foe, bystanders, moveRegistry, engine).isFatal);
  return falls(inForm(user, definitionId)) && !falls(user);
}

/** The worth of the form a heal of `healed` HP brings its receiver to at the end of its turn. */
export function healedFormWorth(
  receiver: PokemonInstance,
  healed: number,
  reader: FormReader,
): number {
  if (receiver.battleForms === undefined) {
    return 0;
  }
  const hp = Math.min(receiver.maxHp, receiver.currentHp + healed);
  return gainBetween(
    { ...reader.engine.asItEndsTurn(receiver, receiver.currentHp), currentHp: hp },
    reader.engine.asItEndsTurn(receiver, hp),
    reader,
  );
}

/**
 * What hitting `target` with `move` changes besides its HP: the form it will take at the end of its turn
 * (Froussardine scattered, Zygarde made whole), or the shell it loses, best broken with a small blow.
 */
export function foeFormWorth(
  user: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
  reader: FormReader,
): number {
  const { engine, capabilities, bystanders } = reader;
  if (shouldSubstituteBlock(user, target, move)) {
    return 0;
  }
  const known = asKnown(target, capabilities);
  if (engine.shellLossOf(user, known, move) !== null) {
    const shell = effectiveAbilityId(known);
    const bareForm = shell === undefined ? undefined : formsTurnedBy(shell, known)[1]?.definitionId;
    const bare = { ...inForm(known, bareForm), disguiseBroken: true, iceFaceBroken: true };
    const spent = engine.withMonsAs(
      [bare],
      () => engine.estimateDamage(user.id, move.id, target.id)?.likely ?? 0,
    );
    const share = Math.min(1, spent / target.maxHp);
    return Math.min(BROKEN_SHELL_WORTH * (1 - share), share * SHELL_HIT_CEILING);
  }
  if (target.battleForms === undefined) {
    return 0;
  }
  const dealt = estimateKnownDamage(engine, user.id, move.id, target, capabilities)?.likely ?? 0;
  const left = target.currentHp - dealt;
  if (dealt <= 0 || left <= 0) {
    return 0;
  }
  // Both at the HP it will have left: what the blow itself takes is already counted.
  const before = { ...engine.asItEndsTurn(known, target.currentHp), currentHp: left };
  const after = engine.asItEndsTurn(known, left);
  // Read from the side of the foe, against the user alone: what it loses is a gain.
  return gainBetween(after, before, { ...reader, foes: [user], bystanders });
}

/** Share of its max HP the user loses to a Nigosier whose beak is full, which anyone can see. */
export function spitShare(
  user: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
  engine: BattleEngine,
): number {
  const isFull =
    target.definitionId === "cramorant-gulping" || target.definitionId === "cramorant-gorging";
  return isFull &&
    target.transformState === undefined &&
    target.semiInvulnerableState === undefined &&
    engine.suffersIndirectDamage(user) &&
    !shouldSubstituteBlock(user, target, move)
    ? SPIT_SHARE
    : 0;
}
