/** Runs an action once the pointer or the focus has stayed put for a while: see `createDwell`. */
export interface Dwell {
  /** Starts waiting for `action`, in place of the one waiting before. */
  start(action: () => void): void;
  cancel(): void;
}

/** Crossing a grid on the way to a cell must not count as stopping on every cell crossed. */
export function createDwell(delayMs: number): Dwell {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = (): void => clearTimeout(timer);
  return {
    start(action) {
      cancel();
      timer = setTimeout(action, delayMs);
    },
    cancel,
  };
}
