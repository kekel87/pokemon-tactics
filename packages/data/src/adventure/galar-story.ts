import { MAX_LEVEL } from "@pokemon-tactic/core";
import {
  BADGE_COUNT_FOR_LEAGUE,
  BICYCLE,
  badgeStep,
  flagStep,
  legendFlag,
  POKEDEX,
  pokedexLines,
  type RegionStory,
  rivalStep,
  type StoryPerson,
} from "./region-story";
import { EVOLUTION_ITEMS, LATE_ITEMS, SHOP_ITEMS } from "./shop-items";
import { TRAINER_CHARACTERS } from "./trainer-characters";

/** La trame de Galar (plan 332) : celle de Pokémon Épée, réduite à ses verrous. */
export const GalarFlag = {
  IntroDone: "galar-intro-done",
  WealdSeen: "galar-weald-seen",
  PokedexReceived: "galar-pokedex-received",
  Endorsed: "galar-endorsed",
  InnCleared: "galar-inn-cleared",
  Ceremony: "galar-ceremony",
  Bike: "galar-bike",
  RoseMet: "galar-rose-met",
  VaultSeen: "galar-vault-seen",
  NoiseHeard: "galar-noise-heard",
  MuralSeen: "galar-mural-seen",
  HeroBath: "galar-hero-bath-seen",
  WaterBike: "galar-water-bike",
  SpikemuthOpen: "galar-spikemuth-open",
  SemifinalsWon: "galar-semifinals-won",
  TowerCleared: "galar-tower-cleared",
  FinalsWon: "galar-finals-won",
  HeroesCalled: "galar-heroes-called",
  RoseStopped: "galar-rose-stopped",
  HallOfFame: "galar-hall-of-fame",
  SwordStolen: "galar-sword-stolen",
  BrothersBeaten: "galar-brothers-beaten",
} as const;

const CHAMPION = { flag: GalarFlag.HallOfFame } as const;
const NEEDS_ALL_BADGES = {
  needs: { badgeCount: BADGE_COUNT_FOR_LEAGUE },
  reason: "galar.lock.badges",
} as const;

const HOP_POSTWICK = "galar-hop-postwick";
const HOP_ROUTE_2 = "galar-hop-route-2-4";
const HOP_MOTOSTOKE = "galar-hop-motostoke";
const BEDE_MINE = "galar-bede-mine-north";
const HOP_ROUTE_5 = "galar-hop-route-5-4";
const BEDE_MINE_2 = "galar-bede-mine-no-2-south";
const MARNIE_MOTOSTOKE = "galar-marnie-motostoke";
const HOP_STOW = "galar-hop-stow-on-side";
const BEDE_STOW = "galar-bede-stow-on-side";
const HOP_ROUTE_7 = "galar-hop-route-7-3";
const HOP_CIRCHESTER = "galar-hop-circhester";
const MARNIE_ROUTE_9 = "galar-marnie-route-9-7";
const HOP_WEALD = "galar-hop-slumbering-weald";

const person = <const Id extends keyof typeof TRAINER_CHARACTERS>(id: Id) =>
  ({
    portrait: TRAINER_CHARACTERS[id].portrait,
    name: `person.${id}`,
  }) as const satisfies StoryPerson<string>;

const MAGNOLIA = person("magnolia");
const SONIA = person("sonia");
const LEON = person("leon");
const HOP = person("hop");
const BEDE = person("bede");
const MARNIE = person("marnie");
const ROSE = person("rose");
const OPAL = person("opal");

