import {
  ADVENTURE_ITEMS,
  AdventureItemEffectKind,
  type AdventureItemId,
  type HeldItemId,
} from "@pokemon-tactic/core";
import type { AdventureRegionId } from "@pokemon-tactic/data";
import { stopMenuCry } from "../../audio/audio-player";
import { focusableWithin, focusInDirection } from "../../input/focus-navigation";
import { ScreenDirection } from "../../input/input-router";
import { getInputSystem } from "../../input/input-system";
import { getItemIconUrl } from "../../team/item-icon-sheet";
import { focusFromScript, renderPreservingFocus } from "../../ui/dom/preserve-focus";
import { el } from "../../ui/dom/screens/elements";
import type { AdventureSave } from "../campaign/adventure-save";
import { requireAdventure, updateAdventure } from "../campaign/adventure-store";
import { BoxSort } from "../campaign/box-order";
import { canFlyAbroad } from "../campaign/flight";
import { changeForm } from "../campaign/form-change";
import { healWithItem } from "../campaign/heal-item";
import { giveMegaStone, MEGA_STONE_PRICE, otherMegaStone } from "../campaign/mega-stones";
import { PokedexFilter } from "../campaign/pokedex";
import { movePokemon, type PokemonPlace, releasePokemon } from "../campaign/pokemon-places";
import { buySettings } from "../campaign/team-settings";
import { adventureItemIcons } from "../dialogue/sprite-sheet";
import { type PixelIcon, pixelIcon } from "../world-map/pixel-icon";
import { type BagNodes, type BagView, bagScreen, useFieldItem } from "./bag-screen";
import { iconRow, itemRow } from "./item-rows";
import { machinesPanel } from "./machines-panel";
import { generationOf } from "./pokedex-goals";
import { type PokedexNodes, type PokedexView, pokedexScreen } from "./pokedex-screen";
import { loadPokedexTexts } from "./pokedex-texts";
import { attachPokemonDrag } from "./pokemon-drag";
import { PokemonEditor } from "./pokemon-editor";
import type { PanelButton } from "./pokemon-parts";
import { itemName, story } from "./story-text";
import { hasKeyItem, KeyItem } from "./storyline";
import { boxScreen, type TeamView, teamScreen } from "./team-screen";
import { worldScreen } from "./world-screen";

/** Le vendeur : chaque achat rend ce qu'il répond. */
interface ShopClerk {
  buy(itemId: AdventureItemId): string;
  buyMegaStone(stone: HeldItemId): string;
}

interface MachineClerk {
  buyMachine(moveId: string, price: number): string;
}

/** Ce que les panneaux demandent à la carte. */
export interface PanelActions {
  exportSave(): void;
  /** Quitte l'Aventure pour le menu principal ; la partie est déjà enregistrée. */
  quit(): void;
  evolve(uid: string, itemId: AdventureItemId): void;
  /** Voler vers une autre région. */
  travel(region: AdventureRegionId): void;
  /** Le nom du lieu d'un nœud de la carte, pour les habitats du Pokédex. */
  placeName(nodeId: string): string;
}

/** Les écrans pleins, dans l'ordre de leurs onglets. */
type FullScreen = "team" | "box" | "bag" | "pokedex" | "world";

const FOCUS_ON_OPEN: Readonly<Partial<Record<FullScreen, string>>> = {
  team: "adv-team-slot",
  box: "adv-box-slot",
  bag: "adv-bag-tab",
};

/**
 * Les panneaux de l'Aventure par-dessus la carte (plans 255 et 348) : Équipe, PC, Sac et Pokédex en écrans
 * pleins à onglets, les boutiques en fenêtres. Un seul ouvert à la fois ; chaque action réécrit la
 * sauvegarde et redessine le panneau.
 */
