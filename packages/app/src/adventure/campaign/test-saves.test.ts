import {
  AdventureRegionId,
  loadAlolaWorldMap,
  loadData,
  loadHoennWorldMap,
  loadJohtoWorldMap,
  loadKantoWorldMap,
  MEGA_RING,
} from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import {
  arrivalEvent,
  gymLock,
  legendAt,
  lockBetween,
  lockedNodes,
  nextGymOpponents,
  nextQuestNode,
  pendingTrainers,
  rivalAt,
  visitsAt,
} from "../story/storyline";
import { migrateSave } from "./adventure-save";
import { regionsDone } from "./balance";
import { carriedMegaStones } from "./mega-stones";
import { buildTestSave, TEST_SAVE_NAMES } from "./test-saves";

describe("test saves", () => {
  it.each(TEST_SAVE_NAMES)("%s passes the import check unchanged", (name) => {
    const save = buildTestSave(name);
    expect(migrateSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
  });

  it("after the lab: the parcel waits in Viridian, the north exit is closed", () => {
    const save = buildTestSave("apres-labo");
    expect(save.defeatedTrainers).toEqual([rivalAt(save, "pallet-town")?.id]);
    expect(visitsAt(save, "viridian-city")[0]?.id).toBe("parcel");
    expect(lockBetween(save, "viridian-city", "route-2-1")).toBe("lock.north");
  });

  it("parcel delivered: Viridian's north exit is open, five Poké Balls in the bag", () => {
    const save = buildTestSave("colis-livre");
    expect(lockBetween(save, "viridian-city", "route-2-1")).toBeNull();
    expect(save.bag["poke-ball"]).toBe(5);
  });

  it("Pewter: the gym is untouched, route 3 still needs the badge", () => {
    const save = buildTestSave("argenta");
    expect(nextGymOpponents(save, "pewter-city")[0]?.kind).toBe("route");
    expect(lockBetween(save, "pewter-city", "route-3-1")).toBe("lock.badge");
  });

  it("before Cerulean: badge won, starter evolved, Blue waits in town", () => {
    const save = buildTestSave("azuria");
    expect(save.badges).toEqual(["boulder-badge"]);
    expect(save.team[0]?.species).toBe("charmeleon");
    expect(arrivalEvent(save, "cerulean-city", null)?.kind).toBe("rival");
  });

  it.each([
    ["carmin", "vermilion-city"],
    ["celadopole", "celadon-city"],
    ["parmanie", "fuchsia-city"],
    ["cramois-ile", "pokemon-mansion"],
    ["ligue", "indigo-plateau"],
    ["apres-ligue", "cerulean-cave"],
  ] as const)("%s: the quest marker points at %s, reachable from there", async (name, quest) => {
    const save = buildTestSave(name);
    expect(nextQuestNode(save)).toBe(quest);
    const locked = lockedNodes(save, (await loadKantoWorldMap()).edges);
    expect(locked.has(quest)).toBe(false);
  });

  it("after the League: Mewtwo waits in Cerulean Cave", () => {
    expect(legendAt(buildTestSave("apres-ligue"), "cerulean-cave")?.species).toBe("mewtwo");
  });

  it("Tower of Mastery: Korrina waits, the ring is not there yet", () => {
    const save = buildTestSave("kalos-mega");
    expect(rivalAt(save, "tower-of-mastery")?.classId).toBe("korrina");
    expect(save.keyItems).not.toContain(MEGA_RING);
  });

  it("Alola with the ring: Lucario and Charizard carry their stones", () => {
    const save = buildTestSave("alola-mega");
    expect([...carriedMegaStones(save).values()]).toEqual(["lucarionite", "charizardite-x"]);
  });

  it("start of Johto: at home with the starter, the quest goes to Mr. Pokémon", () => {
    const save = buildTestSave("johto-depart", "totodile");
    expect(save.region).toBe(AdventureRegionId.Johto);
    expect(save.team.map((pokemon) => pokemon.species)).toEqual(["totodile"]);
    expect(nextQuestNode(save)).toBe("route-30-3");
    expect(arrivalEvent(save, "cherrygrove-city", null)).toBeNull();
    expect(pendingTrainers(save, "route-30-1")).toEqual([]);
  });

  it("start of Johto after a lowered Kanto: the new starter joins the old team at level 5", () => {
    const save = buildTestSave("johto-apres-kanto-bas", "cyndaquil");
    expect(save.region).toBe(AdventureRegionId.Johto);
    expect(save.team.map(({ level }) => level)).toEqual([40, 41, 40, 37, 37, 5]);
    expect(save.team.at(-1)?.species).toBe("cyndaquil");
    expect(save.badges).toHaveLength(8);
    expect(nextQuestNode(save)).toBe("route-30-3");
  });

  it("start of Hoenn: at home with the starter, the quest goes to May", () => {
    const save = buildTestSave("hoenn-depart", "mudkip");
    expect(save.region).toBe(AdventureRegionId.Hoenn);
    expect(save.team.map((pokemon) => pokemon.species)).toEqual(["mudkip"]);
    expect(nextQuestNode(save)).toBe("route-103-1");
    expect(arrivalEvent(save, "route-103-1", null)?.kind).toBe("rival");
  });

  it("start of Sinnoh: Barry is beaten, the quest goes to Lake Verity", () => {
    const save = buildTestSave("sinnoh-depart", "piplup");
    expect(save.region).toBe(AdventureRegionId.Sinnoh);
    expect(save.team.map((pokemon) => pokemon.species)).toEqual(["piplup"]);
    expect(nextQuestNode(save)).toBe("lake-verity");
    expect(arrivalEvent(save, "twinleaf-town", null)).toBeNull();
  });

  it("before Falkner: only the leader is left in the gym, the egg is back at the lab", () => {
    const save = buildTestSave("johto-albert");
    expect(nextQuestNode(save)).toBe("violet-city");
    expect(nextGymOpponents(save, "violet-city").map(({ id }) => id)).toEqual(["leader-falkner"]);
    expect(save.keyItems).toEqual(["pokedex"]);
    save.defeatedTrainers = [];
    expect(pendingTrainers(save, "route-30-1").map(({ name }) => name)).toEqual(["Gamin Joey"]);
  });

  it.each([
    ["hoenn-roxanne", "rustboro-city", "leader-roxanne"],
    ["hoenn-bastien", "dewford-town", "leader-brawly"],
    ["hoenn-voltere", "mauville-city", "leader-wattson"],
    ["hoenn-adriane", "lavaridge-town", "leader-flannery"],
    ["hoenn-norman", "petalburg-city", "leader-norman"],
    ["hoenn-alizee", "fortree-city", "leader-winona"],
    ["hoenn-levy-tatia", "mossdeep-city", "leader-tate-and-liza"],
    ["hoenn-juan", "sootopolis-city", "leader-juan"],
    ["unova-ogoesse", "striaton-city", "leader-cress"],
    ["unova-aloe", "nacrene-city", "leader-lenora"],
    ["unova-artie", "castelia-city", "leader-burgh"],
    ["unova-bardane", "driftveil-city", "leader-clay"],
    ["unova-carolina", "mistralton-city", "leader-skyla"],
    ["unova-watson", "opelucid-city", "leader-drayden"],
    ["kalos-violette", "santalune-city", "leader-viola"],
    ["kalos-lino", "cyllage-city", "leader-grant"],
    ["kalos-cornelia", "shalour-city", "leader-korrina"],
    ["kalos-lem", "lumiose-city", "leader-clemont"],
    ["alola-pectorius", "iki-town", "leader-hala"],
    ["alola-alyxia", "ruins-of-life", "leader-olivia"],
    ["alola-danh", "malie-city", "leader-nanu"],
    ["galar-percy", "turffield", "leader-milo"],
    ["galar-sally", "ballonlea", "leader-opal"],
    ["paldea-mashynn", "levincia", "leader-iono"],
    ["sinnoh-pierrick", "oreburgh-city", "leader-roark"],
    ["sinnoh-flo", "eterna-city", "leader-gardenia"],
    ["sinnoh-kimera", "hearthome-city", "leader-fantina"],
    ["sinnoh-melina", "veilstone-city", "leader-maylene"],
    ["sinnoh-lovis", "pastoria-city", "leader-wake"],
    ["sinnoh-charles", "canalave-city", "leader-byron"],
    ["sinnoh-gladys", "snowpoint-city", "leader-candice"],
    ["sinnoh-tanguy", "sunyshore-city", "leader-volkner"],
    ["johto-blanche", "goldenrod-city", "leader-whitney"],
    ["johto-mortimer", "ecruteak-city", "leader-morty"],
    ["johto-jasmine", "olivine-city", "leader-jasmine"],
    ["johto-fredo", "mahogany-town", "leader-pryce"],
    ["johto-sandra", "blackthorn-city", "leader-clair"],
  ] as const)("%s: in %s, only %s is left in an open gym", async (name, town, leader) => {
    const save = buildTestSave(name);

    expect(save.position).toBe(town);
    expect(nextQuestNode(save)).toBe(town);
    expect(gymLock(save, town)).toBeNull();
    expect(nextGymOpponents(save, town).map(({ id }) => id)).toEqual([leader]);
  });

  it.each([
    ["johto-ligue", "indigo-plateau"],
    ["johto-lugia", "whirl-islands"],
  ] as const)("%s: the quest marker points at %s, reachable from there", async (name, quest) => {
    const save = buildTestSave(name);
    expect(nextQuestNode(save)).toBe(quest);
    expect(lockedNodes(save, (await loadJohtoWorldMap()).edges).has(quest)).toBe(false);
  });

  it.each([
    ["hoenn-atalanopolis", "sootopolis-city"],
    ["hoenn-rayquaza", "victory-road-south"],
    ["hoenn-ligue", "ever-grande-city"],
    ["hoenn-marc", "ever-grande-city"],
    ["hoenn-fini", "sky-pillar"],
  ] as const)("%s: the quest marker points at %s, reachable from there", async (name, quest) => {
    const save = buildTestSave(name);
    expect(nextQuestNode(save)).toBe(quest);
    expect(lockedNodes(save, (await loadHoennWorldMap()).edges).has(quest)).toBe(false);
  });

  it.each([
    ["alola-depart", "iki-town"],
    ["galar-depart", "slumbering-weald"],
    ["paldea-depart", "inlet-grotto"],
    ["paldea-chasse", "cortondo"],
    ["paldea-dominant", "south-three-5"],
    ["paldea-star", "west-one-4"],
    ["paldea-ligue", "paldea-league"],
    ["paldea-zone-zero", "zero-gate"],
    ["galar-kabu", "motostoke"],
    ["galar-ligue", "wyndon"],
    ["galar-tarak", "wyndon"],
    ["alola-altheo", "verdant-cavern"],
    ["alola-kiawe", "wela-volcano-park"],
    ["alola-guzma", "po-town"],
    ["alola-paradis", "aether-paradise"],
    ["alola-autel", "altar-of-the-sunne"],
    ["alola-ligue", "pokemon-league"],
  ] as const)("%s: the quest marker points at %s, reachable from there", async (name, quest) => {
    const save = buildTestSave(name);
    expect(nextQuestNode(save)).toBe(quest);
    expect(lockedNodes(save, (await loadAlolaWorldMap()).edges).has(quest)).toBe(false);
  });

  it("before Rayquaza: the city is saved, and it waits at the Sky Pillar", () => {
    expect(legendAt(buildTestSave("hoenn-rayquaza"), "sky-pillar")?.species).toBe("rayquaza");
    expect(legendAt(buildTestSave("hoenn-atalanopolis"), "sky-pillar")).toBeNull();
    expect(legendAt(buildTestSave("hoenn-fini"), "route-115-2")).toBeNull();
    expect(legendAt(buildTestSave("hoenn-groudon"), "route-115-2")?.species).toBe("groudon");
  });

  it("before Lugia: the League of Johto is won, Lugia waits", () => {
    expect(legendAt(buildTestSave("johto-lugia"), "whirl-islands")?.species).toBe("lugia");
  });

  it.each([
    "cramois-ile",
    "kanto-fini",
    "johto-ligue",
    "johto-lugia",
    "hoenn-levy-tatia",
    "hoenn-fini",
  ] as const)("%s holds the Master Ball its finished places gave", (name) => {
    expect(buildTestSave(name).bag["master-ball"]).toBe(1);
  });

  it("Johto saves keep the levels and the moves of a played game", () => {
    const [starter] = buildTestSave("johto-albert").team;

    expect(starter?.level).toBe(13);
    expect(starter?.moveIds).toContain("smokescreen");
  });

  it.each(TEST_SAVE_NAMES)("%s: every Pokemon of the team is in the game", (name) => {
    const playable = new Set(loadData().pokemon.map(({ id }) => id));

    expect(buildTestSave(name).team.filter(({ species }) => !playable.has(species))).toEqual([]);
  });

  it.each([
    ["unys-cinquieme-region-bas", 4, 5],
    ["paldea-derniere-ligue-bas", 8, 80],
  ] as const)(
    "%s: %i regions done, and a new starter late behind the veterans",
    (name, done, late) => {
      const save = buildTestSave(name);
      const levels = save.team.map(({ level }) => level);

      expect(regionsDone(save)).toBe(done);
      expect(levels.length).toBe(6);
      expect(Math.min(...levels)).toBe(levels[5]);
      expect(levels[5]).toBeGreaterThanOrEqual(late);
      expect(new Set([...save.team, ...save.box].map(({ uid }) => uid)).size).toBe(
        save.team.length + save.box.length,
      );
      expect(new Set(save.badges).size).toBe(save.badges.length);
    },
  );

  it("builds the same save twice", () => {
    expect(buildTestSave("azuria", "squirtle")).toEqual(buildTestSave("azuria", "squirtle"));
  });
});
