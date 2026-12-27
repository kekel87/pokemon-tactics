/**
 * The game's one door to `localStorage`.
 *
 * A browser may refuse it (cookies blocked, private mode, full): reading `window.localStorage` itself
 * can throw. What the browser refuses is then held for the session, so that the game opens and plays,
 * and the main menu says that nothing is being saved.
 */

/** What the browser refused to write (a text) or to erase (`null`). It wins over the browser's text. */
const sessionTexts = new Map<string, string | null>();

let isRefusalTraced = false;

/** Once: every setting read and every action played would repeat it. */
function traceRefusal(error: unknown): void {
  if (!isRefusalTraced) {
    isRefusalTraced = true;
    // biome-ignore lint/suspicious/noConsole: un stockage plein ou refusé doit laisser une trace
    console.error("storage refused", error);
  }
}

export function readStored(key: string): string | null {
  const heldText = sessionTexts.get(key);
  if (heldText !== undefined) {
    return heldText;
  }
  try {
    return localStorage.getItem(key);
  } catch (error) {
    traceRefusal(error);
    return null;
  }
}

/** `false` when the browser wrote nothing: the text is lost, and the caller says so if it matters. */
export function writeStored(key: string, text: string): boolean {
  try {
    localStorage.setItem(key, text);
    sessionTexts.delete(key);
    return true;
  } catch (error) {
    traceRefusal(error);
    return false;
  }
}

/** Like `writeStored`, but a refused text is held until the page closes. Still `false`: it is not saved. */
export function writeStoredOrHold(key: string, text: string): boolean {
  const isWritten = writeStored(key, text);
  if (!isWritten) {
    sessionTexts.set(key, text);
  }
  return isWritten;
}

export function removeStored(key: string): void {
  try {
    localStorage.removeItem(key);
    sessionTexts.delete(key);
  } catch (error) {
    traceRefusal(error);
    sessionTexts.set(key, null);
  }
}

/** The keys the browser holds, whatever wrote them. */
export function storedKeys(): string[] {
  try {
    return Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index) ?? "");
  } catch (error) {
    traceRefusal(error);
    return [];
  }
}

const PROBE_KEY = "pt-storage-probe";

/** Whether the browser accepts a write right now. Leaves nothing behind. */
export function isStorageWritable(): boolean {
  if (!writeStored(PROBE_KEY, "1")) {
    return false;
  }
  removeStored(PROBE_KEY);
  return true;
}
