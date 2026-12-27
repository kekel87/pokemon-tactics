import {
  type HeldItemId,
  Nature,
  type PokemonGender,
  type StatSpread,
  type TeamSet,
  type TeamSlot,
} from "@pokemon-tactic/core";
import { playMenuCry, stopMenuCry } from "../../audio/audio-player";
import { cryId } from "../../audio/cry-id";
import { preloadSoundBundle } from "../../audio/sound-bank";
import { t } from "../../i18n";
import { InputSource } from "../../input/input-source";
import { getInputSystem } from "../../input/input-system";
import { resolveSlotGender } from "../../team/gender-helpers";
import { lostMovesBySlot, lostMovesNotice } from "../../team/lost-moves";
import {
  duplicateSpecies,
  duplicateSpeciesNotice,
  pokemonIdsOf,
  speciesTakenIn,
} from "../../team/species-clause";
import { getOpSetsByPokemonId } from "../../team/team-builder-data";
import { SaveDebouncer, slotWithOpSet, touchTeam } from "../../team/team-helpers";
import { createTeamNoticeElement } from "../../team/team-notice";
import { loadTeam, saveTeam } from "../../team/team-storage";
import { renderPreservingFocus } from "../dom/preserve-focus";
import { screenHeader, screenHeaderSpacer } from "../dom/screens/elements";
import { openClearTeamConfirmModal } from "./ClearTeamConfirmModal";
import { EditLeftPanel } from "./EditLeftPanel";
import { EditRightPanel } from "./EditRightPanel";
import { openPokemonPickerModal } from "./PokemonPickerModal";
import { openShowdownIoModal } from "./ShowdownIoModal";
import { SlotCardsRow } from "./SlotCardsRow";

export interface TeamEditViewOptions {
  teamId: string;
  onBack: () => void;
}

/** The mouse and the finger keep the focus where they pressed: only a key or a pad moves it. */
function isFocusDriven(): boolean {
  return getInputSystem()?.tracker.isFocusDriven() === true;
}

/**
 * Team editor view (topbar + slot row + edit grid) used by the DOM team-edit
 * screen (plan 120 step 5). Owns load/edit/save; navigation stays with the caller.
 */
export class TeamEditView {
  readonly element: HTMLDivElement;
  private team: TeamSet | null;
  private activeSlotIndex: number;
  private readonly slotsRow: SlotCardsRow;
  private readonly duplicateNotice: HTMLDivElement;
  private readonly lostMovesNotice: HTMLDivElement;
  private readonly leftPanel: EditLeftPanel;
  private readonly rightPanel: EditRightPanel;
  private readonly editGrid: HTMLDivElement;
  private readonly savedIndicator: HTMLDivElement;
  private readonly countLabel: HTMLDivElement;
  private savedIndicatorTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly saveDebouncer = new SaveDebouncer(300);