export class AdventurePanels {
  readonly element: HTMLElement;
  private redraw: (() => void) | null = null;
  /** Le « Retour » du panneau ouvert, quand il en a un. */
  private back: (() => void) | null = null;
  private screen: FullScreen | null = null;
  private body: HTMLElement | null = null;
  private pokedexNodes: PokedexNodes | null = null;
  private bagNodes: BagNodes | null = null;
  private editor: PokemonEditor | null = null;
  private readonly pokedexView: PokedexView = {
    generation: null,
    filter: PokedexFilter.All,
    species: null,
  };
  private readonly teamView: TeamView = {
    selected: null,
    held: null,
    isRefused: false,
    releasing: null,
    search: { sort: BoxSort.Recent, query: "", types: new Set(), generation: null },
    list: null,
    sheet: null,
  };
  private readonly bagView: BagView = { category: "healing", entry: null };

  constructor(
    host: HTMLElement,
    private readonly actions: PanelActions,
  ) {
    this.element = el("div", "adv-panel", "adventure-panel");
    this.element.hidden = true;
    host.append(this.element);
    attachPokemonDrag(this.element, (from, to) => this.movePokemon(from, to));
    void adventureItemIcons.load().catch(() => undefined);
  }

  get isOpen(): boolean {
    return !this.element.hidden;
  }

  close(): void {
    this.replaceEditor(null);
    this.element.hidden = true;
    this.element.replaceChildren();
    this.redraw = null;
    this.back = null;
    this.screen = null;
    this.release();
    stopMenuCry();
  }

  /** Échap ou B : le « Retour » du panneau s'il en a un, sinon « Fermer ». */
  cancel(): void {
    if (this.back === null) {
      this.close();
    } else {
      this.back();
    }
  }

  focusMove(direction: ScreenDirection): void {
    // ← → suivent la rangée du Pokédex, et → au bout mène à la fiche, d'où ← revient à la case.
    const sideways = direction === ScreenDirection.Left || direction === ScreenDirection.Right;
    if (this.screen === "bag" && this.focusInBag(direction)) {
      return;
    }
    if (sideways && this.pokedexNodes?.sheet.contains(document.activeElement) === true) {
      if (direction === ScreenDirection.Left) {
        this.pokedexNodes.opened()?.focus();
      }
      return;
    }
    const tiles = [...(this.pokedexNodes?.grid.children ?? [])];
    const index = document.activeElement === null ? -1 : tiles.indexOf(document.activeElement);
    const tile = tiles[index];
    if (!sideways || tile === undefined) {
      focusInDirection(direction, this.element);
      return;
    }
    const beside = tiles[index + (direction === ScreenDirection.Right ? 1 : -1)];
    if (
      beside instanceof HTMLElement &&
      beside.getBoundingClientRect().top === tile.getBoundingClientRect().top
    ) {
      beside.focus();
    } else if (direction === ScreenDirection.Right) {
      focusFirst(this.pokedexNodes?.sheet);
    }
  }

  /**
   * Trois blocs : l'équipe, les poches et la liste. ← → passent de l'équipe à la liste, ↑ ↓ de la liste aux
   * poches, puis aux onglets du haut. Au plus proche, les onglets du haut prenaient le focus au passage.
   */
  private focusInBag(direction: ScreenDirection): boolean {
    if (this.bagNodes === null) {
      return false;
    }
    const active = document.activeElement;
    const { team, pockets, list } = this.bagNodes;
    const inside = [team, pockets, list].find((block) => block.contains(active));
    if (inside === undefined) {
      return false;
    }
    focusInDirection(direction, inside);
    if (document.activeElement !== active) {
      return true;
    }
    const isIn = (block: HTMLElement, way: ScreenDirection) =>
      inside === block && direction === way;
    if (isIn(list, ScreenDirection.Left) || isIn(pockets, ScreenDirection.Left)) {
      focusFirst(team);
    } else if (isIn(team, ScreenDirection.Right) || isIn(pockets, ScreenDirection.Down)) {
      focusChosen(list);
    } else if (isIn(list, ScreenDirection.Up)) {
      focusChosen(pockets);
    } else {
      return direction !== ScreenDirection.Up;
    }
    return true;
  }

  /** L'onglet voisin d'un écran plein, en boucle ; rien dans une fenêtre, ni pendant des réglages, qui s'y perdraient. */
  cycleTab(step: 1 | -1): void {
    if (this.screen === null || this.editor !== null) {
      return;
    }
    const screens = this.screens();
    const next = (screens.indexOf(this.screen) + step + screens.length) % screens.length;
    this.open(screens[next] ?? "team");
  }

