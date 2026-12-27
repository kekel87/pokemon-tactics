import type { CustomMap } from "@pokemon-tactic/data";

/** Far more gestures than anyone takes back; a map shares its untouched piles with the previous one. */
const MAX_STEPS = 200;

/** The successive states of a map, one per gesture. */
export interface MapHistory {
  current(): CustomMap;
  /** Records a new state; what had been taken back is gone. */
  push(map: CustomMap): void;
  /** Corrects every state at once: not a gesture, nothing to take back. */
  amend(change: (map: CustomMap) => CustomMap): void;
  /** Both return false when there is nothing left on that side. */
  undo(): boolean;
  redo(): boolean;
  canUndo(): boolean;
  canRedo(): boolean;
}

export function createMapHistory(first: CustomMap): MapHistory {
  let past: CustomMap[] = [];
  let future: CustomMap[] = [];
  let current = first;
  return {
    current: () => current,
    push(map) {
      past = [...past, current].slice(-MAX_STEPS);
      future = [];
      current = map;
    },
    amend(change) {
      past = past.map(change);
      future = future.map(change);
      current = change(current);
    },
    undo() {
      const previous = past.pop();
      if (previous === undefined) {
        return false;
      }
      future.push(current);
      current = previous;
      return true;
    },
    redo() {
      const next = future.pop();
      if (next === undefined) {
        return false;
      }
      past.push(current);
      current = next;
      return true;
    },
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
  };
}
