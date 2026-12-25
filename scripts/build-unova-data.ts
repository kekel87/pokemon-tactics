/**
 * Écrit les rencontres sauvages et les dresseurs d'Unys (plan 329), version Noir :
 * `packages/data/src/adventure/unova-encounters.ts` et `unova-trainers.ts`.
 *
 * Source (hors git) : le relevé de `fetch-unova-sources`. Espèces, niveaux et primes viennent des pages ; un lieu
 * range ses dresseurs dans l'ordre où sa page les donne, faute de leur position dans le jeu.
 *
 * Usage : pnpm build-unova-data --sources <dossier du relevé>
 */
import type {
  AdventureTrainer,
  AdventureTrainerKind,
} from "../packages/data/src/adventure/adventure-trainer.js";
import { unovaMap } from "../packages/data/src/adventure/unova-map.js";
import { playablePokemon } from "../packages/data/src/playable/playable-pokemon.js";
import {
  buildEncounters,
  type Draw,
  type EncounterSource,
  inPlaceOrder,
  type Medium,
  openSources,
  type Placement,
  placementOf,
  shareOut,
  site,
  speciesId,
  writeRegion,
} from "./region-data.js";

const { read } = openSources("unova");

// Rencontres sauvages

/** Un tableau de PokeAPI, sans guillemets ni virgule dans ses champs. */
function table(name: string): Record<string, string>[] {
  const [header = "", ...lines] = read(`${name}.csv`).trim().split("\n");
  const columns = header.split(",");
  return lines.map((line) => {
    const cells = line.split(",");
    return Object.fromEntries(columns.map((column, index) => [column, cells[index] ?? ""]));
  });
}

const BLACK = "17";
const METHODS: Readonly<Record<Medium, string>> = { grass: "1", surf: "5" };
const slots = new Map(table("encounter_slots").map((slot) => [slot.id, slot]));
const locations = new Map(table("locations").map((entry) => [entry.id, entry.identifier]));
const areas = new Map(
  table("location_areas").map((area) => [
    area.id,
    `${locations.get(area.location_id)}${area.identifier ? `/${area.identifier}` : ""}`,
  ]),
);
const speciesNames = new Map(
  table("pokemon_species").map(({ id, identifier }) => [id, identifier]),
);
const blackEncounters = table("encounters").filter(({ version_id }) => version_id === BLACK);