  /** L'Équipe, sur ce Pokémon s'il est donné. */
  team(uid?: string): void {
    this.teamView.selected = uid ?? this.teamView.selected;
    this.showTeamScreen("team", teamScreen);
    this.focusPokemon();
  }

  box(): void {
    this.showTeamScreen("box", boxScreen);
  }

  bag(): void {
    this.show(() => {
      this.bagNodes = bagScreen({
        save: requireAdventure(),
        view: this.bagView,
        button: this.panelButton,
        changeView: (change) => {
          const isSame = change.entry === this.bagView.entry && change.category === undefined;
          Object.assign(this.bagView, change);
          // Valider l'objet déjà choisi mène à l'équipe, sur le premier qui en a besoin.
          if (isSame && getInputSystem()?.tracker.isFocusDriven() === true) {
            const { field } = this.bagNodes?.chosen ?? {};
            if (field?.isUsable === true) {
              this.change((draft) => useFieldItem(draft, field.item));
              return;
            }
            focusFirst(this.bagNodes?.team);
          } else {
            this.redraw?.();
          }
        },
        use: (item) => this.change((draft) => useFieldItem(draft, item)),
        give: (itemId, uid) => {
          if (ADVENTURE_ITEMS[itemId].effect.kind === AdventureItemEffectKind.Evolve) {
            this.close();
            this.actions.evolve(uid, itemId);
          } else {
            this.change((draft) => healWithItem(draft, uid, itemId));
            // Le dernier soigné ne se choisit plus : le focus revient à l'objet, pas aux onglets.
            if (this.bagNodes?.team.contains(document.activeElement) === false) {
              focusChosen(this.bagNodes.list);
            }
          }
        },
      });
      return [this.bagNodes.body];
    }, "bag");
  }

  pokedex(): void {
    this.pokedexView.generation = generationOf(requireAdventure());
    this.pokedexView.filter = PokedexFilter.All;
    let screen: ReturnType<typeof pokedexScreen> | undefined;
    // Sur téléphone, la rangée des générations défile : celle qui est ouverte reste en vue.
    const revealGeneration = (): void =>
      screen?.openGeneration?.scrollIntoView({ block: "nearest", inline: "center" });
    this.show(() => {
      screen = pokedexScreen({
        save: requireAdventure(),
        view: this.pokedexView,
        button: this.panelButton,
        changeView: (change) => {
          Object.assign(this.pokedexView, change);
          this.redraw?.();
          revealGeneration();
        },
        placeName: (nodeId) => this.actions.placeName(nodeId),
      });
      this.pokedexNodes = screen;
      return [...screen.nodes];
    }, "pokedex");
    revealGeneration();
    if (screen?.chosen !== undefined) {
      focusFromScript(screen.chosen);
    }
    // La fiche s'affiche sans attendre ses textes : hors ligne, il n'en manque que la description.
    void loadPokedexTexts()
      .then((isNew) => {
        if (isNew) {
          screen?.refreshSheet();
        }
      })
      .catch(() => undefined);
  }

  /** Le planisphère, sur la région où est Red. */
  world(): void {
    this.show(
      () => [
        worldScreen({
          save: requireAdventure(),
          button: this.panelButton,
          choose: (region) => {
            if (region !== requireAdventure().region) {
              this.close();
              this.actions.travel(region);
            }
          },
        }),
      ],
      "world",
    );
    this.focusControl(`adv-world-${requireAdventure().region}`);
  }

  private open(screen: FullScreen): void {
    this.release();
    this[screen]();
  }

  private screens(): FullScreen[] {
    const hasPokedex = hasKeyItem(requireAdventure(), KeyItem.Pokedex);
    return [
      "team",
      "box",
      "bag",
      ...(hasPokedex ? (["pokedex"] as const) : []),
      ...(canFlyAbroad(requireAdventure()) ? (["world"] as const) : []),
    ];
  }

