import { getLegalMoves } from "@pokemon-tactic/data";
import { getPortraitUrl } from "../../team/portrait-sheet";
import { getMoveInfo } from "../../team/team-builder-data";
import { el } from "../../ui/dom/screens/elements";
import type { AdventureSave } from "../campaign/adventure-save";
import { machinePrice, machinesForSale, ownedMachines } from "../campaign/team-moves";
import { moveSummary } from "./moves-panel";
import { story } from "./story-text";

interface MachinesPanel {
  readonly save: AdventureSave;
  readonly message: string;
  /** Seulement celles que quelqu'un de l'équipe sait apprendre ; faux : toutes. */
  readonly forTeam: boolean;
  readonly button: (label: string, run: () => void, testid: string) => HTMLButtonElement;
  readonly showFor: (forTeam: boolean) => void;
  readonly buy: (moveId: string, price: number) => void;
}

/** Les CT que vend la région, par type puis par puissance, avec qui les apprend dans l'équipe. */
export function machinesPanel(panel: MachinesPanel): HTMLElement[] {
  const { save, button } = panel;
  const title = el("h2");
  title.textContent = story("menu.machines");
  const help = el("small");
  help.textContent = `${panel.message} · ${story("panel.money", { amount: save.money })}`;

  const tabs = el("div", "adv-move-tabs");
  for (const [forTeam, label] of [
    [true, story("machines.forTeam")],
    [false, story("machines.all")],
  ] as const) {
    const choice = button(label, () => panel.showFor(forTeam), "adv-machines-tab");
    choice.ariaPressed = String(panel.forTeam === forTeam);
    tabs.append(choice);
  }

  const owned = new Set(ownedMachines(save));
  const [lead] = save.team;
  const species = lead?.species ?? "";
  const rows = machinesForSale(save)
    .map((moveId) => ({
      moveId,
      info: getMoveInfo(moveId, species),
      learners: save.team.filter((pokemon) => getLegalMoves(pokemon.species).has(moveId)),
    }))
    .filter(({ learners }) => !panel.forTeam || learners.length > 0)
    .sort(
      (one, other) =>
        (one.info?.type ?? "").localeCompare(other.info?.type ?? "") ||
        (one.info?.power ?? 0) - (other.info?.power ?? 0),
    );

  const list = el("div", "adv-move-list");
  if (rows.length === 0) {
    const none = el("small");
    none.textContent = story("machines.none");
    list.append(none);
  }
  for (const { moveId, info, learners } of rows) {
    const price = machinePrice(info?.power ?? null);
    const isOwned = owned.has(moveId);
    const canBuy = !isOwned && price <= save.money;
    const choice = button("", () => canBuy && panel.buy(moveId, price), "adv-machine");
    choice.dataset.move = moveId;
    // Pas `disabled` : la CT tout juste achetée garde le focus, à la manette comme au clavier.
    choice.ariaDisabled = String(!canBuy);
    const faces = el("span", "adv-machine-learners");
    for (const pokemon of learners) {
      const face = document.createElement("img");
      face.src = getPortraitUrl(pokemon.species);
      face.alt = "";
      faces.append(face);
    }
    const [name, ...details] = moveSummary({ species }, { moveId });
    const cost = el("small", "adv-machine-price");
    cost.textContent = isOwned ? story("machines.owned") : story("settings.price", { price });
    choice.append(...(name === undefined ? [] : [name]), faces, ...details, cost);
    list.append(choice);
  }
  return [title, help, tabs, list];
}
