import {
  type AdventureItemId,
  computeCombatStats,
  experienceForLevel,
  movesKnownAtLevel,
  Nature,
} from "@pokemon-tactic/core";
import { adventureSpecies, loadData } from "@pokemon-tactic/data";

/** Un Pokémon du joueur, dans l'équipe ou au PC (plan 255). */
export interface OwnedPokemon {
  /** Identifiant stable dans la sauvegarde (pas l'id d'instance du combat). */
  uid: string;
  species: string;
  level: number;
  /** Expérience totale sur la courbe de l'espèce. */
  experience: number;
  /** PV actuels ; ils persistent d'un combat à l'autre jusqu'au soin (decision-1221). */
  currentHp: number;
  moveIds: string[];
  nature: Nature;
}

export interface AdventureSave {
  version: number;
  playerName: string;
  team: OwnedPokemon[];
  box: OwnedPokemon[];
  bag: Partial<Record<AdventureItemId, number>>;
  /** Objets de quête (colis, Pokédex) et badges, par id. */
  keyItems: string[];
  badges: string[];
  money: number;
  /** Nœud de la carte du monde où se tient le joueur. */
  position: string;
  /** Dernier Centre Pokémon visité : là où ramène une défaite (decision-1209). */
  lastCenter: string;
  /** Drapeaux de la trame. */
  flags: string[];
  /** Dresseurs battus (ils ne barrent plus le passage). */
  defeatedTrainers: string[];
  /** Événement de trame à reprendre au retour sur la carte, après un combat. */
  pendingEvent: string | null;
  createdAt: string;
  /** Compteur pour les `uid`. */
  nextUid: number;
}

export const ADVENTURE_SAVE_VERSION = 1;
const STORAGE_KEY = "pt-adventure-save";

const NATURES: readonly Nature[] = Object.values(Nature);

export function randomNature(random: () => number = Math.random): Nature {
  return NATURES[Math.floor(random() * NATURES.length)] ?? Nature.Hardy;
}

let playableMoves: ReadonlySet<string> | null = null;

/** Capacités que le moteur sait jouer (celles qui ont une surcouche tactique). */
export function isPlayableMove(moveId: string): boolean {
  if (playableMoves === null) {
    playableMoves = new Set(loadData().moves.map((move) => move.id));
  }
  return playableMoves.has(moveId);
}

export function maxHpOf(pokemon: Pick<OwnedPokemon, "species" | "level" | "nature">): number {
  const definition = loadData().pokemon.find((entry) => entry.id === pokemon.species);
  if (definition === undefined) {
    return 1;
  }
  return computeCombatStats(definition.baseStats, pokemon.level, pokemon.nature).hp;
}

/** Un Pokémon neuf à `level`, PV pleins, ses 4 dernières capacités apprises. */
export function createOwnedPokemon(
  save: Pick<AdventureSave, "nextUid">,
  species: string,
  level: number,
  random: () => number = Math.random,
): OwnedPokemon {
  const data = adventureSpecies(species);
  const nature = randomNature(random);
  const owned: OwnedPokemon = {
    uid: `mon-${save.nextUid}`,
    species,
    level,
    experience: experienceForLevel(data.growthRate, level),
    currentHp: 1,
    moveIds: movesKnownAtLevel(data.learnset, level, isPlayableMove),
    nature,
  };
  owned.currentHp = maxHpOf(owned);
  return owned;
}

export function newAdventureSave(playerName: string): AdventureSave {
  return {
    version: ADVENTURE_SAVE_VERSION,
    playerName,
    team: [],
    box: [],
    bag: {},
    keyItems: [],
    badges: [],
    money: 3000,
    position: "pallet-town",
    lastCenter: "pallet-town",
    flags: [],
    defeatedTrainers: [],
    pendingEvent: null,
    createdAt: new Date().toISOString(),
    nextUid: 1,
  };
}

/**
 * Migrations, de la version N à N+1. Une sauvegarde ne se casse jamais quand une région sort
 * (decision-1228) : chaque changement de format ajoute une entrée ici.
 */
const MIGRATIONS: Readonly<
  Record<number, (save: Record<string, unknown>) => Record<string, unknown>>
> = {};

export function migrateSave(raw: unknown): AdventureSave {
  if (typeof raw !== "object" || raw === null) {
    throw new Error("save is not an object");
  }
  let save = raw as Record<string, unknown>;
  let version = typeof save.version === "number" ? save.version : 0;
  if (version > ADVENTURE_SAVE_VERSION) {
    throw new Error(`save version ${version} is newer than this game`);
  }
  while (version < ADVENTURE_SAVE_VERSION) {
    const migrate = MIGRATIONS[version];
    if (migrate === undefined) {
      throw new Error(`no migration from version ${version}`);
    }
    save = migrate(save);
    version++;
    save.version = version;
  }
  const defaults = newAdventureSave("");
  return { ...defaults, ...(save as Partial<AdventureSave>) } as AdventureSave;
}

export function loadAdventureSave(): AdventureSave | null {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return text === null ? null : migrateSave(JSON.parse(text));
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: une sauvegarde illisible doit laisser une trace
    console.error("adventure save unreadable", error);
    return null;
  }
}

export function writeAdventureSave(save: AdventureSave): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: un stockage plein ou refusé doit laisser une trace
    console.error("adventure save failed", error);
  }
}

export function clearAdventureSave(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/** Télécharge la sauvegarde en fichier JSON (export obligatoire, decision-1208). */
export function exportAdventureSave(save: AdventureSave): void {
  const blob = new Blob([JSON.stringify(save, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `pokemon-tactics-aventure-${save.playerName || "partie"}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Ouvre un sélecteur de fichier et rend la sauvegarde lue, migrée ; `null` si annulé. */
export function importAdventureSave(): Promise<AdventureSave | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      if (file === undefined) {
        resolve(null);
        return;
      }
      file
        .text()
        .then((text) => resolve(migrateSave(JSON.parse(text))))
        .catch(reject);
    });
    input.click();
  });
}
