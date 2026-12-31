import {
  Direction,
  type EntryHazardKind,
  type FieldGlobalKind,
  type FieldTerrain,
  type HeldItemId,
  type Nature,
  type StatName,
  type StatusType,
  Weather,
} from "@pokemon-tactic/core";
import { TRAINER_SPRITE_ID_PREFIX } from "./constants.js";

export interface Position2D {
  x: number;
  y: number;
}

/** How a sandbox team is driven. */
export type TeamControl = "player" | "passive" | "scored";

/** AI difficulty for a "scored" team (maps to core EASY/MEDIUM/HARD profiles). */
export type AiProfileKey = "easy" | "medium" | "hard";

/** Trainers the sandbox can field, each packed as `sprites-trainer-<id>.bin` (plans 252, 346). */
export const SANDBOX_TRAINER_IDS = [
  "red",
  "blue",
  "pierre",
  "ondine",
  "major-bob",
  "erika",
  "koga",
  "morgane",
  "auguste",
  "giovanni",
  "olga",
  "aldo",
  "agatha",
  "peter",
  "sbire-rocket",
  "gamin",
  "fillette",
  "scout",
  "montagnard",
  "campeur",
  "pique-nique",
  "intello",
  "nageur",
  "motard",
  "joueur",
  "ingenieur",
  "pecheur",
  "rockeur",
  "ornithologue",
  "canon",
  "cogneur",
  "pokemaniaque",
  "topdresseur",
  "jongleur",
  "dompteur",
  "karateka",
  "gentleman",
  "marin",
  "medium",
  "kinesiste",
  "cambrioleur",
  "scientifique",
  "jumelle",
  "levy",
  "tatia",
  "grande-soeur",
  "couple-lui",
  "couple-elle",
  "senior",
  "junior",
  "vieille-dame",
  "silver",
  "albert",
  "hector",
  "blanche",
  "mortimer",
  "chuck",
  "jasmine",
  "fredo",
  "sandra",
  "clement",
  "marion",
  "lance-r",
  "lambda",
  "ariane",
  "amos",
  "policier",
  "pokefan",
  "crache-feu",
  "ecolier",
  "sage",
  "skieuse",
  "surfeur",
  "kimono",
  "flora",
  "bastien",
  "timmy",
  "roxanne",
  "voltere",
  "adriane",
  "norman",
  "alizee",
  "juan",
  "damien",
  "spectra",
  "glacia",
  "aragon",
  "pierre-rochard",
  "marc",
  "aqua",
  "magma",
  "matt",
  "sarah",
  "arthur",
  "kelvin",
  "max",
  "triathlete",
  "battle-girl",
  "tuber",
  "kindler",
  "ninja-boy",
  "expert",
  "guitarist",
  "bug-maniac",
  "hex-maniac",
  "ruin-maniac",
  "aroma-lady",
  "parasol-lady",
  "pokemon-breeder",
  "winstrate",
  "lady",
  "ranger",
  "collector",
  "rich-boy",
  "dragon-tamer",
  "pokefan-woman",
] as const;
export type SandboxTrainerId = (typeof SANDBOX_TRAINER_IDS)[number];

/** The SpriteKiln animations of a trainer, under their PMD names in the packed atlas. */
export const TRAINER_ANIMATIONS = [
  "Idle",
  "Walk",
  "Throw",
  "Hop",
  "Hurt",
  "Faint",
  "Command",
  "Item",
  "Celebrate",
  "Sit",
  "Sitcheer",
] as const;
export type TrainerAnimation = (typeof TRAINER_ANIMATIONS)[number];

/** Sprite-bundle id of a trainer: prefixed so it never collides with a Pokémon id. */
export function trainerSpriteId(trainerId: string): string {
  return `${TRAINER_SPRITE_ID_PREFIX}${trainerId}`;
}

export function isSandboxTrainerId(value: unknown): value is SandboxTrainerId {
  return SANDBOX_TRAINER_IDS.some((id) => id === value);
}

