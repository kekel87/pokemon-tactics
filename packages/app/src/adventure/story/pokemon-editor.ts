import type { TeamSlot } from "@pokemon-tactic/core";
import { renderPreservingFocus } from "../../ui/dom/preserve-focus";
import { el } from "../../ui/dom/screens/elements";
import { EditLeftPanel } from "../../ui/team/EditLeftPanel";
import { EditRightPanel } from "../../ui/team/EditRightPanel";
import type { EditLimits, OfferedMove, OfferedSetting } from "../../ui/team/edit-limits";
import type { AdventureSave, OwnedPokemon } from "../campaign/adventure-save";
import { type Feature, isOpen } from "../campaign/finished-regions";
import { freeMovesOf, specialMovesOf } from "../campaign/team-moves";
import {
  abilityChoicesOf,
  currentAbilityOf,
  SETTING_PRICES,
  type SettingsChange,
  settingsPrice,
} from "../campaign/team-settings";
import { lockText, type PanelButton } from "./pokemon-parts";
import { story } from "./story-text";

interface PokemonEditorOptions {
  readonly save: AdventureSave;
  readonly pokemon: OwnedPokemon;
  readonly button: PanelButton;
  readonly cancel: () => void;
  readonly apply: (change: SettingsChange) => void;
}

/**
 * Rend la fiche d'un Pokémon modifiable sur place, avec les contrôles du constructeur d'équipe (decision-1386) : on
 * essaie tout, le prix total suit, et rien ne change avant « Appliquer ».
 */
export class PokemonEditor {
  /** Talent, nature et attaques : à leur place sur la fiche. */
  readonly settings: HTMLElement;
  /** Les stats et leurs points, de même. */
  readonly stats: HTMLElement;
  /** Annuler, Appliquer et le prix : à la place des actions de la fiche. */
  readonly bar = el("div", "adv-sheet-actions", "adv-editor");
  private readonly price = el("span", "adv-editor-price", "adv-editor-price");
  private readonly applyButton: HTMLButtonElement;
  private readonly limits: EditLimits;
  private readonly left: EditLeftPanel;
  private readonly right: EditRightPanel;
  private slot: TeamSlot;

  constructor(private readonly options: PokemonEditorOptions) {
    const { save, pokemon, button } = options;
    this.slot = {
      pokemonId: pokemon.species,
      ability: currentAbilityOf(pokemon) ?? "",
      nature: pokemon.nature,
      moveIds: [...pokemon.moveIds],
      statSpread: pokemon.statSpread ?? {},
    };
    this.limits = limitsOf(save, pokemon);
    this.left = new EditLeftPanel({
      onAbilityChange: (ability) => this.edit({ ability }),
      onNatureChange: (nature) => this.edit({ nature }),
      onMoveChange: (index, moveId) => {
        const moveIds = [...this.slot.moveIds];
        moveIds[Math.min(index, moveIds.length)] = moveId;
        this.edit({ moveIds });
      },
      onItemChange: () => undefined,
      onSetOpApply: () => undefined,
      onGenderChange: () => undefined,
    });
    const spread = (statSpread: TeamSlot["statSpread"]) => this.edit({ statSpread });
    this.right = new EditRightPanel({ onSpChange: spread, onPresetApply: spread });
    this.settings = this.left.element;
    this.stats = this.right.element;

    const cancel = button(story("settings.cancel"), options.cancel, "adv-settings-cancel");
    cancel.className = "tb-btn";
    cancel.dataset.variant = "ghost";
    this.applyButton = button(story("settings.apply"), () => this.apply(), "adv-settings-apply");
    this.applyButton.className = "tb-btn";
    this.price.role = "status";
    this.bar.append(cancel, this.price, this.applyButton);
    this.render();
  }

  get uid(): string {
    return this.options.pokemon.uid;
  }

  /** Ouvre le choix de l'attaque de cette place. */
  openMove(index: number): void {
    this.left.moveRow(index)?.click();
  }

  destroy(): void {
    this.left.destroy();
  }

  private changes(): SettingsChange {
    const { ability, nature, moveIds, statSpread } = this.slot;
    const abilitySlot = abilityChoicesOf(this.options.pokemon).find(
      ({ abilityId }) => abilityId === ability,
    )?.slot;
    return { nature, moveIds, statSpread, ...(abilitySlot === undefined ? {} : { abilitySlot }) };
  }

  private edit(change: Partial<TeamSlot>): void {
    this.slot = { ...this.slot, ...change };
    renderPreservingFocus(this.settings, () => this.render());
  }

  private apply(): void {
    // `aria-disabled` n'arrête pas un clic.
    if (this.applyButton.ariaDisabled === "false") {
      this.options.apply(this.changes());
    }
  }

  private render(): void {
    this.left.render(this.slot, undefined, this.limits);
    this.right.render(this.slot, this.limits);
    const { save, pokemon } = this.options;
    const total = settingsPrice(save, pokemon, this.changes());
    const missing = (total ?? 0) - save.money;
    this.price.textContent =
      missing > 0
        ? story("settings.missing", { price: total ?? 0, missing })
        : story("settings.total", { price: total ?? 0 });
    this.price.dataset.missing = String(missing > 0);
    // Pas `disabled` : le bouton garde le focus, à la manette comme au clavier.
    this.applyButton.ariaDisabled = String(total === null || missing > 0);
  }
}

function limitsOf(save: AdventureSave, pokemon: OwnedPokemon): EditLimits {
  const priced = (feature: Feature, price: string): OfferedSetting =>
    isOpen(save, feature)
      ? { isOpen: true, note: price }
      : { isOpen: false, note: lockText(feature) };
  const price = (amount: number) => story("settings.price", { price: amount });
  const choices = abilityChoicesOf(pokemon);
  const known = new Set(pokemon.moveIds);
  const free = freeMovesOf(save, pokemon);
  const offered = new Set(free.map(({ moveId }) => moveId));
  const special = specialMovesOf(save, pokemon);
  const isSpecial = (id: string) => special.some(({ moveId }) => moveId === id);
  return {
    level: pokemon.level,
    ability: (abilityId) => {
      const choice = choices.find((entry) => entry.abilityId === abilityId);
      return choice === undefined || abilityId === currentAbilityOf(pokemon)
        ? { isOpen: true, note: "" }
        : priced(choice.feature, price(choice.price));
    },
    nature: priced("nature", price(SETTING_PRICES.nature)),
    statPoints: priced(
      "statPoints",
      story("settings.perPoint", { price: SETTING_PRICES.statPoint }),
    ),
    moves: [
      // Une attaque de maître déjà connue, retirée à l'essai, se remet sans la repayer.
      ...pokemon.moveIds
        .filter((moveId) => !offered.has(moveId))
        .map(
          (moveId): OfferedMove => ({
            moveId,
            source: story(isSpecial(moveId) ? "moves.fromTutor" : "moves.fromLevel"),
            isOpen: true,
            note: story("moves.known"),
          }),
        ),
      ...free.map(
        ({ moveId, level }): OfferedMove => ({
          moveId,
          source: story(level === undefined ? "moves.machine" : "moves.fromLevel"),
          isOpen: true,
          note:
            level === undefined
              ? story("moves.machine")
              : level === 0
                ? story("moves.byEvolving")
                : story("panel.level", { level }),
        }),
      ),
      ...special
        .filter(({ moveId }) => !known.has(moveId))
        .map(
          ({ moveId }): OfferedMove => ({
            moveId,
            source: story("moves.fromTutor"),
            ...priced("specialMoves", price(SETTING_PRICES.specialMove)),
          }),
        ),
    ],
  };
}
