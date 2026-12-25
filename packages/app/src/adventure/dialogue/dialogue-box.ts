import { ARMING_DELAY_MS, guardPress } from "@pokemon-tactic/ui-dom";
import { playJingle } from "../../audio/music-player";
import { getInputSystem, InputSource, ScreenDirection } from "../../input";
import { el } from "../../ui/dom/screens/elements";
import { trainerPortraits } from "./sprite-sheet";

export interface DialogueLine {
  /** Id de portrait (`trainer-portraits.json`) ; absent : une ligne de narration sans visage. */
  portrait?: string;
  /** Nom affiché au-dessus du texte. */
  name?: string;
  text: string;
  /** Jingle du paquet de sons joué quand la ligne s'affiche (soin, objet obtenu). */
  jingle?: string;
}

/** Une carte d'un choix en fenêtre : image, nom, et un détail facultatif (les types d'un starter). */
export interface ChoiceCard {
  label: string;
  imageUrl: string;
  detail?: () => HTMLElement;
}

/** Lettres par seconde du texte qui défile. */
const TYPE_SPEED = 60;
/** Un choix (starter, oui/non) attend plus : il engage la partie et doit avoir été lu. */
const CHOICE_ARMING_DELAY_MS = 800;

/** L'espace d'avant « ? », « ! », « : », « ; » et celles des guillemets ne se coupent pas : le signe irait seul à la ligne. */
const bindPunctuation = (text: string): string =>
  text.replace(/ (?=[?!:;»])/g, "\u00a0").replace(/« /g, "«\u00a0");

/**
 * La boîte de dialogue de RPG de l'Aventure (plan 255) : portrait pixel art, nom, texte qui défile,
 * choix. On avance au clic ou au doigt n'importe où dans la boîte, à Entrée, à Espace ou à la croix (le
 * bouton « suivant » a le focus).
 * Promesses : `say` se résout quand le joueur valide, `choose` rend l'index choisi.
 */
export class DialogueBox {
  readonly element: HTMLElement;
  private readonly portrait: HTMLImageElement;
  private readonly name: HTMLElement;
  private readonly text: HTMLElement;
  private readonly actions: HTMLElement;
  /** La fenêtre des choix illustrés, posée au-dessus de la boîte (starter). */
  private readonly choiceWindow: HTMLElement;
  private typing: number | null = null;
  private finishTyping: (() => void) | null = null;
  private releaseInput: (() => void) | null = null;
  /** Le « ▶ » affiché, que toute la boîte vaut ; absent pendant un choix ou une saisie. */
  private next: HTMLButtonElement | null = null;
  private closedAt = Number.NEGATIVE_INFINITY;

  constructor(host: HTMLElement) {
    this.element = el("div", "adv-dialogue", "adventure-dialogue");
    this.element.hidden = true;
    this.portrait = document.createElement("img");
    this.portrait.className = "adv-dialogue-portrait";
    this.portrait.alt = "";
    const body = el("div", "adv-dialogue-body");
    this.name = el("div", "adv-dialogue-name");
    this.text = el("p", "adv-dialogue-text", "adventure-dialogue-text");
    this.actions = el("div", "adv-dialogue-actions");
    body.append(this.name, this.text, this.actions);
    this.element.append(this.portrait, body);
    // Un bouton arrête son propre clic : celui qui arrive ici est tombé à côté.
    this.element.addEventListener("click", () => {
      if (this.finishTyping === null) {
        this.next?.click();
      } else {
        this.finishTyping();
      }
    });
    this.choiceWindow = el("div", "adv-choice-window", "adventure-choice-window");
    this.choiceWindow.hidden = true;
    host.append(this.element, this.choiceWindow);
    void trainerPortraits.load().catch(() => undefined);
  }

  async say(line: DialogueLine): Promise<void> {
    await this.show(line);
    await new Promise<void>((resolve) => {
      const next = this.button("▶", () => resolve());
      next.classList.add("adv-dialogue-next");
      next.focus();
      this.next = next;
    });
  }

  async sayAll(lines: readonly DialogueLine[]): Promise<void> {
    for (const line of lines) {
      await this.say(line);
    }
  }

  async choose(line: DialogueLine, options: readonly string[]): Promise<number> {
    await this.show(line);
    return new Promise<number>((resolve) => {
      options.forEach((label, index) => {
        const button = this.button(label, () => resolve(index), CHOICE_ARMING_DELAY_MS);
        if (index === 0) {
          button.focus();
        }
      });
    });
  }

  /** Un choix en fenêtre de cartes illustrées, la ligne restant affichée dans la boîte. */
  async chooseCard(line: DialogueLine, cards: readonly ChoiceCard[]): Promise<number> {
    await this.show(line);
    this.choiceWindow.hidden = false;
    return new Promise<number>((resolve) => {
      cards.forEach((card, index) => {
        const button = this.button(
          card.label,
          () => {
            this.choiceWindow.replaceChildren();
            this.choiceWindow.hidden = true;
            resolve(index);
          },
          CHOICE_ARMING_DELAY_MS,
          this.choiceWindow,
        );
        button.classList.add("adv-choice-card");
        const image = document.createElement("img");
        image.className = "adv-choice-card-image";
        image.src = card.imageUrl;
        image.alt = "";
        const label = el("span", "adv-choice-card-label");
        label.textContent = card.label;
        button.replaceChildren(image, label, ...(card.detail === undefined ? [] : [card.detail()]));
        if (index === 0) {
          button.focus();
        }
      });
    });
  }