/** One Pokémon inside a sandbox team. All fields but `pokemon` are optional overrides. */
export interface SandboxMemberConfig {
  pokemon: string;
  /** Overrides the derived movepool head when non-empty. */
  moves?: string[];
  /** HP percentage (1-100). Omitted → 100. `0` spawns the member fainted (revive scenarios). */
  hp?: number;
  status?: StatusType | null;
  volatileStatus?: StatusType | null;
  statStages?: Partial<Record<StatName, number>>;
  heldItem?: HeldItemId;
  ability?: string;
  /** Nature override. Omitted → rolled from the creation seed (random). */
  nature?: Nature;
  /**
   * Niveau de CE Pokemon, 1 à 100. Omis → `DEFAULT_BATTLE_LEVEL` (50).
   *
   * Le niveau appartient au Pokemon : une équipe peut mélanger les niveaux. C'est le format de
   * partie qui les normalise quand il le décide (plan 215).
   */
  level?: number;
  /** Explicit spawn tile. Omitted → resolved from the format's spawn zone (+ cascade fallback). */
  position?: Position2D;
  direction?: Direction;
  /** Single passive move played each turn when the team is in "passive" (scripted) control. */
  defensiveMove?: string | null;
  /**
   * Pré-charge le compteur de Stockage (`stockpileCount`, plan 162). Permet de tester la RÉUSSITE
   * exacte de Relâche/Avale (dégâts/soin par palier) et le 3ᵉ palier sans enchaîner 3 tours de
   * Stockage (fragile). Harness e2e uniquement — pas exposé dans le studio.
   */
  stockpileCount?: number;
  /**
   * Active Délestage (`unburdenActive`, Vitesse ×2, plan 163) directement, sans simuler une perte
   * d'objet. Rend l'effet observable via l'ordre du Charge Time. Harness e2e uniquement.
   */
  unburdenActive?: boolean;
}

export interface SandboxTeamConfig {
  control: TeamControl;
  /** Required when `control === "scored"`. Omitted → "hard". */
  aiProfile?: AiProfileKey;
  /** 1..6 members. */
  members: SandboxMemberConfig[];
  /** Trainer standing behind the team, as scenery only: the engine never sees it (plan 252). */
  trainer?: SandboxTrainerId;
}

/**
 * Test-only tile seeding (plan 177): pre-place entry hazards, field terrains, global zones or a
 * Distorsion on explicit tiles at spawn, so the tile-info panel (and its e2e) can be exercised on a
 * populated tile without scripting the moves that would post them. Harness/demo only — not surfaced
 * in the studio UI. Each zone entry covers just its single tile (enough for the panel's per-tile read).
 */
export interface SandboxDebugTiles {
  hazards?: { kind: EntryHazardKind; x: number; y: number; layers?: number }[];
  fieldTerrains?: { kind: FieldTerrain; x: number; y: number }[];
  globalZones?: { kind: FieldGlobalKind; x: number; y: number }[];
  distortion?: Position2D[];
}

export interface SandboxConfig {
  /** Battle RNG seed → deterministic, replayable run (e2e/recette). Omitted → 0. */
  seed?: number;
  /**
   * Sandbox studio RNG mode. "random" rolls a fresh seed each launch (respects
   * Pokémon RNG); "deterministic" replays `seed`. Absent → inferred from `seed`
   * presence (present = deterministic, absent = random). e2e passes `seed` only.
   */
  rngMode?: "random" | "deterministic";
  /** Optional Tiled map URL (relative to public/), e.g. "assets/maps/dev/sandbox-flat.tmj" */
  mapUrl?: string;
  /** Light of a real battle, by day or by night. Omitted → the flat light the reference captures use. */
  moment?: "day" | "night";
  weather?: Weather;
  weatherTurns?: number;
  /**
   * Fog ennemi (plan 176): withhold enemy information — exact HP, unrevealed held item, Substitute
   * HP, absolute damage bounds in the forecast. A real battle always has it ON; the studio defaults
   * it OFF (absent → `false`) because debugging wants the exact figures.
   */
  fogOfWar?: boolean;
  /** Exactly two teams: Équipe 1 (Player1) and Équipe 2 (Player2). */
  teams: [SandboxTeamConfig, SandboxTeamConfig];
  /** Test-only tile seeding for the tile-info panel + its e2e (harness/demo only). */
  debugTiles?: SandboxDebugTiles;
}

