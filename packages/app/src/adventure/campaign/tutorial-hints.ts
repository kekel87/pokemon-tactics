import {
  type BattleEvent,
  BattleEventType,
  type BattleState,
  PlayerId,
} from "@pokemon-tactic/core";
import { onLanguageChange, t } from "../../i18n/index.js";
import type { TranslationKey } from "../../i18n/types.js";

/** Les bulles d'aide du tutoriel, dans l'ordre où elles peuvent apparaître. */
const HINTS = {
  move: "adventure.tutorial.move",
  attack: "adventure.tutorial.attack",
  trainer: "adventure.tutorial.trainer",
} as const satisfies Record<string, TranslationKey>;

type Hint = keyof typeof HINTS;

/**
 * Bulles d'aide du premier combat imposé de l'Aventure (`isTutorialTrainer`) : déplacer, attaquer, puis le rôle
 * du dresseur. Chacune ne s'affiche qu'une fois ; elle ne bloque rien et s'efface à l'étape suivante.
 */
export function mountTutorialHints(
  host: HTMLElement,
  state: BattleState,
  signal: AbortSignal,
): (event: BattleEvent) => void {
  const bubble = document.createElement("div");
  bubble.className = "adv-tutorial-hint";
  bubble.dataset.testid = "adventure-tutorial-hint";
  bubble.hidden = true;
  host.append(bubble);
  signal.addEventListener("abort", () => bubble.remove(), { once: true });

  const shown = new Set<Hint>();
  let current: Hint | undefined;
  const write = (): void => {
    if (current !== undefined) {
      bubble.textContent = t(HINTS[current]);
    }
  };
  signal.addEventListener("abort", onLanguageChange(write), { once: true });
  const show = (hint: Hint): void => {
    if (shown.has(hint)) {
      return;
    }
    shown.add(hint);
    current = hint;
    write();
    bubble.hidden = false;
  };
  const hide = (): void => {
    bubble.hidden = true;
  };
  const playerUnit = (pokemonId: string) => {
    const unit = state.pokemon.get(pokemonId);
    return unit?.playerId === PlayerId.Player1 ? unit : undefined;
  };

  return (event) => {
    switch (event.type) {
      case BattleEventType.TurnStarted: {
        const unit = playerUnit(event.pokemonId);
        if (unit === undefined) {
          hide();
        } else if (unit.isTrainer === true) {
          hide();
          show("trainer");
        } else if (!shown.has("move")) {
          show("move");
        } else if (shown.has("attack")) {
          hide();
        } else {
          show("attack");
        }
        break;
      }
      case BattleEventType.PokemonMoved:
        if (playerUnit(event.pokemonId)?.isTrainer !== true && shown.has("move")) {
          show("attack");
        }
        break;
      case BattleEventType.BattleEnded:
        hide();
        break;
      default:
        break;
    }
  };
}
