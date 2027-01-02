import { readFileSync, statSync } from "node:fs";
import { isMajorStatus, StatusType } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { EFFECT_SOUND_KEYS } from "./battle-audio";
import { ADVENTURE_SOUND_IDS, type MoveSoundEvent } from "./sound-bank";

const AUDIO_DIRECTORY = new URL("../../public/assets/audio/", import.meta.url);

interface ShippedManifest {
  files: Record<string, string>;
  sounds: Record<
    string,
    readonly [offset: number, length: number, durationMs: number, file: string]
  >;
  moves: Record<string, readonly MoveSoundEvent[]>;
  effects: Record<string, readonly MoveSoundEvent[]>;
}

const manifest: ShippedManifest = JSON.parse(
  readFileSync(new URL("sounds-manifest.json", AUDIO_DIRECTORY), "utf8"),
);
const fileBytes = new Map(
  Object.keys(manifest.files).map((key) => [
    key,
    statSync(new URL(`sounds-${key}.bin`, AUDIO_DIRECTORY)).size,
  ]),
);

/** The sound ids these events ask for that no shipped file holds whole. */
function missingSounds(events: readonly MoveSoundEvent[]): string[] {
  return events
    .map(([, soundId]) => soundId)
    .filter((soundId) => {
      const entry = manifest.sounds[soundId];
      if (entry === undefined) {
        return true;
      }
      const [offset, length, , file] = entry;
      return length <= 0 || offset + length > (fileBytes.get(file) ?? 0);
    });
}

/**
 * An ability has no sound of its own: it is heard through the effect it causes (a stat change, a
 * status, a heal, a drain, a shield). These are the effects any of them can cause.
 */
const HEARD_EFFECTS = [
  ...Object.values(EFFECT_SOUND_KEYS),
  ...[
    ...Object.values(StatusType).filter(isMajorStatus),
    StatusType.Confused,
    StatusType.Infatuated,
  ].map((status) => `status:${status}`),
];

describe("shipped sounds", () => {
  it.each(HEARD_EFFECTS)("gives the effect « %s » sounds that all exist", (effect) => {
    const events = manifest.effects[effect] ?? [];

    expect(events).not.toEqual([]);
    expect(missingSounds(events)).toEqual([]);
  });

  it("names every sound of the Adventure, for a battle to bring them all in", () => {
    const shipped = Object.keys(manifest.sounds).filter(
      (soundId) => manifest.sounds[soundId]?.[3] === "adventure",
    );

    expect([...ADVENTURE_SOUND_IDS].sort()).toEqual(shipped.sort());
  });

  it("holds every sound a move asks for", () => {
    const broken = Object.entries(manifest.moves).filter(
      ([, events]) => missingSounds(events).length > 0,
    );

    expect(Object.keys(manifest.moves).length).toBeGreaterThan(0);
    expect(broken).toEqual([]);
  });
});
