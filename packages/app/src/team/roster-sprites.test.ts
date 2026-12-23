import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { getSpeciesId } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import soundManifest from "../../public/assets/audio/sounds-manifest.json" with { type: "json" };
import spriteManifest from "../../public/assets/sprites/sprites-manifest.json" with {
  type: "json",
};
import { cryId } from "../audio/cry-id";
import { getPlayablePokemon } from "./team-builder-data";

const SPRITES_DIRECTORY = join(import.meta.dirname, "../../public/assets/sprites");
const PLAYABLE_IDS = getPlayablePokemon().map((pokemon) => pokemon.id);
const FORM_IDS = PLAYABLE_IDS.filter((id) => getSpeciesId(id) !== id);

/** Last National Dex number whose cry the sound bundle carries. */
const LAST_SPECIES_WITH_CRY = 251;

/** What a battle plays. `Faint` is left out: three species in four lack it, the KO then darkens Hurt. */
const KEY_ANIMATIONS = ["Idle", "Walk", "Attack", "Charge", "Shoot", "Hop", "Hurt", "Sleep"];

/** Animations PMDCollab has not drawn: the renderer falls back on another one. */
const MISSING_ANIMATIONS: Readonly<Record<string, readonly string[]>> = {
  "darumaka-galar": ["Shoot"],
  "hoopa-unbound": ["Shoot"],
  "meowstic-f": ["Shoot"],
  "moltres-galar": ["Shoot"],
};

type PackedAtlases = Record<string, { meta: { animations: Record<string, unknown> } }>;

function readAtlases(file: string, [offset, length]: readonly number[]): PackedAtlases {
  const bytes = readFileSync(join(SPRITES_DIRECTORY, `sprites-${file}.bin`));
  const start = offset ?? 0;
  return JSON.parse(gunzipSync(bytes.subarray(start, start + (length ?? 0))).toString("utf-8"));
}

const ATLASES: PackedAtlases = Object.assign(
  {},
  ...Object.entries(spriteManifest.files).map(([file, { json }]) => readAtlases(file, json)),
);

describe("sprites of the roster", () => {
  it("every Pokémon and form of the picker has its sprite and its portrait", () => {
    expect(PLAYABLE_IDS.filter((id) => !Object.hasOwn(spriteManifest.atlas, id))).toEqual([]);
    expect(PLAYABLE_IDS.filter((id) => !Object.hasOwn(spriteManifest.portraits, id))).toEqual([]);
  });

  it.each(FORM_IDS)("%s has the animations a battle plays", (id) => {
    const animations = Object.keys(ATLASES[id]?.meta.animations ?? {});

    expect(KEY_ANIMATIONS.filter((name) => !animations.includes(name))).toEqual(
      MISSING_ANIMATIONS[id] ?? [],
    );
  });

  it.each([
    ["rotom-wash", "cry:rotom"],
    ["ninetales-alola", "cry:ninetales"],
    ["mr-mime-galar", "cry:mr-mime"],
    ["tauros-paldea-blaze", "cry:tauros"],
    ["ho-oh", "cry:ho-oh"],
  ])("%s cries with %s", (id, sound) => {
    expect(cryId(id)).toBe(sound);
  });

  it("finds a recorded cry for each form of a species that has one", () => {
    const forms = getPlayablePokemon().filter(
      ({ id, dexNumber }) => FORM_IDS.includes(id) && dexNumber <= LAST_SPECIES_WITH_CRY,
    );

    expect(forms.length).toBeGreaterThan(0);
    expect(
      forms.filter(({ id }) => !Object.hasOwn(soundManifest.sounds, cryId(id))).map(({ id }) => id),
    ).toEqual([]);
  });
});
