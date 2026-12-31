import {
  type AdventureSave,
  loadAdventureSave,
  syncPokedex,
  writeAdventureSave,
} from "./adventure-save";

/**
 * La partie d'Aventure en cours, en mémoire, écrite dans `localStorage` à chaque changement
 * (sauvegarde automatique, plan 255). Un seul point d'écriture : `updateAdventure`.
 */
let current: AdventureSave | null = null;
/** `isWritten` : le stockage a accepté la partie. */
type AdventureListener = (save: AdventureSave, isWritten: boolean) => void;
const listeners = new Set<AdventureListener>();

/** Prévenu à chaque changement de la partie ; rend de quoi se désabonner. */
export function onAdventureChanged(listener: AdventureListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** La partie ne s'enregistre plus. Dit une seule fois, même si l'échec précède l'écran qui le dira. */
const unsaved: { hasFailed: boolean; tell: (() => void) | null } = { hasFailed: false, tell: null };

function noticeUnsaved(): void {
  if (unsaved.hasFailed && unsaved.tell !== null) {
    unsaved.tell();
    unsaved.tell = () => undefined;
  }
}

/** Appelle `tell` au premier enregistrement refusé (stockage plein ou interdit), et plus jamais ensuite. */
export function onAdventureUnsaved(tell: () => void): void {
  unsaved.tell ??= tell;
  noticeUnsaved();
}

function changed(save: AdventureSave): void {
  syncPokedex(save);
  const isWritten = writeAdventureSave(save);
  if (!isWritten) {
    unsaved.hasFailed = true;
    noticeUnsaved();
  }
  for (const listener of listeners) {
    listener(save, isWritten);
  }
}

export function currentAdventure(): AdventureSave | null {
  if (current === null) {
    current = loadAdventureSave();
    // Une partie d'avant le Pokédex arrive sans `seen` ni `caught`.
    if (current !== null) {
      syncPokedex(current);
    }
  }
  return current;
}

/** La partie en cours ; jette si aucune n'est ouverte (un écran d'Aventure sans partie est un bug). */
export function requireAdventure(): AdventureSave {
  const save = currentAdventure();
  if (save === null) {
    throw new Error("no adventure in progress");
  }
  return save;
}

export function startAdventure(save: AdventureSave): void {
  current = save;
  changed(save);
}

export function updateAdventure(change: (save: AdventureSave) => void): AdventureSave {
  const save = requireAdventure();
  change(save);
  changed(save);
  return save;
}

export function hasFlag(save: Pick<AdventureSave, "flags">, flag: string): boolean {
  return save.flags.includes(flag);
}

export function setFlag(save: AdventureSave, flag: string): void {
  if (!save.flags.includes(flag)) {
    save.flags.push(flag);
  }
}

export function addItem(save: AdventureSave, itemId: keyof AdventureSave["bag"], count = 1): void {
  save.bag[itemId] = (save.bag[itemId] ?? 0) + count;
}
