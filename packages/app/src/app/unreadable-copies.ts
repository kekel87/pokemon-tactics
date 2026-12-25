import { downloadTextFile } from "./download-file";

/** `localStorage`, refusé dans certains navigateurs : le jeu continue sans lui, avec une trace. */
export function readStored(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: un stockage refusé doit laisser une trace
    console.error("storage unavailable", error);
    return null;
  }
}

/** `false` quand rien n'a été écrit : à l'appelant de le dire au joueur si ça compte. */
export function writeStored(key: string, text: string): boolean {
  try {
    localStorage.setItem(key, text);
    return true;
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: un stockage plein ou refusé doit laisser une trace
    console.error("storage write failed", error);
    return false;
  }
}

/** Les textes que le jeu n'a pas pu ouvrir, gardés tels quels : la prochaine écriture efface l'original. */
export interface UnreadableCopies {
  /** Du plus ancien au plus récent. */
  list(): string[];
  /** Une copie n'en remplace jamais une autre ; le même texte relu n'est gardé qu'une fois. */
  keep(text: string): void;
}

/** Les copies de ce que `storageKey` a contenu d'illisible (`…-unreadable`, puis `…-2`, `…-3`). */
export function unreadableCopies(storageKey: string): UnreadableCopies {
  const keyAt = (index: number): string =>
    `${storageKey}-unreadable${index === 0 ? "" : `-${index + 1}`}`;
  const list = (): string[] => {
    const texts: string[] = [];
    for (let text = readStored(keyAt(0)); text !== null; text = readStored(keyAt(texts.length))) {
      texts.push(text);
    }
    return texts;
  };
  return {
    list,
    keep(text) {
      const kept = list();
      if (!kept.includes(text)) {
        writeStored(keyAt(kept.length), text);
      }
    },
  };
}

/** Télécharge une copie sans y toucher ; `index` : son rang dans la liste. */
export function exportUnreadableCopy(name: string, text: string, index: number): void {
  downloadTextFile(`pokemon-tactics-${name}-illisible-${index + 1}.json`, text, "application/json");
}
