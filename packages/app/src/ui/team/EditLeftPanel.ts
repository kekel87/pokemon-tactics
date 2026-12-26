import {
  DEFAULT_BATTLE_LEVEL,
  type HeldItemId,
  Nature,
  PokemonGender,
  type TeamSlot,
} from "@pokemon-tactic/core";
import {
  getBattleAbility,
  getPokemonAbilities,
  getTypeName,
  OpSetRole,
  resolveHeldItemForm,
} from "@pokemon-tactic/data";
import { createTypeChip } from "@pokemon-tactic/ui-dom";
import type { TranslationKey } from "../../i18n";
import { getLanguage, t } from "../../i18n";
import { getTypeIconUrl } from "../../team/asset-paths";
import { toggleGender } from "../../team/gender-helpers";
import {
  getAbilityInfo,
  getItemIconUrl,
  getItemInfo,
  getOpSetsByPokemonId,
  getPlayablePokemonById,
  getPortraitUrl,
  type PlayablePokemon,
} from "../../team/team-builder-data";
import { createMovesList } from "../dom/MovesList";
import { focusFromScript } from "../dom/preserve-focus";
import { registerMenuInput } from "../dom/screens/elements";
import { openItemPickerModal } from "./ItemPickerModal";
import { appendNatureLabel, openNaturePickerModal } from "./NaturePickerModal";

const NATURE_ORDER: Nature[] = [
  Nature.Adamant,
  Nature.Jolly,
  Nature.Modest,
  Nature.Timid,
  Nature.Brave,
  Nature.Quiet,
  Nature.Bold,
  Nature.Impish,
  Nature.Calm,
  Nature.Careful,
  Nature.Relaxed,
  Nature.Sassy,
  Nature.Hasty,
  Nature.Naive,
  Nature.Serious,
  Nature.Hardy,
  Nature.Docile,
  Nature.Bashful,
  Nature.Quirky,
  Nature.Lonely,
  Nature.Mild,
  Nature.Rash,
  Nature.Gentle,
  Nature.Naughty,
  Nature.Lax,
];

const NATURE_I18N: Record<Nature, TranslationKey> = {
  [Nature.Adamant]: "teamBuilder.nature.adamant",
  [Nature.Jolly]: "teamBuilder.nature.jolly",
  [Nature.Modest]: "teamBuilder.nature.modest",
  [Nature.Timid]: "teamBuilder.nature.timid",
  [Nature.Brave]: "teamBuilder.nature.brave",
  [Nature.Quiet]: "teamBuilder.nature.quiet",
  [Nature.Bold]: "teamBuilder.nature.bold",
  [Nature.Impish]: "teamBuilder.nature.impish",
  [Nature.Calm]: "teamBuilder.nature.calm",
  [Nature.Careful]: "teamBuilder.nature.careful",
  [Nature.Relaxed]: "teamBuilder.nature.relaxed",
  [Nature.Sassy]: "teamBuilder.nature.sassy",
  [Nature.Hasty]: "teamBuilder.nature.hasty",
  [Nature.Naive]: "teamBuilder.nature.naive",
  [Nature.Serious]: "teamBuilder.nature.serious",
  [Nature.Hardy]: "teamBuilder.nature.hardy",
  [Nature.Docile]: "teamBuilder.nature.docile",
  [Nature.Bashful]: "teamBuilder.nature.bashful",
  [Nature.Quirky]: "teamBuilder.nature.quirky",
  [Nature.Lonely]: "teamBuilder.nature.lonely",
  [Nature.Mild]: "teamBuilder.nature.mild",
  [Nature.Rash]: "teamBuilder.nature.rash",
  [Nature.Gentle]: "teamBuilder.nature.gentle",
  [Nature.Naughty]: "teamBuilder.nature.naughty",
  [Nature.Lax]: "teamBuilder.nature.lax",
};

/** The two sweepers carry the names of the stat-point presets, shown on the same screen. */
const OP_SET_ROLE_I18N: Record<OpSetRole, TranslationKey> = {
  [OpSetRole.PhysicalSweeper]: "teamBuilder.preset.physSweeper",
  [OpSetRole.SpecialSweeper]: "teamBuilder.preset.specSweeper",
  [OpSetRole.SpecialAttacker]: "teamBuilder.role.specAttacker",
  [OpSetRole.Wallbreaker]: "teamBuilder.role.wallbreaker",
  [OpSetRole.Tank]: "teamBuilder.role.tank",
  [OpSetRole.Support]: "teamBuilder.role.support",
  [OpSetRole.Pivot]: "teamBuilder.role.pivot",
  [OpSetRole.Stallbreaker]: "teamBuilder.role.stallbreaker",
  [OpSetRole.Lead]: "teamBuilder.role.lead",
};

