import {
  ADVENTURE_ITEMS,
  type AdventureItemEffect,
  AdventureItemEffectKind,
  AdventureItemId,
  experienceForLevel,
  type HeldItemId,
  isAdventureItemId,
  MAX_LEVEL,
  PokemonGender,
} from "@pokemon-tactic/core";
import {
  adventureSpecies,
  BICYCLE,
  badgesOf,
  getMoveName,
  getPokemonName,
  getTypeName,
  itemEvolutionOf,
  loadData,
  type ObedienceStep,
} from "@pokemon-tactic/data";
import { createTypeChip, GENDER_SYMBOL } from "@pokemon-tactic/ui-dom";
import { getLanguage, t } from "../../i18n";
import { focusableWithin, focusInDirection } from "../../input/focus-navigation";
import { ScreenDirection } from "../../input/input-router";
import { getTypeIconUrl } from "../../team/asset-paths";
import { getItemIconUrl } from "../../team/item-icon-sheet";
import { getPortraitUrl } from "../../team/portrait-sheet";
import { focusFromScript, renderPreservingFocus } from "../../ui/dom/preserve-focus";
import { el } from "../../ui/dom/screens/elements";
import {
  ADVENTURE_TEAM_SIZE,
  type AdventureSave,
  maxHpOf,
  type OwnedPokemon,
  raiseInTeam,
} from "../campaign/adventure-save";
import { requireAdventure, updateAdventure } from "../campaign/adventure-store";
import {
  carriedMegaStones,
  giveMegaStone,
  isMegaStone,
  MEGA_STONE_PRICE,
  otherMegaStone,
} from "../campaign/mega-stones";
import { missingObedience } from "../campaign/obedience";
import { experienceProgress } from "../campaign/outcome-rewards";
import { type PokedexEntry, PokedexStatus, regionPokedex } from "../campaign/pokedex";
import { teachMove } from "../campaign/team-moves";
import { buyAbility, buyNature, buySpecialMove, buyStatSpread } from "../campaign/team-settings";
import { adventureItemIcons } from "../dialogue/sprite-sheet";
import { machinesPanel } from "./machines-panel";
import { type MovesView, movesPanel } from "./moves-panel";
import { regionalStory } from "./regional-text";
import { regionOf } from "./regions";
import { type SettingsView, settingsPanel } from "./settings-panel";
import { badgeName, itemName, story } from "./story-text";
import { hasKeyItem, KeyItem } from "./storyline";

/** Le vendeur : chaque achat rend ce qu'il répond. */
interface ShopClerk {
  buy(itemId: AdventureItemId): string;
  buyMegaStone(stone: HeldItemId): string;
}

interface MachineClerk {
  buyMachine(moveId: string, price: number): string;
}

/** Ce que le menu de la carte fait hors des panneaux. */
interface MenuActions {
  exportSave(): void;
  evolve(uid: string, itemId: AdventureItemId): void;
}

/**
 * Les panneaux de l'Aventure (plan 255) par-dessus la carte : Équipe et PC, Sac, Pokédex, Boutique. Un seul
 * ouvert à la fois ; chaque action réécrit la sauvegarde et redessine le panneau.
 */
export class AdventurePanels {
  readonly element: HTMLElement;
  private redraw: (() => void) | null = null;
  /** Le « Retour » du panneau ouvert, quand il en a un. */
  private back: (() => void) | null = null;
  private pokedexGrid: HTMLElement | null = null;
  private actions: MenuActions | null = null;

  constructor(host: HTMLElement) {
    this.element = el("div", "adv-panel", "adventure-panel");
    this.element.hidden = true;
    host.append(this.element);
    void adventureItemIcons.load().catch(() => undefined);
  }

  get isOpen(): boolean {
    return !this.element.hidden;
  }

