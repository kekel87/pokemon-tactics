import {
  experienceForLevel,
  type HeldItemId,
  MAX_LEVEL,
  PokemonGender,
} from "@pokemon-tactic/core";
import {
  adventureSpecies,
  getMoveName,
  getPokemonName,
  getTypeName,
  loadData,
  type ObedienceStep,
} from "@pokemon-tactic/data";
import { createTypeChip, GENDER_SYMBOL } from "@pokemon-tactic/ui-dom";
import { getLanguage } from "../../i18n";
import { getTypeIconUrl } from "../../team/asset-paths";
import { getItemIconUrl } from "../../team/item-icon-sheet";
import { getPortraitUrl } from "../../team/portrait-sheet";
import { el } from "../../ui/dom/screens/elements";
import { maxHpOf, type OwnedPokemon } from "../campaign/adventure-save";
import { requireAdventure } from "../campaign/adventure-store";
import { missingObedience } from "../campaign/obedience";
import { experienceProgress } from "../campaign/outcome-rewards";
import { regionalStory } from "./regional-text";
import { badgeName, itemName, story } from "./story-text";

/** Un bouton d'un panneau ; `testid` : sa famille, par laquelle le focus survit au re-rendu. */
export type PanelButton = (label: string, run: () => void, testid: string) => HTMLButtonElement;

export function pokemonName({ species }: Pick<OwnedPokemon, "species">): string {
  return getPokemonName(species, getLanguage());
}

export function typeChips(species: string): HTMLElement {
  const types = el("span", "adv-types");
  for (const type of loadData().pokemon.find((entry) => entry.id === species)?.types ?? []) {
    types.append(
      createTypeChip(type, getTypeName(type, getLanguage()), { iconUrl: getTypeIconUrl(type) }),
    );
  }
  return types;
}

export function levelText({ level }: Pick<OwnedPokemon, "level">): HTMLElement {
  const text = el("span");
  text.textContent = story("panel.level", { level });
  return text;
}

/** ♂ ou ♀ ; rien pour un Pokémon asexué. */
export function genderMark({ gender }: Pick<OwnedPokemon, "gender">): HTMLElement[] {
  if (gender === PokemonGender.Genderless) {
    return [];
  }
  const mark = el("span", "adv-gender", "adv-gender");
  mark.dataset.gender = gender;
  mark.textContent = GENDER_SYMBOL[gender];
  return [mark];
}

/** La jauge de PV, seule. */
export function hpGauge(pokemon: OwnedPokemon): HTMLElement {
  const ratio = pokemon.currentHp / Math.max(1, maxHpOf(pokemon));
  const bar = gauge("adv-hp", ratio);
  bar.dataset.level = ratio > 0.5 ? "high" : ratio > 0.2 ? "mid" : "low";
  return bar;
}

/** La jauge de PV et ses chiffres. */
export function hpMeter(pokemon: OwnedPokemon): HTMLElement {
  const meter = el("div", "adv-meter");
  const text = el("small");
  text.textContent =
    pokemon.currentHp <= 0 ? story("panel.fainted") : `${pokemon.currentHp}/${maxHpOf(pokemon)}`;
  meter.append(hpGauge(pokemon), text);
  return meter;
}

/** Ce qui reste à gagner avant le niveau suivant ; `null` au dernier. */
export function experienceToNext({ species, level, experience }: OwnedPokemon): string | null {
  if (level >= MAX_LEVEL) {
    return null;
  }
  const next = experienceForLevel(adventureSpecies(species).growthRate, level + 1);
  return story("panel.toNext", { amount: Math.max(0, next - experience) });
}

export function experienceGauge(pokemon: OwnedPokemon): HTMLElement {
  return gauge("adv-xp", experienceProgress(pokemon.species, pokemon.level, pokemon.experience));
}

/** Le Pokémon n'obéit pas toujours : ce qu'il manque ; rien s'il obéit. */
export function disobedienceNote(pokemon: OwnedPokemon): HTMLElement[] {
  const missing = missingObedience(requireAdventure(), pokemon);
  if (missing === null) {
    return [];
  }
  const warning = el("small", "adv-warning", "adv-disobeys");
  warning.textContent = disobedienceWarning(missing);
  return [warning];
}

/** La Méga-Gemme portée, et de quoi en changer. */
export function stoneRow(stone: HeldItemId, swaps: readonly HTMLButtonElement[]): HTMLElement {
  const row = el("small", "adv-mega-stone", "adv-mega-stone");
  const icon = el("img");
  icon.src = getItemIconUrl(stone);
  icon.alt = "";
  const name = el("span");
  name.textContent = itemName(stone);
  row.append(icon, name, ...swaps);
  return row;
}

/** Une ligne d'équipe avec ses boutons : le choix de qui reçoit un objet. */
export function pokemonCard(
  pokemon: OwnedPokemon,
  actions: readonly HTMLButtonElement[],
): HTMLElement {
  const card = el("div", "adv-card");
  card.dataset.fainted = String(pokemon.currentHp <= 0);
  const portrait = document.createElement("img");
  portrait.src = getPortraitUrl(pokemon.species);
  portrait.alt = "";
  const head = el("div", "adv-card-head");
  const name = el("strong");
  name.textContent = pokemonName(pokemon);
  head.append(name, ...genderMark(pokemon), levelText(pokemon), typeChips(pokemon.species));

  const moves = el("div", "adv-moves");
  for (const moveId of pokemon.moveIds) {
    const type = loadData().moves.find((move) => move.id === moveId)?.type;
    const label = getMoveName(moveId, getLanguage());
    moves.append(type === undefined ? textChip(label) : createTypeChip(type, label));
  }

  const body = el("div", "adv-grow");
  body.append(head, hpMeter(pokemon), experienceGauge(pokemon), moves);
  const side = el("div", "adv-card-actions");
  side.append(...actions);
  card.append(portrait, body, side);
  stopWithoutAction(card, actions);
  return card;
}

/**
 * Sans bouton actif, la ligne elle-même devient un arrêt du focus : sinon les flèches et la manette ne
 * feraient jamais défiler une liste plus haute que l'écran.
 */
export function stopWithoutAction(row: HTMLElement, actions: readonly HTMLButtonElement[]): void {
  if (actions.every((action) => action.disabled)) {
    row.tabIndex = 0;
  }
}

/** Une jauge de 0 à 1 ; la largeur se calcule à l'exécution, impossible à poser en CSS. */
export function gauge(className: string, fraction: number, fillClass = ""): HTMLElement {
  const bar = el("div", className);
  const fill = el("span", fillClass);
  fill.style.width = `${Math.round(100 * Math.min(1, Math.max(0, fraction)))}%`;
  bar.append(fill);
  return bar;
}

function textChip(label: string): HTMLElement {
  const chip = el("span", "type-chip");
  chip.textContent = label;
  return chip;
}

/** Ce qui manque pour que ce Pokémon obéisse. */
function disobedienceWarning(missing: ObedienceStep): string {
  if ("badgeCount" in missing) {
    return story("panel.disobeysBadges", { count: String(missing.badgeCount) });
  }
  return "badge" in missing
    ? regionalStory(requireAdventure(), "panel.disobeys", { badge: badgeName(missing.badge) })
    : story("panel.disobeysLeague");
}
