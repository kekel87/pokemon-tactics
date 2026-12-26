import { focusInDirection } from "../../input/focus-navigation";
import type { ScreenDirection } from "../../input/input-router";

interface FocusScope {
  readonly isOpen: boolean;
  focusMove(direction: ScreenDirection): void;
}

export interface WorldMapCommandsOptions {
  readonly menu: FocusScope;
  readonly panels: FocusScope;
  /** Un combat se charge ou une scène joue. */
  busy(): boolean;
  openMainMenu(): void;
  openPlaceActions(): boolean;
  /** Monte à vélo ou en descend ; faux sans vélo. */
  toggleRide(): boolean;
}

/** Ce que les commandes de la carte font selon ce qui est ouvert par-dessus. */
export function createWorldMapCommands(options: WorldMapCommandsOptions) {
  const covered = (): boolean => options.busy() || options.menu.isOpen || options.panels.isOpen;
  return {
    cycleTarget: (delta: 1 | -1): boolean =>
      delta === 1 ? options.openPlaceActions() : !covered() && options.toggleRide(),
    openCombatMenu: (): boolean => {
      if (covered()) {
        return false;
      }
      options.openMainMenu();
      return true;
    },
    focusMove: (direction: ScreenDirection): void => {
      if (options.menu.isOpen) {
        options.menu.focusMove(direction);
      } else if (options.panels.isOpen) {
        options.panels.focusMove(direction);
      } else {
        focusInDirection(direction);
      }
    },
  };
}
