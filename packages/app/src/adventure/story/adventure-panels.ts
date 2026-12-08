import { ADVENTURE_ITEMS, type AdventureItemId, isAdventureItemId } from "@pokemon-tactic/core";
import { getMoveName, getPokemonName } from "@pokemon-tactic/data";
import { getLanguage } from "../../i18n";
import { getPortraitUrl } from "../../team/portrait-sheet";
import { el } from "../../ui/dom/screens/elements";
import { maxHpOf, type OwnedPokemon } from "../campaign/adventure-save";
import { requireAdventure, updateAdventure } from "../campaign/adventure-store";
import { adventureItemIcons } from "../dialogue/sprite-sheet";
import { badgeName, itemName, story } from "./story-text";

const TEAM_SIZE = 6;

/**
 * Les panneaux de l'Aventure (plan 255) par-dessus la carte : Équipe et PC, Sac, Boutique. Un seul
 * ouvert à la fois ; chaque action réécrit la sauvegarde et redessine le panneau.
 */
export class AdventurePanels {
  readonly element: HTMLElement;
  private redraw: (() => void) | null = null;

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
  }

  /** Le menu de la carte (retour de recette du 2026-12-08) : Équipe, Sac, puis la sauvegarde. */
  main(exportSave: () => void): void {
    this.show(() => [
      this.title(story("menu.main")),
      this.button(story("menu.team"), () => this.team()),
      this.button(story("menu.bag"), () => this.bag()),
      this.button(story("menu.export"), exportSave),
    ]);
  }

  team(): void {
    this.show(() => {
      const save = requireAdventure();
      const nodes: HTMLElement[] = [this.title(story("menu.team"))];
      save.team.forEach((pokemon, index) => {
        const actions: HTMLButtonElement[] = [];
        if (index > 0) {
          actions.push(
            this.button("▲", () => this.change((draft) => swap(draft.team, index, index - 1))),
          );
        }
        // Le dernier Pokémon debout reste dans l'équipe : sinon une équipe toute K.O. traverserait tout.
        const lastStanding =
          pokemon.currentHp > 0 && save.team.filter((member) => member.currentHp > 0).length === 1;
        if (save.team.length > 1 && !lastStanding) {
          actions.push(
            this.button(story("panel.toBox"), () =>
              this.change((draft) => {
                const [moved] = draft.team.splice(index, 1);
                if (moved !== undefined) {
                  draft.box.push(moved);
                }
              }),
            ),
          );
        }
        nodes.push(pokemonRow(pokemon, actions));
      });
      const boxTitle = el("h2");
      boxTitle.textContent = story("panel.box");
      nodes.push(boxTitle);
      if (save.box.length === 0) {
        nodes.push(this.note(story("panel.empty")));
      }
      save.box.forEach((pokemon, index) => {
        const toTeam = this.button(story("panel.toTeam"), () =>
          this.change((draft) => {
            const [moved] = draft.box.splice(index, 1);
            if (moved !== undefined) {
              draft.team.push(moved);
            }
          }),
        );
        toTeam.disabled = save.team.length >= TEAM_SIZE;
        nodes.push(pokemonRow(pokemon, [toTeam]));
      });
      return nodes;
    });
  }

  bag(): void {
    this.show(() => {
      const save = requireAdventure();
      const nodes: HTMLElement[] = [
        this.title(story("menu.bag")),
        this.note(
          `${story("panel.money", { amount: save.money })} · ${story("panel.badges", { count: save.badges.length })}`,
        ),
      ];
      const owned = Object.entries(save.bag).filter(
        (entry): entry is [AdventureItemId, number] =>
          isAdventureItemId(entry[0]) && (entry[1] ?? 0) > 0,
      );
      if (owned.length === 0) {
        nodes.push(this.note(story("panel.empty")));
      }
      for (const [itemId, count] of owned) {
        nodes.push(itemRow(itemId, `× ${count}`, []));
      }
      if (save.keyItems.length > 0 || save.badges.length > 0) {
        const keyTitle = el("h2");
        keyTitle.textContent = story("panel.keyItems");
        nodes.push(keyTitle);
        for (const key of save.keyItems) {
          nodes.push(itemRow(key, "", []));
        }
        for (const badge of save.badges) {
          nodes.push(iconRow(badge, badgeName(badge), "", []));
        }
      }
      return nodes;
    });
  }

  shop(items: readonly AdventureItemId[], buy: (itemId: AdventureItemId) => string): void {
    let message = story("clerk.hello");
    this.show(() => {
      const save = requireAdventure();
      const nodes: HTMLElement[] = [
        this.title(story("menu.shop")),
        this.note(`${message} · ${story("panel.money", { amount: save.money })}`),
      ];
      for (const itemId of items) {
        const price = ADVENTURE_ITEMS[itemId].price;
        const button = this.button(story("panel.buy", { price }), () => {
          message = buy(itemId);
          this.redraw?.();
        });
        button.disabled = save.money < price;
        nodes.push(itemRow(itemId, `× ${save.bag[itemId] ?? 0}`, [button]));
      }
      return nodes;
    });
  }

  private show(render: () => HTMLElement[]): void {
    this.redraw = () => {
      const focusedIndex = [...this.element.querySelectorAll("button")].indexOf(
        document.activeElement as HTMLButtonElement,
      );
      this.element.replaceChildren(
        ...render(),
        this.button(story("panel.close"), () => this.close()),
      );
      this.element.hidden = false;
      const buttons = [...this.element.querySelectorAll("button")];
      (buttons[Math.min(Math.max(0, focusedIndex), buttons.length - 1)] ?? buttons[0])?.focus();
    };
    this.redraw();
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

  private note(text: string): HTMLElement {
    const node = el("small");
    node.textContent = text;
    return node;
  }

  private button(label: string, run: () => void): HTMLButtonElement {
    const button = el("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", run);
    return button;
  }
}

