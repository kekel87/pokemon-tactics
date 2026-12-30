import { el } from "../../ui/dom/screens/elements";
import type { PokemonPlace } from "../campaign/pokemon-places";

/** En deçà, un appui reste un clic. */
const DRAG_THRESHOLD_PX = 8;
/** Au doigt, dans une liste qui défile : l'appui tenu qui saisit le Pokémon. */
const LONG_PRESS_MS = 300;

interface Drag {
  readonly pointerId: number;
  readonly source: HTMLElement;
  readonly startX: number;
  readonly startY: number;
  /** Suit le pointeur une fois le Pokémon saisi. */
  ghost: HTMLElement | null;
  target: HTMLElement | null;
  timer: number | null;
  /** Les écouteurs de la fenêtre, le temps du geste. */
  readonly gesture: AbortController;
}

/**
 * Glisser un Pokémon d'une place à une autre, à la souris ou au doigt. Une place porte
 * `data-place="team:2"` ; `onMove` reçoit les deux places au lâcher.
 */
export function attachPokemonDrag(
  host: HTMLElement,
  onMove: (from: PokemonPlace, to: PokemonPlace) => void,
): void {
  let drag: Drag | null = null;

  const slotAt = (x: number, y: number): HTMLElement | null =>
    document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-place]") ?? null;

  const point = (target: HTMLElement | null): void => {
    if (drag === null || drag.target === target) {
      return;
    }
    drag.target?.removeAttribute("data-drop");
    target?.setAttribute("data-drop", "");
    drag.target = target;
  };

  const follow = (x: number, y: number): void => {
    if (drag === null || drag.ghost === null) {
      return;
    }
    // La place du pointeur n'existe qu'à l'exécution.
    drag.ghost.style.translate = `${x}px ${y}px`;
    const slot = slotAt(x, y);
    point(slot === drag.source ? null : slot);
  };

  const lift = (x: number, y: number): void => {
    const portrait = drag?.source.querySelector<HTMLElement>(".tb-slot-card-portrait");
    if (drag === null || portrait === null || portrait === undefined) {
      return;
    }
    const ghost = el("div", "adv-drag-ghost");
    ghost.style.backgroundImage = portrait.style.backgroundImage;
    document.body.append(ghost);
    drag.source.dataset.dragging = "";
    drag.ghost = ghost;
    follow(x, y);
  };

  const end = (): void => {
    if (drag === null) {
      return;
    }
    if (drag.timer !== null) {
      window.clearTimeout(drag.timer);
    }
    point(null);
    drag.ghost?.remove();
    drag.source.removeAttribute("data-dragging");
    drag.gesture.abort();
    drag = null;
  };

  const down = (event: PointerEvent): void => {
    const source =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>("[data-place][data-uid]")
        : null;
    if (drag !== null || source === null || event.button !== 0) {
      return;
    }
    const { clientX, clientY } = event;
    // Une liste qui défile garde le glissé du doigt : il faut un appui tenu pour saisir.
    const scrolls =
      event.pointerType === "touch" && getComputedStyle(source).touchAction !== "none";
    drag = {
      pointerId: event.pointerId,
      source,
      startX: clientX,
      startY: clientY,
      ghost: null,
      target: null,
      timer: scrolls ? window.setTimeout(() => lift(clientX, clientY), LONG_PRESS_MS) : null,
      gesture: new AbortController(),
    };
    const { signal } = drag.gesture;
    window.addEventListener("pointermove", move, { signal });
    window.addEventListener("pointerup", up, { signal });
    window.addEventListener("pointercancel", cancel, { signal });
  };

  const move = (event: PointerEvent): void => {
    if (drag === null || event.pointerId !== drag.pointerId) {
      return;
    }
    if (drag.ghost === null) {
      const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
      if (distance < DRAG_THRESHOLD_PX) {
        return;
      }
      if (drag.timer !== null) {
        end();
        return;
      }
      lift(event.clientX, event.clientY);
    }
    follow(event.clientX, event.clientY);
  };

  const up = (event: PointerEvent): void => {
    if (drag === null || event.pointerId !== drag.pointerId) {
      return;
    }
    const from = drag.source.dataset.place;
    const to = drag.target?.dataset.place;
    end();
    if (from !== undefined && to !== undefined) {
      onMove(parsePlace(from), parsePlace(to));
    }
  };

  const cancel = (event: PointerEvent): void => {
    if (event.pointerId === drag?.pointerId) {
      end();
    }
  };

  /** Pokémon saisi : ni défilement ni menu du navigateur sous le doigt. */
  const hold = (event: Event): void => {
    if (drag !== null && drag.ghost !== null) {
      event.preventDefault();
    }
  };

  host.addEventListener("pointerdown", down);
  host.addEventListener("touchmove", hold, { passive: false });
  host.addEventListener("contextmenu", hold);
}

function parsePlace(text: string): PokemonPlace {
  const [list, index] = text.split(":");
  return { list: list === "box" ? "box" : "team", index: Number(index) };
}