export const DEFAULT_SANDBOX_CONFIG: SandboxConfig = {
  mapUrl: "assets/maps/dev/sandbox-flat.tmj",
  weather: Weather.None,
  weatherTurns: 5,
  teams: [
    { control: "player", members: [{ pokemon: "venusaur" }] },
    { control: "passive", members: [{ pokemon: "dummy" }] },
  ],
};

/**
 * Legacy flat sandbox config (pre-teams). Kept only as the input shape for
 * {@link normalizeSandboxConfig}; every consumer works on the v2 `teams` shape.
 */
interface LegacySandboxConfig {
  seed?: number;
  rngMode?: "random" | "deterministic";
  pokemon: string;
  moves: string[];
  hp: number;
  status: StatusType | null;
  volatileStatus: StatusType | null;
  statStages: Partial<Record<StatName, number>>;
  playerPosition?: Position2D;
  playerDirection?: Direction;
  dummyPokemon: string;
  dummyControl: "ai" | "player";
  dummyMove: string | null;
  dummyMoves: string[];
  dummyDirection: Direction;
  dummyHp: number;
  dummyStatus: StatusType | null;
  dummyVolatileStatus: StatusType | null;
  dummyStatStages: Partial<Record<StatName, number>>;
  heldItem?: HeldItemId;
  dummyHeldItem?: HeldItemId;
  playerAbility?: string;
  dummyAbility?: string;
  playerNature?: Nature;
  dummyNature?: Nature;
  dummyPosition?: Position2D;
  mapUrl?: string;
  weather?: Weather;
  weatherTurns?: number;
  fogOfWar?: boolean;
  /**
   * Niveau du joueur, et {@link LegacySandboxConfig.dummyLevel} celui de la cible — la forme à plat
   * n'ayant qu'un Pokemon par camp, un niveau par camp suffit à la couvrir.
   *
   * 🔴 Ce normaliseur recopie champ par champ, et les fixtures e2e sont TOUTES écrites à plat : un
   * champ que cette forme oublie est jeté EN SILENCE, donc intestable de bout en bout — la
   * configuration paraît acceptée et n'agit jamais. Le piège est déjà tombé une fois sur ce champ.
   */
  level?: number;
  /** Voir {@link LegacySandboxConfig.level}. */
  dummyLevel?: number;
}

const LEGACY_DEFAULTS: LegacySandboxConfig = {
  pokemon: "venusaur",
  moves: [],
  hp: 100,
  status: null,
  volatileStatus: null,
  statStages: {},
  dummyPokemon: "dummy",
  dummyControl: "ai",
  dummyMove: null,
  dummyMoves: [],
  dummyDirection: Direction.South,
  dummyHp: 100,
  dummyStatus: null,
  dummyVolatileStatus: null,
  dummyStatStages: {},
  mapUrl: "assets/maps/dev/sandbox-flat.tmj",
  weather: Weather.None,
  weatherTurns: 5,
};

function stripUndefined<T extends object>(value: T): T {
  for (const key of Object.keys(value) as (keyof T)[]) {
    if (value[key] === undefined) {
      delete value[key];
    }
  }
  return value;
}