  /** Une saisie de texte (le prénom du joueur). */
  async ask(line: DialogueLine, fallback: string): Promise<string> {
    await this.show(line);
    return new Promise<string>((resolve) => {
      const input = document.createElement("input");
      input.className = "adv-dialogue-input";
      input.maxLength = 12;
      input.value = fallback;
      const submit = (): void => resolve(input.value.trim() || fallback);
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          event.stopPropagation();
          submit();
        }
      });
      this.actions.append(input);
      this.button("OK", submit);
      input.focus();
      input.select();
    });
  }

  /** Vrai juste après la fermeture : un appui martelé sur la boîte tomberait sinon sur la carte. */
  get justClosed(): boolean {
    return performance.now() - this.closedAt < ARMING_DELAY_MS;
  }

  close(): void {
    this.stopTyping();
    this.next = null;
    if (!this.element.hidden) {
      this.closedAt = performance.now();
    }
    this.element.hidden = true;
    this.actions.replaceChildren();
    this.choiceWindow.replaceChildren();
    this.choiceWindow.hidden = true;
    this.releaseInput?.();
    this.releaseInput = null;
  }

  /**
   * Tant que la boîte est ouverte, elle prend la main sur la couche d'entrée : Entrée, Espace ou A
   * abrègent le défilement puis valident, les flèches passent d'un choix à l'autre, Échap et B ne
   * quittent pas la carte au milieu d'une phrase.
   */
  private holdInput(): void {
    if (this.releaseInput !== null) {
      return;
    }
    const system = getInputSystem();
    if (system === null) {
      return;
    }
    this.releaseInput = system.register({
      context: () => "screen",
      menu: {
        focusMove: (direction) => {
          // Les flèches restent dans la boîte : elles ne doivent pas filer vers la carte derrière.
          const buttons = this.choiceButtons();
          const focused = document.activeElement;
          const index = focused instanceof HTMLButtonElement ? buttons.indexOf(focused) : -1;
          const step =
            direction === ScreenDirection.Left || direction === ScreenDirection.Up ? -1 : 1;
          buttons[Math.max(0, Math.min(buttons.length - 1, index + step))]?.focus();
        },
        confirm: () => {
          if (this.finishTyping !== null) {
            this.finishTyping();
            return true;
          }
          const focused = document.activeElement;
          const buttons = this.choiceButtons();
          const target =
            focused instanceof HTMLButtonElement && buttons.includes(focused)
              ? focused
              : (buttons[0] ?? null);
          if (target === null) {
            return true;
          }
          // Au clavier, le navigateur active lui-même le bouton focalisé.
          if (target === focused && system.tracker.current() !== InputSource.Gamepad) {
            return false;
          }
          if (target !== focused) {
            target.focus();
            return true;
          }
          target.click();
          return true;
        },
        cancel: () => true,
      },
    });
  }

  /** Les boutons qui ont la main : ceux de la fenêtre de choix quand elle est ouverte. */
  private choiceButtons(): HTMLButtonElement[] {
    const owner = this.choiceWindow.hidden ? this.actions : this.choiceWindow;
    return [...owner.querySelectorAll("button")];
  }

  private button(
    label: string,
    run: () => void,
    armingDelay?: number,
    container: HTMLElement = this.actions,
  ): HTMLButtonElement {
    const button = el("button", "adv-dialogue-choice", "adventure-dialogue-choice");
    button.type = "button";
    button.textContent = label;
    const pressIsAccepted = guardPress(button, armingDelay);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      if (!pressIsAccepted()) {
        return;
      }
      this.actions.replaceChildren();
      run();
    });
    container.append(button);
    return button;
  }

  /** Affiche la ligne et attend la fin du défilement (un clic l'abrège). */
  private show(line: DialogueLine): Promise<void> {
    this.stopTyping();
    this.element.hidden = false;
    this.holdInput();
    this.next = null;
    this.actions.replaceChildren();
    const portraitUrl = line.portrait === undefined ? null : trainerPortraits.url(line.portrait);
    this.portrait.hidden = portraitUrl === null;
    if (portraitUrl !== null) {
      this.portrait.src = portraitUrl;
    }
    this.name.textContent = line.name ?? "";
    this.name.hidden = line.name === undefined;
    if (line.jingle !== undefined) {
      void playJingle(line.jingle);
    }
    this.text.textContent = "";
    const text = bindPunctuation(line.text);
    return new Promise<void>((resolve) => {
      let shown = 0;
      const started = performance.now();
      const done = (): void => {
        this.stopTyping();
        this.text.textContent = text;
        resolve();
      };
      this.finishTyping = done;
      const tick = (now: number): void => {
        shown = Math.min(text.length, Math.floor(((now - started) / 1000) * TYPE_SPEED));
        this.text.textContent = text.slice(0, shown);
        if (shown >= text.length) {
          done();
          return;
        }
        this.typing = requestAnimationFrame(tick);
      };
      this.typing = requestAnimationFrame(tick);
    });
  }

  private stopTyping(): void {
    if (this.typing !== null) {
      cancelAnimationFrame(this.typing);
      this.typing = null;
    }
    this.finishTyping = null;
  }
}
