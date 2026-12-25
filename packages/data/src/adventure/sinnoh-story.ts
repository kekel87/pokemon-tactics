import { MAX_LEVEL } from "@pokemon-tactic/core";
import { KantoKeyItem } from "./kanto-story";
import { badgeStep, flagStep, type RegionStory, rivalStep, type StoryPerson } from "./region-story";
import { SHOP_ITEMS } from "./shop-items";
import { TRAINER_CHARACTERS } from "./trainer-characters";

/**
 * La trame de Sinnoh (plan 328) : celle de Platine, réduite à ses verrous. Comme ailleurs, tout ce que la région fait
 * gagner est un drapeau à elle.
 */
export const SinnohFlag = {
  IntroDone: "sinnoh-intro-done",
  LakeVerity: "sinnoh-lake-verity",
  PokedexReceived: "sinnoh-pokedex-received",
  TrainersSchool: "sinnoh-trainers-school",
  RoarkFound: "sinnoh-roark-found",
  JubilifeFreed: "sinnoh-jubilife-freed",
  WorksKey: "sinnoh-works-key",
  WindworksFreed: "sinnoh-windworks-freed",
  CherylMet: "sinnoh-cheryl-met",
  EternaStatue: "sinnoh-eterna-statue",
  Surf: "sinnoh-surf",
  Bicycle: "sinnoh-bicycle",
  HallOfFame: "sinnoh-hall-of-fame",
} as const;

const SURF = { flag: SinnohFlag.Surf, badge: "fen-badge" } as const;
const NEEDS_SURF = { needs: SURF, reason: "sinnoh.lock.surf" } as const;
const ROUTE_201_RIVAL = "sinnoh-rival-route-201";
const ROUTE_203_RIVAL = "sinnoh-rival-route-203";
const WORKS_KEY = "works-key";

const ROWAN = { portrait: "rowan", name: "person.rowan" } as const satisfies StoryPerson<string>;
const DAWN = { portrait: "dawn", name: "person.dawn" } as const satisfies StoryPerson<string>;
const BARRY = {
  portrait: TRAINER_CHARACTERS.barry.portrait,
  name: "person.barry",
} as const satisfies StoryPerson<string>;
const CYRUS = { portrait: "cyrus", name: "person.cyrus" } as const satisfies StoryPerson<string>;
const ROARK = { portrait: "roark", name: "person.roark" } as const satisfies StoryPerson<string>;
const CHERYL = { portrait: "cheryl", name: "person.cheryl" } as const satisfies StoryPerson<string>;
const CYNTHIA = {
  portrait: "cynthia",
  name: "person.cynthia",
} as const satisfies StoryPerson<string>;

