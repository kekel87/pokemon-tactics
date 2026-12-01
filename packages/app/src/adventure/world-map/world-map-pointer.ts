import {
  PICK_DRAG_THRESHOLD_PX,
  PICK_DRAG_THRESHOLD_TOUCH_PX,
  PINCH_ZOOM_STEP_RATIO,
} from "@pokemon-tactic/view-core";
import { WORLD_MAP_LONG_PRESS_MS } from "./constants";

/** Ce que la souris et le doigt demandent à la carte, en pixels CSS relatifs au canvas. */
interface WorldMapPointerHandlers {
  /**
   * Un appui commence : le menu d'actions ouvert se referme. Rend vrai s'il l'a refermé : l'appui est alors
   * consommé, son relâcher ne vaut pas un clic.
   */
  press(): boolean;
  hover(x: number, y: number): void;
  leave(): void;
  /** Clic gauche ou toucher sans glisser. */
  tap(x: number, y: number): void;
  /** Clic droit ou appui long. */
  openActions(x: number, y: number): void;
  /** Glissé de la carte. */
  pan(dx: number, dy: number): void;
  /** Un cran de zoom autour d'un point (molette, pincement). */
  zoom(step: 1 | -1, x: number, y: number): void;
}

interface Press {
  x: number;
  y: number;
  readonly startX: number;
  readonly startY: number;
  /** Distance au-delà de laquelle l'appui devient un glissé : plus large au doigt qu'à la souris. */
  readonly dragThreshold: number;
  dragging: boolean;
  /** Déjà servi (appui long, pincement, menu refermé) : le relâcher ne vaut pas un clic. */
  consumed: boolean;
}

/**
 * Gestes de la carte du monde : clic, clic droit, molette et glissé à la souris ; toucher, appui long,
 * glissé et pincement au doigt. Rend la fonction qui retire les écouteurs.
 */
export function attachWorldMapPointer(
  canvas: HTMLCanvasElement,
  handlers: WorldMapPointerHandlers,
): () => void {
  const presses = new Map<number, Press>();
  let longPress: ReturnType<typeof setTimeout> | null = null;
  let pinchBase: number | null = null;

  const local = (event: { clientX: number; clientY: number }): [number, number] => {
    const box = canvas.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const cancelLongPress = (): void => {
    if (longPress !== null) {
      clearTimeout(longPress);
      longPress = null;
    }
  };
  const pinchSpan = (): { distance: number; x: number; y: number } | null => {
    const [first, second] = [...presses.values()];
    if (!first || !second) {
      return null;
    }
    return {
      distance: Math.hypot(first.x - second.x, first.y - second.y),
      x: (first.x + second.x) / 2,
      y: (first.y + second.y) / 2,
    };
  };

  const onPointerDown = (event: PointerEvent): void => {
    const closedMenu = handlers.press();
    if (event.button !== 0) {
      return;
    }
    const [x, y] = local(event);
    // Un événement synthétique (tests e2e) n'a pas de pointeur actif à capturer : le navigateur lèverait.
    if (event.isTrusted) {
      canvas.setPointerCapture(event.pointerId);
    }
    presses.set(event.pointerId, {
      x,
      y,
      startX: x,
      startY: y,
      dragThreshold:
        event.pointerType === "touch" ? PICK_DRAG_THRESHOLD_TOUCH_PX : PICK_DRAG_THRESHOLD_PX,
      dragging: false,
      consumed: closedMenu,
    });
    cancelLongPress();
    if (presses.size === 2) {
      pinchBase = pinchSpan()?.distance ?? null;
      for (const press of presses.values()) {
        press.consumed = true;
      }
      return;
    }
    if (event.pointerType === "touch") {
      const id = event.pointerId;
      longPress = setTimeout(() => {
        longPress = null;
        const press = presses.get(id);
        if (press && !press.dragging) {
          press.consumed = true;
          handlers.openActions(press.x, press.y);
        }
      }, WORLD_MAP_LONG_PRESS_MS);
    }
  };

  const onPointerMove = (event: PointerEvent): void => {
    const [x, y] = local(event);
    const press = presses.get(event.pointerId);
    if (!press) {
      if (event.pointerType === "mouse") {
        handlers.hover(x, y);
      }
      return;
    }
    const dx = x - press.x;
    const dy = y - press.y;
    press.x = x;
    press.y = y;
    if (presses.size >= 2) {
      const span = pinchSpan();
      if (span && pinchBase !== null && pinchBase > 0) {
        const ratio = span.distance / pinchBase;
        if (ratio >= PINCH_ZOOM_STEP_RATIO || ratio <= 1 / PINCH_ZOOM_STEP_RATIO) {
          handlers.zoom(ratio > 1 ? 1 : -1, span.x, span.y);
          pinchBase = span.distance;
        }
      }
      return;
    }
    if (!press.dragging && Math.hypot(x - press.startX, y - press.startY) > press.dragThreshold) {
      press.dragging = true;
      cancelLongPress();
      canvas.dataset.state = "dragging";
      handlers.pan(x - press.startX, y - press.startY);
      return;
    }
    if (press.dragging) {
      handlers.pan(dx, dy);
    }
  };

  const onPointerUp = (event: PointerEvent): void => {
    const press = presses.get(event.pointerId);
    presses.delete(event.pointerId);
    cancelLongPress();
    if (presses.size < 2) {
      pinchBase = null;
    }
    delete canvas.dataset.state;
    if (!press || press.dragging || press.consumed || event.type === "pointercancel") {
      // Le doigt qui reste après un pincement ne doit pas devenir un clic.
      for (const other of presses.values()) {
        other.consumed = true;
      }
      return;
    }
    handlers.tap(press.x, press.y);
  };

  const onContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
    // Un appui long au doigt déclenche aussi `contextmenu` sur Android : le minuteur l'a déjà servi.
    if (presses.size > 0) {
      return;
    }
    const [x, y] = local(event);
    handlers.openActions(x, y);
  };

  const onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    if (event.deltaY === 0) {
      return;
    }
    const [x, y] = local(event);
    handlers.zoom(event.deltaY < 0 ? 1 : -1, x, y);
  };

  const onLeave = (): void => handlers.leave();

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("contextmenu", onContextMenu);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  return () => {
    cancelLongPress();
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerUp);
    canvas.removeEventListener("pointerleave", onLeave);
    canvas.removeEventListener("contextmenu", onContextMenu);
    canvas.removeEventListener("wheel", onWheel);
  };
}