  private showTeamScreen(screen: "team" | "box", render: typeof teamScreen): void {
    this.replaceEditor(null);
    this.show(() => {
      const { teamView } = this;
      this.back = this.goBack();
      return render({
        save: requireAdventure(),
        view: teamView,
        button: this.panelButton,
        searchAgain: () => {
          teamView.list = null;
          this.redraw?.();
        },
        select: (uid) => {
          // Au clavier et à la manette, valider deux fois sur un Pokémon le saisit, comme dans les jeux.
          if (uid === teamView.selected && getInputSystem()?.tracker.isFocusDriven() === true) {
            this.hold(uid);
            return;
          }
          if (uid !== teamView.selected) {
            teamView.sheet = null;
          }
          teamView.selected = uid;
          teamView.isRefused = false;
          teamView.releasing = null;
          this.replaceEditor(null);
          this.redraw?.();
        },
        hold: (uid) => this.hold(uid),
        drop: () => this.release(true),
        move: (from, to) => this.movePokemon(from, to),
        toggleFavorite: (uid) =>
          this.change((draft) => {
            const pokemon = findOwned(draft, uid);
            if (pokemon !== undefined) {
              pokemon.isFavorite = pokemon.isFavorite !== true;
            }
          }),
        rename: (uid, nickname) =>
          this.change((draft) => {
            const pokemon = findOwned(draft, uid);
            if (pokemon !== undefined) {
              pokemon.nickname = nickname === "" ? undefined : nickname;
            }
          }),
        askRelease: (uid) => {
          teamView.releasing = uid;
          this.redraw?.();
          this.focusControl(uid === null ? "adv-release" : "adv-release-cancel");
        },
        release: (uid) => {
          teamView.releasing = null;
          teamView.selected = null;
          this.change((draft) => releasePokemon(draft, uid));
          this.focusControl("adv-box-slot");
        },
        swapStone: (uid) =>
          this.change((draft) => {
            const pokemon = draft.team.find((owned) => owned.uid === uid);
            const stone = pokemon && otherMegaStone(draft, pokemon);
            if (stone !== undefined) {
              giveMegaStone(draft, uid, stone);
            }
          }),
        changeForm: (uid, form) => {
          this.change((draft) => changeForm(draft, uid, form));
          this.focusControl("adv-team-form");
        },
        train: (uid, moveIndex) => this.train(uid, moveIndex),
        editor: this.editor,
      });
    }, screen);
  }

  /** Le « Retour » de l'Équipe et du PC : reposer le Pokémon saisi, ou renoncer aux réglages à l'essai. */
  private goBack(): (() => void) | null {
    if (this.editor !== null) {
      return () => this.stopTraining();
    }
    return this.teamView.held === null ? null : () => this.release(true);
  }

  private hold(uid: string): void {
    this.replaceEditor(null);
    Object.assign(this.teamView, { selected: uid, held: uid, isRefused: false });
    this.redraw?.();
    this.focusPokemon();
  }

  private movePokemon(from: PokemonPlace, to: PokemonPlace): void {
    const moved = requireAdventure()[from.list][from.index];
    // Le PC se range par son tri : y déplacer un Pokémon ne voudrait rien dire.
    if (moved === undefined || (from.list === "box" && to.list === "box")) {
      this.release(true);
      return;
    }
    let isMoved = false;
    this.replaceEditor(null);
    this.teamView.held = null;
    updateAdventure((draft) => {
      isMoved = movePokemon(draft, from, to);
    });
    this.teamView.isRefused = !isMoved;
    this.teamView.selected = moved.uid;
    this.redraw?.();
    this.focusPokemon();
  }

  private replaceEditor(editor: PokemonEditor | null): void {
    this.editor?.destroy();
    this.editor = editor;
  }

  /** Repose le Pokémon saisi là où il était. */
  private release(redraws = false): void {
    this.teamView.held = null;
    this.teamView.isRefused = false;
    this.teamView.releasing = null;
    if (redraws) {
      this.redraw?.();
      this.focusPokemon();
    }
  }

  /** Le focus suit le Pokémon choisi, où qu'il soit rangé. */
  private focusPokemon(): void {
    const slot = focusableWithin(this.element).find(
      ({ dataset }) => dataset.uid !== undefined && dataset.uid === this.teamView.selected,
    );
    if (slot !== undefined) {
      focusFromScript(slot);
    }
  }

  private focusControl(testid: string): void {
    focusableWithin(this.element)
      .find((control) => control.dataset.testid === testid)
      ?.focus();
  }