/**
 * What the chosen ability or item does, written under it (plan 225). Plain text rather than a
 * tooltip: it reads the same at the mouse, the keyboard, the gamepad and the finger — none of the
 * three latter can hover. A blank description adds nothing.
 */
function appendDescription(section: HTMLElement, text: string | undefined, testId: string): void {
  if (!text) {
    return;
  }
  const description = document.createElement("p");
  description.className = "tb-edit-description";
  description.dataset.testid = testId;
  description.textContent = text;
  section.appendChild(description);
}

export interface EditLeftPanelCallbacks {
  onAbilityChange: (abilityId: string) => void;
  onItemChange: (itemId: HeldItemId | null) => void;
  onNatureChange: (nature: Nature) => void;
  onMoveChange: (slotIndex: number, moveId: string) => void;
  onSetOpApply: (setId: string) => void;
  onGenderChange: (gender: PokemonGender) => void;
}

export class EditLeftPanel {
  readonly element: HTMLDivElement;
  private documentClickHandler: ((event: MouseEvent) => void) | null = null;
  private openDropdown: HTMLDivElement | null = null;
  private unregisterDropdownInput: (() => void) | null = null;

  constructor(private readonly callbacks: EditLeftPanelCallbacks) {
    this.element = document.createElement("div");
  }

  destroy(): void {
    if (this.documentClickHandler !== null) {
      document.removeEventListener("click", this.documentClickHandler);
      this.documentClickHandler = null;
    }
    this.closeDropdown();
  }

  /** The nth move row, for the editor to put the focus on. */
  moveRow(index: number): HTMLElement | null {
    return (
      this.element.querySelectorAll<HTMLElement>('[data-testid="pokemon-edit-move-row"]')[index] ??
      null
    );
  }

  private closeDropdown(): void {
    if (this.openDropdown !== null) {
      delete this.openDropdown.dataset.state;
      this.openDropdown = null;
    }
    this.unregisterDropdownInput?.();
    this.unregisterDropdownInput = null;
  }

  /** Empties the panel. An open menu closes first: it would keep the next cancel for itself. */
  clear(): void {
    this.closeDropdown();
    this.element.innerHTML = "";
  }

  render(slot: TeamSlot, lostMoves: ReadonlySet<string> | undefined): void {
    this.clear();
    const pokemon = getPlayablePokemonById(slot.pokemonId);
    if (pokemon === null) {
      return;
    }

    // Header
    const header = document.createElement("div");
    header.className = "tb-edit-pokemon-header";
    const portrait = document.createElement("div");
    portrait.className = "tb-edit-portrait";
    portrait.style.backgroundImage = `url(${getPortraitUrl(pokemon.id)})`;
    header.appendChild(portrait);
    const info = document.createElement("div");
    info.className = "tb-edit-info";
    const nameRow = document.createElement("div");
    nameRow.className = "tb-edit-name-row";
    const name = document.createElement("div");
    name.className = "tb-edit-name";
    name.dataset.testid = "pokemon-edit-name";
    name.textContent = pokemon.name;
    nameRow.appendChild(name);
    const genderToggle = this.renderGenderToggle(pokemon, slot);
    if (genderToggle !== null) {
      nameRow.appendChild(genderToggle);
    }
    info.appendChild(nameRow);
    const sub = document.createElement("div");
    sub.className = "tb-edit-sub";
    for (const type of pokemon.types) {
      // Même composant partagé que l'InfoPanel de combat (plan 178) — voir la note dans
      // `SlotCardsRow.ts`.
      sub.appendChild(
        createTypeChip(type, getTypeName(type, getLanguage()), { iconUrl: getTypeIconUrl(type) }),
      );
    }
    info.appendChild(sub);
    const lvl = document.createElement("div");
    lvl.className = "tb-edit-sub";
    lvl.textContent = t("infoPanel.level", { level: DEFAULT_BATTLE_LEVEL });
    info.appendChild(lvl);
    header.appendChild(info);

    // Set OP button (top-right)
    const setOpWrapper = document.createElement("div");
    setOpWrapper.style.marginLeft = "auto";
    setOpWrapper.appendChild(this.renderSetOpButton(slot.pokemonId));
    header.appendChild(setOpWrapper);
    this.element.appendChild(header);

    this.element.appendChild(this.renderAbilitySection(pokemon, slot));
    this.element.appendChild(this.renderItemSection(slot));
    this.element.appendChild(this.renderNatureSection(slot));
    this.element.appendChild(this.renderMovesSection(slot, lostMoves));
  }

