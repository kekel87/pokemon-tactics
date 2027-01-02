import type { AdventureRegionId } from "@pokemon-tactic/data";
import { CHOICE_ARMING_DELAY_MS, guardPress } from "@pokemon-tactic/ui-dom";
import {
  type AdventureSave,
  exportAdventureSave,
  importAdventureSave,
  newAdventureSave,
  unreadableSaves,
} from "../../../adventure/campaign/adventure-save";
import { currentAdventure, startAdventure } from "../../../adventure/campaign/adventure-store";
import { buildTestSave, isTestSaveName } from "../../../adventure/campaign/test-saves";
import { regionalStory } from "../../../adventure/story/regional-text";
import { story } from "../../../adventure/story/story-text";
import { planisphere, regionName } from "../../../adventure/story/world-screen";
import { takeTestSaveRequest } from "../../../app/adventure-unlock";
import type { Navigate, Screen } from "../../../app/screen-manager";
import { exportUnreadableCopy } from "../../../app/unreadable-copies";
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
  const newGame = (region: AdventureRegionId): void => {
    startAdventure(newAdventureSave("Red", region));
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

  const clear = (): void => {
    unbindScreenInput?.();
    unbindScreenInput = null;
    root?.remove();
    root = null;
  };
  /** Remplace le contenu de l'écran ; Échap ou B suit `back`. */
  const show = (host: HTMLElement, back: () => void, ...content: HTMLElement[]): void => {
    clear();
    root = el("div", "mn-screen");
    const title = el("h1", "mn-title");
    title.textContent = t("adventure.title");
    root.append(title, ...content);
    host.append(root);
    unbindScreenInput = bindScreenInput(back);
  };

  /** Où commence la nouvelle partie ; rien n'est écrasé avant ce choix. */
  const showRegions = (host: HTMLElement): void => {
    const back = (): void => showMenu(host);
    // Une région choisie efface la partie en cours ; sans partie, rien à perdre, rien à attendre.
    const armingDelay = currentAdventure() === null ? 0 : CHOICE_ARMING_DELAY_MS;
    const world = planisphere((region) => {
      const button = el("button");
      button.type = "button";
      button.append(regionName(region));
      const pressIsAccepted = guardPress(button, armingDelay);
      button.addEventListener("click", () => {
        if (pressIsAccepted()) {
          newGame(region.id);
        }
      });
      return button;
    });
    const map = el("nav", "adv-start-map");
    map.append(world);
    clear();
    root = el("div", "adv-start");
    const question = el("h1");
    question.textContent = story("region.choose");
    const bar = el("header", "adv-start-bar");
    bar.append(question, menuButton(t("battleMode.back"), back));
    root.append(map, bar);
    host.append(root);
    unbindScreenInput = bindScreenInput(back);
  };

  const showMenu = (host: HTMLElement): void => {
    const chooseRegion = (): void => showRegions(host);
    const buttons = el("nav", "mn-buttons");
    const save = currentAdventure();
    if (save !== null) {
      const resume = menuButton(story("adventure.continue"), openWorldMap);
      resume.title = regionalStory(save, "adventure.saveSummary", {
        name: save.playerName,
        badges: save.badges.length,
        team: save.team.length,
      });
      buttons.append(resume);
    }
    const importButton = menuButton(story("adventure.import"), () => void importGame(importButton));
    buttons.append(
      save === null ? menuButton(t("adventure.new"), chooseRegion) : confirmedButton(chooseRegion),
      importButton,
    );
    if (save !== null) {
      buttons.append(menuButton(story("adventure.export"), () => exportAdventureSave(save)));
    }
    // Après `currentAdventure`, qui met de côté une partie illisible.
    const unreadable = unreadableSaves.list();
    unreadable.forEach((text, index) => {
      const label =
        unreadable.length === 1
          ? story("adventure.exportUnreadable")
          : story("adventure.exportUnreadableNumbered", { number: index + 1 });
      buttons.append(menuButton(label, () => exportUnreadableCopy("aventure", text, index)));
    });
    buttons.append(menuButton(t("battleMode.back"), goBack));

    status = el("p", "mn-status", "adventure-status");
    const notices: HTMLElement[] = [];
    if (unreadable.length > 0) {
      const notice = el("p", "mn-error", "adventure-unreadable");
      notice.textContent =
        unreadable.length === 1
          ? story("adventure.unreadable")
          : story("adventure.unreadableSeveral", { count: unreadable.length });
      notices.push(notice);
    }
    show(host, goBack, ...notices, buttons, status);
  };

  return {
    mount(host) {
      if (openTestSave()) {
        openWorldMap();
        return;
      }
      showMenu(host);
    },
    dispose: clear,
  };
}

/**
 * « Nouvelle partie » sur une sauvegarde existante : un premier appui demande confirmation, que le reste
 * d'un double clic ou une Entrée maintenue ne donne pas.
 */
function confirmedButton(run: () => void): HTMLButtonElement {
  let pressIsAccepted: (() => boolean) | null = null;
  const button = menuButton(story("adventure.newConfirm"), () => {
    if (pressIsAccepted !== null) {
      if (pressIsAccepted()) {
        run();
      }
      return;
    }
    pressIsAccepted = guardPress(button, CHOICE_ARMING_DELAY_MS);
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
  startAdventure(buildTestSave(request.name, request.starter));
  return true;
}