  constructor(options: TeamEditViewOptions) {
    const team = loadTeam(options.teamId);
    this.team = team;
    this.activeSlotIndex = team === null ? 0 : Math.max(0, team.slots.length - 1);
    this.saveDebouncer.onFlushed((isSaved) => this.showSaveState(isSaved));

    const root = document.createElement("div");
    root.className = "scr-root tb-root";

    // Barre PARTAGÉE (plan 207). Cet écran ne porte pas de titre : le nom de l'équipe s'y saisit,
    // donc c'est un champ qui prend cette place — d'où un `screenHeader` sans titre.
    const topbar = screenHeader(() => options.onBack());

    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.className = "tb-topbar-name-input";
    nameInput.dataset.testid = "team-name-input";
    // Sauté par la navigation MANETTE (décision humaine 2026-08-26) : le pad ne saisit pas de texte.
    // L'équipe garde son nom par défaut, renommable au clavier — rien n'en dépend au pad.
    nameInput.dataset.navSkip = InputSource.Gamepad;
    nameInput.value = this.team?.name ?? t("teamBuilder.untitledTeam");
    nameInput.addEventListener("input", () => {
      if (this.team === null) {
        return;
      }
      this.team = touchTeam({ ...this.team, name: nameInput.value });
      this.saveDebouncer.schedule(this.team);
    });
    topbar.appendChild(nameInput);

    const countLabel = document.createElement("div");
    countLabel.className = "tb-topbar-count";
    topbar.appendChild(countLabel);
    this.countLabel = countLabel;

    topbar.appendChild(screenHeaderSpacer());

    const savedIndicator = document.createElement("div");
    savedIndicator.className = "tb-topbar-saved";
    savedIndicator.dataset.testid = "team-save-state";
    topbar.appendChild(savedIndicator);
    this.savedIndicator = savedIndicator;

    const showdownBtn = document.createElement("button");
    showdownBtn.className = "tb-btn";
    showdownBtn.type = "button";
    showdownBtn.textContent = t("teamBuilder.showdown");
    showdownBtn.addEventListener("click", () => {
      if (this.team === null) {
        return;
      }
      openShowdownIoModal({
        team: this.team,
        mode: "export",
        onImport: (imported) => {
          this.team = imported;
          this.showSaveState(saveTeam(imported));
          this.renderAll();
        },
      });
    });
    topbar.appendChild(showdownBtn);

    const clearBtn = document.createElement("button");
    clearBtn.className = "tb-btn";
    clearBtn.dataset.variant = "danger";
    clearBtn.type = "button";
    clearBtn.textContent = t("teamBuilder.clearAll");
    clearBtn.addEventListener("click", () => this.clearAll());
    topbar.appendChild(clearBtn);

    root.appendChild(topbar);

    const content = document.createElement("div");
    content.className = "tb-content";
    root.appendChild(content);

    this.slotsRow = new SlotCardsRow({
      onSlotClick: (i) => this.handleSlotClick(i),
      onSlotClear: (i) => this.handleSlotClear(i),
    });
    content.appendChild(this.slotsRow.element);

    this.duplicateNotice = createTeamNoticeElement("div", "team-duplicate-notice", null);
    this.lostMovesNotice = createTeamNoticeElement("div", "team-lost-moves-notice", null);
    for (const notice of [this.duplicateNotice, this.lostMovesNotice]) {
      notice.setAttribute("role", "status");
      content.appendChild(notice);
    }

    this.leftPanel = new EditLeftPanel({
      onAbilityChange: (id) => this.handleAbilityChange(id),
      onItemChange: (id) => this.handleItemChange(id),
      onNatureChange: (n) => this.handleNatureChange(n),
      onMoveChange: (idx, id) => this.handleMoveChange(idx, id),
      onSetOpApply: (setId) => this.handleSetOpApply(setId),
      onGenderChange: (g) => this.handleGenderChange(g),
    });
    this.rightPanel = new EditRightPanel({
      onSpChange: (sp) => this.handleSpChange(sp),
      onPresetApply: (sp) => this.handleSpChange(sp),
    });

    this.editGrid = document.createElement("div");
    this.editGrid.className = "tb-edit-grid";
    this.editGrid.appendChild(this.leftPanel.element);
    this.editGrid.appendChild(this.rightPanel.element);
    content.appendChild(this.editGrid);

    this.element = root;
    this.renderAll();
  }

  destroy(): void {
    this.saveDebouncer.flush();
    this.leftPanel.destroy();
    stopMenuCry();
    this.element.remove();
  }

  /**
   * Reconstruit la rangée de slots et les deux panneaux, en RENDANT le focus au contrôle qui l'avait
   * (plan 188, retour humain 2026-08-26 : « quand je change le genre d'un Pokemon ça perd le focus et
   * repart d'en haut, et c'est comme ça à peu près partout sur l'écran »).
   *
   * Enveloppé ici, au seul point d'où tout le sous-arbre se reconstruit, plutôt que dans chaque
   * panneau : `renderAll` est déjà l'endroit qui décide de tout redessiner.
   */
  private renderAll(): void {
    renderPreservingFocus(this.element, () => this.renderAllNow());
  }

  private renderAllNow(): void {
    if (this.team === null) {
      return;
    }
    const slots: Array<TeamSlot | undefined> = [];
    for (let i = 0; i < 6; i++) {
      slots.push(this.team.slots[i]);
    }
    const duplicates = duplicateSpecies(pokemonIdsOf(this.team));
    const lostMoves = lostMovesBySlot(this.team);
    this.slotsRow.render(
      slots,
      this.activeSlotIndex,
      new Set([...duplicates.flat(), ...lostMoves.keys()]),
    );
    this.renderNotices(this.team);
    this.countLabel.textContent = t("teamBuilder.slotCount").replace(
      "{count}",
      String(this.team.slots.length),
    );
    const activeSlot: TeamSlot | undefined = this.team.slots[this.activeSlotIndex];
    // Équipe vide → la grille passe en 1 colonne centrée (l'état « Commence à construire… » occupe
    // tout l'espace au lieu de flotter dans la demi-colonne gauche).
    this.editGrid.dataset.empty = activeSlot === undefined ? "true" : "false";
    if (activeSlot === undefined) {
      this.renderEmptyEdit();
    } else {
      this.leftPanel.render(activeSlot, lostMoves.get(this.activeSlotIndex));
      this.rightPanel.render(activeSlot);
    }
  }

