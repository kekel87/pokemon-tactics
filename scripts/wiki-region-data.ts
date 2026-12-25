/**
 * Ce que partagent les scripts qui écrivent les données d'une région depuis le relevé des wikis (`wiki-sources.ts`,
 * plans 329 et 330) : rencontres de PokeAPI, dresseurs des pages de Bulbapedia, espèces absentes du jeu. Un lieu range
 * ses dresseurs dans l'ordre où sa page les donne, faute de leur position dans le jeu.
 */
import type { WorldMap } from "../packages/core/src/index.js";
import type {
  AdventureTrainer,
  AdventureTrainerKind,
} from "../packages/data/src/adventure/adventure-trainer.js";
import { playablePokemon } from "../packages/data/src/playable/playable-pokemon.js";
import {
  type Draw,
  inPlaceOrder,
  type Medium,
  openSources,
  type Placement,
  placementOf,
  shareOut,
  speciesId,
} from "./region-data.js";

/** Classe de Bulbapedia → la nôtre (`trainer-characters.ts`), puis son nom français au masculin et au féminin. */
export type TrainerClasses = Readonly<Record<string, readonly [string, string, string?]>>;

/** Les sbires de l'équipe adverse : ils ont leur clé de place (`page@team`) et un nom sans prénom. */
export interface Grunts {
  /** Classe de Bulbapedia → le nom affiché. */
  readonly names: Readonly<Record<string, string>>;
  readonly team: string;
  readonly classId: string;
}

export interface WikiRegion {
  /** Le nom des commandes, et le préfixe des ids. */
  readonly region: string;
  readonly map: WorldMap;
  /** La version du jeu dans PokeAPI. */
  readonly version: string;
  /** Milieu → méthodes de rencontre de PokeAPI. */
  readonly methods: Readonly<Record<Medium, readonly string[]>>;
  /** Une fiche `{{Trainerentry}}` d'un autre jeu. */
  readonly otherGame: RegExp;
  /** Le jeu d'une fiche `{{Party}}`. */
  readonly partyGame: RegExp;
  readonly classes: TrainerClasses;
  readonly grunts: Grunts;
}

interface PageTrainer {
  readonly part: string;
  readonly className: string;
  readonly name: string;
  readonly female: boolean;
  readonly prize: number;
  readonly team: AdventureTrainer["team"];
}

/** Un combat donné par une fiche complète (`{{Party}}`) : `rank`, la énième fiche de cette personne sur la page. */
export interface PartyTrainer {
  readonly page: string;
  readonly person: string;
  readonly rank?: number;
  readonly id: string;
  readonly kind: AdventureTrainerKind;
  readonly classId: string;
  readonly name: string;
  readonly node: string;
  readonly site?: string;
}

/** Une ligne sans ses modèles, ses renvois ni ses petites notes : ce que la page montre. */
const shown = (text: string): string =>
  text
    .replace(/\{\{color2\|[^|{}]*\|([^|{}]*)[^{}]*\}\}/g, "$1")
    .replace(/\{\{(?:tt|m|p|kal)\|([^|{}]*)[^{}]*\}\}/g, "$1")
    .replace(/<small>.*?<\/small>/g, "")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/<br ?\/?>.*?(?=\|)/g, "")
    .replace(/<[^>]*>/g, "");

/** Un paramètre nommé (`game=6`), hors des cases de la fiche. */
const NAMED_CELL = /^\w+=/;
const TEAM_START = 5;
/** Numéro, espèce, sexe, niveau, objet. */
const TEAM_CELLS = 5;

/** L'espèce sous le nom qu'en donnent les décompilations, que `speciesId` connaît. */
const wikiSpecies = (name: string): string =>
  speciesId(
    `SPECIES_${name.normalize("NFD").replace(/\p{M}/gu, "").trim().toUpperCase().replace(/['.]/g, "").replace(/[ -]/g, "_")}`,
  );

const slug = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[^\w ]/g, "")
    .trim()
    .replace(/ +/g, "-")
    .toLowerCase();

const POKEAPI_IDS: Readonly<Record<string, string>> = {
  farfetchd: "farfetch-d",
  flabebe: "flabe-be",
};

