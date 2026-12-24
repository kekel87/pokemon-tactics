import type {
  BattleEngine,
  BattleState,
  MovePreview,
  PokemonInstance,
  Position,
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
export function readAsShown<T>(
  context: Pick<PresentationContext, "isEnemyInfoHidden">,
  engine: Pick<BattleEngine, "withMonsAs" | "withoutUnseenShell">,
  state: BattleState,
  { attacker, target }: Pick<ForecastSubject, "attacker" | "target">,
  read: () => T,
): T {
  if (context.isEnemyInfoHidden()) {
    return target.playerId === attacker.playerId ? read() : engine.withoutUnseenShell(target, read);
  }
  const foes = [...state.pokemon.values()].filter((mon) => mon.playerId !== attacker.playerId);
  return engine.withMonsAs(
    foes.map((foe) => ({ ...foe, revealedItem: true, revealedAbility: true })),
    read,
  );
}

/**
 * What the move does to the target, as the player may know it. Absorbe-Eau, Anti-Bruit and the like,
 * once known, read as an immunity; unrevealed, they stay a surprise and the forecast keeps its damage.
 */
export function forecastAsShown(
  context: Pick<PresentationContext, "isEnemyInfoHidden">,
  engine: Pick<BattleEngine, "previewMove" | "withMonsAs" | "withoutUnseenShell">,
  state: BattleState,
  subject: ForecastSubject,
): MovePreview | null {
  const { attacker, moveId, target, targetPosition } = subject;
  const preview = readAsShown(context, engine, state, subject, () =>
    engine.previewMove(attacker.id, moveId, target.id, targetPosition),
  );
  const isAbilityKnown =
    target.playerId === attacker.playerId ||
    !context.isEnemyInfoHidden() ||
    target.revealedAbility === true;
  return isAbilityKnown && preview?.isStoppedByAbility === true && preview.damage !== null
    ? { ...preview, damage: { ...preview.damage, min: 0, max: 0, likely: 0, effectiveness: 0 } }
    : preview;
}