  /** A saved or imported team stays as it is: the editor says what is wrong. */
  private renderNotices(team: TeamSet): void {
    const duplicates = duplicateSpeciesNotice(pokemonIdsOf(team));
    this.duplicateNotice.hidden = duplicates === null;
    this.duplicateNotice.textContent = duplicates;
    const lostMoves = lostMovesNotice(team);
    this.lostMovesNotice.hidden = lostMoves === null;
    this.lostMovesNotice.textContent = lostMoves;
  }

  private renderEmptyEdit(): void {
    this.leftPanel.clear();
    const wrapper = document.createElement("div");
    wrapper.className = "tb-edit-empty";
    const title = document.createElement("div");
    title.className = "tb-edit-empty-title";
    title.textContent = t("teamBuilder.startTitle");
    wrapper.appendChild(title);
    const hint = document.createElement("div");
    hint.textContent = t("teamBuilder.startHint");
    wrapper.appendChild(hint);
    this.leftPanel.element.appendChild(wrapper);
    this.rightPanel.element.innerHTML = "";
  }

  /** « Sauvegardé » passe ; un refus du navigateur reste affiché jusqu'à la prochaine écriture réussie. */
  private showSaveState(isSaved: boolean): void {
    clearTimeout(this.savedIndicatorTimer);
    this.savedIndicator.textContent = t(isSaved ? "teamBuilder.saved" : "teamBuilder.notSaved");
    this.savedIndicator.dataset.state = isSaved ? "saved" : "refused";
    this.savedIndicator.dataset.visible = "true";
    if (isSaved) {
      this.savedIndicatorTimer = setTimeout(() => {
        this.savedIndicator.dataset.visible = "false";
      }, 1000);
    }
  }

  private commitTeam(team: TeamSet): void {
    this.team = touchTeam(team);
    this.saveDebouncer.schedule(this.team);
    this.renderAll();
  }

  /**
   * Commit qui ne redessine que ce que des stats changent — mais en PRÉSERVANT le focus.
   *
   * C'était la cause du « j'arrive à aller sur les curseurs, mais ils ne bougent pas et je reste
   * bloqué dessus » (retour humain 2026-08-26) : un cran de curseur émet `input`, ce qui reconstruit
   * le panneau droit, ce qui éjectait le focus vers `<body>`. La valeur changeait bien — c'est la
   * pression SUIVANTE qui n'allait plus nulle part, et de l'extérieur ça se lit comme un curseur mort.
   *
   * Deux points d'entrée nommés plutôt qu'un booléen positionnel (revue de code 2026-08-26) : lu sur
   * l'appel, `commitStatsOnly(team)` et `commitStatsAndIdentity(team)` disent ce qu'ils redessinent,
   * là où `commitStatsOnly(team, true)` ne disait rien. Le second sert la Nature, qui s'affiche à
   * gauche depuis qu'elle n'est plus un `<select>` gardant sa propre valeur.
   */
  private commitStatsOnly(team: TeamSet): void {
    this.commitAndRedraw(team, false);
  }

  /** Comme `commitStatsOnly`, plus le panneau gauche — la Nature s'y affiche. */
  private commitStatsAndIdentity(team: TeamSet): void {
    this.commitAndRedraw(team, true);
  }

  private commitAndRedraw(team: TeamSet, alsoLeftPanel: boolean): void {
    this.team = touchTeam(team);
    this.saveDebouncer.schedule(this.team);
    const activeSlot = this.team.slots[this.activeSlotIndex];
    if (activeSlot === undefined) {
      return;
    }
    renderPreservingFocus(this.element, () => {
      this.rightPanel.render(activeSlot);
      if (alsoLeftPanel) {
        this.leftPanel.render(activeSlot, lostMovesBySlot(team).get(this.activeSlotIndex));
      }
    });
  }

