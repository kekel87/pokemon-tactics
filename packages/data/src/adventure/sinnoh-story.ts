import { MAX_LEVEL } from "@pokemon-tactic/core";
import {
  BICYCLE,
  badgeStep,
  flagStep,
  leagueSite,
  legendFlag,
  POKEDEX,
  PokedexGoal,
  pokedexLines,
  type RegionStory,
  rivalStep,
  type StoryPerson,
} from "./region-story";
import { EVOLUTION_ITEMS, LATE_ITEMS, SHOP_ITEMS } from "./shop-items";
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
  EternaBuildingFreed: "sinnoh-eterna-building",
  CyrusCoronet: "sinnoh-cyrus-coronet",
  CafeCabin: "sinnoh-cafe-cabin",
  PokemonMansion: "sinnoh-pokemon-mansion",
  WarehouseFreed: "sinnoh-veilstone-warehouse",
  Restaurant: "sinnoh-restaurant",
  SecretMedicine: "sinnoh-secret-medicine",
  Surf: "sinnoh-surf",
  IronIslandFreed: "sinnoh-iron-island-freed",
  LakeValorFreed: "sinnoh-lake-valor-freed",
  LakeVerityFreed: "sinnoh-lake-verity-freed",
  LakeAcuity: "sinnoh-lake-acuity",
  HeadquartersFreed: "sinnoh-galactic-hq-freed",
  SpearPillar: "sinnoh-spear-pillar",
  VolknerMet: "sinnoh-volkner-met",
  HallOfFame: "sinnoh-hall-of-fame",
  VictoryRoadDepths: "sinnoh-victory-road-depths",
  StarkMountain: "sinnoh-stark-mountain",
} as const;

const SURF = { flag: SinnohFlag.Surf, badge: "fen-badge" } as const;
const NEEDS_SURF = { needs: SURF, reason: "sinnoh.lock.surf" } as const;
const AFTER_SPEAR_PILLAR = { flag: SinnohFlag.SpearPillar } as const;
const CHAMPION = { flag: SinnohFlag.HallOfFame } as const;
const NEEDS_STRENGTH = {
  needs: { badge: "mine-badge" },
  reason: "sinnoh.lock.strength",
} as const;
/** La Bicyclette vient avec le Centre Galaxie de Vestigion. */
const NEEDS_BICYCLE = {
  needs: { flag: SinnohFlag.EternaBuildingFreed },
  reason: "sinnoh.lock.bicycle",
} as const;
const ROUTE_201_RIVAL = "sinnoh-rival-route-201";
const ROUTE_203_RIVAL = "sinnoh-rival-route-203";
const ROUTE_209_RIVAL = "sinnoh-rival-route-209";
const LEAGUE_RIVAL = "sinnoh-rival-pokemon-league";
const FIGHT_AREA_RIVAL = "sinnoh-rival-fight-area";
const PASTORIA_RIVAL = "sinnoh-rival-pastoria-city";
const CANALAVE_RIVAL = "sinnoh-rival-canalave-city";
const WORKS_KEY = "works-key";