export const GALAR_STORY = {
  home: "postwick",
  gateway: "wyndon",
  wording: {
    "league.lost": "galar.wording.leagueLost",
    "travel.open": "galar.wording.travelOpen",
  },
  intro: {
    doneFlag: GalarFlag.IntroDone,
    hello: [
      { by: MAGNOLIA, text: "galar.magnolia.hello" },
      { by: MAGNOLIA, text: "galar.magnolia.world" },
    ],
    askName: { by: MAGNOLIA, text: "galar.magnolia.askName" },
    beforeChoice: [
      { by: HOP, text: "galar.hop.neighbour" },
      { by: LEON, text: "galar.leon.gift" },
    ],
    choose: { by: LEON, text: "starter.choose" },
    confirm: { by: LEON, text: "starter.confirm" },
    rivalPick: { by: HOP, text: "galar.hop.pick" },
    end: [
      { by: LEON, text: "starter.lesson" },
      { by: HOP, text: "galar.hop.challenge" },
    ],
    champion: {
      hello: [
        { by: HOP, text: "galar.hop.champion" },
        { by: LEON, text: "galar.leon.gift" },
      ],
      end: [{ by: HOP, text: "galar.hop.challenge" }],
    },
    battle: {
      won: "galar.hop.wonFirst",
      lost: "galar.hop.lostFirst",
      after: { by: HOP, text: "galar.hop.afterFirst" },
    },
  },
  tutorialTrainer: HOP_POSTWICK,
  starters: ["grookey", "scorbunny", "sobble"],
  professor: { by: SONIA, nodeId: "wedgehurst" },
  // Nabil prend le starter qui perd contre celui du joueur, Tarak garde celui qui le bat.
  rivalStarters: {
    grookey: ["sobble", "drizzile", "inteleon"],
    scorbunny: ["grookey", "thwackey", "rillaboom"],
    sobble: ["scorbunny", "raboot", "cinderace"],
  },
  // « fairy-badge » est déjà celui de Romant-sous-Bois : les badges de Galar portent le nom de la région.
  badgeOfLeader: {
    "leader-milo": "galar-grass-badge",
    "leader-nessa": "galar-water-badge",
    "leader-kabu": "galar-fire-badge",
    "leader-bea": "galar-fighting-badge",
    "leader-opal": "galar-fairy-badge",
    "leader-gordie": "galar-rock-badge",
    "leader-piers": "galar-dark-badge",
    "leader-raihan": "galar-dragon-badge",
  },
  // Bulbapedia, « Badge », relevé du 2026-12-25.
  obedienceAtStart: 20,
  obedience: [
    { badge: "galar-grass-badge", level: 25 },
    { badge: "galar-water-badge", level: 30 },
    { badge: "galar-fire-badge", level: 35 },
    { badge: "galar-fighting-badge", level: 40 },
    { badge: "galar-fairy-badge", level: 45 },
    { badge: "galar-rock-badge", level: 50 },
    { badge: "galar-dark-badge", level: 55 },
    { badge: "galar-dragon-badge", level: MAX_LEVEL },
  ],
  championFlag: GalarFlag.HallOfFame,
  congratulations: [{ by: LEON, text: "galar.leon.hallOfFame" }],
  rival: {
    ...HOP,
    won: "galar.hop.won",
    lost: "galar.hop.lost",
    site: "galar.hop.semifinal",
  },
  otherRivals: {
    bede: {
      ...BEDE,
      won: "galar.bede.won",
      lost: "galar.bede.lost",
      site: "galar.bede.finals",
    },
    marnie: {
      ...MARNIE,
      won: "galar.marnie.won",
      lost: "galar.marnie.lost",
      site: "galar.marnie.semifinal",
    },
    leon: {
      ...LEON,
      won: "galar.leon.won",
      lost: "galar.leon.lost",
      site: "galar.leon.final",
      starters: {
        grookey: ["scorbunny", "raboot", "cinderace"],
        scorbunny: ["sobble", "drizzile", "inteleon"],
        sobble: ["grookey", "thwackey", "rillaboom"],
      },
    },
  },
  visits: [
    {
      id: "galar-weald",
      nodeId: "slumbering-weald",
      label: "galar.visit.weald",
      before: [
        { by: HOP, text: "galar.hop.wooloo" },
        { text: "galar.weald.fog" },
        { text: "galar.weald.beast" },
      ],
      gives: { flag: GalarFlag.WealdSeen, heals: true },
      after: [{ by: LEON, text: "galar.leon.weald" }],
    },
    {
      id: "galar-pokedex",
      nodeId: "wedgehurst",
      label: "galar.visit.lab",
      before: [
        { by: SONIA, text: "galar.sonia.hello" },
        ...pokedexLines(SONIA, "galar.sonia.pokedex", "galar.sonia.pokedexOwned"),
      ],
      gives: {
        keyItems: [POKEDEX],
        items: { "poke-ball": 10 },
        flag: GalarFlag.PokedexReceived,
        heals: true,
      },
      after: [{ text: "galar.balls.got", obtained: true }],
    },
    {
      id: "galar-letter",
      nodeId: "galar-route-2-4",
      label: "galar.visit.magnolia",
      needs: { rivalFought: HOP_ROUTE_2 },
      before: [
        { by: MAGNOLIA, text: "galar.magnolia.house" },
        { by: LEON, text: "galar.leon.letter" },
      ],
      gives: { flag: GalarFlag.Endorsed, heals: true },
      after: [{ text: "galar.letter.got", obtained: true }],
    },
    {
      id: "galar-ceremony",
      nodeId: "motostoke",
      label: "galar.visit.ceremony",
      needs: { rivalFought: HOP_MOTOSTOKE },
      before: [
        { by: ROSE, text: "galar.rose.ceremony" },
        { by: HOP, text: "galar.hop.ceremony" },
      ],
      gives: { flag: GalarFlag.Ceremony, heals: true },
    },
    {
      id: "galar-bike",
      nodeId: "galar-route-5-3",
      label: "galar.visit.bike",
      busy: "galar.bike.busy",
      before: [
        { text: "galar.bike.thanks", ifOwned: { item: BICYCLE, text: "galar.bike.thanksOwned" } },
      ],
      gives: { keyItems: [BICYCLE], ifOwned: { item: "poke-ball" }, flag: GalarFlag.Bike },
      after: [
        {
          text: "galar.bike.got",
          obtained: true,
          ifOwned: { item: BICYCLE, text: "galar.bike.gotOwned" },
        },
        { text: "ride.howTo", ifOwned: { item: BICYCLE } },
      ],
    },
    {
      id: "galar-rose",
      nodeId: "hulbury",
      label: "galar.visit.restaurant",
      needs: { badge: "galar-water-badge" },
      before: [
        { by: ROSE, text: "galar.rose.dinner" },
        { by: SONIA, text: "galar.sonia.darkestDay" },
      ],
      gives: { flag: GalarFlag.RoseMet, heals: true },
    },
    {
      id: "galar-vault",
      nodeId: "hammerlocke",
      label: "galar.visit.vault",
      before: [
        { by: SONIA, text: "galar.sonia.tapestry" },
        { by: HOP, text: "galar.hop.tapestry" },
      ],
      gives: { flag: GalarFlag.VaultSeen },
    },
    {
      id: "galar-noise",
      nodeId: "stow-on-side",
      label: "galar.visit.noise",
      needs: { badge: "galar-fighting-badge" },
      gives: { flag: GalarFlag.NoiseHeard },
      rivalStepsIn: true,
    },
    {
      id: "galar-mural",
      nodeId: "stow-on-side",
      label: "galar.visit.mural",
      needs: { rivalFought: BEDE_STOW },
      before: [
        { by: ROSE, text: "galar.rose.mural" },
        { by: BEDE, text: "galar.bede.out" },
        { text: "galar.mural.statues" },
      ],
      gives: { flag: GalarFlag.MuralSeen },
      after: [{ by: SONIA, text: "galar.sonia.statues" }],
    },
    {
      id: "galar-heir",
      nodeId: "hammerlocke",
      label: "galar.visit.heir",
      // Travis revient au tournoi en champion d'Arène.
      needs: { badge: "galar-fairy-badge", until: GalarFlag.FinalsWon },
      before: [
        { by: OPAL, text: "galar.opal.heir" },
        { by: BEDE, text: "galar.bede.heir" },
      ],
      gives: { flag: "galar-heir" },
    },
    {
      id: "galar-hero-bath",
      nodeId: "circhester",
      label: "galar.visit.heroBath",
      needs: { badge: "galar-rock-badge" },
      gives: { flag: GalarFlag.HeroBath, heals: true },
      rivalStepsIn: true,
    },
    {
      id: "galar-water-bike",
      nodeId: "galar-route-9-3",
      label: "galar.visit.waterBike",
      before: [{ text: "galar.waterBike.offer" }],
      gives: { flag: GalarFlag.WaterBike },
      after: [{ text: "galar.waterBike.got", obtained: true }],
    },
    {
      id: "galar-heroes",
      nodeId: "slumbering-weald",
      label: "galar.visit.altar",
      needs: { flag: GalarFlag.FinalsWon },
      before: [{ by: HOP, text: "galar.hop.altar" }, { text: "galar.altar.relics" }],
      gives: { flag: GalarFlag.HeroesCalled, heals: true },
    },
    {
      id: "galar-master-ball",
      nodeId: "postwick",
      label: "galar.visit.masterBall",
      needs: CHAMPION,
      before: [{ by: MAGNOLIA, text: "galar.magnolia.masterBall" }],
      gives: { flag: "galar-master-ball", items: { "master-ball": 1 } },
      after: [{ text: "galar.masterBall.got", obtained: true }],
    },
  ],
  shops: {
    everywhere: SHOP_ITEMS,
    inTown: {
      hammerlocke: EVOLUTION_ITEMS,
      wyndon: [...EVOLUTION_ITEMS, ...LATE_ITEMS],
    },
  },
  rivalStages: [
    { nodeId: "galar-route-2-4", trainerPrefix: HOP_ROUTE_2, text: "galar.hop.route2" },
    {
      nodeId: "motostoke",
      trainerPrefix: HOP_MOTOSTOKE,
      text: "galar.hop.motostoke",
      needs: { flag: GalarFlag.InnCleared },
    },
    { nodeId: "galar-mine-north", trainerPrefix: BEDE_MINE, text: "galar.bede.mine" },
    { nodeId: "galar-route-5-4", trainerPrefix: HOP_ROUTE_5, text: "galar.hop.route5" },
    { nodeId: "galar-mine-no-2-south", trainerPrefix: BEDE_MINE_2, text: "galar.bede.mine2" },
    {
      nodeId: "motostoke",
      trainerPrefix: MARNIE_MOTOSTOKE,
      text: "galar.marnie.motostoke",
      needs: { badge: "galar-water-badge" },
    },
    { nodeId: "stow-on-side", trainerPrefix: HOP_STOW, text: "galar.hop.stow" },
    {
      nodeId: "stow-on-side",
      trainerPrefix: BEDE_STOW,
      text: "galar.bede.stow",
      needs: { flag: GalarFlag.NoiseHeard },
    },
    { nodeId: "galar-route-7-3", trainerPrefix: HOP_ROUTE_7, text: "galar.hop.route7" },
    {
      nodeId: "circhester",
      trainerPrefix: HOP_CIRCHESTER,
      text: "galar.hop.circhester",
      needs: { flag: GalarFlag.HeroBath },
    },
    { nodeId: "galar-route-9-7", trainerPrefix: MARNIE_ROUTE_9, text: "galar.marnie.route9" },
    {
      nodeId: "slumbering-weald",
      trainerPrefix: HOP_WEALD,
      text: "galar.hop.weald",
      needs: CHAMPION,
    },
  ],
  gymLocks: {
    motostoke: { needs: { rivalFought: MARNIE_MOTOSTOKE }, reason: "galar.lock.motostokeGym" },
    "stow-on-side": { needs: { rivalFought: HOP_STOW }, reason: "galar.lock.stowGym" },
    spikemuth: { needs: { flag: GalarFlag.SpikemuthOpen }, reason: "galar.lock.spikemuthGym" },
    hammerlocke: { needs: { badge: "galar-dark-badge" }, reason: "galar.lock.hammerlockeGym" },
  },
  sites: [
    {
      id: "budew-inn",
      nodeId: "motostoke",
      label: "galar.site.inn",
      reward: { flag: GalarFlag.InnCleared, text: "galar.reward.inn", rivalStepsIn: true },
    },
    {
      id: "spikemuth-yell",
      nodeId: "spikemuth",
      label: "galar.site.spikemuth",
      reward: { flag: GalarFlag.SpikemuthOpen, text: "galar.reward.spikemuth" },
    },
    {
      id: "galar-semifinals",
      nodeId: "wyndon",
      label: "galar.site.semifinals",
      restartsOnDefeat: true,
      lock: NEEDS_ALL_BADGES,
      reward: { flag: GalarFlag.SemifinalsWon, text: "galar.reward.semifinals" },
    },
    {
      id: "rose-tower",
      nodeId: "rose-tower",
      label: "galar.site.roseTower",
      lock: { needs: { flag: GalarFlag.SemifinalsWon }, reason: "galar.lock.roseTower" },
      reward: { flag: GalarFlag.TowerCleared, text: "galar.reward.roseTower" },
    },
    {
      id: "galar-finals",
      nodeId: "wyndon",
      label: "galar.site.finals",
      restartsOnDefeat: true,
      appears: { flag: GalarFlag.SemifinalsWon },
      lock: { needs: { flag: GalarFlag.TowerCleared }, reason: "galar.lock.finals" },
      reward: { flag: GalarFlag.FinalsWon, text: "galar.reward.finals" },
    },
    {
      id: "energy-plant",
      nodeId: "hammerlocke",
      label: "galar.site.energyPlant",
      appears: { flag: GalarFlag.FinalsWon },
      lock: { needs: { flag: GalarFlag.HeroesCalled }, reason: "galar.lock.energyPlant" },
      reward: { flag: GalarFlag.RoseStopped, text: "galar.reward.energyPlant" },
    },
    {
      id: "galar-champion",
      nodeId: "wyndon",
      label: "galar.site.champion",
      restartsOnDefeat: true,
      appears: { flag: GalarFlag.FinalsWon },
      lock: { needs: { flag: legendFlag("eternatus") }, reason: "galar.lock.champion" },
      reward: { flag: GalarFlag.HallOfFame, text: "reward.hallOfFame" },
    },
    {
      id: "weald-brothers",
      nodeId: "slumbering-weald",
      label: "galar.site.brothers",
      appears: CHAMPION,
      lock: { needs: { rivalFought: HOP_WEALD }, reason: "galar.lock.brothers" },
      reward: { flag: GalarFlag.SwordStolen, text: "galar.reward.swordStolen" },
    },
    {
      id: "energy-plant-brothers",
      nodeId: "hammerlocke",
      label: "galar.site.brothers",
      appears: { flag: GalarFlag.SwordStolen },
      lock: { needs: { flag: GalarFlag.SwordStolen }, reason: "galar.lock.brothers" },
      reward: { flag: GalarFlag.BrothersBeaten, text: "galar.reward.brothers" },
    },
  ],
  legends: [
    {
      species: "eternatus",
      level: 60,
      plain: true,
      nodeId: "hammerlocke",
      needs: { flag: GalarFlag.RoseStopped },
    },
    {
      species: "zacian",
      level: 70,
      nodeId: "slumbering-weald",
      needs: { flag: GalarFlag.BrothersBeaten },
    },
    {
      species: "zamazenta",
      level: 70,
      nodeId: "slumbering-weald",
      needs: { flag: GalarFlag.BrothersBeaten },
    },
    // D'Isolarmure et de Couronneige, que l'Aventure ne visite pas.
    { species: "kubfu", level: 40, nodeId: "stony-wilderness", needs: CHAMPION },
    { species: "regieleki", level: 70, nodeId: "bridge-field", needs: CHAMPION },
    { species: "regidrago", level: 70, nodeId: "hammerlocke-hills", needs: CHAMPION },
    { species: "glastrier", level: 75, nodeId: "galar-route-8-4", needs: CHAMPION },
    { species: "spectrier", level: 75, nodeId: "glimwood-tangle-2", needs: CHAMPION },
    { species: "calyrex", level: 80, nodeId: "galar-route-10-6", needs: CHAMPION },
  ],
  gifts: [
    {
      id: "galar-toxel",
      nodeId: "galar-route-5-1",
      label: "galar.gift.toxel.place",
      text: "galar.gift.toxel.text",
      choices: ["toxel"],
      level: 5,
    },
    {
      // Les fossiles se marient par deux dans le jeu, sans passer par les objets ici.
      id: "galar-fossil",
      nodeId: "galar-route-6-3",
      label: "galar.gift.fossil.place",
      text: "galar.gift.fossil.text",
      choices: ["dracozolt", "arctozolt", "dracovish", "arctovish"],
      level: 10,
    },
    {
      id: "galar-charmander",
      nodeId: "postwick",
      label: "galar.gift.charmander.place",
      text: "galar.gift.charmander.text",
      choices: ["charmander"],
      level: 5,
      needs: CHAMPION,
    },
    {
      id: "galar-type-null",
      nodeId: "wyndon",
      label: "galar.gift.typeNull.place",
      text: "galar.gift.typeNull.text",
      choices: ["type-null"],
      level: 50,
      needs: CHAMPION,
    },
  ],
  edgeLocks: [
    {
      between: ["postwick", "galar-route-1-1"],
      needs: { flag: GalarFlag.WealdSeen },
      reason: "galar.lock.route1",
    },
    {
      between: ["wedgehurst", "galar-route-2-1"],
      needs: { flag: GalarFlag.PokedexReceived },
      reason: "galar.lock.route2",
    },
    {
      between: ["wedgehurst", "rolling-fields"],
      needs: { flag: GalarFlag.Endorsed },
      reason: "galar.lock.train",
    },
    {
      between: ["motostoke", "galar-route-3-1"],
      needs: { flag: GalarFlag.Ceremony },
      reason: "galar.lock.route3",
    },
    {
      between: ["motostoke", "motostoke-outskirts"],
      needs: { badge: "galar-water-badge" },
      reason: "galar.lock.outskirts",
    },
    {
      between: ["motostoke", "motostoke-riverbank"],
      needs: { badge: "galar-fire-badge" },
      reason: "galar.lock.wildNorth",
    },
    {
      between: ["turffield", "galar-route-5-1"],
      needs: { badge: "galar-grass-badge" },
      reason: "galar.lock.route5",
    },
    {
      between: ["galar-route-5-3", "galar-route-5-4"],
      needs: { flag: GalarFlag.Bike },
      reason: "galar.lock.bridge",
    },
    {
      between: ["hulbury", "galar-mine-no-2-north"],
      needs: { flag: GalarFlag.RoseMet },
      reason: "galar.lock.mine2",
    },
    {
      between: ["hammerlocke-hills", "dusty-bowl"],
      needs: { badge: "galar-rock-badge" },
      reason: "galar.lock.dustyBowl",
    },
    {
      between: ["hammerlocke-hills", "lake-of-outrage"],
      needs: { badgeCount: BADGE_COUNT_FOR_LEAGUE },
      reason: "galar.lock.lakeOfOutrage",
    },
    {
      between: ["hammerlocke", "galar-route-6-1"],
      needs: { flag: GalarFlag.VaultSeen },
      reason: "galar.lock.route6",
    },
    {
      between: ["stow-on-side", "glimwood-tangle-south"],
      needs: { flag: GalarFlag.MuralSeen },
      reason: "galar.lock.glimwood",
    },
    {
      between: ["hammerlocke", "galar-route-7-1"],
      needs: { badge: "galar-fairy-badge" },
      reason: "galar.lock.route7",
    },
    {
      between: ["circhester", "galar-route-9-1"],
      needs: { rivalFought: HOP_CIRCHESTER },
      reason: "galar.lock.route9",
    },
    {
      between: ["galar-route-9-3", "galar-route-9-4"],
      needs: { flag: GalarFlag.WaterBike },
      reason: "galar.lock.bay",
    },
    {
      between: ["galar-route-9-7", "spikemuth"],
      needs: { rivalFought: MARNIE_ROUTE_9 },
      reason: "galar.lock.spikemuth",
    },
    {
      between: ["galar-route-7-3", "spikemuth"],
      needs: { badge: "galar-dark-badge" },
      reason: "galar.lock.tunnel",
    },
    { between: ["hammerlocke", "galar-route-10-1"], ...NEEDS_ALL_BADGES },
    {
      between: ["wyndon", "rose-tower"],
      needs: { flag: GalarFlag.SemifinalsWon },
      reason: "galar.lock.roseTower",
    },
  ],
  questSteps: [
    flagStep(GalarFlag.WealdSeen, "slumbering-weald"),
    flagStep(GalarFlag.PokedexReceived, "wedgehurst"),
    rivalStep(HOP_ROUTE_2, "galar-route-2-4"),
    flagStep(GalarFlag.Endorsed, "galar-route-2-4"),
    flagStep(GalarFlag.InnCleared, "motostoke"),
    rivalStep(HOP_MOTOSTOKE, "motostoke"),
    flagStep(GalarFlag.Ceremony, "motostoke"),
    rivalStep(BEDE_MINE, "galar-mine-north"),
    badgeStep("leader-milo", "turffield"),
    flagStep(GalarFlag.Bike, "galar-route-5-3"),
    rivalStep(HOP_ROUTE_5, "galar-route-5-4"),
    badgeStep("leader-nessa", "hulbury"),
    flagStep(GalarFlag.RoseMet, "hulbury"),
    rivalStep(BEDE_MINE_2, "galar-mine-no-2-south"),
    rivalStep(MARNIE_MOTOSTOKE, "motostoke"),
    badgeStep("leader-kabu", "motostoke"),
    flagStep(GalarFlag.VaultSeen, "hammerlocke"),
    rivalStep(HOP_STOW, "stow-on-side"),
    badgeStep("leader-bea", "stow-on-side"),
    flagStep(GalarFlag.NoiseHeard, "stow-on-side"),
    rivalStep(BEDE_STOW, "stow-on-side"),
    flagStep(GalarFlag.MuralSeen, "stow-on-side"),
    badgeStep("leader-opal", "ballonlea"),
    rivalStep(HOP_ROUTE_7, "galar-route-7-3"),
    badgeStep("leader-gordie", "circhester"),
    flagStep(GalarFlag.HeroBath, "circhester"),
    rivalStep(HOP_CIRCHESTER, "circhester"),
    flagStep(GalarFlag.WaterBike, "galar-route-9-3"),
    rivalStep(MARNIE_ROUTE_9, "galar-route-9-7"),
    flagStep(GalarFlag.SpikemuthOpen, "spikemuth"),
    badgeStep("leader-piers", "spikemuth"),
    badgeStep("leader-raihan", "hammerlocke"),
    flagStep(GalarFlag.SemifinalsWon, "wyndon"),
    flagStep(GalarFlag.TowerCleared, "rose-tower"),
    flagStep(GalarFlag.FinalsWon, "wyndon"),
    flagStep(GalarFlag.HeroesCalled, "slumbering-weald"),
    flagStep(GalarFlag.RoseStopped, "hammerlocke"),
    flagStep(legendFlag("eternatus"), "hammerlocke"),
    flagStep(GalarFlag.HallOfFame, "wyndon"),
  ],
  placesWithoutSighting: [
    "slumbering-weald",
    "west-lake-axewell",
    "watchtower-ruins",
    "stony-wilderness",
    "dusty-bowl",
    "lake-of-outrage",
    "rose-tower",
  ],
} as const satisfies RegionStory<string>;
