import { MAX_KNOWN_MOVES } from "@pokemon-tactic/core";
import { getTypeName } from "@pokemon-tactic/data";
import { createTypeChip } from "@pokemon-tactic/ui-dom";
import { getLanguage } from "../../i18n";
import { getCategoryIconUrl } from "../../team/asset-paths";
import { getMoveInfo } from "../../team/team-builder-data";
import { el } from "../../ui/dom/screens/elements";
import type { AdventureSave, OwnedPokemon } from "../campaign/adventure-save";
import { isOpen } from "../campaign/finished-regions";
import {
  levelMovesOf,
  machineMovesOf,
  specialMovesOf,
  type TeachableMove,
} from "../campaign/team-moves";
import { SETTING_PRICES } from "../campaign/team-settings";
import { pokemonHead } from "./pokemon-head";
import { lockNote } from "./settings-panel";
import { story } from "./story-text";

type MovesTab = "level" | "machine" | "special";

/** Ce que le joueur a choisi dans l'écran des attaques d'un Pokémon : il survit au re-rendu. */
export interface MovesView {
  tab: MovesTab;
  /** La place, parmi quatre, que prendra la prochaine attaque choisie. */
  slot: number;
}

interface MovesPanel {
  readonly save: AdventureSave;
  readonly pokemon: OwnedPokemon;
  readonly view: MovesView;
  readonly button: (label: string, run: () => void, testid: string) => HTMLButtonElement;
  readonly changeView: (change: Partial<MovesView>) => void;
  readonly teach: (moveId: string) => void;
  /** Une attaque de maître des capacités, payante. */
  readonly buy: (moveId: string) => void;
  readonly back: () => void;
}

/** L'écran des attaques d'un Pokémon : ses quatre places, puis ce qu'il peut y mettre, par origine. */
export function movesPanel(panel: MovesPanel): HTMLElement[] {
  const { save, pokemon, view, button, changeView } = panel;
  const head = pokemonHead(pokemon, button(story("panel.back"), panel.back, "adv-moves-back"));

  const help = el("small");
  help.textContent = story("moves.movesHelp");

  const slots = el("div", "adv-move-slots");
  for (let slot = 0; slot < MAX_KNOWN_MOVES; slot++) {
    const moveId = pokemon.moveIds[slot];
    const place = button("", () => changeView({ slot }), "adv-move-slot");
    place.ariaPressed = String(view.slot === slot);
    if (moveId === undefined) {
      place.textContent = story("moves.freeSlot");
    } else {
      place.append(...moveSummary(pokemon, { moveId }));
    }
    // Les places se remplissent dans l'ordre : seule la première libre se choisit.
    place.disabled = slot > pokemon.moveIds.length;
    slots.append(place);
  }

  const tabs = el("div", "adv-move-tabs");
  for (const [tab, label] of [
    ["level", story("moves.byLevel")],
    ["machine", story("moves.byMachine")],
    ["special", story("moves.special")],
  ] as const) {
    const choice = button(label, () => changeView({ tab }), `adv-moves-tab-${tab}`);
    choice.ariaPressed = String(view.tab === tab);
    tabs.append(choice);
  }

  const list = el("div", "adv-move-list");
  const isSpecial = view.tab === "special";
  const moves = {
    level: () => levelMovesOf(pokemon),
    machine: () => machineMovesOf(save, pokemon),
    special: () => specialMovesOf(save, pokemon),
  }[view.tab]();
  const isBuyable =
    !isSpecial || (isOpen(save, "specialMoves") && SETTING_PRICES.specialMove <= save.money);
  if (moves.length === 0) {
    const none = el("small");
    none.textContent = story(isSpecial ? "moves.noSpecial" : "moves.noMachine");
    list.append(none);
  }
  for (const move of moves) {
    const isKnown = pokemon.moveIds.includes(move.moveId);
    const choice = button(
      "",
      () => (isSpecial ? panel.buy : panel.teach)(move.moveId),
      "adv-move-choice",
    );
    choice.dataset.move = move.moveId;
    // Pas `disabled` : l'attaque tout juste apprise garde le focus, à la manette comme au clavier.
    choice.ariaDisabled = String(isKnown || !isBuyable);
    choice.append(...moveSummary(pokemon, move));
    if (isKnown) {
      const known = el("small");
      known.textContent = story("moves.known");
      choice.append(known);
    } else if (isSpecial) {
      const price = el("small");
      price.textContent = story("settings.price", { price: SETTING_PRICES.specialMove });
      choice.append(price);
    }
    list.append(choice);
  }
  if (!isSpecial) {
    return [head, help, slots, tabs, list];
  }
  // Sur la même ligne que l'aide : un petit téléphone n'a pas la place d'une de plus.
  help.textContent += ` ${story("panel.money", { amount: save.money })}`;
  return [head, help, slots, tabs, ...lockNote(save, "specialMoves"), list];
}

/** Niveau, nom, type, catégorie et puissance d'une attaque, sur une ligne. */
export function moveSummary(
  { species }: Pick<OwnedPokemon, "species">,
  { moveId, level }: TeachableMove,
): HTMLElement[] {
  const info = getMoveInfo(moveId, species);
  const name = el("span", "adv-move-name");
  name.textContent = info?.name ?? moveId;
  const summary: HTMLElement[] = [];
  if (level !== undefined) {
    const learnedAt = el("small", "adv-move-level");
    learnedAt.textContent = level === 0 ? "" : story("panel.level", { level });
    summary.push(learnedAt);
  }
  summary.push(name);
  if (info !== null) {
    const category = document.createElement("img");
    category.src = getCategoryIconUrl(info.category);
    category.alt = "";
    const power = el("small", "adv-move-power");
    power.textContent =
      info.power === null || info.power === 0 ? "" : story("moves.power", { power: info.power });
    summary.push(createTypeChip(info.type, getTypeName(info.type, getLanguage())), category, power);
  }
  return summary;
}