const playable = new Set(playablePokemon.map(({ id }) => id));
const species = table("pokemon_species");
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
  return blackEncounters.flatMap((entry) => {
    const area = areas.get(entry.location_area_id) ?? "";
    const slot = slots.get(entry.encounter_slot_id);
    const inPlace = area === place || area.startsWith(`${place}/`);
    const wanted = speciesNames.get(entry.pokemon_id);
    if (!inPlace || slot?.encounter_method_id !== METHODS[medium] || wanted === undefined) {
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

const each = <Value>(nodes: readonly string[], value: Value): Record<string, Value> =>
  Object.fromEntries(nodes.map((node) => [node, value]));
const roomsOf = (name: string): string[] =>
  unovaMap.nodes.filter((node) => "floor" in node && node.name === name).map(({ id }) => id);

const ENCOUNTER_SOURCES: Readonly<Record<string, EncounterSource>> = {
  dreamyard: ["grass", "dreamyard"],
  "wellspring-cave": ["grass", "wellspring-cave"],
  "pinwheel-forest-east": ["grass", "pinwheel-forest/outside"],
  "pinwheel-forest-2": ["grass", "pinwheel-forest/inside"],
  "pinwheel-forest-west": ["grass", "pinwheel-forest/inside"],
  "desert-resort": ["grass", "desert-resort"],
  "relic-castle": ["grass", "relic-castle"],
  "lostlorn-forest": ["grass", "lostlorn-forest"],
  "cold-storage": ["grass", "cold-storage"],
  ...each<EncounterSource>(roomsOf("chargestone-cave"), ["grass", "chargestone-cave"]),
  "mistralton-cave": ["grass", "mistralton-cave"],
  "celestial-tower": ["grass", "celestial-tower"],
  ...each<EncounterSource>(roomsOf("twist-mountain"), ["grass", "twist-mountain"]),
  "dragonspiral-tower": ["grass", "dragonspiral-tower"],
  "moor-of-icirrus": ["grass", "moor-of-icirrus"],
  "challengers-cave": ["grass", "challengers-cave"],
  ...each<EncounterSource>(roomsOf("victory-road"), ["grass", "unova-victory-road"]),
  "giant-chasm": ["grass", "giant-chasm"],
  "abundant-shrine": ["grass", "abundant-shrine"],
  "undella-bay": ["surf", "undella-bay"],
};

// Dresseurs

const rooms = (...nodes: string[]): Placement => ({ nodes });

/**
 * Page de Bulbapedia → étapes qui se partagent ses dresseurs. `page#partie` : ceux d'un de ses intertitres ;
 * `page@plasma` : les sbires de la Team Plasma. Les autres routes suivent leur numéro.
 */
const TRAINER_PLACES: Readonly<Record<string, Placement>> = {
  Unova_Route_1: rooms("unova-route-17-1"),
  "Dreamyard@plasma": site("dreamyard", "dreamyard-plasma"),
  Dreamyard: rooms("dreamyard"),
  Striaton_Gym: rooms("striaton-city"),
  "Wellspring_Cave@plasma": site("wellspring-cave", "wellspring-plasma"),
  Nacrene_Gym: rooms("nacrene-city"),
  "Pinwheel_Forest#Outer area": rooms("pinwheel-forest-east"),
  "Pinwheel_Forest@plasma": site("pinwheel-forest-west", "pinwheel-plasma"),
  Pinwheel_Forest: rooms("pinwheel-forest-2", "pinwheel-forest-west"),
  "Castelia_City@plasma": site("castelia-city", "castelia-plasma"),
  "Castelia_City#47F": site("castelia-city", "battle-company"),
  "Castelia_City#55F": site("castelia-city", "battle-company"),
  Castelia_City: site("castelia-city", "castelia-dancers"),
  Castelia_Gym: rooms("castelia-city"),
  "Liberty_Garden@plasma": site("liberty-garden", "liberty-plasma"),
  Desert_Resort: rooms("desert-resort"),
  "Relic_Castle@plasma": site("relic-castle", "relic-plasma"),
  Relic_Castle: rooms("relic-castle"),
  "Nimbasa_City@plasma": site("nimbasa-city", "nimbasa-plasma"),
  Nimbasa_Gym: rooms("nimbasa-city"),
  "Cold_Storage@plasma": site("cold-storage", "cold-storage-plasma"),
  Cold_Storage: rooms("cold-storage"),
  Driftveil_Gym: rooms("driftveil-city"),
  "Chargestone_Cave#1F": rooms("chargestone-cave-south"),
  Chargestone_Cave: rooms("chargestone-cave-2", "chargestone-cave-3", "chargestone-cave-north"),
  Mistralton_Cave: rooms("mistralton-cave"),
  Mistralton_Gym: rooms("mistralton-city"),
  Celestial_Tower: rooms("celestial-tower"),
  Twist_Mountain: rooms(...roomsOf("twist-mountain")),
  "Dragonspiral_Tower@plasma": site("dragonspiral-tower", "dragonspiral-plasma"),
  Dragonspiral_Tower: rooms("dragonspiral-tower"),
  Moor_of_Icirrus: rooms("moor-of-icirrus"),
  Icirrus_Gym: rooms("icirrus-city"),
  Tubeline_Bridge: rooms("unova-route-9-1"),
  "Challenger's_Cave": rooms("challengers-cave"),
  Opelucid_Gym: rooms("opelucid-city"),
  Village_Bridge: rooms("unova-route-11-3"),
  Undella_Bay: rooms("undella-bay"),
  Abundant_Shrine: rooms("abundant-shrine"),
  Marvelous_Bridge: rooms("unova-route-15-2"),
  P2_Laboratory: rooms("p2-laboratory"),
};

const DAILY = "des dresseurs qui changent chaque jour";
const TRADE = "un combat après un échange";
/** Les pages ou parties dont les dresseurs ne sont pas repris, et pourquoi (plan 329). */
const LEFT_OUT: Readonly<Record<string, string>> = {
  "Unova_Route_3#Requires Surf": "bien plus fort que la route, derrière l'eau",
  "Dreamyard#Basement": "niveaux 63 à 65, après la Ligue",
  "Wellspring_Cave#B1F": "niveau 35, derrière l'eau",
  "Relic_Castle#Lowest floor": "niveau 64, après la Ligue",
  Black_City: "des dresseurs qui changent avec les habitants",
  Nimbasa_City: DAILY,
  Undella_Town: DAILY,
  Opelucid_City: "la Maison des Combats, facultative",
  Nacrene_City: TRADE,
  Driftveil_City: TRADE,
  "Chargestone_Cave#After defeating Ghetsis": "après la Ligue",
};

/**
 * Classe → la nôtre (`trainer-characters.ts`), puis son nom français au masculin et au féminin : celui de Noir et Blanc
 * d'après la page de chaque classe sur Poképédia (relevé du 2026-12-25). Une Topdresseuse n'y a pas encore de nom à elle.
 */
const CLASSES: Readonly<Record<string, readonly [string, string, string?]>> = {
  "Ace Trainer": ["cooltrainer", "Topdresseur"],
  Artist: ["artist", "Peintre"],
  Backers: ["young-couple", "Supporters"],
  Backpacker: ["backpacker", "Randonneur", "Randonneuse"],
  Baker: ["waitress", "Boulangère"],
  "Battle Girl": ["battle-girl", "Combattante"],
  Biker: ["biker", "Motard"],
  "Black Belt": ["black-belt", "Karatéka"],
  "Clerk ♂": ["unova-clerk", "Employé"],
  "Clerk ♀": ["unova-clerk", "Employée"],
  Cyclist: ["cyclist", "Cycliste"],
  Dancer: ["dancer", "Danseur"],
  Doctor: ["scientist", "Infirmier"],
  Fisherman: ["fisherman", "Pêcheur"],
  Gentleman: ["gentleman", "Gentleman"],
  Harlequin: ["harlequin", "Arlequin"],
  Hiker: ["hiker", "Montagnard"],
  Hooligans: ["roughneck", "Loubards"],
  Janitor: ["worker", "Nettoyeur"],
  Lady: ["lady", "Mademoiselle"],
  Lass: ["lass", "Fillette"],
  Musician: ["guitarist", "Musicien"],
  Nurse: ["nurse-trainer", "Infirmière"],
  "Nursery Aide": ["nursery-aide", "Maîtresse"],
  "Parasol Lady": ["parasol-lady", "Sœur Parasol"],
  Pilot: ["pilot", "Pilote"],
  Pokéfan: ["pokefan", "Pokéfan"],
  "Pokémon Breeder": ["pokemon-breeder", "Éleveur", "Éleveuse"],
  "Pokémon Ranger": ["pokemon-ranger", "Pokémon Ranger"],
  Policeman: ["policeman", "Agent"],
  Preschooler: ["preschooler", "Petit", "Petite"],
  Psychic: ["psychic", "Kinésiste"],
  "Rich Boy": ["rich-boy", "Richard"],
  Roughneck: ["roughneck", "Loubard"],
  "School Kid": ["school-kid", "Élève"],
  Scientist: ["scientist", "Scientifique"],
  Socialite: ["socialite", "Mondaine"],
  Swimmer: ["swimmer", "Nageur", "Nageuse"],
  Twins: ["twins", "Jumelles"],
  Veteran: ["veteran", "Vénérable"],
  Waiter: ["waiter", "Serveur"],
  Waitress: ["waitress", "Serveuse"],
  Worker: ["worker", "Ouvrier"],
  Youngster: ["youngster", "Gamin"],
};
const PLASMA = "Team Plasma Grunt";

interface PageTrainer {
  readonly part: string;
  readonly className: string;
  readonly name: string;
  readonly female: boolean;
  readonly prize: number;
  readonly team: AdventureTrainer["team"];
}

/** Une ligne sans ses modèles, ses renvois ni ses petites notes : ce que la page montre. */
const shown = (text: string): string =>
  text
    .replace(/\{\{color2\|[^|{}]*\|([^|{}]*)[^{}]*\}\}/g, "$1")
    .replace(/\{\{(?:tt|m|p)\|([^|{}]*)[^{}]*\}\}/g, "$1")
    .replace(/<small>.*?<\/small>/g, "")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/<br ?\/?>.*?(?=\|)/g, "")
    .replace(/<[^>]*>/g, "");

const TEAM_START = 5;
/** Numéro, espèce, sexe, niveau, objet. */
const TEAM_CELLS = 5;

/** Les dresseurs de Noir et Blanc d'une page, dans son ordre ; ceux de leurs suites sont écartés. */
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
    if (entry === undefined || /^[^|]*(?:B2W2|Black 2|White 2)/.test(entry)) {
      continue;
    }
    const cells = shown(entry).split("|");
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
      female: / F\.png$/.test(sprite),
      prize: Number(prize.replace(/\D/g, "")),
      team: present,
    });
  }
  return found;
}

