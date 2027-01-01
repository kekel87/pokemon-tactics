import type { PlayerId } from "@pokemon-tactic/core";
import { getPokemonName } from "@pokemon-tactic/data";
import { teamColorToHex } from "@pokemon-tactic/render-ports";
import type { UiDomConfig } from "./config.js";

export interface PlacementRosterEntry {
  pokemonId: string;
  definitionId: string;
  placed: boolean;
}

export interface PlacementRosterCallbacks {
  onSelect: (pokemonId: string) => void;
  onFinish?: () => void;
  /** Propose « Auto » (Aventure, plan 308) ; absent, le bouton n'est pas dans la barre. */
  onAuto?: () => void;
}

export interface PlacementRosterState {
  playerId: PlayerId;
  teamIndex: number;
  roster: PlacementRosterEntry[];
  selectedPokemonId: string | null;
  maxPokemon: number;
  /** Remplace « Joueur n — Placez un Pokemon » quand il n'y a qu'un joueur. */
  instruction?: string;
}

/**
 * DOM placement roster panel (plan 120 step 6): top bar listing
 * the current player's Pokemon (click to pick the next one to place), a
 * placed/remaining counter, and the "Done" button. Minimal chrome — restyled 4b.
 */
export class PlacementRoster {
  /** Boutons proposés, de gauche à droite, pour que le clavier puisse les atteindre (plan 184). */
  private actions: HTMLButtonElement[] = [];

  readonly element: HTMLElement;
  private callbacks: PlacementRosterCallbacks | null = null;
  private readonly config: UiDomConfig;

  /** What the panel hides at the bottom of the board, in pixels. */
  get coveredHeight(): number {
    return this.element.offsetHeight;
  }

  constructor(config: UiDomConfig) {
    this.config = config;
    this.element = document.createElement("div");
    this.element.className = "pl-roster";
    this.element.hidden = true;
  }

  show(state: PlacementRosterState, callbacks: PlacementRosterCallbacks): void {
    this.callbacks = callbacks;
    this.element.hidden = false;
    // Team colour is runtime data (per active player) — exposed as a CSS custom property.
    this.element.style.setProperty("--pl-team-color", teamColorToHex(state.teamIndex));

    const header = document.createElement("div");
    header.className = "pl-roster-header";
    const playerNumber = state.playerId.match(/player-(\d+)/)?.[1] ?? "1";
    const instruction = document.createElement("h2");
    instruction.className = "pl-roster-instruction";
    instruction.textContent =
      state.instruction ??
      this.config.translate("placement.instruction", {
        player: playerNumber,
      });
    const placedCount = state.roster.filter((entry) => entry.placed).length;
    const counter = document.createElement("span");
    counter.className = "pl-roster-counter";
    counter.textContent = this.config.translate("placement.counter", {
      placed: placedCount,
      max: Math.min(state.roster.length, state.maxPokemon),
    });
    header.append(instruction, counter);

    const list = document.createElement("ul");
    list.className = "pl-roster-list";
    for (const entry of state.roster) {
      list.appendChild(this.buildEntry(entry, entry.pokemonId === state.selectedPokemonId));
    }

    const finish = document.createElement("button");
    finish.type = "button";
    finish.className = "tb-btn pl-roster-finish";
    finish.dataset.testid = "placement-finish";
    finish.dataset.variant = "primary";
    finish.textContent = this.config.translate("placement.done");
    finish.hidden = callbacks.onFinish === undefined;
    finish.addEventListener("click", () => this.callbacks?.onFinish?.());

    const auto = callbacks.onAuto === undefined ? null : this.buildAutoButton();
    this.actions = [
      ...(auto === null ? [] : [auto]),
      ...(callbacks.onFinish === undefined ? [] : [finish]),
    ];

    this.element.replaceChildren(header, list, ...(auto === null ? [] : [auto]), finish);
  }

  private buildAutoButton(): HTMLButtonElement {
    const auto = document.createElement("button");
    auto.type = "button";
    auto.className = "tb-btn pl-roster-auto";
    auto.dataset.testid = "placement-auto";
    auto.textContent = this.config.translate("placement.auto");
    auto.addEventListener("click", () => this.callbacks?.onAuto?.());
    return auto;
  }

  /**
   * Donne le focus à « Terminer » s'il est proposé, sinon à « Auto » (plan 184). Le placement se
   * pilote au plateau, donc les flèches n'y déplacent aucun focus DOM : sans ce point d'entrée, ces
   * boutons étaient inatteignables au clavier et une équipe incomplète ne pouvait pas être validée.
   */
  focusFirstAction(): void {
    this.actions.at(-1)?.focus();
  }

  /** Rend le focus au bouton qui porte ce `data-testid`, s'il est proposé. */
  focusAction(testId: string): void {
    this.actions.find((action) => action.dataset.testid === testId)?.focus();
  }

  /** Un bouton du roster détient-il le focus ? (le navigateur l'activera lui-même à l'Espace) */
  isActionFocused(): boolean {
    return this.focusedActionIndex() >= 0;
  }

  /**
   * Passe d'un bouton à l'autre, et reste au bord s'il n'y en a pas d'autre. Faux si aucun n'a le
   * focus, ou sans « Auto » (mode Combat) : la flèche parcourt alors les Pokémon.
   */
  moveActionFocus(direction: "left" | "right"): boolean {
    const index = this.focusedActionIndex();
    if (index < 0 || this.callbacks?.onAuto === undefined) {
      return false;
    }
    this.actions[index + (direction === "left" ? -1 : 1)]?.focus();
    return true;
  }

  /** Clique le bouton focalisé (manette : aucune activation native ne suit un appui de pad). */
  activateFocusedAction(): void {
    this.actions[this.focusedActionIndex()]?.click();
  }

  /** Rend le focus au plateau : plus aucun contrôle du roster ne le détient. */
  blurAction(): void {
    this.actions[this.focusedActionIndex()]?.blur();
  }

  private focusedActionIndex(): number {
    const focused = document.activeElement;
    return focused instanceof HTMLButtonElement ? this.actions.indexOf(focused) : -1;
  }

  hide(): void {
    this.element.hidden = true;
    this.element.replaceChildren();
    this.callbacks = null;
    this.actions = [];
  }

  destroy(): void {
    this.element.remove();
  }

  private buildEntry(entry: PlacementRosterEntry, selected: boolean): HTMLLIElement {
    const item = document.createElement("li");
    item.className = "pl-roster-item";

    const button = document.createElement("button");
    button.type = "button";
    button.className = "pl-roster-portrait";
    button.dataset.placed = String(entry.placed);
    button.dataset.selected = String(selected);
    button.disabled = entry.placed;
    button.addEventListener("click", () => this.callbacks?.onSelect(entry.pokemonId));

    const image = document.createElement("img");
    image.className = "pl-roster-portrait-image";
    image.src = this.config.getPortraitUrl(entry.definitionId);
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    button.appendChild(image);

    if (entry.placed) {
      const check = document.createElement("span");
      check.className = "pl-roster-check";
      check.textContent = "✓";
      button.appendChild(check);
    }

    const name = document.createElement("span");
    name.className = "pl-roster-name";
    name.textContent = getPokemonName(entry.definitionId, this.config.getLanguage());

    item.append(button, name);
    return item;
  }
}
