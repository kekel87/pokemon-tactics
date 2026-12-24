import {
  type AdventureSave,
  exportAdventureSave,
  exportUnreadableSave,
  importAdventureSave,
  newAdventureSave,
  unreadableSaves,
} from "../../../adventure/campaign/adventure-save";
import { currentAdventure, startAdventure } from "../../../adventure/campaign/adventure-store";
import { buildTestSave, isTestSaveName } from "../../../adventure/campaign/test-saves";
import { story } from "../../../adventure/story/story-text";
import { STARTERS } from "../../../adventure/story/storyline";
import { takeTestSaveRequest } from "../../../app/adventure-unlock";
import type { Navigate, Screen } from "../../../app/screen-manager";
import { t } from "../../../i18n";
import { bindScreenInput, el, menuButton } from "./elements";

/**
 * L'entrée du mode Aventure (plan 251), atteinte seulement derrière le verrou (`adventure-unlock.ts`).
 * Continuer reprend la sauvegarde ; Nouvelle partie l'écrase (le bouton le dit) ; la sauvegarde
 * s'exporte et s'importe en fichier JSON (plan 255). Une partie que le jeu n'a pas pu ouvrir est dite,
 * et sa copie s'exporte.
 */
export function createAdventureScreen(navigate: Navigate): Screen<"adventure"> {
  let root: HTMLElement | null = null;
  let unbindScreenInput: (() => void) | null = null;

  const goBack = (): void => navigate("main-menu", undefined);
  const openWorldMap = (): void => navigate("world-map", undefined);
  const newGame = (): void => {
    startAdventure(newAdventureSave("Red"));
    openWorldMap();
  };
  let status: HTMLElement | null = null;
  const openImported = (save: AdventureSave): void => {
    startAdventure(save);
    openWorldMap();
  };
  /** Remplace la partie en cours par le fichier lu ; « Importer » reste là pour en choisir un autre. */
  let replaceButton: HTMLButtonElement | null = null;
  const importGame = async (button: HTMLButtonElement): Promise<void> => {
    try {
      const save = await importAdventureSave();
      if (save === null) {
        return;
      }
      if (currentAdventure() === null) {
        openImported(save);
        return;
      }
      replaceButton?.remove();
      replaceButton = menuButton(story("adventure.importSure"), () => openImported(save));
      button.after(replaceButton);
      if (status !== null) {
        status.textContent = "";
      }
    } catch {
      replaceButton?.remove();
      if (status !== null) {
        status.textContent = story("adventure.importError");
      }
    }
  };

  return {
    mount(host) {
      if (openTestSave()) {
        openWorldMap();
        return;
      }
      root = el("div", "mn-screen");

      const title = el("h1", "mn-title");
      title.textContent = t("adventure.title");

      const buttons = el("nav", "mn-buttons");
      const save = currentAdventure();
      if (save !== null) {
        const resume = menuButton(story("adventure.continue"), openWorldMap);
        resume.title = story("adventure.saveSummary", {
          name: save.playerName,
          badges: save.badges.length,
          team: save.team.length,
        });
        buttons.append(resume);
      }
      const importButton = menuButton(
        story("adventure.import"),
        () => void importGame(importButton),
      );
      buttons.append(
        save === null ? menuButton(t("adventure.new"), newGame) : confirmedButton(newGame),
        importButton,
      );
      if (save !== null) {
        buttons.append(menuButton(story("adventure.export"), () => exportAdventureSave(save)));
      }
      // Après `currentAdventure`, qui met de côté une partie illisible.
      const unreadable = unreadableSaves();
      unreadable.forEach((text, index) => {
        const label =
          unreadable.length === 1
            ? story("adventure.exportUnreadable")
            : story("adventure.exportUnreadableNumbered", { number: index + 1 });
        buttons.append(menuButton(label, () => exportUnreadableSave(text, index)));
      });
      buttons.append(menuButton(t("battleMode.back"), goBack));

      status = el("p", "mn-status", "adventure-status");
      root.append(title);
      if (unreadable.length > 0) {
        const notice = el("p", "mn-error", "adventure-unreadable");
        notice.textContent =
          unreadable.length === 1
            ? story("adventure.unreadable")
            : story("adventure.unreadableSeveral", { count: unreadable.length });
        root.append(notice);
      }
      root.append(buttons, status);
      host.append(root);
      unbindScreenInput = bindScreenInput(goBack);
    },
    dispose() {
      unbindScreenInput?.();
      unbindScreenInput = null;
      root?.remove();
      root = null;
    },
  };
}

/** « Nouvelle partie » sur une sauvegarde existante : un premier appui demande confirmation. */
function confirmedButton(run: () => void): HTMLButtonElement {
  let armed = false;
  const button = menuButton(story("adventure.newConfirm"), () => {
    if (armed) {
      run();
      return;
    }
    armed = true;
    button.textContent = story("adventure.newSure");
  });
  return button;
}

/** Remplace la partie par la sauvegarde de test demandée dans l'adresse ; `false` sans demande valide. */
function openTestSave(): boolean {
  const request = takeTestSaveRequest();
  if (request === null || !isTestSaveName(request.name)) {
    return false;
  }
  const starter = STARTERS.find((entry) => entry === request.starter);
  startAdventure(buildTestSave(request.name, starter));
  return true;
}
