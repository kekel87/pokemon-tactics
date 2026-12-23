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
const listeners = new Set<(save: AdventureSave) => void>();

/** Prévenu à chaque écriture de la partie ; rend de quoi se désabonner. */
export function onAdventureChanged(listener: (save: AdventureSave) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function changed(save: AdventureSave): void {
  syncPokedex(save);
  writeAdventureSave(save);
  for (const listener of listeners) {
    listener(save);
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

export function hasFlag(save: AdventureSave, flag: string): boolean {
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