export const SINNOH_STORY = {
  home: "twinleaf-town",
  gateway: "pokemon-league",
  intro: {
    doneFlag: SinnohFlag.IntroDone,
    hello: [
      { by: ROWAN, text: "sinnoh.rowan.hello" },
      { by: ROWAN, text: "sinnoh.rowan.me" },
      { by: ROWAN, text: "sinnoh.rowan.world" },
    ],
    askName: { by: ROWAN, text: "sinnoh.rowan.askName" },
    beforeChoice: [
      { by: BARRY, text: "sinnoh.barry.lake" },
      { by: ROWAN, text: "sinnoh.rowan.grass" },
      { by: ROWAN, text: "sinnoh.rowan.briefcase" },
    ],
    choose: { by: ROWAN, text: "sinnoh.rowan.choose" },
    confirm: { by: ROWAN, text: "sinnoh.rowan.confirm" },
    rivalPick: { by: BARRY, text: "sinnoh.barry.pick" },
    end: [
      { by: ROWAN, text: "sinnoh.rowan.trainer" },
      { by: BARRY, text: "sinnoh.barry.challenge" },
    ],
    champion: {
      hello: [
        { by: ROWAN, text: "sinnoh.rowan.champion" },
        { by: BARRY, text: "sinnoh.barry.hey" },
      ],
      end: [{ by: BARRY, text: "sinnoh.barry.challenge" }],
    },
    battle: {
      won: "sinnoh.barry.wonFirst",
      lost: "sinnoh.barry.lostFirst",
      after: { by: BARRY, text: "sinnoh.barry.afterFirst" },
    },
  },
  tutorialTrainer: ROUTE_201_RIVAL,
  starters: ["turtwig", "chimchar", "piplup"],
  rivalStarters: {
    turtwig: ["chimchar", "monferno", "infernape"],
    chimchar: ["piplup", "prinplup", "empoleon"],
    piplup: ["turtwig", "grotle", "torterra"],
  },
  // L'ordre de Platine : Kiméra est la troisième, la cinquième dans Diamant et Perle.
  badgeOfLeader: {
    "leader-roark": "coal-badge",
    "leader-gardenia": "forest-badge",
    "leader-fantina": "relic-badge",
    "leader-maylene": "cobble-badge",
    "leader-wake": "fen-badge",
    "leader-byron": "mine-badge",
    "leader-candice": "icicle-badge",
    "leader-volkner": "beacon-badge",
  },
  // Platine compte les badges (2, 4, 6, 8) : pret/pokeplatinum `fe02bc64`, `src/battle/battle_controller_player.c`.
  obedience: [
    { badge: "forest-badge", level: 30 },
    { badge: "cobble-badge", level: 50 },
    { badge: "mine-badge", level: 70 },
    { badge: "beacon-badge", level: MAX_LEVEL },
  ],
  championFlag: SinnohFlag.HallOfFame,
  congratulations: [{ by: ROWAN, text: "sinnoh.rowan.hallOfFame" }],
  rival: {
    ...BARRY,
    won: "sinnoh.rival.won",
    lost: "sinnoh.rival.lost",
    site: "sinnoh.rival.site",
  },
  visits: [
    {
      id: "sinnoh-lake-verity",
      nodeId: "lake-verity",
      label: "sinnoh.visit.lakeVerity",
      before: [
        { by: CYRUS, text: "sinnoh.cyrus.lake" },
        { by: CYRUS, text: "sinnoh.cyrus.leave" },
      ],
      gives: { flag: SinnohFlag.LakeVerity },
      after: [{ by: BARRY, text: "sinnoh.barry.afterLake" }],
    },
    {
      id: "sinnoh-pokedex",
      nodeId: "sandgem-town",
      label: "sinnoh.visit.rowanLab",
      needs: { flag: SinnohFlag.LakeVerity },
      before: [
        {
          by: ROWAN,
          text: "sinnoh.rowan.pokedex",
          ifOwned: { item: KantoKeyItem.Pokedex, text: "sinnoh.rowan.pokedexOwned" },
        },
        { text: "sinnoh.pokedex.got", obtained: true, ifOwned: { item: KantoKeyItem.Pokedex } },
      ],
      // Dans Platine, Aurore donne ses Poké Balls un peu plus loin, sur la Route 202.
      gives: {
        keyItems: [KantoKeyItem.Pokedex],
        items: { "poke-ball": 5 },
        flag: SinnohFlag.PokedexReceived,
        heals: true,
      },
      after: [
        { by: DAWN, text: "sinnoh.dawn.balls" },
        { text: "sinnoh.balls.got", obtained: true },
        { by: DAWN, text: "sinnoh.dawn.jubilife" },
      ],
    },
    {
      id: "roark-mine",
      nodeId: "oreburgh-mine",
      label: "sinnoh.visit.roark",
      before: [{ by: ROARK, text: "sinnoh.roark.mine" }],
      gives: { flag: SinnohFlag.RoarkFound },
      after: [{ by: ROARK, text: "sinnoh.roark.back" }],
    },
    {
      id: "cheryl",
      nodeId: "eterna-forest-south",
      label: "sinnoh.visit.cheryl",
      before: [{ by: CHERYL, text: "sinnoh.cheryl.hello" }],
      gives: { flag: SinnohFlag.CherylMet, heals: true },
      after: [{ by: CHERYL, text: "sinnoh.cheryl.moss" }],
    },
    {
      id: "eterna-statue",
      nodeId: "eterna-city",
      label: "sinnoh.visit.eternaStatue",
      before: [
        { by: BARRY, text: "sinnoh.barry.statue" },
        { by: CYRUS, text: "sinnoh.cyrus.statue" },
      ],
      gives: { flag: SinnohFlag.EternaStatue },
      after: [{ by: CYNTHIA, text: "sinnoh.cynthia.statue" }],
    },
  ],
  shops: { everywhere: SHOP_ITEMS, inTown: {} },
  rivalStages: [
    { nodeId: "route-203-1", trainerPrefix: ROUTE_203_RIVAL, text: "sinnoh.rival.route203" },
  ],
  gymLocks: {
    "oreburgh-city": {
      needs: { flag: SinnohFlag.RoarkFound },
      reason: "sinnoh.lock.gymRoark",
    },
  },
  sites: [
    {
      id: "trainers-school",
      nodeId: "jubilife-city",
      label: "sinnoh.site.trainersSchool",
      reward: {
        flag: SinnohFlag.TrainersSchool,
        item: "super-potion",
        text: "sinnoh.reward.trainersSchool",
      },
    },
    {
      id: "jubilife-galactic",
      nodeId: "jubilife-city",
      label: "sinnoh.site.jubilifeGalactic",
      lock: { needs: { badge: "coal-badge" }, reason: "sinnoh.lock.jubilifeGalactic" },
      reward: { flag: SinnohFlag.JubilifeFreed, text: "sinnoh.reward.jubilifeGalactic" },
    },
    {
      id: "floaroma-meadow",
      nodeId: "floaroma-town",
      label: "sinnoh.site.floaromaMeadow",
      reward: {
        keyItem: WORKS_KEY,
        flag: SinnohFlag.WorksKey,
        text: "sinnoh.reward.floaromaMeadow",
      },
    },
    {
      id: "valley-windworks",
      nodeId: "valley-windworks",
      label: "sinnoh.site.valleyWindworks",
      lock: { needs: { flag: SinnohFlag.WorksKey }, reason: "sinnoh.lock.windworks" },
      reward: { flag: SinnohFlag.WindworksFreed, text: "sinnoh.reward.valleyWindworks" },
    },
  ],
  legends: [],
  gifts: [],
  edgeLocks: [
    {
      between: ["route-201-2", "sandgem-town"],
      needs: { flag: SinnohFlag.LakeVerity },
      reason: "sinnoh.lock.lake",
    },
    {
      between: ["sandgem-town", "route-202-1"],
      needs: { flag: SinnohFlag.PokedexReceived },
      reason: "sinnoh.lock.pokedex",
    },
    { between: ["sandgem-town", "route-219-1"], ...NEEDS_SURF },
    { between: ["jubilife-city", "route-218-1"], ...NEEDS_SURF },
    {
      between: ["route-204-1", "ravaged-path-south"],
      needs: { badge: "coal-badge" },
      reason: "sinnoh.lock.rockSmash",
    },
    {
      between: ["ravaged-path-south", "ravaged-path-2"],
      needs: { flag: SinnohFlag.JubilifeFreed },
      reason: "sinnoh.lock.jubilife",
    },
    {
      between: ["oreburgh-city", "route-207-1"],
      needs: { flag: SinnohFlag.Bicycle },
      reason: "sinnoh.lock.bicycle",
    },
    {
      between: ["route-205-1", "route-205-2"],
      needs: { flag: SinnohFlag.WindworksFreed },
      reason: "sinnoh.lock.route205",
    },
    { between: ["route-205-3", "fuego-ironworks"], ...NEEDS_SURF },
  ],
  unfinished: {
    between: [
      ["eterna-city", "route-206-1"],
      ["route-211-1", "mt-coronet-tunnel-west"],
    ],
    reason: "sinnoh.lock.unfinished",
  },
  questSteps: [
    flagStep(SinnohFlag.LakeVerity, "lake-verity"),
    flagStep(SinnohFlag.PokedexReceived, "sandgem-town"),
    rivalStep(ROUTE_203_RIVAL, "route-203-1"),
    flagStep(SinnohFlag.RoarkFound, "oreburgh-mine"),
    badgeStep("leader-roark", "oreburgh-city"),
    flagStep(SinnohFlag.JubilifeFreed, "jubilife-city"),
    flagStep(SinnohFlag.WorksKey, "floaroma-town"),
    flagStep(SinnohFlag.WindworksFreed, "valley-windworks"),
    flagStep(SinnohFlag.EternaStatue, "eterna-city"),
    badgeStep("leader-gardenia", "eterna-city"),
  ],
  placesWithoutSighting: [
    "lake-verity",
    "lake-valor",
    "lake-acuity",
    "oreburgh-mine",
    "valley-windworks",
    "fuego-ironworks",
    "wayward-cave",
    "lost-tower",
    "great-marsh",
    "iron-island",
    "spear-pillar",
    "stark-mountain",
  ],
} as const satisfies RegionStory<string>;
