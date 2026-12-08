import { el } from "../../ui/dom/screens/elements";
import { trainerPortraits } from "./sprite-sheet";

export interface DialogueLine {
  /** Id de portrait (`trainer-portraits.json`) ; absent : une ligne de narration sans visage. */
  portrait?: string;
  /** Nom affiché au-dessus du texte. */
  name?: string;
  text: string;
}

/** Lettres par seconde du texte qui défile. */
const TYPE_SPEED = 60;

/**
 * La boîte de dialogue de RPG de l'Aventure (plan 255) : portrait pixel art, nom, texte qui défile,
 * choix. On avance au clic, à Entrée, à Espace ou à la croix (le bouton « suivant » a le focus).
 * Promesses : `say` se résout quand le joueur valide, `choose` rend l'index choisi.
 */
export class DialogueBox {
  readonly element: HTMLElement;
  private readonly portrait: HTMLImageElement;
  private readonly name: HTMLElement;
  private readonly text: HTMLElement;
  private readonly actions: HTMLElement;
  private typing: number | null = null;
  private finishTyping: (() => void) | null = null;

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
    this.element.addEventListener("click", (event) => {
      if (event.target === this.element || event.target === this.text) {
        this.finishTyping?.();
      }
    });
    host.append(this.element);
    void trainerPortraits.load().catch(() => undefined);
  }

  get isOpen(): boolean {
    return !this.element.hidden;
  }

  async say(line: DialogueLine): Promise<void> {
    await this.show(line);
    await new Promise<void>((resolve) => {
      const next = this.button("▶", () => resolve());
      next.classList.add("adv-dialogue-next");
      next.focus();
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
        const button = this.button(label, () => resolve(index));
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

  close(): void {
    this.stopTyping();
    this.element.hidden = true;
    this.actions.replaceChildren();
  }

  private button(label: string, run: () => void): HTMLButtonElement {
    const button = el("button", "adv-dialogue-choice", "adventure-dialogue-choice");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      this.actions.replaceChildren();
      run();
    });
    this.actions.append(button);
    return button;
  }

  /** Affiche la ligne et attend la fin du défilement (un clic l'abrège). */
  private show(line: DialogueLine): Promise<void> {
    this.stopTyping();
    this.element.hidden = false;
    this.actions.replaceChildren();
    const portraitUrl = line.portrait === undefined ? null : trainerPortraits.url(line.portrait);
    this.portrait.hidden = portraitUrl === null;
    if (portraitUrl !== null) {
      this.portrait.src = portraitUrl;
    }
    this.name.textContent = line.name ?? "";
    this.name.hidden = line.name === undefined;
    this.text.textContent = "";
    return new Promise<void>((resolve) => {
      let shown = 0;
      const started = performance.now();
      const done = (): void => {
        this.stopTyping();
        this.text.textContent = line.text;
        resolve();
      };
      this.finishTyping = done;
      const tick = (now: number): void => {
        shown = Math.min(line.text.length, Math.floor(((now - started) / 1000) * TYPE_SPEED));
        this.text.textContent = line.text.slice(0, shown);
        if (shown >= line.text.length) {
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
