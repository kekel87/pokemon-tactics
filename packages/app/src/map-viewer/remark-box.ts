import { el } from "../ui/dom/screens/elements";
import { fetchRemarks, sendRemark } from "./workshop-server";

const SAVE_DELAY_MS = 500;

export interface RemarkBox {
  readonly element: HTMLElement;
  /** Shows the remark kept under `key`, after sending what was being typed for another. */
  open(key: string): void;
  dispose(): void;
}

/** The comment of a map. It saves itself: while typing, on leaving the field, on leaving the page. */
export function createRemarkBox(): RemarkBox {
  const element = el("label", "mv-remark");
  const title = el("span", "mv-remark-title");
  title.textContent = "Ton commentaire";
  const field = el("textarea", "mv-remark-field", "map-remark");
  field.placeholder = "Ce qui va, ce qui ne va pas, ce que tu voudrais voir.";
  field.disabled = true;
  const state = el("span", "mv-remark-state", "map-remark-state");
  state.setAttribute("role", "status");
  element.append(title, field, state);

  const texts = new Map<string, string>();
  let key: string | null = null;
  let isRead = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  function save(): void {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    if (!isRead || key === null || field.value === (texts.get(key) ?? "")) {
      return;
    }
    const [savedKey, text] = [key, field.value];
    sendRemark(savedKey, text).then(
      ({ updatedAt }) => {
        texts.set(savedKey, text);
        if (savedKey === key) {
          state.textContent = `Enregistré à ${new Date(updatedAt).toLocaleTimeString("fr-FR")}`;
        }
      },
      () => {
        state.textContent = "Pas enregistré : le serveur ne répond pas. Ton texte reste ici.";
        timer = setTimeout(save, 10 * SAVE_DELAY_MS);
      },
    );
  }

  function refresh(): void {
    field.value = key === null ? "" : (texts.get(key) ?? "");
    field.disabled = !isRead || key === null;
  }

  field.addEventListener("input", () => {
    state.textContent = "…";
    if (timer !== null) {
      clearTimeout(timer);
    }
    timer = setTimeout(save, SAVE_DELAY_MS);
  });
  field.addEventListener("blur", save);
  window.addEventListener("pagehide", save);

  // Not a word can be typed before the kept ones are here: it would be saved over them.
  fetchRemarks().then(
    (remarks) => {
      for (const [id, { text }] of Object.entries(remarks)) {
        texts.set(id, text);
      }
      isRead = true;
      refresh();
    },
    () => {
      state.textContent = "Commentaires illisibles : recharge la page.";
    },
  );

  return {
    element,
    open(next) {
      if (next === key) {
        return;
      }
      save();
      key = next;
      state.textContent = "";
      refresh();
    },
    dispose() {
      save();
      window.removeEventListener("pagehide", save);
    },
  };
}
