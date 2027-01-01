/**
 * Ce que partagent les scripts qui écrivent les données d'une région depuis le relevé des wikis (`wiki-sources.ts`,
 * plans 329 et 330) : rencontres de PokeAPI, dresseurs des pages de Bulbapedia, espèces absentes du jeu. Un lieu range
 * ses dresseurs dans l'ordre où sa page les donne, faute de leur position dans le jeu.
 */
import type { StatName, WorldMap } from "../packages/core/src/index.js";
import type {
  AdventureTrainer,
  AdventureTrainerKind,
} from "../packages/data/src/adventure/adventure-trainer.js";
import { MEGA_STONES } from "../packages/data/src/playable/mega-stones.js";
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

/**
 * Classe de Bulbapedia → la nôtre (`trainer-characters.ts`), puis son nom français au masculin et au féminin, et la
 * classe des femmes quand elles ont un autre portrait.
 */
export type TrainerClasses = Readonly<Record<string, readonly [string, string, string?, string?]>>;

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
  /** Le titre d'une partie de page qui parle d'un autre jeu : ses dresseurs sont laissés. */
  readonly otherPart?: RegExp;
  /** Le jeu d'une fiche `{{Party}}`. */
  readonly partyGame: RegExp;
  readonly classes: TrainerClasses;
  readonly grunts: Grunts;
  /** Les employés d'une autre équipe adverse, comme les sbires. */
  readonly otherGrunts?: Grunts;
  /** Vrai si les sauvages gardent leur forme (`rattata-alola`). */
  readonly wildForms?: boolean;
  /** Une espèce absente du jeu → la forme régionale qui la remplace, quand la lignée ordinaire n'est pas la sienne. */
  readonly standIns?: Readonly<Record<string, string>>;
  /** Un sauvage de ce niveau ou plus n'apparaît qu'après la Ligue : il est laissé. */
  readonly wildLevelLimit?: number;
}

/** Un combat d'une épreuve d'Alola : des Pokémon sans dresseur, lus dans la page du lieu. */
export interface TrialFight {
  readonly page: string;
  readonly id: string;
  readonly name: string;
  readonly node: string;
  readonly site: string;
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
    `SPECIES_${name.normalize("NFD").replace(/\p{M}/gu, "").trim().toUpperCase().replace(/['.:]/g, "").replace(/[ -]/g, "_")}`,
  );

const slug = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[^\w ]/g, "")
    .trim()
    .replace(/ +/g, "-")
    .toLowerCase();

/** La fin d'un numéro (`105A`, `741Pa`) → la forme, comme l'écrivent les fiches. */
const FORM_LETTERS: Readonly<Record<string, string>> = {
  A: "Alola",
  G: "Galar",
  "741Pa": "Pau",
  "741Po": "Pom-Pom",
  "741Se": "Sensu",
  "745Mn": "Midnight",
};
/** La même chose dans les fiches de la neuvième génération : `0128-Paldea Aqua`, `0849-Low Key`, `0876-Female`. */
const NAMED_FORMS: Readonly<Record<string, string>> = { Female: "F", Blue: "Blue Striped" };
const formOfNumber = (number: string): string | undefined => {
  const named = /^0\d{3}-(.+)$/.exec(number.trim())?.[1];
  if (named !== undefined) {
    return NAMED_FORMS[named] ?? named;
  }
  const [, digits = "", letter = ""] = /^0?(\d{3,4})([A-Z][a-z]?)$/.exec(number.trim()) ?? [];
  return FORM_LETTERS[`${digits}${letter}`] ?? FORM_LETTERS[letter];
};

/** Le nom des hausses de `{{stat}}` → nos statistiques. */
const STAT_NAMES: Readonly<Record<string, StatName>> = {
  Attack: "attack",
  Defense: "defense",
  "Special Attack": "spAttack",
  "Special Defense": "spDefense",
  Speed: "speed",
};

const POKEAPI_IDS: Readonly<Record<string, string>> = {
  farfetchd: "farfetch-d",
  flabebe: "flabe-be",
  sirfetchd: "sirfetch-d",
  "farfetchd-galar": "farfetch-d-galar",
  "darmanitan-galar-standard": "darmanitan-galar",
};

