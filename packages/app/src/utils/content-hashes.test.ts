import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MOVE_EFFECT_SHEET_URL } from "../../../render-babylon/src/move-effect-atlas";
import soundManifest from "../../public/assets/audio/sounds-manifest.json" with { type: "json" };
import adventureItems from "../../public/assets/sprites/adventure-items.json" with { type: "json" };
import spriteManifest from "../../public/assets/sprites/sprites-manifest.json" with {
  type: "json",
};
import trainerPortraits from "../../public/assets/sprites/trainer-portraits.json" with {
  type: "json",
};
import worldMapManifest from "../../public/assets/world-map/world-map.json" with { type: "json" };
import alolaMapManifest from "../../public/assets/world-map/world-map-alola.json" with {
  type: "json",
};
import hoennMapManifest from "../../public/assets/world-map/world-map-hoenn.json" with {
  type: "json",
};
import johtoMapManifest from "../../public/assets/world-map/world-map-johto.json" with {
  type: "json",
};
import kalosMapManifest from "../../public/assets/world-map/world-map-kalos.json" with {
  type: "json",
};
import sinnohMapManifest from "../../public/assets/world-map/world-map-sinnoh.json" with {
  type: "json",
};
import unovaMapManifest from "../../public/assets/world-map/world-map-unova.json" with {
  type: "json",
};

const PUBLIC_DIRECTORY = join(import.meta.dirname, "../../public");
const [moveEffectSheet = "", moveEffectHash = ""] = MOVE_EFFECT_SHEET_URL.split("?v=");

/** Every file read by offset or by position, with the hash its index puts in its URL. */
const HASHED_FILES: readonly (readonly [path: string, hash: string])[] = [
  ...Object.entries(spriteManifest.files).map(
    ([key, { hash }]) => [`assets/sprites/sprites-${key}.bin`, hash] as const,
  ),
  ["assets/sprites/portraits.webp", spriteManifest.portraitGrid.hash],
  ["assets/sprites/item-icons.png", spriteManifest.itemIconGrid.hash],
  ...Object.entries(soundManifest.files).map(
    ([key, hash]) => [`assets/audio/sounds-${key}.bin`, hash] as const,
  ),
  ["assets/sprites/trainer-portraits.png", trainerPortraits.imageHash],
  ["assets/sprites/adventure-items.png", adventureItems.imageHash],
  ["assets/world-map/world-map.png", worldMapManifest.imageHash],
  ["assets/world-map/world-map-hoenn.png", hoennMapManifest.imageHash],
  ["assets/world-map/world-map-johto.png", johtoMapManifest.imageHash],
  ["assets/world-map/world-map-sinnoh.png", sinnohMapManifest.imageHash],
  ["assets/world-map/world-map-kalos.png", kalosMapManifest.imageHash],
  ["assets/world-map/world-map-alola.png", alolaMapManifest.imageHash],
  ["assets/world-map/world-map-unova.png", unovaMapManifest.imageHash],
  [moveEffectSheet, moveEffectHash],
];

describe("content hashes", () => {
  it.each(HASHED_FILES)("%s holds the bytes its index names", (path, hash) => {
    const bytes = readFileSync(join(PUBLIC_DIRECTORY, path));

    expect(createHash("sha256").update(bytes).digest("hex").slice(0, 8)).toBe(hash);
  });
});
