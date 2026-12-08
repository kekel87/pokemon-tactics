import { type AdventureSave, loadAdventureSave, writeAdventureSave } from "./adventure-save";

/**
 * La partie d'Aventure en cours, en mémoire, écrite dans `localStorage` à chaque changement
 * (sauvegarde automatique, plan 255). Un seul point d'écriture : `updateAdventure`.
 */
let current: AdventureSave | null = null;

export function currentAdventure(): AdventureSave | null {
  if (current === null) {
    current = loadAdventureSave();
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
  writeAdventureSave(save);
}

export function updateAdventure(change: (save: AdventureSave) => void): AdventureSave {
  const save = requireAdventure();
  change(save);
  writeAdventureSave(save);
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
