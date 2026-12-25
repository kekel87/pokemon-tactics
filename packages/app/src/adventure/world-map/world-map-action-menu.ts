import { focusableWithin } from "../../input/focus-navigation";
import { ScreenDirection } from "../../input/input-router";
import { el } from "../../ui/dom/screens/elements";
import { questMarkSvg } from "./quest-bubble";

/** Une entrée du menu d'actions ; sans `run`, elle est grisée. */
export interface WorldMapActionItem {
  readonly label: string;
  readonly run?: () => void;
  /** L'action fait avancer la trame : en jaune, marquée d'un « ! ». */
  readonly quest?: boolean;
}

/**
 * Le menu d'actions d'un endroit de la carte (façon Final Fantasy Tactics, repris de la P10), en DOM
 * par-dessus le canvas. Navigable aux flèches, à la croix et à la souris ; il se ferme par Échap, le
 * bouton retour de la manette ou un clic sur la carte (pas de bouton « Fermer », retour de recette).
 */
export class WorldMapActionMenu {
  readonly element: HTMLElement;
  private restoreFocus: HTMLElement | null = null;

  constructor(private readonly host: HTMLElement) {
    this.element = el("div", "wm-menu", "world-map-action-menu");
    this.element.setAttribute("role", "menu");
    this.element.hidden = true;
    host.append(this.element);
  }

  get isOpen(): boolean {
    return !this.element.hidden;
  }

  /** Ouvre le menu près de `anchor` (pixels CSS relatifs à l'hôte), ou au centre. */
  open(
    anchor: { x: number; y: number } | null,
    title: string,
    subtitle: string,
    items: readonly WorldMapActionItem[],
  ): void {
    const menu = this.element;
    menu.replaceChildren();
    const head = el("h2", "wm-menu-title");
    head.textContent = title;
    const small = el("small");
    small.textContent = subtitle;
    head.append(small);
    menu.append(head);
    for (const item of items) {
      const button = el("button", "wm-menu-item", "world-map-action");
      button.type = "button";
      button.setAttribute("role", "menuitem");
      button.textContent = item.label;
      if (item.quest === true) {
        button.dataset.quest = "";
        button.append(questMarkSvg("wm-menu-quest"));
      }
      const run = item.run;
      if (run) {
        button.addEventListener("click", () => {
          this.close();
          run();
        });
      } else {
        button.disabled = true;
      }
      menu.append(button);
    }
    const active = document.activeElement;
    this.restoreFocus = active instanceof HTMLElement && !menu.contains(active) ? active : null;
    menu.hidden = false;
    // Mesuré depuis le coin : à la place de la fois d'avant, le bord droit replierait les longs libellés.
    menu.style.left = "0";
    menu.style.top = "0";
    const hostBox = this.host.getBoundingClientRect();
    // L'hôte peut être mis à l'échelle (calque de la carte en 4K) : l'ancre arrive en pixels
    // d'écran, la position se pose en pixels de l'hôte.
    const scale = this.host.offsetWidth > 0 ? hostBox.width / this.host.offsetWidth : 1;
    const hostWidth = hostBox.width / scale;
    const hostHeight = hostBox.height / scale;
    const x = (anchor?.x ?? hostBox.width / 2) / scale;
    const y = (anchor?.y ?? hostBox.height / 2) / scale;
    const width = menu.offsetWidth;
    const height = menu.offsetHeight;
    // Position calculée à l'exécution (près du nœud ou du pointeur) : impossible à poser en CSS.
    menu.style.left = `${Math.max(8, Math.min(hostWidth - width - 8, x + 12))}px`;
    menu.style.top = `${Math.max(8, Math.min(hostHeight - height - 8, y - 10))}px`;
    focusableWithin(menu)[0]?.focus();
  }

  close(): void {
    if (!this.isOpen) {
      return;
    }
    this.element.hidden = true;
    this.element.replaceChildren();
    const restore = this.restoreFocus;
    this.restoreFocus = null;
    if (restore?.isConnected) {
      restore.focus();
    } else if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  /** Haut / bas parcourent les entrées actives, sans boucler ; gauche / droite n'ont rien à faire. */
  focusMove(direction: ScreenDirection): void {
    const controls = focusableWithin(this.element);
    if (controls.length === 0) {
      return;
    }
    const active = document.activeElement;
    const index = active instanceof HTMLElement ? controls.indexOf(active) : -1;
    if (index === -1) {
      controls[0]?.focus();
      return;
    }
    if (direction === ScreenDirection.Up) {
      controls[Math.max(0, index - 1)]?.focus();
    } else if (direction === ScreenDirection.Down) {
      controls[Math.min(controls.length - 1, index + 1)]?.focus();
    }
  }
}