function fromLegacy(raw: Partial<LegacySandboxConfig>): SandboxConfig {
  const flat: LegacySandboxConfig = { ...LEGACY_DEFAULTS, ...raw };

  const playerMember: SandboxMemberConfig = stripUndefined({
    pokemon: flat.pokemon,
    moves: flat.moves.length > 0 ? [...flat.moves] : undefined,
    hp: flat.hp,
    status: flat.status,
    volatileStatus: flat.volatileStatus,
    statStages: flat.statStages,
    heldItem: flat.heldItem,
    ability: flat.playerAbility,
    nature: flat.playerNature,
    level: flat.level,
    position: flat.playerPosition,
    direction: flat.playerDirection,
  });

  const dummyIsPlayer = flat.dummyControl === "player";
  const dummyMember: SandboxMemberConfig = stripUndefined({
    pokemon: flat.dummyPokemon,
    moves: dummyIsPlayer && flat.dummyMoves.length > 0 ? [...flat.dummyMoves] : undefined,
    hp: flat.dummyHp,
    status: flat.dummyStatus,
    volatileStatus: flat.dummyVolatileStatus,
    statStages: flat.dummyStatStages,
    heldItem: flat.dummyHeldItem,
    ability: flat.dummyAbility,
    nature: flat.dummyNature,
    level: flat.dummyLevel,
    position: flat.dummyPosition,
    direction: flat.dummyDirection,
    defensiveMove: flat.dummyMove,
  });

  return stripUndefined({
    seed: raw.seed,
    rngMode: raw.rngMode,
    mapUrl: flat.mapUrl,
    weather: flat.weather,
    weatherTurns: flat.weatherTurns,
    fogOfWar: raw.fogOfWar,
    teams: [
      { control: "player", members: [playerMember] },
      { control: dummyIsPlayer ? "player" : "passive", members: [dummyMember] },
    ],
  });
}

function normalizeTeam(raw: Partial<SandboxTeamConfig> | undefined, fallback: SandboxTeamConfig) {
  if (!raw || !Array.isArray(raw.members) || raw.members.length === 0) {
    return fallback;
  }
  const control: TeamControl = raw.control ?? fallback.control;
  const team: SandboxTeamConfig = {
    control,
    members: raw.members.slice(0, 6).map((member) => ({ ...member })),
  };
  if (control === "scored") {
    team.aiProfile = raw.aiProfile ?? "hard";
  }
  if (isSandboxTrainerId(raw.trainer)) {
    team.trainer = raw.trainer;
  }
  return team;
}

/**
 * Accept any persisted sandbox config — legacy flat (pre-teams) or v2 (`teams`) —
 * and return a fully-defaulted v2 config. Legacy configs (all existing e2e fixtures,
 * saved URLs) map to a single-member player team vs a single-member team whose
 * control mirrors the old `dummyControl` ("ai" → "passive").
 */
export function normalizeSandboxConfig(raw: unknown): SandboxConfig {
  const rawConfig = (raw ?? {}) as Record<string, unknown>;
  if (!Array.isArray(rawConfig.teams)) {
    return fromLegacy(rawConfig as Partial<LegacySandboxConfig>);
  }
  const teamsRaw = rawConfig.teams as Partial<SandboxTeamConfig>[];
  return stripUndefined({
    seed: rawConfig.seed as number | undefined,
    rngMode: rawConfig.rngMode as SandboxConfig["rngMode"],
    mapUrl: (rawConfig.mapUrl as string | undefined) ?? DEFAULT_SANDBOX_CONFIG.mapUrl,
    moment: rawConfig.moment as SandboxConfig["moment"],
    weather: (rawConfig.weather as Weather | undefined) ?? DEFAULT_SANDBOX_CONFIG.weather,
    weatherTurns:
      (rawConfig.weatherTurns as number | undefined) ?? DEFAULT_SANDBOX_CONFIG.weatherTurns,
    fogOfWar: rawConfig.fogOfWar as boolean | undefined,
    teams: [
      normalizeTeam(teamsRaw[0], DEFAULT_SANDBOX_CONFIG.teams[0]),
      normalizeTeam(teamsRaw[1], DEFAULT_SANDBOX_CONFIG.teams[1]),
    ],
    debugTiles: rawConfig.debugTiles as SandboxDebugTiles | undefined,
  });
}

/** Read a config pasted by hand. Throws on invalid JSON and on a Pokemon the game does not have. */
export function parseSandboxConfig(
  text: string,
  knownPokemonIds: ReadonlySet<string>,
): SandboxConfig {
  const config = normalizeSandboxConfig(JSON.parse(text));
  for (const { pokemon } of config.teams.flatMap((team) => team.members)) {
    if (!knownPokemonIds.has(pokemon)) {
      throw new Error(`Unknown Pokemon in sandbox config: ${pokemon}`);
    }
  }
  return config;
}
