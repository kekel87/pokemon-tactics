import {
  acrossCloneWear,
  type BattleEngine,
  type BattleState,
  freshCloneHp,
  hasSubstitute,
  type MovePreview,
  type PokemonInstance,
  type Position,
} from "@pokemon-tactic/core";
import type { PresentationContext } from "@pokemon-tactic/render-ports";

/** Who strikes whom, with what: all a forecast is about. */
export interface ForecastSubject {
  readonly attacker: PokemonInstance;
  readonly moveId: string;
  readonly target: PokemonInstance;
  readonly targetPosition?: Position | undefined;
}

/**
 * Runs `read` on the board as the screen shows it to the attacker's side. Without fog the panels name
 * every item and talent: the engine then takes them as seen, and none is left out as a surprise.
 */
function readAsShown<T>(
  context: Pick<PresentationContext, "isEnemyInfoHidden">,
  engine: Pick<BattleEngine, "withMonsAs" | "withoutUnseen">,
  state: BattleState,
  { attacker, target }: Pick<ForecastSubject, "attacker" | "target">,
  read: () => T,
): T {
  if (context.isEnemyInfoHidden()) {
    return target.playerId === attacker.playerId ? read() : engine.withoutUnseen(target, read);
  }
  const foes = [...state.pokemon.values()].filter((mon) => mon.playerId !== attacker.playerId);
  return engine.withMonsAs(
    foes.map((foe) => ({ ...foe, revealedItem: true, revealedAbility: true })),
    read,
  );
}

/**
 * The fog hides how worn the Clone of a foe is: the forecast spans from a fresh one to one about to
 * break, or the hits it lets through would tell.
 */
function throughUnknownClone(
  engine: Pick<BattleEngine, "withMonsAs">,
  state: BattleState,
  target: PokemonInstance,
  read: (target: PokemonInstance) => MovePreview | null,
): MovePreview | null {
  const against = (substituteHp: number) => {
    const guessed = { ...target, substituteHp };
    return engine.withMonsAs([guessed], () => read(guessed));
  };
  const fresh = against(freshCloneHp(state, target));
  return fresh?.damage
    ? { ...fresh, damage: acrossCloneWear(fresh.damage, against(1)?.damage ?? null) }
    : fresh;
}

/**
 * What the move does to the target, as the player may know it. Absorbe-Eau, Anti-Bruit and the like,
 * once known, read as an immunity; unrevealed, they stay a surprise and the forecast keeps its damage.
 * Abri is no surprise: whoever put it up said so.
 */
export function forecastAsShown(
  context: Pick<PresentationContext, "isEnemyInfoHidden">,
  engine: Pick<BattleEngine, "previewMove" | "withMonsAs" | "withoutUnseen">,
  state: BattleState,
  subject: ForecastSubject,
): MovePreview | null {
  const { attacker, moveId, target, targetPosition } = subject;
  const isHidden = target.playerId !== attacker.playerId && context.isEnemyInfoHidden();
  const read = (shown: PokemonInstance) =>
    readAsShown(context, engine, state, { attacker, target: shown }, () =>
      engine.previewMove(attacker.id, moveId, target.id, targetPosition),
    );
  const preview =
    isHidden && hasSubstitute(target)
      ? throughUnknownClone(engine, state, target, read)
      : read(target);
  const isAbilityKnown = !isHidden || target.revealedAbility === true;
  const isStopped =
    preview?.isStoppedByDefense === true ||
    (isAbilityKnown && preview?.isStoppedByAbility === true);
  return isStopped && preview.damage !== null
    ? {
        ...preview,
        isOhko: preview.isOhko && !preview.isStoppedByDefense,
        damage: {
          ...preview.damage,
          min: 0,
          max: 0,
          likely: 0,
          pastClone: undefined,
          effectiveness: 0,
        },
      }
    : preview;
}