/** L'espèce sous le nom qu'en donnent les décompilations, que `speciesId` connaît. */
const wikiSpecies = (name: string): string =>
  speciesId(`SPECIES_${name.trim().toUpperCase().replace(/['.]/g, "").replace(/[ -]/g, "_")}`);

const slug = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[^\w ]/g, "")
    .trim()
    .replace(/ +/g, "-")
    .toLowerCase();

/** Un combat donné par une fiche complète (`{{Party}}`) : `rank`, la énième fiche de cette personne sur la page. */
interface PartyTrainer {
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

function partyTrainer(entry: PartyTrainer): AdventureTrainer {
  const parties = read(`${entry.page}.txt`)
    .split(/^\{\{Party\s*$/m)
    .slice(1)
    .map((text) => text.split("{{Party/end}}")[0] ?? "")
    .filter((text) => /\| *name *= *(.*)/.exec(text)?.[1]?.includes(entry.person));
  const party = parties[entry.rank ?? 0];
  if (party === undefined || !/\| *game *= *(?:BW|Bl)\s/.test(party)) {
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

const STARTERS = ["snivy", "tepig", "oshawott"] as const;
/** Bianca a le starter faible contre celui du joueur, Tcheren le plus fort. */
const FRIEND_STARTERS = {
  Bianca: { snivy: "oshawott", tepig: "snivy", oshawott: "tepig" },
  Cheren: { snivy: "tepig", tepig: "oshawott", oshawott: "snivy" },
} as const;
const LINES: Readonly<Record<string, readonly string[]>> = {
  snivy: ["snivy", "servine", "serperior"],
  tepig: ["tepig", "pignite", "emboar"],
  oshawott: ["oshawott", "dewott", "samurott"],
};

/** Un combat de Bianca ou Tcheren : une fiche par starter, reconnue à celui de son équipe ; `firstRank`, la première. */
function friend(
  person: keyof typeof FRIEND_STARTERS,
  page: string,
  place: string,
  node: string,
  firstRank = 0,
): AdventureTrainer[] {
  const name = person === "Bianca" ? "Bianca" : "Tcheren";
  const classId = person.toLowerCase();
  const parties = [0, 1, 2].map((offset) =>
    partyTrainer({
      page,
      person,
      rank: firstRank + offset,
      id: "",
      kind: "rival",
      classId,
      name,
      node,
    }),
  );
  return STARTERS.map((starter) => {
    const line = LINES[FRIEND_STARTERS[person][starter]] ?? [];
    const party = parties.find(({ team }) => team.some(({ species }) => line.includes(species)));
    if (party === undefined) {
      throw new Error(`${person} sans ${line[0]} : ${page}`);
    }
    return { ...party, id: `unova-${classId}-${place}-vs-${starter}` };
  });
}

const leader = (page: string, person: string, name: string, node: string): AdventureTrainer =>
  partyTrainer({
    page,
    person,
    id: `leader-${person.toLowerCase()}`,
    kind: "gym-leader",
    classId: "leader",
    name,
    node,
  });

const LEAGUE = { node: "pokemon-league", site: "unova-elite-four" } as const;
const member = (
  page: string,
  person: string,
  name: string,
  place: { readonly node: string; readonly site: string } = LEAGUE,
): AdventureTrainer =>
  partyTrainer({
    ...place,
    page,
    person,
    id: `unova-elite-four-${person.toLowerCase()}`,
    kind: "elite-four",
    classId: "elite-four",
    name,
  });

const teamPlasmaN = (page: string, node: string): AdventureTrainer =>
  partyTrainer({
    page,
    person: "N",
    id: `unova-n-${node}`,
    kind: "rival",
    classId: "n",
    name: "N",
    node,
  });

/** Les combats de la trame, dans l'ordre du jeu. */
const STORY_TRAINERS: readonly AdventureTrainer[] = [
  ...friend("Bianca", "Nuvema_Town", "nuvema", "nuvema-town"),
  ...friend("Cheren", "Nuvema_Town", "nuvema", "nuvema-town"),
  teamPlasmaN("Accumula_Town", "accumula-town"),
  ...friend("Bianca", "Unova_Route_2", "route-2", "unova-route-2-3"),
  ...friend("Cheren", "Striaton_City", "striaton", "striaton-city"),
  leader("Striaton_Gym", "Cilan", "Rachid", "striaton-city"),
  leader("Striaton_Gym", "Chili", "Armando", "striaton-city"),
  leader("Striaton_Gym", "Cress", "Noa", "striaton-city"),
  ...friend("Cheren", "Unova_Route_3", "route-3", "unova-route-3-2"),
  teamPlasmaN("Nacrene_City", "nacrene-city"),
  leader("Nacrene_Gym", "Lenora", "Aloé", "nacrene-city"),
  ...friend("Bianca", "Castelia_City", "route-4", "unova-route-4-1"),
  leader("Castelia_Gym", "Burgh", "Artie", "castelia-city"),
  ...friend("Cheren", "Unova_Route_4", "route-4", "unova-route-4-3"),
  teamPlasmaN("Nimbasa_City", "nimbasa-city"),
  leader("Nimbasa_Gym", "Elesa", "Inezia", "nimbasa-city"),
  ...friend("Cheren", "Unova_Route_5", "route-5", "unova-route-5-1"),
  leader("Driftveil_Gym", "Clay", "Bardane", "driftveil-city"),
  ...friend("Bianca", "Driftveil_City", "route-6", "unova-route-6-1"),
  teamPlasmaN("Chargestone_Cave", "chargestone-cave-north"),
  leader("Mistralton_Gym", "Skyla", "Carolina", "mistralton-city"),
  ...friend("Cheren", "Twist_Mountain", "twist-mountain", "twist-mountain-west"),
  leader("Icirrus_Gym", "Brycen", "Zhu", "icirrus-city"),
  ...friend("Bianca", "Unova_Route_8", "route-8", "unova-route-8-3"),
  leader("Opelucid_Gym", "Drayden", "Watson", "opelucid-city"),
  ...friend("Cheren", "Unova_Route_10", "route-10", "unova-route-10-1"),
  member("Pokémon_League_(Unova)", "Shauntal", "Anis"),
  member("Pokémon_League_(Unova)", "Marshal", "Kunz"),
  member("Pokémon_League_(Unova)", "Grimsley", "Pieris"),
  member("Pokémon_League_(Unova)", "Caitlin", "Percila"),
  member("N's_Castle", "N", "N"),
  member("N's_Castle", "Ghetsis", "Ghetis"),
  member("Alder", "Alder", "Goyah", { node: "pokemon-league", site: "unova-alder-rematch" }),
  member("Undella_Town", "Cynthia", "Cynthia", {
    node: "undella-town",
    site: "unova-cynthia-villa",
  }),
  ...friend("Bianca", "Nuvema_Town", "hall-of-fame", "nuvema-town", 3),
];

const PAGES = [
  ...Array.from({ length: 18 }, (_, index) => `Unova_Route_${index + 1}`),
  ...new Set(
    [...Object.keys(TRAINER_PLACES), ...Object.keys(LEFT_OUT)].map(
      (key) => key.split(/[#@]/)[0] ?? "",
    ),
  ),
].filter((page, index, all) => all.indexOf(page) === index);

/** La clé de place d'un dresseur, la plus précise d'abord. */
function placeKey(page: string, { className, part }: PageTrainer): string {
  const keys = [...Object.keys(LEFT_OUT), ...Object.keys(TRAINER_PLACES)];
  const partKey = keys.find(
    (key) => key.startsWith(`${page}#`) && part.startsWith(key.split("#")[1] ?? ""),
  );
  const plasma = `${page}@plasma`;
  return partKey ?? (className === PLASMA && plasma in TRAINER_PLACES ? plasma : page);
}

const ids = new Map<string, number>();
function buildTrainer(page: string, trainer: PageTrainer): Omit<AdventureTrainer, "nodeId"> {
  const { className, name, female, prize: reward, team } = trainer;
  const key = `unova-${slug(`${className} ${name}`)}`;
  const count = (ids.get(key) ?? 0) + 1;
  ids.set(key, count);
  const id = count === 1 ? key : `${key}-${count}`;
  if (className === PLASMA) {
    return {
      id,
      kind: "rocket",
      classId: "plasma-grunt",
      name: "Sbire Plasma",
      team,
      reward,
    };
  }
  const known = CLASSES[className];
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

const placed = new Map<string, AdventureTrainer[]>();
const leftOut = new Map<string, number>();
for (const page of PAGES) {
  const groups = Map.groupBy(trainersOn(page), (trainer) => placeKey(page, trainer));
  for (const [key, group] of groups) {
    if (key in LEFT_OUT) {
      leftOut.set(key, group.length);
      continue;
    }
    const placement = placementOf(unovaMap, TRAINER_PLACES, /^Unova_Route_(\d+)$/, key);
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
const { onRoutes, inPlaces } = inPlaceOrder(placed, TRAINER_PLACES);

writeRegion({
  region: "Unova",
  encounters: buildEncounters(
    unovaMap,
    ENCOUNTER_SOURCES,
    (route) => `unova-route-${route}`,
    drawsOf,
  ),
  encounterNotes: [
    "Rencontres sauvages d'Unys (herbe, grottes et eau), version Noir. Source : PokeAPI (CSV), relevé du 2026-12-25.",
    "Le poids est en %.",
  ],
  trainers: [...onRoutes, ...inPlaces, ...STORY_TRAINERS],
  trainerNotes: [
    "Dresseurs d'Unys, version Noir. Source : Bulbapedia, relevé du 2026-12-25 : équipes, niveaux et primes.",
  ],
  nameSource: "Bulbapedia",
  leftOut,
  leftOutReasons: LEFT_OUT,
});
for (const [wanted, stages] of replaced) {
  process.stdout.write(`Absent du jeu : ${wanted} → ${[...stages].join(", ")}\n`);
}