  private handleSlotClick(index: number): void {
    if (this.team === null) {
      return;
    }
    const slot = this.team.slots[index];
    if (slot === undefined) {
      // The team's next battle, and the cries it already has.
      preloadSoundBundle(this.team.slots.map(({ pokemonId }) => cryId(pokemonId)));
      openPokemonPickerModal({
        // Its cry would otherwise wait for its generation's file once picked.
        onPointed: (pokemon) => preloadSoundBundle([cryId(pokemon.id)]),
        isTaken: speciesTakenIn(this.team),
        onSelect: (pokemon) => {
          if (this.team === null) {
            return;
          }
          playMenuCry(pokemon.id);
          const fallbackAbility = pokemon.abilities.primary ?? pokemon.definition.abilityId ?? "";
          const newSlot: TeamSlot = {
            pokemonId: pokemon.id,
            ability: fallbackAbility,
            nature: Nature.Hardy,
            moveIds: [],
            statSpread: {},
          };
          const defaultGender = resolveSlotGender(pokemon.id, undefined);
          if (defaultGender !== undefined) {
            newSlot.gender = defaultGender;
          }
          // The team has no holes: a pick made on a further card fills the first empty one.
          const filledIndex = this.team.slots.length;
          this.activeSlotIndex = filledIndex;
          this.commitTeam({ ...this.team, slots: [...this.team.slots, newSlot] });
          if (filledIndex !== index && isFocusDriven()) {
            this.slotsRow.focusCard(filledIndex);
          }
        },
      });
      return;
    }
    this.activeSlotIndex = index;
    this.renderAll();
  }

  private handleSlotClear(index: number): void {
    if (this.team === null) {
      return;
    }
    const slots = this.team.slots.filter((_, i) => i !== index);
    this.activeSlotIndex = Math.min(this.activeSlotIndex, Math.max(0, slots.length - 1));
    this.commitTeam({ ...this.team, slots });
  }

  private updateActiveSlot(mutate: (slot: TeamSlot) => TeamSlot): void {
    if (this.team === null) {
      return;
    }
    const slots = [...this.team.slots];
    const slot = slots[this.activeSlotIndex];
    if (slot === undefined) {
      return;
    }
    slots[this.activeSlotIndex] = mutate(slot);
    this.commitTeam({ ...this.team, slots });
  }

  private handleAbilityChange(abilityId: string): void {
    this.updateActiveSlot((slot) => ({ ...slot, ability: abilityId }));
  }

  private handleItemChange(itemId: HeldItemId | null): void {
    this.updateActiveSlot((slot) => {
      const next = { ...slot };
      if (itemId === null) {
        next.heldItemId = undefined;
      } else {
        next.heldItemId = itemId;
      }
      return next;
    });
  }

  private handleGenderChange(gender: PokemonGender): void {
    this.updateActiveSlot((slot) => ({ ...slot, gender }));
  }

  private handleNatureChange(nature: Nature): void {
    if (this.team === null) {
      return;
    }
    const slots = [...this.team.slots];
    const slot = slots[this.activeSlotIndex];
    if (slot === undefined) {
      return;
    }
    slots[this.activeSlotIndex] = { ...slot, nature };
    this.commitStatsAndIdentity({ ...this.team, slots });
  }

  private handleMoveChange(index: number, moveId: string): void {
    // Moves have no holes either: the focus follows the move to the row it lands on.
    const filledIndex = this.team?.slots[this.activeSlotIndex]?.moveIds.length ?? index;
    if (filledIndex < index && isFocusDriven()) {
      this.leftPanel.moveRow(filledIndex)?.focus();
    }
    this.updateActiveSlot((slot) => {
      const moves = [...slot.moveIds];
      while (moves.length <= index) {
        moves.push("");
      }
      moves[index] = moveId;
      return { ...slot, moveIds: moves.filter((m) => m !== "") };
    });
  }

  private handleSpChange(statSpread: StatSpread): void {
    if (this.team === null) {
      return;
    }
    const slots = [...this.team.slots];
    const slot = slots[this.activeSlotIndex];
    if (slot === undefined) {
      return;
    }
    slots[this.activeSlotIndex] = { ...slot, statSpread };
    this.commitStatsOnly({ ...this.team, slots });
  }

  private handleSetOpApply(setId: string): void {
    this.updateActiveSlot((slot) => {
      const sets = getOpSetsByPokemonId(slot.pokemonId);
      const set = sets.find((s) => s.id === setId);
      return set === undefined ? slot : slotWithOpSet(slot, set);
    });
  }

  private clearAll(): void {
    if (this.team === null || this.team.slots.length === 0) {
      return;
    }
    openClearTeamConfirmModal({
      onConfirm: () => {
        if (this.team === null) {
          return;
        }
        this.activeSlotIndex = 0;
        this.commitTeam({ ...this.team, slots: [] });
      },
    });
  }
}