/** Les outils d'une région : tout se lit dans le relevé donné par `--sources`. */
export function openWikiRegion({
  region,
  map,
  version,
  methods,
  otherGame,
  otherPart,
  partyGame,
  classes,
  grunts,
  otherGrunts,
  wildForms = false,
  standIns = {},
  wildLevelLimit = Number.POSITIVE_INFINITY,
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
  const encounters = table("encounters").filter(
    ({ version_id, min_level }) => version_id === version && Number(min_level) < wildLevelLimit,
  );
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

  /** Les Pokémon de PokeAPI ; avec `wildForms`, une forme du jeu garde son id, une autre rend son espèce. */
  const pokemonNames = new Map(speciesNames);
  for (const { id, identifier, species_id: ownSpecies } of wildForms ? table("pokemon") : []) {
    if (id !== undefined && !pokemonNames.has(id)) {
      const form = POKEAPI_IDS[identifier ?? ""] ?? identifier ?? "";
      pokemonNames.set(id, playable.has(form) ? form : (speciesNames.get(ownSpecies) ?? form));
    }
  }

  /** L'espèce d'une fiche dans sa forme (`-Alola`, `-Midnight`), si le jeu l'a. */
  function formOf(name: string, form = ""): string {
    const own = wikiSpecies(name);
    const id = `${own}-${slug(form.replaceAll("-", " "))}`;
    return playable.has(id) ? id : own;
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
    const standIn = standIns[wanted];
    if (standIn !== undefined) {
      replaced.set(wanted, new Set([standIn]));
      return standIn;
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
    team.flatMap((member) => {
      const present = presentStage(member.species, member.level);
      return present === null ? [] : [{ ...member, species: present }];
    });

  /** Les tirages d'un lieu de PokeAPI (`lieu` ou `lieu/zone`) ; les saisons s'y mêlent à parts égales. */
  function drawsOf(place: string, medium: Medium): Draw[] {
    return encounters.flatMap((entry) => {
      const area = areas.get(entry.location_area_id) ?? "";
      const slot = slots.get(entry.encounter_slot_id);
      const inPlace = area === place || area.startsWith(`${place}/`);
      const wanted = pokemonNames.get(entry.pokemon_id);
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
          species: playable.has(present) ? present : speciesId(present),
          min: Number(entry.min_level),
          max: Number(entry.max_level),
          weight: Number(slot.rarity),
        },
      ];
    });
  }

  /**
   * Les tirages d'une page de Bulbapedia (`{{Catch/entry9}}`), pour une région que PokeAPI n'a pas : numéro, espèce,
   * présence dans la première version, dans la seconde, niveaux, taux.
   */
  function pageDraws(page: string, medium: Medium): Draw[] {
    const marks =
      medium === "grass" ? /\|(?:land|overland)=yes/ : /\|(?:watersurface|underwater)=yes/;
    return read(`${page}.txt`)
      .split("\n")
      .filter((line) => line.startsWith("{{Catch/entry9|") && marks.test(line))
      .flatMap((line) => {
        const cells = line.replace(/^\{\{[^|]*\||\}\}.*$/g, "").split("|");
        const [number = "", name = "", first, , levels = "", rate] = cells.filter(
          (cell) => !/^\w+=/.test(cell),
        );
        const [min = 0, max = min] = (levels.match(/\d+/g) ?? []).map(Number);
        const species = formOf(name.replaceAll("&nbsp;", " "), formOfNumber(number));
        const present = first === "yes" ? presentStage(species, min) : null;
        return present === null || !(min > 0) || !(Number(rate) > 0)
          ? []
          : [{ species: present, min, max, weight: Number(rate) }];
      });
  }

  /** Les dresseurs d'une page, dans son ordre ; ceux des autres jeux sont écartés. */
  function trainersOn(page: string): PageTrainer[] {
    let part = "";
    /** Le rang du titre d'un autre jeu : tout est laissé jusqu'au prochain titre du même rang. */
    let otherRank: number | null = null;
    const found: PageTrainer[] = [];
    for (const line of read(`${page}.txt`).split("\n")) {
      const [, rank, title] = /^(=+)\s*(.*?)\s*=+$/.exec(line) ?? [];
      if (rank !== undefined && title !== undefined) {
        part = title;
        if (otherRank === null || rank.length <= otherRank) {
          otherRank = otherPart?.test(title) === true ? rank.length : null;
        }
        continue;
      }
      if (otherRank !== null) {
        continue;
      }
      const divider = /^\{\{trainerdiv\|[^|}]*\|(.*)\}\}/i.exec(line)?.[1];
      if (divider && !divider.includes("CURRENTMONTH") && !divider.includes("December")) {
        part = shown(divider);
        continue;
      }
      const entry = /^\{\{trainerentry(?:\/suffix)?\|(.*)\}\}/i.exec(line)?.[1];
      if (entry === undefined || otherGame.test(entry)) {
        continue;
      }
      const cells = shown(entry)
        .split("|")
        .filter((cell) => !NAMED_CELL.test(cell));
      const [sprite = "", className = "", name = "", prize = "", size = ""] = cells;
      const team = Array.from({ length: Number(size) || 0 }, (_, index) => {
        const at = TEAM_START + index * TEAM_CELLS;
        return {
          number: cells[at] ?? "",
          species: cells[at + 1] ?? "",
          level: Number(cells[at + 3]),
        };
      });
      if (team.length === 0 || team.some(({ species, level }) => !species || !(level > 0))) {
        process.stdout.write(`Équipe illisible : ${page}, ${className} ${name}\n`);
        continue;
      }
      const present = presentTeam(
        team.map(({ number, species: wanted, level }) => ({
          species: formOf(wanted, formOfNumber(number)),
          level,
        })),
      );
      if (present.length === 0) {
        process.stdout.write(`Équipe absente du jeu : ${page}, ${className} ${name}\n`);
        continue;
      }
      found.push({
        part,
        className,
        name,
        female: / F(?: \w+){0,2}\.png/.test(sprite),
        prize: Number(prize.replace(/\D/g, "")),
        team: present,
      });
    }
    return found;
  }

  /** Le Pokémon d'une fiche (`{{Party}}` ou `{{Pokémon}}`). */
  const memberOf = (card: string): AdventureTrainer["team"][number] => {
    const field = (name: string): string =>
      new RegExp(`^\\| *${name} *= *(.*)`, "m").exec(card)?.[1]?.trim() ?? "";
    const held = [...MEGA_STONES.keys()].find((stone) => stone === slug(field("held")));
    return {
      species: formOf(field("pokemon"), field("form")),
      level: Number.parseInt(field("level"), 10),
      ...(held === undefined ? {} : { megaStone: held }),
    };
  };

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
      party
        .split(/^(?=\| *pokemon *= *[A-Za-z])/m)
        .slice(1)
        .map(memberOf),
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
    const own = [grunts, otherGrunts].find((entry) => entry && className in entry.names);
    if (own !== undefined) {
      return {
        id,
        kind: "rocket",
        classId: own.classId,
        name: own.names[className] ?? className,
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
    const [classOfMan, man, woman = man, classOfWoman = classOfMan] = known;
    const [classId, label] = female ? [classOfWoman, woman] : [classOfMan, man];
    return {
      id,
      kind: "route",
      classId,
      name: `${label} ${name.replace(/ (?:&|and) /, " et ")}`,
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
      const own = [grunts, otherGrunts].find((entry) => entry && className in entry.names);
      const team = `${page}@${own?.team}`;
      return partKey ?? (team in places ? team : page);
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

  /**
   * Le Pokémon Dominant d'une épreuve et ses alliés : la fiche dont la légende dit « Totem `totem` », et les « Ally »
   * qui la suivent. Son aura (« Aura: +1 Defense ») donne ses hausses.
   */
  function totemFight(totem: string, entry: TrialFight): AdventureTrainer {
    const cards = read(`${entry.page}.txt`).split(/^\{\{Pokémon\s*$/m);
    const caption = (card: string): string => /\| *caption *= *(.*)/.exec(card)?.[1] ?? "";
    const start = cards.findIndex((card) => caption(card).includes(`Totem ${totem}<br>Aura`));
    if (start < 0) {
      throw new Error(`Pokémon Dominant introuvable : ${totem}, ${entry.page}`);
    }
    const rest = cards.slice(start + 1);
    const end = rest.findIndex((card) => !caption(card).includes("Ally"));
    const own = [cards[start] ?? "", ...rest.slice(0, end < 0 ? rest.length : end)];
    const aura = shown(caption(own[0] ?? "").replace(/\{\{stat\|([^|{}]*)[^{}]*\}\}/g, "$1"));
    const [, stages, stats = ""] = /Aura: \+(\d) ([^']*)/.exec(aura) ?? [];
    const boosts = Object.fromEntries(
      stats.split(", ").map((name) => {
        const stat = STAT_NAMES[name.trim()];
        if (stat === undefined) {
          throw new Error(`aura illisible : ${aura}`);
        }
        return [stat, Number(stages)];
      }),
    );
    return {
      ...trialFight(entry, own.map(memberOf)),
      classId: "totem",
      boosts,
    };
  }

  /** Des Pokémon sauvages d'une épreuve, avant le Dominant. */
  function trialFight(
    { id, name, node, site }: TrialFight,
    team: AdventureTrainer["team"],
  ): AdventureTrainer {
    return {
      id,
      kind: "trial",
      classId: "trial",
      name,
      nodeId: node,
      site,
      team: presentTeam(team),
      reward: 0,
    };
  }

  return {
    drawsOf,
    pageDraws,
    partyTrainer,
    starterTrainers,
    placeTrainers,
    totemFight,
    trialFight,
    reportReplaced,
  };
}

/** La même valeur pour chacune de ces étapes. */
export const each = <Value>(nodes: readonly string[], value: Value): Record<string, Value> =>
  Object.fromEntries(nodes.map((node) => [node, value]));

/** Les salles d'un lieu qu'on traverse. */
export const roomsOf = (map: WorldMap, name: string): string[] =>
  map.nodes.filter((node) => "floor" in node && node.name === name).map(({ id }) => id);

export const rooms = (...nodes: string[]): Placement => ({ nodes });