  close(): void {
    this.element.hidden = true;
    this.element.replaceChildren();
    this.redraw = null;
    this.back = null;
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
    // ← → suivent la rangée du Pokédex : au bout, rien, plutôt qu'un saut sur « Fermer » ou la rangée du dessus.
    const sideways = direction === ScreenDirection.Left || direction === ScreenDirection.Right;
    const tiles = [...(this.pokedexGrid?.children ?? [])];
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
    }
  }

  /** Le menu de la carte (retour de recette du 2026-12-08) : Équipe, Sac, Pokédex, sauvegarde. */
  main(actions: MenuActions): void {
    this.actions = actions;
    this.show(() => [
      this.title(story("menu.main")),
      this.button(story("menu.team"), () => this.team(), "adv-menu-team"),
      this.button(story("menu.bag"), () => this.bag(), "adv-menu-bag"),
      ...(hasKeyItem(requireAdventure(), KeyItem.Pokedex)
        ? [this.button(story("menu.pokedex"), () => this.pokedex(), "adv-menu-pokedex")]
        : []),
      this.button(story("menu.export"), actions.exportSave, "adv-menu-export"),
    ]);
  }

  team(): void {
    this.show(() => {
      const save = requireAdventure();
      const nodes: HTMLElement[] = [this.title(story("menu.team"))];
      const teamGrid = el("div", "adv-team");
      nodes.push(teamGrid);
      const megaStones = carriedMegaStones(save);
      save.team.forEach((pokemon, index) => {
        const actions: HTMLButtonElement[] = [
          this.movesButton(pokemon.uid),
          this.settingsButton(pokemon.uid),
        ];
        if (index > 0) {
          actions.push(
            this.button(
              "▲",
              () => this.change((draft) => raiseInTeam(draft, index)),
              "adv-team-up",
            ),
          );
        }
        // Le dernier Pokémon debout reste dans l'équipe : sinon une équipe toute K.O. traverserait tout.
        const lastStanding =
          pokemon.currentHp > 0 && save.team.filter((member) => member.currentHp > 0).length === 1;
        if (save.team.length > 1 && !lastStanding) {
          actions.push(
            this.button(
              story("panel.toBox"),
              () =>
                this.change((draft) => {
                  const [moved] = draft.team.splice(index, 1);
                  if (moved !== undefined) {
                    draft.box.push(moved);
                  }
                }),
              "adv-team-to-box",
            ),
          );
        }
        const stone = megaStones.get(pokemon.uid);
        const otherStone = otherMegaStone(save, pokemon);
        const swaps =
          otherStone === undefined
            ? []
            : [
                this.button(
                  story("panel.takeStone", { item: itemName(otherStone) }),
                  () => this.change((draft) => giveMegaStone(draft, pokemon.uid, otherStone)),
                  "adv-team-stone",
                ),
              ];
        teamGrid.append(
          pokemonCard(pokemon, actions, stone === undefined ? undefined : stoneRow(stone, swaps)),
        );
      });
      nodes.push(this.subtitle(story("panel.box")));
      if (save.box.length === 0) {
        nodes.push(this.note(story("panel.empty")));
      }
      const boxGrid = el("div", "adv-team");
      nodes.push(boxGrid);
      save.box.forEach((pokemon, index) => {
        const toTeam = this.button(
          story("panel.toTeam"),
          () =>
            this.change((draft) => {
              const [moved] = draft.box.splice(index, 1);
              if (moved !== undefined) {
                draft.team.push(moved);
              }
            }),
          "adv-box-to-team",
        );
        toTeam.disabled = save.team.length >= ADVENTURE_TEAM_SIZE;
        boxGrid.append(
          pokemonCard(pokemon, [
            this.movesButton(pokemon.uid),
            this.settingsButton(pokemon.uid),
            toTeam,
          ]),
        );
      });
      return nodes;
    });
  }

  /** L'Équipe, sur le bouton par lequel le joueur en était parti. */
  private backToTeam(uid: string, testid: string): void {
    this.team();
    const { team, box } = requireAdventure();
    const rank = [...team, ...box].findIndex((owned) => owned.uid === uid);
    focusableWithin(this.element)
      .filter((control) => control.dataset.testid === testid)
      [rank]?.focus();
  }

  private movesButton(uid: string): HTMLButtonElement {
    return this.button(story("moves.moves"), () => this.moves(uid), "adv-team-moves");
  }

  /** Les attaques d'un Pokémon de l'équipe ou du PC (plan 347). */
  private moves(uid: string): void {
    const view: MovesView = { tab: "level", slot: 0 };
    const back = () => this.backToTeam(uid, "adv-team-moves");
    this.show(() => {
      const save = requireAdventure();
      const pokemon = [...save.team, ...save.box].find((owned) => owned.uid === uid);
      if (pokemon === undefined) {
        return [];
      }
      return movesPanel({
        save,
        pokemon,
        view,
        button: (label, run, testid) => this.button(label, run, testid),
        changeView: (change) => {
          Object.assign(view, change);
          this.redraw?.();
        },
        teach: (moveId) => this.change((draft) => teachMove(draft, uid, view.slot, moveId)),
        buy: (moveId) => this.change((draft) => buySpecialMove(draft, uid, view.slot, moveId)),
        back,
      });
    });
    this.back = back;
  }

  private settingsButton(uid: string): HTMLButtonElement {
    return this.button(story("settings.settings"), () => this.settings(uid), "adv-team-settings");
  }

  /** Les réglages payants d'un Pokémon de l'équipe ou du PC (plan 347). */
  private settings(uid: string): void {
    const find = (save: AdventureSave) =>
      [...save.team, ...save.box].find((owned) => owned.uid === uid);
    const view: SettingsView = {
      tab: "statPoints",
      spread: find(requireAdventure())?.statSpread ?? {},
    };
    const back = () => this.backToTeam(uid, "adv-team-settings");
    this.show(() => {
      const save = requireAdventure();
      const pokemon = find(save);
      if (pokemon === undefined) {
        return [];
      }
      return settingsPanel({
        save,
        pokemon,
        view,
        button: (label, run, testid) => this.button(label, run, testid),
        changeView: (change) => {
          Object.assign(view, change);
          this.redraw?.();
        },
        setStatSpread: (spread) => this.change((draft) => buyStatSpread(draft, uid, spread)),
        setNature: (nature) => this.change((draft) => buyNature(draft, uid, nature)),
        setAbility: (slot) => this.change((draft) => buyAbility(draft, uid, slot)),
        back,
      });
    });
    this.back = back;
  }

  bag(): void {
    this.show(() => {
      const save = requireAdventure();
      const nodes: HTMLElement[] = [
        this.title(story("menu.bag")),
        this.note(story("panel.money", { amount: save.money })),
      ];
      const owned = Object.entries(save.bag).filter(
        (entry): entry is [AdventureItemId, number] =>
          isAdventureItemId(entry[0]) && (entry[1] ?? 0) > 0,
      );
      // Le Pokédex a son entrée au menu, la Bicyclette son bouton sur la carte : ils ne sont pas rangés au Sac.
      const keyItems = save.keyItems.filter(
        (key) => key !== KeyItem.Pokedex && key !== BICYCLE && !isMegaStone(key),
      );
      const megaStones = save.keyItems.filter(isMegaStone);
      if (owned.length === 0 && keyItems.length === 0) {
        nodes.push(this.note(story("panel.empty")));
      }
      const sections: readonly [string, AdventureItemEffectKind[]][] = [
        [story("panel.healItems"), [AdventureItemEffectKind.Heal, AdventureItemEffectKind.Cure]],
        [story("panel.balls"), [AdventureItemEffectKind.Ball]],
        [story("panel.evolutionItems"), [AdventureItemEffectKind.Evolve]],
      ];
      for (const [title, kinds] of sections) {
        const items = owned.filter(([itemId]) =>
          kinds.includes(ADVENTURE_ITEMS[itemId].effect.kind),
        );
        if (items.length > 0) {
          nodes.push(this.subtitle(title));
          for (const [itemId, count] of items) {
            const use =
              ADVENTURE_ITEMS[itemId].effect.kind === AdventureItemEffectKind.Evolve
                ? [this.button(story("panel.use"), () => this.chooseTarget(itemId), "adv-item-use")]
                : [];
            nodes.push(itemRow(itemId, `× ${count}`, use));
          }
        }
      }
      if (keyItems.length > 0) {
        nodes.push(this.subtitle(story("panel.keyItems")));
        for (const key of keyItems) {
          nodes.push(iconRow(adventureItemIcons.url(keyItemIcon(key)), itemName(key), "", []));
        }
      }
      if (megaStones.length > 0) {
        nodes.push(this.subtitle(story("panel.megaStones")));
        for (const stone of megaStones) {
          nodes.push(iconRow(getItemIconUrl(stone), itemName(stone), "", []));
        }
      }
      nodes.push(this.subtitle(regionalStory(save, "panel.badgeCase")));
      nodes.push(badgeCase(save));
      return nodes;
    });
  }

  /** L'en-tête, avec les compteurs et « Fermer », reste en place ; seule la liste défile. */
  pokedex(): void {
    this.show(() => {
      const entries = regionPokedex(requireAdventure());
      const caught = entries.filter((entry) => entry.status === PokedexStatus.Caught);
      const known = entries.filter((entry) => entry.status !== PokedexStatus.Unknown);
      const heading = el("div", "adv-grow");
      heading.append(
        this.title(story("menu.pokedex")),
        this.note(
          story("panel.pokedex", {
            seen: known.length,
            caught: caught.length,
            total: entries.length,
          }),
        ),
      );
      const head = el("div", "adv-pokedex-head");
      head.append(heading, this.closeButton());
      const list = el("ul", "adv-pokedex", "adventure-pokedex");
      list.append(...entries.map(pokedexTile));
      this.pokedexGrid = list;
      return [head, list];
    }, false);
  }

  /** Sur quel Pokémon de l'équipe donner l'objet d'évolution. */
  private chooseTarget(itemId: AdventureItemId): void {
    const back = () => this.bag();
    this.show(() => {
      const save = requireAdventure();
      const nodes: HTMLElement[] = [this.title(story("panel.useOn", { item: itemName(itemId) }))];
      const grid = el("div", "adv-team");
      for (const pokemon of save.team) {
        const evolution = itemEvolutionOf(pokemon, itemId);
        const pick = this.button(
          evolution === undefined
            ? story("panel.noEffect")
            : getPokemonName(evolution.to, getLanguage()),
          () => {
            this.close();
            this.actions?.evolve(pokemon.uid, itemId);
          },
          "adv-evolve-target",
        );
        pick.disabled = evolution === undefined;
        grid.append(pokemonCard(pokemon, [pick]));
      }
      nodes.push(grid, this.button(story("panel.back"), back, "adv-panel-back"));
      return nodes;
    });
    this.back = back;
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
        button: (label, run, testid) => this.button(label, run, testid),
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

  /** `closeAtEnd` à faux : le panneau pose lui-même son « Fermer ». */
  private show(render: () => HTMLElement[], closeAtEnd = true): void {
    this.back = null;
    this.redraw = () => {
      renderPreservingFocus(this.element, () => {
        this.element.replaceChildren(...render());
        if (closeAtEnd) {
          const close = this.closeButton();
          close.dataset.navLast = "";
          this.element.append(close);
        }
        this.element.hidden = false;
      });
      // Un panneau qui s'ouvre (ou un contrôle disparu) : le focus va au premier arrêt, en haut.
      if (!this.element.contains(document.activeElement)) {
        const first = focusableWithin(this.element)[0];
        if (first !== undefined) {
          focusFromScript(first);
        }
      }
    };
    this.redraw();
  }

  private closeButton(): HTMLButtonElement {
    return this.button(story("panel.close"), () => this.close(), "adv-panel-close");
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

  /** `testid` : la famille du bouton, par laquelle le focus survit au re-rendu. */
  private button(label: string, run: () => void, testid: string): HTMLButtonElement {
    const button = el("button");
    button.type = "button";
    button.dataset.testid = testid;
    button.textContent = label;
    button.addEventListener("click", run);
    return button;
  }
}

/**
 * Une case du Pokédex. Focalisable sans être un bouton : les flèches et la manette parcourent la
 * liste et la font défiler.
 */
function pokedexTile({ dexNumber, species, status }: PokedexEntry): HTMLElement {
  const tile = el("li", "adv-pokedex-tile", "adv-pokedex-entry");
  tile.tabIndex = 0;
  tile.dataset.status = status;
  const number = el("small");
  number.textContent = String(dexNumber).padStart(3, "0");
  const known = status !== PokedexStatus.Unknown;
  const name = el("strong");
  name.textContent = known ? getPokemonName(species, getLanguage()) : "???";
  tile.append(number, known ? portraitImage(species) : el("span", "adv-pokedex-portrait"), name);
  if (status === PokedexStatus.Caught) {
    const mark = el("span", "adv-pokedex-mark");
    mark.textContent = `✓ ${story("panel.caught")}`;
    tile.append(mark);
  }
  return tile;
}

function portraitImage(species: string): HTMLImageElement {
  const portrait = el("img", "adv-pokedex-portrait");
  portrait.src = getPortraitUrl(species);
  portrait.alt = "";
  return portrait;
}

/** La Méga-Gemme portée, et de quoi en changer. */
function stoneRow(stone: HeldItemId, swaps: readonly HTMLButtonElement[]): HTMLElement {
  const row = el("small", "adv-mega-stone", "adv-mega-stone");
  const icon = el("img");
  icon.src = getItemIconUrl(stone);
  icon.alt = "";
  const name = el("span");
  name.textContent = itemName(stone);
  row.append(icon, name, ...swaps);
  return row;
}

function pokemonCard(
  pokemon: OwnedPokemon,
  actions: readonly HTMLButtonElement[],
  stone?: HTMLElement,
): HTMLElement {
  const card = el("div", "adv-card");
  const maxHp = maxHpOf(pokemon);
  card.dataset.fainted = String(pokemon.currentHp <= 0);
  const portrait = document.createElement("img");
  portrait.src = getPortraitUrl(pokemon.species);
  portrait.alt = "";
  const head = el("div", "adv-card-head");
  const name = el("strong");
  name.textContent = getPokemonName(pokemon.species, getLanguage());
  const level = el("span");
  level.textContent = story("panel.level", { level: pokemon.level });
  const types = el("span", "adv-types");
  for (const type of loadData().pokemon.find((entry) => entry.id === pokemon.species)?.types ??
    []) {
    types.append(
      createTypeChip(type, getTypeName(type, getLanguage()), { iconUrl: getTypeIconUrl(type) }),
    );
  }
  head.append(name);
  if (pokemon.gender !== PokemonGender.Genderless) {
    const gender = el("span", "adv-gender", "adv-gender");
    gender.dataset.gender = pokemon.gender;
    gender.textContent = GENDER_SYMBOL[pokemon.gender];
    head.append(gender);
  }
  head.append(level, types);

  const hp = el("div", "adv-meter");
  const hpBar = gauge("adv-hp", pokemon.currentHp / Math.max(1, maxHp));
  const ratio = pokemon.currentHp / Math.max(1, maxHp);
  hpBar.dataset.level = ratio > 0.5 ? "high" : ratio > 0.2 ? "mid" : "low";
  const hpText = el("small");
  hpText.textContent =
    pokemon.currentHp <= 0 ? story("panel.fainted") : `${pokemon.currentHp}/${maxHp}`;
  hp.append(hpBar, hpText);

  const xpBar = gauge(
    "adv-xp",
    experienceProgress(pokemon.species, pokemon.level, pokemon.experience),
  );
  if (pokemon.level < MAX_LEVEL) {
    const next = experienceForLevel(
      adventureSpecies(pokemon.species).growthRate,
      pokemon.level + 1,
    );
    xpBar.title = story("panel.toNext", { amount: Math.max(0, next - pokemon.experience) });
  }

  const moves = el("div", "adv-moves");
  for (const moveId of pokemon.moveIds) {
    const type = loadData().moves.find((move) => move.id === moveId)?.type;
    const label = getMoveName(moveId, getLanguage());
    moves.append(type === undefined ? textChip(label) : createTypeChip(type, label));
  }

  const body = el("div", "adv-grow");
  body.append(head, hp, xpBar, moves);
  if (stone !== undefined) {
    body.append(stone);
  }
  const missing = missingObedience(requireAdventure(), pokemon);
  if (missing !== null) {
    const warning = el("small", "adv-warning", "adv-disobeys");
    warning.textContent = disobedienceWarning(missing);
    body.append(warning);
  }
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
function stopWithoutAction(row: HTMLElement, actions: readonly HTMLButtonElement[]): void {
  if (actions.every((action) => action.disabled)) {
    row.tabIndex = 0;
  }
}

/** Une jauge de 0 à 1 ; la largeur se calcule à l'exécution, impossible à poser en CSS. */
function gauge(className: string, fraction: number): HTMLElement {
  const bar = el("div", className);
  const fill = el("span");
  fill.style.width = `${Math.round(100 * Math.min(1, Math.max(0, fraction)))}%`;
  bar.append(fill);
  return bar;
}

function textChip(label: string): HTMLElement {
  const chip = el("span", "type-chip");
  chip.textContent = label;
  return chip;
}

/** Les badges de la région en cours ; ceux qui manquent restent en creux. */
function badgeCase(save: AdventureSave): HTMLElement {
  const row = el("div", "adv-badges");
  for (const badge of badgesOf(regionOf(save).story)) {
    const owned = save.badges.includes(badge);
    const slot = el("span", "adv-badge");
    slot.title = badgeName(badge);
    slot.dataset.owned = String(owned);
    const url = adventureItemIcons.url(badge);
    if (url !== null && owned) {
      const icon = document.createElement("img");
      icon.src = url;
      icon.alt = badgeName(badge);
      slot.append(icon);
    }
    row.append(slot);
  }
  return row;
}

function effectText(itemId: AdventureItemId, effect: AdventureItemEffect): string {
  switch (effect.kind) {
    case AdventureItemEffectKind.Heal:
      return story("panel.heals", { hp: effect.hp });
    case AdventureItemEffectKind.Cure:
      return story(`panel.cures.${effect.cures}`);
    case AdventureItemEffectKind.Ball:
      return itemId === AdventureItemId.MasterBall
        ? t("item.effect.sureCatch")
        : story("panel.catchRate", { bonus: effect.ballBonus });
    case AdventureItemEffectKind.Evolve:
      return story("panel.evolves");
  }
}

function itemRow(
  itemId: AdventureItemId,
  detail: string,
  actions: readonly HTMLButtonElement[],
): HTMLElement {
  return iconRow(
    adventureItemIcons.url(itemId),
    itemName(itemId),
    detail,
    actions,
    effectText(itemId, ADVENTURE_ITEMS[itemId].effect),
  );
}

/** L'icône d'un objet rare : toutes les CS partagent la même disquette. */
export function keyItemIcon(key: string): string {
  return key.startsWith("hm-") ? "hm" : key;
}

function iconRow(
  url: string | null,
  label: string,
  detail: string,
  actions: readonly HTMLButtonElement[],
  description?: string,
): HTMLElement {
  const row = el("div", "adv-row");
  const icon = document.createElement("img");
  icon.alt = "";
  if (url === null) {
    // La place de l'icône reste réservée : les libellés restent alignés.
    icon.dataset.missing = "";
  } else {
    icon.src = url;
  }
  const body = el("div", "adv-grow");
  body.textContent = label;
  if (description !== undefined) {
    const hint = el("small");
    hint.textContent = description;
    body.append(el("br"), hint);
  }
  const count = el("small");
  count.textContent = detail;
  row.append(icon, body, count, ...actions);
  stopWithoutAction(row, actions);
  return row;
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