  /** La fiche devient modifiable sur place, jusqu'à Annuler ou Appliquer. */
  private train(uid: string, moveIndex?: number): void {
    const save = requireAdventure();
    const pokemon = findOwned(save, uid);
    if (pokemon === undefined) {
      return;
    }
    this.release();
    this.teamView.selected = uid;
    const editor = new PokemonEditor({
      save,
      pokemon,
      button: this.panelButton,
      cancel: () => this.stopTraining(),
      apply: (change) => {
        updateAdventure((draft) => buySettings(draft, uid, change));
        this.stopTraining();
      },
    });
    this.replaceEditor(editor);
    this.redraw?.();
    if (moveIndex === undefined) {
      focusFirst(editor.settings);
    } else {
      editor.openMove(moveIndex);
    }
  }

  private stopTraining(): void {
    this.replaceEditor(null);
    this.redraw?.();
    this.focusPokemon();
    this.focusControl("adv-team-train");
  }

  shop(
    items: readonly AdventureItemId[],
    megaStones: readonly HeldItemId[],
    clerk: ShopClerk,
  ): void {
    let message = story("clerk.hello");
    const buyButton = (price: number, buy: () => string): HTMLButtonElement => {
      const button = this.button(
        story("panel.buy", { price }),
        () => {
          message = buy();
          this.redraw?.();
        },
        "adv-shop-buy",
      );
      button.disabled = requireAdventure().money < price;
      return button;
    };
    this.show(() => {
      const save = requireAdventure();
      const nodes: HTMLElement[] = [
        this.title(story("menu.shop")),
        this.note(`${message} · ${story("panel.money", { amount: save.money })}`),
      ];
      for (const itemId of items) {
        const button = buyButton(ADVENTURE_ITEMS[itemId].price, () => clerk.buy(itemId));
        nodes.push(itemRow(itemId, `× ${save.bag[itemId] ?? 0}`, [button]));
      }
      if (megaStones.length > 0) {
        nodes.push(this.subtitle(story("panel.megaStones")));
        // Une gemme achetée garde sa ligne : la suivante ne vient pas sous un double clic.
        for (const stone of megaStones) {
          const isOwned = save.keyItems.includes(stone);
          const button = buyButton(MEGA_STONE_PRICE, () => clerk.buyMegaStone(stone));
          button.disabled ||= isOwned;
          nodes.push(
            iconRow(getItemIconUrl(stone), itemName(stone), isOwned ? "× 1" : "", [button]),
          );
        }
      }
      return nodes;
    });
  }

  /** Le comptoir des CT d'une grande boutique. */
  machines(clerk: MachineClerk): void {
    let message = story("clerk.hello");
    let forTeam = true;
    this.show(() =>
      machinesPanel({
        save: requireAdventure(),
        message,
        forTeam,
        button: this.panelButton,
        showFor: (team) => {
          forTeam = team;
          this.redraw?.();
        },
        buy: (moveId, price) => {
          message = clerk.buyMachine(moveId, price);
          this.redraw?.();
        },
      }),
    );
  }

  /** `screen` : un écran plein, sous ses onglets ; sans lui, une fenêtre qui finit par « Fermer ». */
  private show(render: () => HTMLElement[], screen: FullScreen | null = null): void {
    this.back = null;
    this.replaceEditor(null);
    this.pokedexNodes = null;
    this.teamView.list = null;
    this.teamView.sheet = null;
    this.body = null;
    this.screen = screen;
    this.element.className = screen === null ? "adv-panel" : "adv-panel adv-full";
    this.redraw = () => {
      const scrolled = this.scrollers().map((block) => block?.scrollTop ?? 0);
      renderPreservingFocus(this.element, () => {
        if (screen === null) {
          const close = this.closeButton(story("panel.close"));
          close.dataset.navLast = "";
          this.element.replaceChildren(...render(), close);
        } else {
          const body = el("div", "adv-full-body");
          this.body = body;
          body.append(...render());
          this.element.replaceChildren(this.header(screen), body);
        }
        this.element.hidden = false;
        for (const [index, block] of this.scrollers().entries()) {
          if (block !== null) {
            block.scrollTop = scrolled[index] ?? 0;
          }
        }
      });
      // Un panneau qui s'ouvre (ou un contrôle disparu) : le focus va à son contenu, sinon en haut.
      if (!this.element.contains(document.activeElement)) {
        const controls = focusableWithin(this.element);
        const first =
          controls.find(
            ({ dataset }) => screen !== null && dataset.testid === FOCUS_ON_OPEN[screen],
          ) ?? controls[0];
        if (first !== undefined) {
          focusFromScript(first);
        }
      }
    };
    this.redraw();
  }

