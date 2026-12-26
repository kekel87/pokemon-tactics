import { Direction, StatusType, Weather } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import {
  normalizeSandboxConfig,
  parseSandboxConfig,
  type SandboxConfig,
} from "./sandbox-config.js";

describe("normalizeSandboxConfig", () => {
  it("defaults an empty input to venusaur (player) vs dummy (passive)", () => {
    const config = normalizeSandboxConfig({});
    expect(config.teams[0].control).toBe("player");
    expect(config.teams[0].members[0]?.pokemon).toBe("venusaur");
    expect(config.teams[1].control).toBe("passive");
    expect(config.teams[1].members[0]?.pokemon).toBe("dummy");
  });

  it("maps a legacy flat config to two single-member teams", () => {
    const config = normalizeSandboxConfig({
      pokemon: "charizard",
      moves: ["flamethrower"],
      hp: 60,
      status: "burned",
      dummyPokemon: "blastoise",
      dummyControl: "ai",
      dummyMove: "protect",
    });
    expect(config.teams[0].members[0]).toMatchObject({
      pokemon: "charizard",
      moves: ["flamethrower"],
      hp: 60,
      status: StatusType.Burned,
    });
    expect(config.teams[1].control).toBe("passive");
    expect(config.teams[1].members[0]).toMatchObject({
      pokemon: "blastoise",
      defensiveMove: "protect",
    });
  });

  it("maps legacy dummyControl 'player' to a player team and carries dummyMoves", () => {
    const config = normalizeSandboxConfig({
      pokemon: "venusaur",
      dummyPokemon: "gengar",
      dummyControl: "player",
      dummyMoves: ["shadow-ball", "sludge-bomb"],
    });
    expect(config.teams[1].control).toBe("player");
    expect(config.teams[1].members[0]?.moves).toEqual(["shadow-ball", "sludge-bomb"]);
  });

  it("drops legacy dummyMoves when the dummy is AI-controlled (keeps species movepool)", () => {
    const config = normalizeSandboxConfig({
      pokemon: "venusaur",
      dummyPokemon: "gengar",
      dummyControl: "ai",
      dummyMoves: ["shadow-ball"],
    });
    expect(config.teams[1].members[0]?.moves).toBeUndefined();
  });

  it("passes a v2 config through and defaults a scored team's profile to hard", () => {
    const input: SandboxConfig = {
      seed: 7,
      teams: [
        { control: "scored", members: [{ pokemon: "alakazam" }] },
        { control: "player", members: [{ pokemon: "snorlax" }] },
      ],
    };
    const config = normalizeSandboxConfig(input);
    expect(config.seed).toBe(7);
    expect(config.teams[0].control).toBe("scored");
    expect(config.teams[0].aiProfile).toBe("hard");
  });

  it("keeps an explicit scored aiProfile", () => {
    const config = normalizeSandboxConfig({
      teams: [
        { control: "scored", aiProfile: "easy", members: [{ pokemon: "alakazam" }] },
        { control: "player", members: [{ pokemon: "snorlax" }] },
      ],
    });
    expect(config.teams[0].aiProfile).toBe("easy");
  });

  it("caps a team at six members", () => {
    const members = Array.from({ length: 9 }, () => ({ pokemon: "pikachu" }));
    const config = normalizeSandboxConfig({
      teams: [
        { control: "player", members },
        { control: "passive", members: [{ pokemon: "dummy" }] },
      ],
    });
    expect(config.teams[0].members).toHaveLength(6);
  });

  it("carries global fields (seed, rngMode, mapUrl, weather) from a legacy config", () => {
    const config = normalizeSandboxConfig({
      seed: 99,
      rngMode: "deterministic",
      pokemon: "venusaur",
      dummyPokemon: "dummy",
      mapUrl: "assets/maps/dev/sandbox-los.tmj",
      weather: Weather.Rain,
      weatherTurns: 8,
    });
    expect(config).toMatchObject({
      seed: 99,
      rngMode: "deterministic",
      mapUrl: "assets/maps/dev/sandbox-los.tmj",
      weather: Weather.Rain,
      weatherTurns: 8,
    });
  });

  it("leaves the fog off unless a config asks for it", () => {
    expect(normalizeSandboxConfig({}).fogOfWar).toBeUndefined();
    expect(
      normalizeSandboxConfig({
        fogOfWar: true,
        teams: [
          { control: "player", members: [{ pokemon: "venusaur" }] },
          { control: "passive", members: [{ pokemon: "dummy" }] },
        ],
      }).fogOfWar,
    ).toBe(true);
    expect(normalizeSandboxConfig({ pokemon: "venusaur", fogOfWar: true }).fogOfWar).toBe(true);
  });

  it("laisse le niveau absent par défaut et le pose sur le MEMBRE quand on le demande", () => {
    expect(normalizeSandboxConfig({}).teams[0].members[0]?.level).toBeUndefined();
    expect(
      normalizeSandboxConfig({
        teams: [
          { control: "player", members: [{ pokemon: "venusaur", level: 30 }] },
          { control: "passive", members: [{ pokemon: "dummy" }] },
        ],
      }).teams[0].members[0]?.level,
    ).toBe(30);
  });

  it("garde des niveaux DIFFÉRENTS entre membres d'une même équipe", () => {
    const config = normalizeSandboxConfig({
      teams: [
        {
          control: "player",
          members: [
            { pokemon: "venusaur", level: 10 },
            { pokemon: "charizard", level: 80 },
            { pokemon: "blastoise" },
          ],
        },
        { control: "passive", members: [{ pokemon: "dummy" }] },
      ],
    });

    expect(config.teams[0].members.map((member) => member.level)).toEqual([10, 80, undefined]);
  });

  it("transmet le niveau de chaque camp depuis la forme à plat", () => {
    const config = normalizeSandboxConfig({
      pokemon: "venusaur",
      level: 10,
      dummyPokemon: "dummy",
      dummyLevel: 80,
    });

    expect(config.teams[0].members[0]?.level).toBe(10);
    expect(config.teams[1].members[0]?.level).toBe(80);
  });

  it("n'invente aucun niveau quand la forme à plat n'en donne pas", () => {
    const config = normalizeSandboxConfig({ pokemon: "venusaur" });

    expect(config.teams[0].members[0]?.level).toBeUndefined();
    expect(config.teams[1].members[0]?.level).toBeUndefined();
  });

  it("preserves an explicit member direction", () => {
    const config = normalizeSandboxConfig({
      pokemon: "venusaur",
      playerDirection: "east",
      dummyPokemon: "dummy",
    });
    expect(config.teams[0].members[0]?.direction).toBe(Direction.East);
  });

  it("keeps a known trainer on its team", () => {
    const config = normalizeSandboxConfig({
      teams: [
        { control: "player", members: [{ pokemon: "venusaur" }], trainer: "red" },
        { control: "passive", members: [{ pokemon: "dummy" }] },
      ],
    });
    expect(config.teams[0].trainer).toBe("red");
    expect(config.teams[1].trainer).toBeUndefined();
  });

  it("drops an unknown trainer", () => {
    const config = normalizeSandboxConfig({
      teams: [
        { control: "player", members: [{ pokemon: "venusaur" }], trainer: "gary" },
        { control: "passive", members: [{ pokemon: "dummy" }] },
      ],
    });
    expect(config.teams[0].trainer).toBeUndefined();
  });
});

describe("parseSandboxConfig", () => {
  const known = new Set(["venusaur", "dummy"]);
  const text = (pokemon: string) =>
    JSON.stringify({ teams: [{ control: "player", members: [{ pokemon }] }] });

  it("reads a pasted config", () => {
    expect(parseSandboxConfig(text("venusaur"), known).teams[0].members[0]?.pokemon).toBe(
      "venusaur",
    );
  });

  it("refuses a Pokemon the game does not have, before the battle is torn down for it", () => {
    expect(() => parseSandboxConfig(text("zorglub"), known)).toThrow("zorglub");
  });
});