  private renderGenderToggle(pokemon: PlayablePokemon, slot: TeamSlot): HTMLElement | null {
    const ratio = pokemon.definition.genderRatio;
    if (ratio === "genderless") {
      return null;
    }
    const maleOnly = ratio.female === 0 && ratio.male > 0;
    const femaleOnly = ratio.male === 0 && ratio.female > 0;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "tb-gender-toggle";
    button.dataset.testid = "pokemon-edit-gender";

    const current = slot.gender ?? (femaleOnly ? PokemonGender.Female : PokemonGender.Male);
    const isFemale = current === PokemonGender.Female;
    button.dataset.gender = isFemale ? "female" : "male";
    button.textContent = isFemale ? "♀" : "♂";
    button.title = t(isFemale ? "teamBuilder.gender.female" : "teamBuilder.gender.male");

    if (maleOnly || femaleOnly) {
      button.disabled = true;
    } else {
      button.addEventListener("click", () => {
        this.callbacks.onGenderChange(toggleGender(current));
      });
    }

    return button;
  }

  private renderSetOpButton(pokemonId: string): HTMLElement {
    const wrapper = document.createElement("div");
    wrapper.className = "tb-set-op-wrapper";
    const button = document.createElement("button");
    button.className = "tb-btn";
    button.type = "button";
    button.dataset.testid = "pokemon-edit-build";
    button.textContent = t("teamBuilder.setOp");
    const sets = getOpSetsByPokemonId(pokemonId);
    if (sets.length === 0) {
      button.disabled = true;
      button.title = t("teamBuilder.setOpNone");
    }
    const dropdown = document.createElement("div");
    dropdown.className = "tb-set-op-dropdown";

    for (const set of sets) {
      // `<button>` : on pouvait ouvrir le menu des builds mais pas y entrer, ses lignes n'étant pas
      // focalisables (retour humain 2026-08-26).
      const row = document.createElement("button");
      row.type = "button";
      row.className = "tb-set-op-row";
      row.dataset.testid = "pokemon-edit-build-row";
      const nameEl = document.createElement("div");
      nameEl.className = "name";
      nameEl.textContent = set.name;
      row.appendChild(nameEl);
      const roleEl = document.createElement("div");
      roleEl.className = "role";
      roleEl.textContent = t(OP_SET_ROLE_I18N[set.role]);
      row.appendChild(roleEl);
      row.addEventListener("click", () => {
        // La ligne disparaît avec le menu : le focus passe au bouton, que le re-rendu sait retrouver.
        this.closeDropdown();
        focusFromScript(button);
        this.callbacks.onSetOpApply(set.id);
      });
      dropdown.appendChild(row);
    }

    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const willOpen = this.openDropdown !== dropdown;
      this.closeDropdown();
      if (willOpen) {
        dropdown.dataset.state = "open";
        this.openDropdown = dropdown;
        this.unregisterDropdownInput = registerMenuInput(() => {
          this.closeDropdown();
          button.focus();
          return true;
        });
      }
    });

    if (this.documentClickHandler === null) {
      this.documentClickHandler = (): void => this.closeDropdown();
      document.addEventListener("click", this.documentClickHandler);
    }

    wrapper.appendChild(button);
    wrapper.appendChild(dropdown);
    return wrapper;
  }

  /** The abilities of the form the held item imposes, as in battle: the slot keeps the team's choice. */
  private renderAbilitySection(pokemon: PlayablePokemon, slot: TeamSlot): HTMLElement {
    const abilityIds = getPokemonAbilities(resolveHeldItemForm(pokemon.id, slot.heldItemId)).all;
    const battleAbility = getBattleAbility(pokemon.id, slot.heldItemId, slot.ability);
    const section = document.createElement("div");
    section.className = "tb-edit-section";
    const title = document.createElement("div");
    title.className = "tb-edit-section-title";
    title.textContent = t("teamBuilder.section.ability");
    title.dataset.testid = "pokemon-edit-section-ability";
    section.appendChild(title);
    const group = document.createElement("div");
    group.className = "tb-radio-group";
    for (const abilityId of abilityIds) {
      const info = getAbilityInfo(abilityId);
      const option = document.createElement("label");
      option.className = "tb-radio-option";
      if (info !== null && !info.implemented) {
        option.dataset.state = "disabled";
      }
      const description = info?.shortDescription ?? "";
      if (description !== "" || info !== null) {
        option.title =
          info?.implemented === false
            ? `${description}\n(${t("teamBuilder.picker.notImplemented")})`
            : description;
      }
      const input = document.createElement("input");
      input.type = "radio";
      input.dataset.testid = "pokemon-edit-ability";
      input.name = `ability-${pokemon.id}`;
      input.value = abilityId;
      input.checked = battleAbility === abilityId;
      input.addEventListener("change", () => this.callbacks.onAbilityChange(abilityId));
      option.appendChild(input);
      const span = document.createElement("span");
      span.textContent = info?.name ?? abilityId;
      option.appendChild(span);
      group.appendChild(option);
    }
    if (abilityIds.length === 0) {
      const placeholder = document.createElement("div");
      placeholder.className = "tb-ability-placeholder";
      placeholder.textContent = battleAbility;
      group.appendChild(placeholder);
    }
    section.appendChild(group);
    appendDescription(
      section,
      getAbilityInfo(battleAbility)?.shortDescription,
      "pokemon-edit-ability-description",
    );
    return section;
  }

  private renderItemSection(slot: TeamSlot): HTMLElement {
    const section = document.createElement("div");
    section.className = "tb-edit-section";
    const title = document.createElement("div");
    title.className = "tb-edit-section-title";
    title.textContent = t("teamBuilder.section.item");
    title.dataset.testid = "pokemon-edit-section-item";
    section.appendChild(title);
    // `<button>` et non `<div>` : la ligne d'objet était invisible au focus, donc la navigation
    // sautait de Talent à Nature (retour humain 2026-08-26).
    const input = document.createElement("button");
    input.type = "button";
    input.className = "tb-input-clickable";
    input.dataset.testid = "pokemon-edit-item-value";
    const info = slot.heldItemId === undefined ? null : getItemInfo(slot.heldItemId);
    if (slot.heldItemId === undefined) {
      input.dataset.state = "empty";
      input.textContent = t("teamBuilder.itemNone");
    } else {
      // Icône officielle à côté du nom (demande humaine 2026-08-06), même source que l'InfoPanel
      // de combat depuis le plan 168.
      const icon = document.createElement("img");
      icon.className = "tb-item-icon";
      icon.src = getItemIconUrl(slot.heldItemId);
      icon.alt = "";
      icon.loading = "lazy";
      icon.decoding = "async";
      input.appendChild(icon);
      const label = document.createElement("span");
      label.textContent = info?.name ?? slot.heldItemId;
      input.appendChild(label);
    }
    input.addEventListener("click", () => {
      openItemPickerModal({
        pokemonId: slot.pokemonId,
        onSelect: (item) => this.callbacks.onItemChange(item === null ? null : item.id),
      });
    });
    section.appendChild(input);
    appendDescription(section, info?.shortDescription, "pokemon-edit-item-description");
    return section;
  }

  private renderNatureSection(slot: TeamSlot): HTMLElement {
    const section = document.createElement("div");
    section.className = "tb-edit-section";
    const title = document.createElement("div");
    title.className = "tb-edit-section-title";
    title.textContent = t("teamBuilder.section.nature");
    title.dataset.testid = "pokemon-edit-section-nature";
    section.appendChild(title);
    // Un bouton qui ouvre une LISTE, et non plus un `<select>` natif (plan 188, retour humain
    // 2026-08-26 : « le select me capture […] j'aimerais pouvoir l'ouvrir »). Même geste que les
    // sélecteurs de Pokemon, de capacité et d'objet — un seul comportement à apprendre.
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "tb-input-clickable";
    trigger.dataset.testid = "pokemon-edit-nature-value";
    trigger.classList.add("tb-nature-trigger");
    appendNatureLabel(trigger, slot.nature, NATURE_I18N[slot.nature]);
    trigger.addEventListener("click", () => {
      openNaturePickerModal({
        natures: NATURE_ORDER,
        nameKeys: NATURE_I18N,
        current: slot.nature,
        // Le Team Builder n'offre pas « Aléatoire » (pas de `randomLabel`), donc `nature` ne peut
        // pas être `null` ici — le garde le dit explicitement plutôt que de forcer le type.
        onSelect: (nature) => {
          if (nature !== null) {
            this.callbacks.onNatureChange(nature);
          }
        },
      });
    });
    section.appendChild(trigger);
    return section;
  }

  private renderMovesSection(
    slot: TeamSlot,
    lostMoves: ReadonlySet<string> | undefined,
  ): HTMLElement {
    const section = document.createElement("div");
    section.className = "tb-edit-section";
    const title = document.createElement("div");
    title.className = "tb-edit-section-title";
    title.textContent = t("teamBuilder.section.moves");
    section.appendChild(title);
    const movesList = createMovesList({
      pokemonId: slot.pokemonId,
      moves: [...slot.moveIds],
      lostMoves,
      onChange: (slotIndex, moveId) => this.callbacks.onMoveChange(slotIndex, moveId),
    });
    section.appendChild(movesList.element);
    return section;
  }
}