  /** Ce qui garde son défilement au re-rendu. */
  private scrollers(): readonly (HTMLElement | null)[] {
    return [this.teamView.list, this.teamView.sheet, this.body];
  }

  /** Une action sur la partie elle-même ; sur téléphone, son icône seule. */
  private fileButton(icon: PixelIcon, label: string, run: () => void): HTMLButtonElement {
    const button = this.button("", run, `adv-${icon}`);
    button.className = "tb-btn adv-file";
    button.dataset.variant = "ghost";
    button.title = label;
    button.ariaLabel = label;
    const text = el("span");
    text.textContent = label;
    button.append(pixelIcon(icon), text);
    return button;
  }

  /** La barre des écrans pleins : retour à la carte, onglets, argent. */
  private header(screen: FullScreen): HTMLElement {
    const header = el("div", "scr-header adv-full-header");
    const money = el("span", "adv-money");
    money.textContent = story("settings.price", { price: requireAdventure().money });
    const back = this.closeButton(story("panel.toMap"));
    back.className = "tb-btn";
    back.dataset.variant = "ghost";
    header.append(back);
    for (const other of this.screens()) {
      const tab = this.button(SCREEN_LABELS[other](), () => this.open(other), `adv-tab-${other}`);
      tab.className = "tb-btn";
      tab.ariaPressed = String(other === screen);
      if (other !== screen) {
        tab.dataset.variant = "ghost";
      }
      header.append(tab);
    }
    header.append(el("span", "scr-header-spacer"), money);
    if (screen === "team") {
      header.append(
        this.fileButton("save", story("menu.save"), () => updateAdventure(() => undefined)),
        this.fileButton("export", story("menu.export"), () => this.actions.exportSave()),
        this.fileButton("quit", story("menu.quit"), () => this.actions.quit()),
      );
    }
    return header;
  }

  private closeButton(label: string): HTMLButtonElement {
    return this.button(label, () => this.close(), "adv-panel-close");
  }

  private change(edit: Parameters<typeof updateAdventure>[0]): void {
    updateAdventure(edit);
    this.redraw?.();
  }

  private title(text: string): HTMLElement {
    const node = el("h2");
    node.textContent = text;
    return node;
  }

  private subtitle(text: string): HTMLElement {
    const node = el("h3");
    node.textContent = text;
    return node;
  }

  private note(text: string): HTMLElement {
    const node = el("small");
    node.textContent = text;
    return node;
  }

  private readonly panelButton: PanelButton = (label, run, testid) =>
    this.button(label, run, testid);

  private button(label: string, run: () => void, testid: string): HTMLButtonElement {
    const button = el("button");
    button.type = "button";
    button.dataset.testid = testid;
    button.textContent = label;
    button.addEventListener("click", run);
    return button;
  }
}

const SCREEN_LABELS: Readonly<Record<FullScreen, () => string>> = {
  team: () => story("menu.team"),
  box: () => story("panel.box"),
  bag: () => story("menu.bag"),
  pokedex: () => story("menu.pokedex"),
  world: () => story("menu.world"),
};

function focusFirst(block: HTMLElement | undefined): void {
  if (block !== undefined) {
    focusableWithin(block)[0]?.focus();
  }
}

/** Le contrôle choisi d'un bloc, sinon le premier. */
function focusChosen(block: HTMLElement): void {
  const controls = focusableWithin(block);
  (controls.find(({ ariaPressed }) => ariaPressed === "true") ?? controls[0])?.focus();
}

function findOwned({ team, box }: AdventureSave, uid: string) {
  return [...team, ...box].find((owned) => owned.uid === uid);
}