/** Les outils d'une région : tout se lit dans le relevé donné par `--sources`. */
export function openWikiRegion({
  region,
  map,
  version,
  methods,
  otherGame,
  partyGame,
  classes,
  grunts,
}: WikiRegion) {
  const { read } = openSources(region);

  /** Un tableau de PokeAPI, sans guillemets ni virgule dans ses champs. */
  function table(name: string): Record<string, string>[] {
    const [header = "", ...lines] = read(`${name}.csv`).trim().split("\n");
    const columns = header.split(",");
    return lines.map((line) => {
      const cells = line.split(",");
      return Object.fromEntries(columns.map((column, index) => [column, cells[index] ?? ""]));
    });
  }

  const slots = new Map(table("encounter_slots").map((slot) => [slot.id, slot]));
  const locations = new Map(table("locations").map((entry) => [entry.id, entry.identifier]));
  const areas = new Map(
    table("location_areas").map((area) => [
      area.id,
      `${locations.get(area.location_id)}${area.identifier ? `/${area.identifier}` : ""}`,
    ]),
  );
  /** Les espèces sous leur id du jeu, que PokeAPI écrit parfois autrement. */
  const species = table("pokemon_species").map((entry) => ({
    ...entry,
    identifier: POKEAPI_IDS[entry.identifier ?? ""] ?? entry.identifier ?? "",
    id: entry.id ?? "",
  }));
  const speciesNames = new Map(species.map(({ id, identifier }) => [id, identifier]));
  const encounters = table("encounters").filter(({ version_id }) => version_id === version);
  const playable = new Set(playablePokemon.map(({ id }) => id));
  const evolutionLevels = new Map(
    table("pokemon_evolution").map((entry) => [
      speciesNames.get(entry.evolved_species_id) ?? "",
      Number(entry.minimum_level),
    ]),
  );

  /** Le stade d'une espèce dans sa lignée : 0 pour la première. */
  function stageOf({ evolves_from_species_id: parent }: Record<string, string>): number {
    const before = species.find(({ id }) => id === parent);
    return before === undefined ? 0 : stageOf(before) + 1;
  }

  const replaced = new Map<string, Set<string>>();

  /**
   * L'espèce qui joue celle-ci à ce niveau (plan 329) : elle-même si le jeu l'a, sinon le stade présent le plus proche
   * de sa lignée ; à égale distance, l'évolution dès son niveau, le stade d'avant en dessous. `null` : aucun stade.
   */
  function presentStage(wanted: string, level: number): string | null {
    const own = species.find(({ identifier }) => identifier === wanted);
    if (playable.has(wanted) || own === undefined) {
      return wanted;
    }
    const stage = stageOf(own);
    const [closest] = species
      .filter(
        (entry) =>
          entry.evolution_chain_id === own.evolution_chain_id &&
          playable.has(entry.identifier ?? "") &&
          stageOf(entry) !== stage,
      )
      .map((entry) => {
        const evolved = stageOf(entry) > stage;
        const reached = level >= (evolutionLevels.get(entry.identifier ?? "") ?? 0);
        return {
          id: entry.identifier ?? "",
          distance: Math.abs(stageOf(entry) - stage),
          fits: !evolved || reached,
          evolved,
        };
      })
      .sort(
        (first, second) =>
          first.distance - second.distance ||
          Number(second.fits) - Number(first.fits) ||
          Number(second.evolved) - Number(first.evolved),
      );
    const result = closest?.id ?? null;
    replaced.set(wanted, (replaced.get(wanted) ?? new Set()).add(result ?? "écartée"));
    return result;
  }

  const presentTeam = (team: AdventureTrainer["team"]): AdventureTrainer["team"] =>
    team.flatMap(({ species: wanted, level }) => {
      const present = presentStage(wanted, level);
      return present === null ? [] : [{ species: present, level }];
    });

  /** Les tirages d'un lieu de PokeAPI (`lieu` ou `lieu/zone`) ; les saisons s'y mêlent à parts égales. */
  function drawsOf(place: string, medium: Medium): Draw[] {
    return encounters.flatMap((entry) => {
      const area = areas.get(entry.location_area_id) ?? "";
      const slot = slots.get(entry.encounter_slot_id);
      const inPlace = area === place || area.startsWith(`${place}/`);
      const wanted = speciesNames.get(entry.pokemon_id);
      if (
        !inPlace ||
        slot === undefined ||
        !methods[medium].includes(slot.encounter_method_id ?? "") ||
        wanted === undefined
      ) {
        return [];
      }
      const present = presentStage(wanted, Number(entry.min_level));
      if (present === null) {
        return [];
      }
      return [
        {
          species: speciesId(present),
          min: Number(entry.min_level),
          max: Number(entry.max_level),
          weight: Number(slot.rarity),
        },
      ];
    });
  }

  /** Les dresseurs d'une page, dans son ordre ; ceux des autres jeux sont écartés. */
  function trainersOn(page: string): PageTrainer[] {
    let part = "";
    const found: PageTrainer[] = [];
    for (const line of read(`${page}.txt`).split("\n")) {
      const title = /^=+\s*(.*?)\s*=+$/.exec(line)?.[1];
      if (title !== undefined) {
        part = title;
        continue;
      }
      const divider = /^\{\{trainerdiv\|[^|}]*\|(.*)\}\}/i.exec(line)?.[1];
      if (divider && !divider.includes("CURRENTMONTH") && !divider.includes("December")) {
        part = shown(divider);
        continue;
      }
      const entry = /^\{\{trainerentry\|(.*)\}\}/i.exec(line)?.[1];
      if (entry === undefined || otherGame.test(entry)) {
        continue;
      }
      const cells = shown(entry)
        .split("|")
        .filter((cell) => !NAMED_CELL.test(cell));
      const [sprite = "", className = "", name = "", prize = "", size = ""] = cells;
      const team = Array.from({ length: Number(size) || 0 }, (_, index) => {
        const at = TEAM_START + index * TEAM_CELLS;
        return { species: cells[at + 1] ?? "", level: Number(cells[at + 3]) };
      });
      if (team.length === 0 || team.some(({ species, level }) => !species || !(level > 0))) {
        process.stdout.write(`Équipe illisible : ${page}, ${className} ${name}\n`);
        continue;
      }
      const present = presentTeam(
        team.map(({ species: wanted, level }) => ({ species: wikiSpecies(wanted), level })),
      );
      if (present.length === 0) {
        process.stdout.write(`Équipe absente du jeu : ${page}, ${className} ${name}\n`);
        continue;
      }
      found.push({
        part,
        className,
        name,
        female: / F\.png/.test(sprite),
        prize: Number(prize.replace(/\D/g, "")),
        team: present,
      });
    }
    return found;
  }

  function partyTrainer(entry: PartyTrainer): AdventureTrainer {
    const parties = read(`${entry.page}.txt`)
      .split(/^\{\{Party(?:\/2)?\s*$/m)
      .slice(1)
      .map((text) => text.split("{{Party/end}}")[0] ?? "")
      .filter((text) => /\| *name *= *(.*)/.exec(text)?.[1]?.includes(entry.person));
    const party = parties[entry.rank ?? 0];
    if (party === undefined || !partyGame.test(party)) {
      throw new Error(`fiche introuvable : ${entry.person}, ${entry.page}, ${entry.rank ?? 0}`);
    }
    const team = presentTeam(
      [...party.matchAll(/\| *pokemon *= *([A-Za-z][^\n]*)[\s\S]*?\| *level *= *(\d+)/g)].map(
        ([, wanted = "", level]) => ({ species: wikiSpecies(wanted), level: Number(level) }),
      ),
    );
    return {
      id: entry.id,
      kind: entry.kind,
      classId: entry.classId,
      name: entry.name,
      nodeId: entry.node,
      ...(entry.site === undefined ? {} : { site: entry.site }),
      team,
      reward: Number(/prize *= *[^\d\n]*([\d,]+)/.exec(party)?.[1]?.replace(",", "") ?? 0),
    };
  }

  const ids = new Map<string, number>();
  function buildTrainer(page: string, trainer: PageTrainer): Omit<AdventureTrainer, "nodeId"> {
    const { className, name, female, prize: reward, team } = trainer;
    const key = `${region}-${slug(`${className} ${name}`)}`;
    const count = (ids.get(key) ?? 0) + 1;
    ids.set(key, count);
    const id = count === 1 ? key : `${key}-${count}`;
    const gruntName = grunts.names[className];
    if (gruntName !== undefined) {
      return {
        id,
        kind: "rocket",
        classId: grunts.classId,
        name: gruntName,
        team,
        reward,
      };
    }
    if (name.trim() === "") {
      throw new Error(`dresseur sans prénom : ${className} (${page})`);
    }
    const known = classes[className];
    if (known === undefined) {
      throw new Error(`classe sans traduction : ${className} (${page})`);
    }
    const [classId, male, woman = male] = known;
    const label = female ? woman : male;
    return {
      id,
      kind: "route",
      classId,
      name: `${label} ${name.replace(" & ", " et ")}`,
      team,
      reward,
    };
  }

  /**
   * Les dresseurs des routes, puis ceux des lieux. `places` : page de Bulbapedia → étapes qui se partagent ses
   * dresseurs ; `page#partie`, ceux d'un de ses intertitres ; `page@équipe`, les sbires. Les autres routes suivent leur
   * numéro. `reasons` : les pages ou parties dont les dresseurs ne sont pas repris, et pourquoi.
   */
  function placeTrainers({
    routes,
    routeName,
    places,
    reasons,
  }: {
    readonly routes: readonly string[];
    readonly routeName: RegExp;
    readonly places: Readonly<Record<string, Placement>>;
    readonly reasons: Readonly<Record<string, string>>;
  }) {
    const pages = new Set([
      ...routes,
      ...[...Object.keys(places), ...Object.keys(reasons)].map((key) => key.split(/[#@]/)[0] ?? ""),
    ]);
    /** La clé de place d'un dresseur, la plus précise d'abord. */
    function placeKey(page: string, { className, part }: PageTrainer): string {
      const keys = [...Object.keys(reasons), ...Object.keys(places)];
      const partKey = keys.find(
        (key) => key.startsWith(`${page}#`) && part.startsWith(key.split("#")[1] ?? ""),
      );
      const team = `${page}@${grunts.team}`;
      return partKey ?? (className in grunts.names && team in places ? team : page);
    }

    const placed = new Map<string, AdventureTrainer[]>();
    const leftOut = new Map<string, number>();
    for (const page of pages) {
      const groups = Map.groupBy(trainersOn(page), (trainer) => placeKey(page, trainer));
      for (const [key, group] of groups) {
        if (key in reasons) {
          leftOut.set(key, group.length);
          continue;
        }
        const placement = placementOf(map, places, routeName, key);
        if (placement === undefined) {
          throw new Error(`page sans place : ${key} (${group.length} dresseurs)`);
        }
        const spots = shareOut(
          group.map((_, index) => String(index)),
          placement,
        );
        placed.set(
          key,
          group.map((trainer, index) => {
            const { id, kind, classId, name, team, reward } = buildTrainer(page, trainer);
            const spot = spots[index];
            return {
              id,
              kind,
              classId,
              name,
              nodeId: spot?.node ?? "",
              ...(spot?.site === undefined ? {} : { site: spot.site }),
              team,
              reward,
            };
          }),
        );
      }
    }
    const { onRoutes, inPlaces } = inPlaceOrder(placed, places);
    return { trainers: [...onRoutes, ...inPlaces], leftOut };
  }

  /** Les espèces que le jeu n'a pas, et ce qui les remplace. */
  const reportReplaced = (): void => {
    for (const [wanted, stages] of replaced) {
      process.stdout.write(`Absent du jeu : ${wanted} → ${[...stages].join(", ")}\n`);
    }
  };

  /**
   * Un combat d'un personnage dont l'équipe dépend du starter : une fiche par starter, à partir de la `rank`-ième,
   * reconnue à la lignée que `against` donne pour ce starter.
   */
  function starterTrainers(
    entry: PartyTrainer,
    against: Readonly<Record<string, readonly string[]>>,
  ): AdventureTrainer[] {
    const parties = Object.keys(against).map((_, offset) =>
      partyTrainer({ ...entry, rank: (entry.rank ?? 0) + offset }),
    );
    return Object.entries(against).map(([starter, line]) => {
      const party = parties.find(({ team }) => team.some(({ species: own }) => line.includes(own)));
      if (party === undefined) {
        throw new Error(`${entry.person} sans ${line[0]} : ${entry.page}`);
      }
      return { ...party, id: `${entry.id}-vs-${starter}` };
    });
  }

  return { drawsOf, partyTrainer, starterTrainers, placeTrainers, reportReplaced };
}

/** La même valeur pour chacune de ces étapes. */
export const each = <Value>(nodes: readonly string[], value: Value): Record<string, Value> =>
  Object.fromEntries(nodes.map((node) => [node, value]));

/** Les salles d'un lieu qu'on traverse. */
export const roomsOf = (map: WorldMap, name: string): string[] =>
  map.nodes.filter((node) => "floor" in node && node.name === name).map(({ id }) => id);

export const rooms = (...nodes: string[]): Placement => ({ nodes });
