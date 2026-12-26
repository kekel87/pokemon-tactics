import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import {
  BATTLE_FORMS,
  getMegaHolderId,
  getSpeciesId,
  MEGA_DEFINITIONS,
} from "@pokemon-tactic/data";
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

/** What a battle plays. `Faint` is left out: three species in four lack it, the KO then darkens Hurt. */
const KEY_ANIMATIONS = ["Idle", "Walk", "Attack", "Charge", "Shoot", "Hop", "Hurt", "Sleep"];

/** Animations PMDCollab has not drawn: the renderer falls back on another one. */
const MISSING_ANIMATIONS: Readonly<Record<string, readonly string[]>> = {
  "darumaka-galar": ["Shoot"],
  "hoopa-unbound": ["Shoot"],
  "meowstic-f": ["Shoot"],
  "moltres-galar": ["Shoot"],
  "absol-mega": ["Shoot"],
  "clefable-mega": ["Shoot"],
  "lucario-mega": ["Shoot"],
  "lucario-mega-z": ["Shoot"],
  "meowstic-m-mega": ["Shoot"],
  "meowstic-f-mega": ["Shoot"],
  "zeraora-mega": ["Shoot"],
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
    ["charizard-mega-x", "cry:charizard-mega-x"],
  ])("%s cries with %s", (id, sound) => {
    expect(cryId(id)).toBe(sound);
  });

  it("every Mega has a portrait, its own or its holder's, and a sprite that plays what a battle asks", () => {
    for (const { formId: definitionId } of MEGA_DEFINITIONS) {
      const shown = [definitionId, getMegaHolderId(definitionId) ?? ""];
      const drawn = shown.find((id) => Object.hasOwn(spriteManifest.atlas, id));
      expect(shown.some((id) => Object.hasOwn(spriteManifest.portraits, id))).toBe(true);
      const animations = Object.keys(ATLASES[drawn ?? ""]?.meta.animations ?? {});
      expect([
        definitionId,
        ...KEY_ANIMATIONS.filter((name) => !animations.includes(name)),
      ]).toEqual([definitionId, ...(MISSING_ANIMATIONS[definitionId] ?? [])]);
    }
  });

  it("every Mega has a cry, in the same file as its species': it is there when the Mega is", () => {
    const sounds: Record<string, readonly (string | number)[]> = soundManifest.sounds;
    const fileOf = (id: string) => sounds[cryId(id)]?.[3];
    for (const { baseId, formId } of MEGA_DEFINITIONS) {
      expect([formId, fileOf(formId)]).toEqual([formId, fileOf(baseId) ?? "missing"]);
    }
  });

  it("the sounds of a Mega Evolution are in the bundle", () => {
    const events = [
      ...soundManifest.effects["mega-gather"],
      ...soundManifest.effects["mega-burst"],
    ];
    expect(events.length).toBeGreaterThan(0);
    for (const event of events) {
      expect(soundManifest.sounds).toHaveProperty([String(event[1])]);
    }
  });

  it("has a recorded cry for every Pokémon and form of the picker or of a battle", () => {
    const ids = [...PLAYABLE_IDS, ...Object.values(BATTLE_FORMS).flat()];
    expect(ids.filter((id) => !Object.hasOwn(soundManifest.sounds, cryId(id)))).toEqual([]);
  });
});
