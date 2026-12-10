/*
 * Browser support check at boot (plan 267).
 *
 * The game needs three things an old browser lacks, and without them it fails silently (a blank
 * board, sprites that never show). The splash checks them first and tells the player instead:
 *  - WebGL, for the Babylon board;
 *  - lossless WebP, the sprite atlases' format (Safari 14+);
 *  - `DecompressionStream`, which inflates the atlases' gzip JSON (Chrome 80, Firefox 113, Safari 16.4).
 */

/** A 1×1 lossless WebP: decodes only where lossless WebP is supported. */
const LOSSLESS_WEBP_PROBE =
  "data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==";

function decodesLosslessWebp(): Promise<boolean> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image.width === 1);
    image.onerror = () => resolve(false);
    image.src = LOSSLESS_WEBP_PROBE;
  });
}

function hasWebgl(): boolean {
  const canvas = document.createElement("canvas");
  return canvas.getContext("webgl2") !== null || canvas.getContext("webgl") !== null;
}

/** True when this browser can run the game. */
export async function isBrowserSupported(): Promise<boolean> {
  return typeof DecompressionStream === "function" && hasWebgl() && (await decodesLosslessWebp());
}