const ROWAN = { portrait: "rowan", name: "person.rowan" } as const satisfies StoryPerson<string>;
const DAWN = { portrait: "dawn", name: "person.dawn" } as const satisfies StoryPerson<string>;
const VOLKNER = {
  portrait: "volkner",
  name: "person.volkner",
} as const satisfies StoryPerson<string>;
const JUPITER = {
  portrait: "jupiter",
  name: "person.jupiter",
} as const satisfies StoryPerson<string>;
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
    choose: { by: ROWAN, text: "starter.choose" },
    confirm: { by: ROWAN, text: "starter.confirm" },
    rivalPick: { by: BARRY, text: "sinnoh.barry.pick" },
    end: [
      { by: ROWAN, text: "starter.lesson" },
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
  professor: { by: ROWAN, nodeId: "sandgem-town" },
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
      before: pokedexLines(ROWAN, "sinnoh.rowan.pokedex", "sinnoh.rowan.pokedexOwned"),
      // Dans Platine, Aurore donne ses Poké Balls un peu plus loin, sur la Route 202.
      gives: {
        keyItems: [POKEDEX],
        items: { "poke-ball": 5 },
        flag: SinnohFlag.PokedexReceived,
        heals: true,
      },
      after: [
        { by: DAWN, text: "sinnoh.dawn.balls" },
        { text: "balls.got", obtained: true },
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
    {
      id: "cyrus-coronet",
      nodeId: "mt-coronet-south-2",
      label: "sinnoh.visit.cyrusCoronet",
      before: [
        { by: CYRUS, text: "sinnoh.cyrus.coronet" },
        { by: CYRUS, text: "sinnoh.cyrus.strife" },
      ],
      gives: { flag: SinnohFlag.CyrusCoronet },
      after: [{ text: "sinnoh.cyrus.gone" }],
    },
    {
      id: "lake-acuity",
      nodeId: "lake-acuity",
      label: "sinnoh.visit.lakeAcuity",
      needs: { flag: SinnohFlag.LakeVerityFreed, badge: "icicle-badge" },
      before: [{ by: JUPITER, text: "sinnoh.jupiter.acuity" }],
      gives: { flag: SinnohFlag.LakeAcuity },
      after: [{ by: BARRY, text: "sinnoh.barry.acuity" }],
    },
    {
      id: "volkner",
      nodeId: "sunyshore-city",
      label: "sinnoh.visit.volkner",
      before: [{ by: VOLKNER, text: "sinnoh.volkner.lighthouse" }],
      gives: { flag: SinnohFlag.VolknerMet },
      after: [{ text: "sinnoh.volkner.gone" }],
    },
  ],
  shops: {
    everywhere: SHOP_ITEMS,
    inTown: {
      "veilstone-city": [...EVOLUTION_ITEMS, ...LATE_ITEMS],
      "snowpoint-city": LATE_ITEMS,
      "sunyshore-city": LATE_ITEMS,
      "pokemon-league": LATE_ITEMS,
    },
  },
  rivalStages: [
    { nodeId: "route-203-1", trainerPrefix: ROUTE_203_RIVAL, text: "sinnoh.rival.route203" },
    {
      nodeId: "route-209-1",
      trainerPrefix: ROUTE_209_RIVAL,
      text: "sinnoh.rival.route209",
    },
    {
      nodeId: "route-213-1",
      trainerPrefix: PASTORIA_RIVAL,
      text: "sinnoh.rival.pastoria",
      needs: { badge: "fen-badge" },
    },
    { nodeId: "canalave-city", trainerPrefix: CANALAVE_RIVAL, text: "sinnoh.rival.canalave" },
    { nodeId: "pokemon-league", trainerPrefix: LEAGUE_RIVAL, text: "sinnoh.rival.league" },
    { nodeId: "fight-area", trainerPrefix: FIGHT_AREA_RIVAL, text: "sinnoh.rival.fightArea" },
    {
      nodeId: "survival-area",
      trainerPrefix: "sinnoh-rival-survival-area",
      text: "sinnoh.rival.survivalArea",
      needs: { flag: SinnohFlag.StarkMountain },
    },
  ],
  gymLocks: {
    "oreburgh-city": {
      needs: { flag: SinnohFlag.RoarkFound },
      reason: "sinnoh.lock.gymRoark",
    },
    "sunyshore-city": {
      needs: { flag: SinnohFlag.VolknerMet },
      reason: "sinnoh.lock.gymVolkner",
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
    {
      id: "galactic-eterna-building",
      nodeId: "eterna-city",
      label: "sinnoh.site.eternaBuilding",
      lock: { needs: { badge: "forest-badge" }, reason: "sinnoh.lock.eternaBuilding" },
      reward: {
        keyItem: BICYCLE,
        flag: SinnohFlag.EternaBuildingFreed,
        text: "sinnoh.reward.eternaBuilding",
        ifOwned: { item: "super-potion", text: "sinnoh.reward.eternaBuildingOwned" },
      },
    },
    {
      id: "cafe-cabin",
      nodeId: "route-210-2",
      label: "sinnoh.site.cafeCabin",
      reward: { flag: SinnohFlag.CafeCabin, text: "sinnoh.reward.cafeCabin" },
    },
    {
      id: "sinnoh-mansion",
      nodeId: "route-212-1",
      label: "sinnoh.site.pokemonMansion",
      reward: { flag: SinnohFlag.PokemonMansion, text: "sinnoh.reward.pokemonMansion" },
    },
    {
      id: "veilstone-warehouse",
      nodeId: "veilstone-city",
      label: "sinnoh.site.veilstoneWarehouse",
      lock: { needs: { badge: "cobble-badge" }, reason: "sinnoh.lock.veilstoneWarehouse" },
      reward: { flag: SinnohFlag.WarehouseFreed, text: "sinnoh.reward.veilstoneWarehouse" },
    },
    {
      id: "seven-stars-restaurant",
      nodeId: "route-213-2",
      label: "sinnoh.site.restaurant",
      reward: { flag: SinnohFlag.Restaurant, text: "sinnoh.reward.restaurant" },
    },
    {
      id: "valor-lakefront",
      nodeId: "route-213-3",
      label: "sinnoh.site.valorLakefront",
      appears: { rivalFought: PASTORIA_RIVAL },
      reward: { flag: SinnohFlag.SecretMedicine, text: "sinnoh.reward.valorLakefront" },
    },
    {
      id: "celestic-ruins",
      nodeId: "celestic-town",
      label: "sinnoh.site.celesticRuins",
      reward: { flag: SinnohFlag.Surf, text: "sinnoh.reward.celesticRuins" },
    },
    {
      id: "iron-island-galactic",
      nodeId: "iron-island",
      label: "sinnoh.site.ironIsland",
      reward: { flag: SinnohFlag.IronIslandFreed, text: "sinnoh.reward.ironIsland" },
    },
    {
      id: "lake-valor-galactic",
      nodeId: "lake-valor",
      label: "sinnoh.site.lakeValor",
      reward: { flag: SinnohFlag.LakeValorFreed, text: "sinnoh.reward.lakeValor" },
    },
    {
      id: "lake-verity-galactic",
      nodeId: "lake-verity",
      label: "sinnoh.site.lakeVerity",
      appears: { flag: SinnohFlag.LakeValorFreed },
      reward: { flag: SinnohFlag.LakeVerityFreed, text: "sinnoh.reward.lakeVerity" },
    },
    {
      id: "galactic-hq",
      nodeId: "veilstone-city",
      label: "sinnoh.site.galacticHq",
      lock: { needs: { flag: SinnohFlag.LakeAcuity }, reason: "sinnoh.lock.galacticHq" },
      reward: {
        flag: SinnohFlag.HeadquartersFreed,
        item: "master-ball",
        text: "sinnoh.reward.galacticHq",
      },
    },
    {
      id: "spear-pillar",
      nodeId: "spear-pillar",
      label: "sinnoh.site.spearPillar",
      reward: { flag: SinnohFlag.SpearPillar, text: "sinnoh.reward.spearPillar" },
    },
    {
      id: "victory-road-depths",
      nodeId: "victory-road-north",
      label: "sinnoh.site.victoryRoadDepths",
      lock: { needs: CHAMPION, reason: "sinnoh.lock.victoryRoadDepths" },
      reward: { flag: SinnohFlag.VictoryRoadDepths, text: "sinnoh.reward.victoryRoadDepths" },
    },
    leagueSite({
      id: "sinnoh-elite-four",
      nodeId: "pokemon-league",
      flag: SinnohFlag.HallOfFame,
      reason: "sinnoh.lock.badges",
    }),
    {
      id: "stark-mountain",
      nodeId: "stark-mountain",
      label: "sinnoh.site.starkMountain",
      reward: { flag: SinnohFlag.StarkMountain, text: "sinnoh.reward.starkMountain" },
    },
  ],
  legends: [
    // Dans le Vieux Château et la Tour Sacrée, à deux pas de ces étapes.
    {
      species: "rotom",
      level: 20,
      plain: true,
      nodeId: "eterna-forest-north",
      needs: { badge: "forest-badge" },
    },
    { species: "spiritomb", level: 25, plain: true, nodeId: "route-209-1" },
    { species: "giratina", level: 47, nodeId: "spear-pillar", needs: AFTER_SPEAR_PILLAR },
    { species: "uxie", level: 50, nodeId: "lake-acuity", needs: AFTER_SPEAR_PILLAR },
    { species: "azelf", level: 50, nodeId: "lake-valor", needs: AFTER_SPEAR_PILLAR },
    // Dans Platine il parcourt la région : ici il attend dans son lac.
    { species: "mesprit", level: 50, nodeId: "lake-verity", needs: AFTER_SPEAR_PILLAR },
    { species: "dialga", level: 70, nodeId: "spear-pillar", needs: CHAMPION },
    { species: "palkia", level: 70, nodeId: "spear-pillar", needs: CHAMPION },
    // Elle parcourt la région depuis l'Île Pleine Lune, au large de Joliberges.
    { species: "cresselia", level: 50, nodeId: "route-218-2", needs: CHAMPION },
    {
      species: "heatran",
      level: 50,
      nodeId: "stark-mountain",
      needs: { flag: SinnohFlag.StarkMountain },
    },
    { species: "regigigas", level: 1, nodeId: "route-217-5", needs: CHAMPION },
    // De Hisui, la Sinnoh d'autrefois.
    { species: "enamorus", level: 70, nodeId: "route-224-2", needs: CHAMPION },
    // Les fabuleux de la génération, quand son Pokédex est complet (decision-1383).
    {
      species: "phione",
      level: 36,
      nodeId: "route-220-1",
      needs: { pokedex: PokedexGoal.Complete },
    },
    {
      species: "manaphy",
      level: 50,
      nodeId: "route-223-1",
      needs: { pokedex: PokedexGoal.Complete },
    },
    {
      species: "darkrai",
      level: 50,
      nodeId: "route-218-1",
      needs: { pokedex: PokedexGoal.Complete },
    },
    {
      species: "shaymin",
      level: 30,
      nodeId: "route-224-1",
      needs: { pokedex: PokedexGoal.Complete },
    },
    {
      species: "arceus",
      level: 80,
      nodeId: "spear-pillar",
      needs: { pokedex: PokedexGoal.Complete },
    },
  ],
  gifts: [
    {
      // Un œuf dans le jeu : il éclot tout de suite, comme à Johto.
      id: "sinnoh-togepi",
      nodeId: "eterna-city",
      label: "sinnoh.gift.togepi.place",
      text: "sinnoh.gift.togepi.text",
      choices: ["togepi"],
      level: 5,
      needs: { flag: SinnohFlag.EternaBuildingFreed },
    },
    {
      id: "sinnoh-eevee",
      nodeId: "hearthome-city",
      label: "sinnoh.gift.eevee.place",
      text: "sinnoh.gift.eevee.text",
      choices: ["eevee"],
      level: 20,
    },
    {
      id: "sinnoh-porygon",
      nodeId: "veilstone-city",
      label: "sinnoh.gift.porygon.place",
      text: "sinnoh.gift.porygon.text",
      choices: ["porygon"],
      level: 25,
    },
    {
      id: "sinnoh-riolu",
      nodeId: "iron-island",
      label: "sinnoh.gift.riolu.place",
      text: "sinnoh.gift.riolu.text",
      choices: ["riolu"],
      level: 5,
      needs: { flag: SinnohFlag.IronIslandFreed },
    },
  ],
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
    { between: ["oreburgh-city", "route-207-1"], ...NEEDS_BICYCLE },
    { between: ["eterna-city", "route-206-1"], ...NEEDS_BICYCLE },
    {
      between: ["hearthome-city", "route-209-1"],
      needs: { badge: "relic-badge" },
      reason: "sinnoh.lock.route209",
    },
    {
      between: ["route-205-1", "route-205-2"],
      needs: { flag: SinnohFlag.WindworksFreed },
      reason: "sinnoh.lock.route205",
    },
    { between: ["route-205-3", "fuego-ironworks"], ...NEEDS_SURF },
    {
      between: ["route-210-2", "route-210-3"],
      needs: { flag: SinnohFlag.SecretMedicine },
      reason: "sinnoh.lock.psyduck",
    },
    { between: ["route-211-1", "mt-coronet-tunnel-west"], ...NEEDS_STRENGTH },
    { between: ["mt-coronet-tunnel-2", "mt-coronet-north-south"], ...NEEDS_STRENGTH },
    {
      between: ["route-213-3", "lake-valor"],
      needs: { badge: "mine-badge" },
      reason: "sinnoh.lock.lakeValor",
    },
    {
      between: ["mt-coronet-south-east", "spear-pillar"],
      needs: { flag: SinnohFlag.HeadquartersFreed },
      reason: "sinnoh.lock.spearPillar",
    },
    {
      between: ["route-213-3", "route-222-1"],
      needs: AFTER_SPEAR_PILLAR,
      reason: "sinnoh.lock.sunyshore",
    },
    {
      between: ["sunyshore-city", "route-223-1"],
      needs: { badge: "beacon-badge" },
      reason: "sinnoh.lock.waterfall",
    },
    { between: ["snowpoint-city", "fight-area"], needs: CHAMPION, reason: "sinnoh.lock.boat" },
    {
      between: ["pokemon-league", "route-224-1"],
      needs: CHAMPION,
      reason: "sinnoh.lock.route224",
    },
  ],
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
    flagStep(SinnohFlag.EternaBuildingFreed, "eterna-city"),
    flagStep(SinnohFlag.CyrusCoronet, "mt-coronet-south-2"),
    badgeStep("leader-fantina", "hearthome-city"),
    rivalStep(ROUTE_209_RIVAL, "route-209-1"),
    badgeStep("leader-maylene", "veilstone-city"),
    flagStep(SinnohFlag.WarehouseFreed, "veilstone-city"),
    badgeStep("leader-wake", "pastoria-city"),
    rivalStep(PASTORIA_RIVAL, "route-213-1"),
    flagStep(SinnohFlag.SecretMedicine, "route-213-3"),
    flagStep(SinnohFlag.Surf, "celestic-town"),
    rivalStep(CANALAVE_RIVAL, "canalave-city"),
    badgeStep("leader-byron", "canalave-city"),
    flagStep(SinnohFlag.LakeValorFreed, "lake-valor"),
    flagStep(SinnohFlag.LakeVerityFreed, "lake-verity"),
    badgeStep("leader-candice", "snowpoint-city"),
    flagStep(SinnohFlag.LakeAcuity, "lake-acuity"),
    flagStep(SinnohFlag.HeadquartersFreed, "veilstone-city"),
    flagStep(SinnohFlag.SpearPillar, "spear-pillar"),
    flagStep(SinnohFlag.VolknerMet, "sunyshore-city"),
    badgeStep("leader-volkner", "sunyshore-city"),
    rivalStep(LEAGUE_RIVAL, "pokemon-league"),
    flagStep(SinnohFlag.HallOfFame, "pokemon-league"),
    rivalStep(FIGHT_AREA_RIVAL, "fight-area"),
    flagStep(SinnohFlag.StarkMountain, "stark-mountain"),
    flagStep(legendFlag("heatran"), "stark-mountain"),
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
