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
}

/** Ce que les commandes de la carte font selon ce qui est ouvert par-dessus. */
export function createWorldMapCommands(options: WorldMapCommandsOptions) {
  return {
    cycleTarget: (delta: 1 | -1): boolean => delta === 1 && options.openPlaceActions(),
    openCombatMenu: (): boolean => {
      if (options.busy() || options.menu.isOpen || options.panels.isOpen) {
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
