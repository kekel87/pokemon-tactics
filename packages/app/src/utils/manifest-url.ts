/**
 * URL of an asset manifest for this build. A manifest keeps its file name from one release to the
 * next, and the browser may serve a former one from its cache: the game's version makes each release
 * ask for its own. The files it lists carry their content hash instead, so that an unchanged one is
 * not downloaded again.
 */
export function manifestUrl(path: string): string {
  return `${path}?v=${encodeURIComponent(__APP_VERSION__)}`;
}