function swap<T>(list: T[], a: number, b: number): void {
  const first = list[a];
  const second = list[b];
  if (first !== undefined && second !== undefined) {
    list[a] = second;
    list[b] = first;
  }
}

function pokemonRow(pokemon: OwnedPokemon, actions: readonly HTMLElement[]): HTMLElement {
  const row = el("div", "adv-row");
  const portrait = document.createElement("img");
  portrait.src = getPortraitUrl(pokemon.species);
  portrait.alt = "";
  const body = el("div", "adv-grow");
  const name = el("div");
  const maxHp = maxHpOf(pokemon);
  name.textContent = `${getPokemonName(pokemon.species, getLanguage())} · ${story("panel.level", { level: pokemon.level })} · ${pokemon.currentHp}/${maxHp}`;
  const bar = el("div", "adv-hp");
  const fill = el("span");
  // Largeur calculée à l'exécution (PV actuels) : impossible à poser en CSS.
  fill.style.width = `${Math.round((100 * pokemon.currentHp) / Math.max(1, maxHp))}%`;
  bar.append(fill);
  const moves = el("small");
  moves.textContent = pokemon.moveIds.map((id) => getMoveName(id, getLanguage())).join(" · ");
  body.append(name, bar, moves);
  row.append(portrait, body, ...actions);
  return row;
}

function itemRow(itemId: string, detail: string, actions: readonly HTMLElement[]): HTMLElement {
  return iconRow(itemId, itemName(itemId), detail, actions);
}

function iconRow(
  iconId: string,
  label: string,
  detail: string,
  actions: readonly HTMLElement[],
): HTMLElement {
  const row = el("div", "adv-row");
  const icon = document.createElement("img");
  icon.alt = "";
  const url = adventureItemIcons.url(iconId);
  if (url === null) {
    icon.hidden = true;
  } else {
    icon.src = url;
  }
  const body = el("div", "adv-grow");
  body.textContent = label;
  const count = el("small");
  count.textContent = detail;
  row.append(icon, body, count, ...actions);
  return row;
}
