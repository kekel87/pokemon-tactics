import { MAX_LEVEL } from "@pokemon-tactic/core";
import {
  BADGE_COUNT_FOR_LEAGUE,
  badgeStep,
  bikeShop,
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
 * La trame de Hoenn (plan 326), de Bourg-en-Vol à la Ligue : celle d'Émeraude, réduite à ses verrous. Comme à Johto, tout ce que la région fait gagner est un drapeau à elle.
 */
export const HoennFlag = {
  IntroDone: "hoenn-intro-done",
  PokedexReceived: "hoenn-pokedex-received",
  DevonPartsSaved: "hoenn-devon-parts-saved",
  LetterReceived: "hoenn-letter-received",
  BrineyBoat: "hoenn-briney-boat",
  LetterDelivered: "hoenn-letter-delivered",
  DevonPartsDelivered: "hoenn-devon-parts-delivered",
  MuseumFreed: "hoenn-museum-freed",
  SlateportBeach: "hoenn-slateport-beach",
  TrickHouse: "hoenn-trick-house",
  WallyMauville: "hoenn-wally-mauville",
  MeteoriteStolen: "hoenn-meteorite-stolen",
  ChimneyFreed: "hoenn-chimney-freed",
  JaggedPass: "hoenn-jagged-pass",
  GoGoggles: "hoenn-go-goggles",
  Surf: "hoenn-surf",
  WallyRalts: "hoenn-wally-ralts",
  AbandonedShip: "hoenn-abandoned-ship",
  WeatherFreed: "hoenn-weather-freed",
  DevonScope: "hoenn-devon-scope",
  MtPyreFloors: "hoenn-mt-pyre-floors",
  MagmaEmblem: "hoenn-magma-emblem",
  MagmaHideoutCleared: "hoenn-magma-hideout",
  SubmarineStolen: "hoenn-submarine-stolen",
  AquaHideoutCleared: "hoenn-aqua-hideout",
  SpaceCenterFreed: "hoenn-space-center",
  Dive: "hoenn-dive",
  KyogreAwake: "hoenn-kyogre-awake",
  TitansSeen: "hoenn-titans-seen",
  WallaceMet: "hoenn-wallace-met",
  RayquazaAwake: "hoenn-rayquaza-awake",
  SootopolisSaved: "hoenn-sootopolis-saved",
  WallyVictoryRoad: "hoenn-wally-victory-road",
  HallOfFame: "hoenn-hall-of-fame",
  WeatherReport: "hoenn-weather-report",
  SealedChamber: "hoenn-sealed-chamber",
  StevenBeaten: "hoenn-steven-beaten",
  WallyRematch: "hoenn-wally-rematch",
} as const;

const SURF = { flag: HoennFlag.Surf, badge: "balance-badge" } as const;
/** Les étapes que le bateau de M. Marco traverse : leurs nageurs et leurs sauvages ont dix niveaux d'avance. */
const BOAT_STEPS = {
  "route-105-1": SURF,
  "route-106-1": SURF,
  "route-107-1": SURF,
  "route-108-1": SURF,
  "route-109-1": SURF,
} as const;
/** Le haut de la Route 115, de l'autre côté de l'eau ; on ne fait que longer le bas. */
const ROUTE_115 = { "route-115-1": SURF, "route-115-2": SURF } as const;
const NEEDS_SURF = { needs: SURF, reason: "hoenn.lock.surf" } as const;
const NEEDS_GOGGLES = {
  needs: { flag: HoennFlag.GoGoggles },
  reason: "hoenn.lock.desert",
} as const;
const NEEDS_DIVE = { needs: { flag: HoennFlag.Dive }, reason: "hoenn.lock.dive" } as const;
const NEEDS_ALL_BADGES = {
  needs: { badgeCount: BADGE_COUNT_FOR_LEAGUE },
  reason: "hoenn.lock.badges",
} as const;
/** Les trois salles que scelle le Sanctuaire. */
const NEEDS_SEALED_CHAMBER = {
  needs: { flag: HoennFlag.SealedChamber },
  reason: "hoenn.lock.sealed",
} as const;
const ROUTE_103_RIVAL = "hoenn-rival-route-103";
const STEVEN_LETTER = "steven-letter";
const DEVON_PARTS = "devon-parts";

const BIRCH = { portrait: "birch", name: "person.birch" } as const satisfies StoryPerson<string>;
const MAY = {
  portrait: TRAINER_CHARACTERS.may.portrait,
  name: "person.may",
} as const satisfies StoryPerson<string>;
const STEVEN = { portrait: "steven", name: "person.steven" } as const satisfies StoryPerson<string>;
// Showdown n'a ni M. Rochard ni le Capitaine Poupe : les portraits du gentleman et du capitaine.
const MR_STONE = {
  portrait: "gentleman",
  name: "person.mrStone",
} as const satisfies StoryPerson<string>;
const MR_BRINEY = {
  portrait: "mr-briney",
  name: "person.mrBriney",
} as const satisfies StoryPerson<string>;

const STERN = { portrait: "captain", name: "person.stern" } as const satisfies StoryPerson<string>;
const MAGMA_GRUNT = {
  portrait: "magma-grunt",
  name: "person.magmaGrunt",
} as const satisfies StoryPerson<string>;
const WALLY = { portrait: "wally", name: "person.wally" } as const satisfies StoryPerson<string>;
const NORMAN = { portrait: "norman", name: "person.norman" } as const satisfies StoryPerson<string>;
const WALLY_FATHER = {
  portrait: "pokefan",
  name: "person.wallyFather",
} as const satisfies StoryPerson<string>;
const ARCHIE = { portrait: "archie", name: "person.archie" } as const satisfies StoryPerson<string>;
const MAXIE = { portrait: "maxie", name: "person.maxie" } as const satisfies StoryPerson<string>;
const WALLACE = {
  portrait: "wallace",
  name: "person.wallace",
} as const satisfies StoryPerson<string>;

export const HOENN_STORY = {
  home: "littleroot-town",
  gateway: "ever-grande-city",
  intro: {
    doneFlag: HoennFlag.IntroDone,
    hello: [
      { by: BIRCH, text: "hoenn.birch.hello" },
      { by: BIRCH, text: "hoenn.birch.me" },
      { by: BIRCH, text: "hoenn.birch.world" },
    ],
    askName: { by: BIRCH, text: "hoenn.birch.askName" },
    beforeChoice: [{ text: "hoenn.birch.attacked" }, { by: BIRCH, text: "hoenn.birch.help" }],
    choose: { by: BIRCH, text: "starter.choose" },
    confirm: { by: BIRCH, text: "starter.confirm" },
    end: [
      { by: BIRCH, text: "hoenn.birch.saved" },
      { by: BIRCH, text: "starter.lesson" },
      { by: BIRCH, text: "hoenn.birch.go" },
    ],
    champion: {
      hello: [{ by: BIRCH, text: "hoenn.birch.champion" }],
      end: [{ by: BIRCH, text: "hoenn.birch.go" }],
    },
  },
  tutorialTrainer: ROUTE_103_RIVAL,
  trainersWaitFor: {
    ...BOAT_STEPS,
    ...ROUTE_115,
    // Au fond du Site Météore, derrière la cascade.
    "meteor-falls-2": { badge: "rain-badge" },
  },
  wildsWaitFor: { ...BOAT_STEPS, ...ROUTE_115 },
  starters: ["treecko", "torchic", "mudkip"],
  professor: { by: BIRCH, nodeId: "littleroot-town" },
  rivalStarters: {
    treecko: ["torchic", "combusken", "blaziken"],
    torchic: ["mudkip", "marshtomp", "swampert"],
    mudkip: ["treecko", "grovyle", "sceptile"],
  },
  badgeOfLeader: {
    "leader-roxanne": "stone-badge",
    "leader-brawly": "knuckle-badge",
    "leader-wattson": "dynamo-badge",
    "leader-flannery": "heat-badge",
    "leader-norman": "balance-badge",
    "leader-winona": "feather-badge",
    "leader-tate-and-liza": "mind-badge",
    "leader-juan": "rain-badge",
  },
  // Émeraude : pret/pokeemerald `d2e25d26`, `IsMonDisobedient`, `src/battle_util.c`.
  obedience: [
    { badge: "knuckle-badge", level: 30 },
    { badge: "heat-badge", level: 50 },
    { badge: "feather-badge", level: 70 },
    { badge: "rain-badge", level: MAX_LEVEL },
  ],
  championFlag: HoennFlag.HallOfFame,
  congratulations: [
    { by: MAY, text: "hoenn.may.champion" },
    { by: BIRCH, text: "hoenn.birch.hallOfFame" },
  ],
  rival: { ...MAY, won: "hoenn.rival.won", lost: "hoenn.rival.lost", site: "hoenn.rival.site" },
  visits: [
    {
      id: "hoenn-pokedex",
      nodeId: "littleroot-town",
      label: "hoenn.visit.birchLab",
      needs: { rivalFought: ROUTE_103_RIVAL },
      before: pokedexLines(BIRCH, "hoenn.birch.pokedex", "hoenn.birch.pokedexOwned"),
      gives: {
        keyItems: [POKEDEX],
        items: { "poke-ball": 5 },
        flag: HoennFlag.PokedexReceived,
        heals: true,
      },
      after: [
        { by: MAY, text: "hoenn.may.balls" },
        { text: "balls.got", obtained: true },
        { by: BIRCH, text: "hoenn.birch.gyms" },
      ],
    },
    {
      id: "devon-letter",
      nodeId: "rustboro-city",
      label: "hoenn.visit.devon",
      needs: { flag: HoennFlag.DevonPartsSaved },
      before: [
        { by: MR_STONE, text: "hoenn.mrStone.thanks" },
        { text: "hoenn.letter.got", obtained: true },
      ],
      gives: { keyItems: [STEVEN_LETTER], flag: HoennFlag.LetterReceived, heals: true },
      after: [{ by: MR_STONE, text: "hoenn.mrStone.boat" }],
    },
    {
      id: "briney-cottage",
      nodeId: "route-104-1",
      label: "hoenn.visit.briney",
      needs: { flag: HoennFlag.LetterReceived },
      before: [{ by: MR_BRINEY, text: "hoenn.briney.hello" }],
      gives: { flag: HoennFlag.BrineyBoat },
      after: [{ by: MR_BRINEY, text: "hoenn.briney.aboard" }],
    },
    {
      id: "steven-letter-delivery",
      nodeId: "granite-cave",
      label: "hoenn.visit.steven",
      needs: { flag: HoennFlag.LetterReceived },
      before: [{ by: STEVEN, text: "hoenn.steven.letter" }],
      gives: { takes: STEVEN_LETTER, flag: HoennFlag.LetterDelivered },
      after: [{ by: STEVEN, text: "hoenn.steven.bye" }],
    },
    {
      id: "devon-parts-delivery",
      nodeId: "slateport-city",
      label: "hoenn.visit.stern",
      needs: { flag: HoennFlag.MuseumFreed },
      before: [{ by: STERN, text: "hoenn.stern.thanks" }],
      gives: { takes: DEVON_PARTS, flag: HoennFlag.DevonPartsDelivered, heals: true },
      after: [{ by: STERN, text: "hoenn.stern.wattson" }],
    },
    {
      id: "meteorite",
      nodeId: "meteor-falls-2",
      label: "hoenn.visit.meteorFalls",
      before: [
        { by: MAGMA_GRUNT, text: "hoenn.magma.meteorite" },
        { by: ARCHIE, text: "hoenn.archie.chase" },
      ],
      gives: { flag: HoennFlag.MeteoriteStolen },
      after: [{ text: "hoenn.meteorite.after" }],
    },
    {
      id: "go-goggles",
      nodeId: "lavaridge-town",
      label: "hoenn.visit.may",
      needs: { badge: "heat-badge" },
      before: [
        { by: MAY, text: "hoenn.may.goggles" },
        { text: "hoenn.goggles.got", obtained: true },
      ],
      gives: { keyItems: ["go-goggles"], flag: HoennFlag.GoGoggles },
      after: [{ by: MAY, text: "hoenn.may.norman" }],
    },
    {
      id: "wally-ralts",
      nodeId: "petalburg-city",
      label: "hoenn.visit.norman",
      needs: { flag: HoennFlag.PokedexReceived },
      before: [
        { by: NORMAN, text: "hoenn.norman.welcome" },
        { by: WALLY, text: "hoenn.wally.ralts" },
      ],
      gives: { flag: HoennFlag.WallyRalts },
      after: [{ by: NORMAN, text: "hoenn.norman.four" }],
    },
    {
      id: "hoenn-surf",
      nodeId: "petalburg-city",
      label: "hoenn.visit.wallyHouse",
      needs: { badge: "balance-badge" },
      before: [
        { by: WALLY_FATHER, text: "hoenn.wallyFather.surf" },
        { text: "hoenn.surf.got", obtained: true },
      ],
      gives: { flag: HoennFlag.Surf },
      after: [{ by: WALLY_FATHER, text: "hoenn.wallyFather.route118" }],
    },
    {
      id: "devon-scope",
      nodeId: "route-120-2",
      label: "hoenn.visit.steven",
      before: [
        { by: STEVEN, text: "hoenn.steven.scope" },
        { text: "hoenn.scope.got", obtained: true },
      ],
      gives: { keyItems: ["devon-scope"], flag: HoennFlag.DevonScope, heals: true },
      after: [{ by: STEVEN, text: "hoenn.steven.kecleon" }],
    },
    {
      id: "submarine-stolen",
      nodeId: "slateport-city",
      label: "hoenn.visit.harbor",
      needs: { flag: HoennFlag.MagmaHideoutCleared },
      before: [
        { by: STERN, text: "hoenn.stern.submarine" },
        { by: ARCHIE, text: "hoenn.archie.submarine" },
      ],
      gives: { flag: HoennFlag.SubmarineStolen },
      after: [{ by: STERN, text: "hoenn.stern.lilycove" }],
    },
    {
      id: "hoenn-dive",
      nodeId: "mossdeep-city",
      label: "hoenn.visit.stevenHouse",
      needs: { flag: HoennFlag.SpaceCenterFreed },
      before: [
        { by: STEVEN, text: "hoenn.steven.home" },
        { text: "hoenn.dive.got", obtained: true },
      ],
      gives: { flag: HoennFlag.Dive, heals: true },
      after: [{ by: STEVEN, text: "hoenn.steven.dive" }],
    },
    {
      id: "hoenn-titans",
      nodeId: "sootopolis-city",
      label: "hoenn.visit.titans",
      needs: { flag: HoennFlag.KyogreAwake },
      before: [
        { text: "hoenn.titans.fight" },
        { by: MAXIE, text: "hoenn.maxie.titans" },
        { by: ARCHIE, text: "hoenn.archie.titans" },
      ],
      gives: { flag: HoennFlag.TitansSeen, heals: true },
      after: [{ by: STEVEN, text: "hoenn.steven.titans" }],
    },
    {
      id: "wallace-cave-of-origin",
      nodeId: "cave-of-origin",
      label: "hoenn.visit.wallace",
      needs: { flag: HoennFlag.TitansSeen },
      before: [
        { by: WALLACE, text: "hoenn.wallace.third" },
        { by: WALLACE, text: "hoenn.wallace.where" },
      ],
      gives: { flag: HoennFlag.WallaceMet },
      after: [{ by: WALLACE, text: "hoenn.wallace.skyPillar" }],
    },
    {
      // Dans Émeraude, Rayquaza s'éveille ici sans combat ; il revient se battre une fois la ville sauvée.
      id: "rayquaza-awakening",
      nodeId: "sky-pillar",
      label: "hoenn.visit.skyPillar",
      needs: { flag: HoennFlag.WallaceMet },
      before: [{ text: "hoenn.rayquaza.sleeps" }],
      gives: { flag: HoennFlag.RayquazaAwake },
      after: [{ text: "hoenn.rayquaza.flies" }],
    },
    {
      id: "sootopolis-saved",
      nodeId: "sootopolis-city",
      label: "hoenn.visit.titans",
      needs: { flag: HoennFlag.RayquazaAwake },
      before: [
        { text: "hoenn.rayquaza.descends" },
        { by: MAXIE, text: "hoenn.maxie.orbs" },
        { by: WALLACE, text: "hoenn.wallace.thanks" },
        { text: "hoenn.waterfall.got", obtained: true },
      ],
      gives: { flag: HoennFlag.SootopolisSaved, heals: true },
      after: [{ by: WALLACE, text: "hoenn.wallace.juan" }],
    },
    {
      // Dans le jeu, la météo déréglée passe d'une route à l'autre ; ici, chacun reste sur la sienne.
      id: "weather-report",
      nodeId: "route-119-5",
      label: "hoenn.visit.weatherReport",
      needs: { flag: HoennFlag.HallOfFame },
      before: [{ text: "hoenn.weather.sun" }, { text: "hoenn.weather.rain" }],
      gives: { flag: HoennFlag.WeatherReport },
    },
    {
      // Émeraude demande un Relicanth et un Wailord dans l'équipe.
      id: "sealed-chamber",
      nodeId: "sealed-chamber",
      label: "hoenn.visit.sealedChamber",
      before: [{ text: "hoenn.sealed.braille" }],
      gives: { flag: HoennFlag.SealedChamber },
      after: [{ text: "hoenn.sealed.open" }],
    },
    bikeShop({
      id: "hoenn-bicycle",
      nodeId: "mauville-city",
      text: "hoenn.ride.shop",
    }),
  ],
  shops: {
    everywhere: SHOP_ITEMS,
    inTown: {
      "lilycove-city": [...EVOLUTION_ITEMS, ...LATE_ITEMS],
      "mossdeep-city": LATE_ITEMS,
      "sootopolis-city": LATE_ITEMS,
      "ever-grande-city": LATE_ITEMS,
    },
  },
  rivalStages: [
    {
      nodeId: "route-103-1",
      trainerPrefix: ROUTE_103_RIVAL,
      text: "hoenn.rival.route103",
    },
    {
      nodeId: "rustboro-city",
      trainerPrefix: "hoenn-rival-rustboro",
      text: "hoenn.rival.rustboro",
      needs: { flag: HoennFlag.LetterReceived },
    },
    {
      nodeId: "route-110-2",
      trainerPrefix: "hoenn-rival-route-110",
      text: "hoenn.rival.route110",
    },
    {
      nodeId: "route-119-6",
      trainerPrefix: "hoenn-rival-route-119",
      text: "hoenn.rival.route119",
      needs: { flag: HoennFlag.WeatherFreed },
    },
    {
      nodeId: "lilycove-city",
      trainerPrefix: "hoenn-rival-lilycove",
      text: "hoenn.rival.lilycove",
    },
  ],
  gymLocks: {
    "mauville-city": { needs: { flag: HoennFlag.WallyMauville }, reason: "hoenn.lock.gymWally" },
    // Norman ne se bat contre son enfant, dans le jeu, qu'à partir de quatre badges.
    "petalburg-city": { needs: { badgeCount: 4 }, reason: "hoenn.lock.gymNorman" },
    "fortree-city": { needs: { flag: HoennFlag.DevonScope }, reason: "hoenn.lock.gymKecleon" },
    "sootopolis-city": {
      needs: { flag: HoennFlag.SootopolisSaved },
      reason: "hoenn.lock.gymTitans",
    },
  },
  sites: [
    {
      id: "rusturf-tunnel",
      nodeId: "rusturf-tunnel-west",
      label: "hoenn.site.rusturfTunnel",
      lock: { needs: { badge: "stone-badge" }, reason: "hoenn.lock.rusturfTunnel" },
      reward: {
        keyItem: DEVON_PARTS,
        flag: HoennFlag.DevonPartsSaved,
        text: "hoenn.reward.rusturfTunnel",
      },
    },
    {
      id: "oceanic-museum",
      nodeId: "slateport-city",
      label: "hoenn.site.oceanicMuseum",
      reward: { flag: HoennFlag.MuseumFreed, text: "hoenn.reward.oceanicMuseum" },
    },
    {
      id: "seashore-house",
      nodeId: "slateport-city",
      label: "hoenn.site.slateportBeach",
      reward: { flag: HoennFlag.SlateportBeach, text: "hoenn.reward.slateportBeach" },
    },
    {
      id: "trick-house",
      nodeId: "route-110-2",
      label: "hoenn.site.trickHouse",
      reward: { flag: HoennFlag.TrickHouse, text: "hoenn.reward.trickHouse" },
    },
    {
      id: "wally-mauville",
      nodeId: "mauville-city",
      label: "hoenn.site.wallyMauville",
      reward: { flag: HoennFlag.WallyMauville, text: "hoenn.reward.wallyMauville" },
    },
    {
      id: "mt-chimney",
      nodeId: "mt-chimney",
      label: "hoenn.site.mtChimney",
      reward: { flag: HoennFlag.ChimneyFreed, text: "hoenn.reward.mtChimney" },
    },
    {
      id: "jagged-pass",
      nodeId: "mt-chimney",
      label: "hoenn.site.jaggedPass",
      lock: { needs: { flag: HoennFlag.ChimneyFreed }, reason: "hoenn.lock.jaggedPass" },
      reward: { flag: HoennFlag.JaggedPass, text: "hoenn.reward.jaggedPass" },
    },
    {
      id: "abandoned-ship",
      nodeId: "abandoned-ship",
      label: "hoenn.site.abandonedShip",
      reward: { flag: HoennFlag.AbandonedShip, text: "hoenn.reward.abandonedShip" },
    },
    {
      id: "weather-institute",
      nodeId: "route-119-5",
      label: "hoenn.site.weatherInstitute",
      reward: { flag: HoennFlag.WeatherFreed, text: "hoenn.reward.weatherInstitute" },
    },
    {
      id: "mt-pyre",
      nodeId: "mt-pyre",
      label: "hoenn.site.mtPyre",
      reward: { flag: HoennFlag.MtPyreFloors, text: "hoenn.reward.mtPyre" },
    },
    {
      id: "mt-pyre-summit",
      nodeId: "mt-pyre",
      label: "hoenn.site.mtPyreSummit",
      reward: {
        keyItem: "magma-emblem",
        flag: HoennFlag.MagmaEmblem,
        text: "hoenn.reward.mtPyreSummit",
      },
    },
    {
      id: "magma-hideout",
      nodeId: "mt-chimney",
      label: "hoenn.site.magmaHideout",
      appears: { flag: HoennFlag.ChimneyFreed },
      lock: { needs: { flag: HoennFlag.MagmaEmblem }, reason: "hoenn.lock.magmaHideout" },
      reward: { flag: HoennFlag.MagmaHideoutCleared, text: "hoenn.reward.magmaHideout" },
    },
    {
      // La Master Ball traîne dans la planque, dans Émeraude.
      id: "aqua-hideout",
      nodeId: "lilycove-city",
      label: "hoenn.site.aquaHideout",
      appears: { flag: HoennFlag.MagmaEmblem },
      lock: { needs: { flag: HoennFlag.SubmarineStolen }, reason: "hoenn.lock.aquaHideout" },
      reward: {
        flag: HoennFlag.AquaHideoutCleared,
        item: "master-ball",
        text: "hoenn.reward.aquaHideout",
      },
    },
    {
      id: "space-center",
      nodeId: "mossdeep-city",
      label: "hoenn.site.spaceCenter",
      lock: { needs: { badge: "mind-badge" }, reason: "hoenn.lock.spaceCenter" },
      reward: { flag: HoennFlag.SpaceCenterFreed, text: "hoenn.reward.spaceCenter" },
    },
    {
      id: "seafloor-cavern",
      nodeId: "seafloor-cavern",
      label: "hoenn.site.seafloorCavern",
      reward: { flag: HoennFlag.KyogreAwake, text: "hoenn.reward.seafloorCavern" },
    },
    {
      id: "wally-victory-road",
      nodeId: "victory-road-south",
      label: "hoenn.site.wallyVictoryRoad",
      reward: { flag: HoennFlag.WallyVictoryRoad, text: "hoenn.reward.wallyVictoryRoad" },
    },
    leagueSite({
      id: "hoenn-elite-four",
      nodeId: "ever-grande-city",
      flag: HoennFlag.HallOfFame,
      reason: "hoenn.lock.badges",
    }),
    {
      // Dans Émeraude, Timmy attend à la sortie une fois le Hall d'Honneur atteint.
      id: "wally-rematch",
      nodeId: "victory-road-north",
      label: "hoenn.site.wallyVictoryRoad",
      appears: { flag: HoennFlag.HallOfFame },
      reward: { flag: HoennFlag.WallyRematch, text: "hoenn.reward.wallyRematch" },
    },
    {
      id: "steven-cave",
      nodeId: "meteor-falls-2",
      label: "hoenn.site.stevenCave",
      lock: { needs: { flag: HoennFlag.HallOfFame }, reason: "hoenn.lock.stevenCave" },
      reward: { flag: HoennFlag.StevenBeaten, text: "hoenn.reward.stevenCave" },
    },
  ],
  legends: [
    // Invisible sur le pont : le Devon Scope le montre.
    {
      species: "kecleon",
      level: 30,
      plain: true,
      nodeId: "route-120-2",
      needs: { flag: HoennFlag.DevonScope },
    },
    { species: "regirock", level: 40, nodeId: "desert-ruins" },
    { species: "regice", level: 40, nodeId: "island-cave" },
    { species: "registeel", level: 40, nodeId: "ancient-tomb" },
    {
      species: "rayquaza",
      level: 70,
      nodeId: "sky-pillar",
      needs: { flag: HoennFlag.SootopolisSaved },
    },
    {
      species: "groudon",
      level: 70,
      nodeId: "route-115-2",
      needs: { flag: HoennFlag.WeatherReport },
    },
    {
      species: "kyogre",
      level: 70,
      nodeId: "route-127-1",
      needs: { flag: HoennFlag.WeatherReport },
    },
    // De l'Île du Sud, au large de ces routes.
    { species: "latias", level: 50, nodeId: "route-129-1", needs: { flag: HoennFlag.HallOfFame } },
    { species: "latios", level: 50, nodeId: "route-131-1", needs: { flag: HoennFlag.HallOfFame } },
    // Les fabuleux de la génération, quand son Pokédex est complet (decision-1383).
    {
      species: "jirachi",
      level: 30,
      nodeId: "meteor-falls-2",
      needs: { pokedex: PokedexGoal.Complete },
    },
    {
      species: "deoxys",
      level: 80,
      nodeId: "sky-pillar",
      needs: { pokedex: PokedexGoal.Complete },
    },
  ],
  gifts: [
    {
      // Un œuf dans le jeu : il éclot tout de suite, l'Aventure n'a pas d'œufs.
      id: "wynaut",
      nodeId: "lavaridge-town",
      label: "hoenn.gift.wynaut.place",
      text: "hoenn.gift.wynaut.text",
      choices: ["wynaut"],
      level: 5,
    },
    {
      // Le fossile de la Tour Mirage, dans le désert, sans passer par l'objet.
      id: "hoenn-fossil",
      nodeId: "rustboro-city",
      label: "hoenn.gift.fossil.place",
      text: "hoenn.gift.fossil.text",
      choices: ["lileep", "anorith"],
      level: 20,
      needs: { flag: HoennFlag.GoGoggles },
    },
    {
      id: "castform",
      nodeId: "route-119-5",
      label: "hoenn.gift.castform.place",
      text: "hoenn.gift.castform.text",
      choices: ["castform"],
      level: 25,
      needs: { flag: HoennFlag.WeatherFreed },
    },
    {
      id: "beldum",
      nodeId: "mossdeep-city",
      label: "hoenn.visit.stevenHouse",
      text: "hoenn.gift.beldum.text",
      choices: ["beldum"],
      level: 5,
      needs: { flag: HoennFlag.HallOfFame },
    },
  ],
  edgeLocks: [
    {
      between: ["oldale-town", "route-102-1"],
      needs: { flag: HoennFlag.PokedexReceived },
      reason: "hoenn.lock.footprints",
    },
    {
      between: ["route-104-1", "route-105-1"],
      needs: { flag: HoennFlag.BrineyBoat },
      reason: "hoenn.lock.boat",
    },
    {
      between: ["dewford-town", "route-107-1"],
      needs: { flag: HoennFlag.LetterDelivered },
      reason: "hoenn.lock.letter",
    },
    {
      between: ["rusturf-tunnel-west", "rusturf-tunnel-2"],
      needs: { badge: "dynamo-badge" },
      reason: "hoenn.lock.rockSmash",
    },
    { between: ["route-103-2", "route-103-3"], ...NEEDS_SURF },
    { between: ["route-105-1", "island-cave"], ...NEEDS_SEALED_CHAMBER },
    { between: ["route-120-3", "ancient-tomb"], ...NEEDS_SEALED_CHAMBER },
    { between: ["route-108-1", "abandoned-ship"], ...NEEDS_SURF },
    { between: ["route-110-3", "new-mauville"], ...NEEDS_SURF },
    { between: ["route-118-1", "route-118-2"], ...NEEDS_SURF },
    {
      between: ["rustboro-city", "route-115-1"],
      needs: { flag: HoennFlag.MeteoriteStolen },
      reason: "hoenn.lock.route115",
    },
    {
      between: ["meteor-falls-2", "meteor-falls-west"],
      needs: { flag: HoennFlag.MeteoriteStolen },
      reason: "hoenn.lock.meteorFalls",
    },
    {
      between: ["route-111-1", "route-111-2"],
      needs: { badge: "dynamo-badge" },
      reason: "hoenn.lock.route111",
    },
    { between: ["route-111-3", "route-111-4"], ...NEEDS_GOGGLES },
    { between: ["route-111-4", "route-111-5"], ...NEEDS_GOGGLES },
    { between: ["route-111-3", "desert-ruins"], ...NEEDS_SEALED_CHAMBER },
    {
      between: ["route-112-2", "mt-chimney"],
      needs: { flag: HoennFlag.MeteoriteStolen },
      reason: "hoenn.lock.cableCar",
    },
    {
      between: ["route-112-2", "lavaridge-town"],
      needs: { flag: HoennFlag.ChimneyFreed },
      reason: "hoenn.lock.lavaridge",
    },
    {
      between: ["route-119-5", "route-119-6"],
      needs: { flag: HoennFlag.WeatherFreed },
      reason: "hoenn.lock.route119",
    },
    {
      between: ["route-120-2", "route-120-3"],
      needs: { flag: HoennFlag.DevonScope },
      reason: "hoenn.lock.route120",
    },
    {
      between: ["lilycove-city", "route-124-1"],
      needs: { flag: HoennFlag.AquaHideoutCleared },
      reason: "hoenn.lock.wailmer",
    },
    // Les courants des Routes 132 à 134 ne portent que vers Poivressel.
    {
      between: ["route-134-1", "slateport-city"],
      needs: { flag: HoennFlag.AquaHideoutCleared },
      reason: "hoenn.lock.currents",
    },
    { between: ["route-128-1", "seafloor-cavern"], ...NEEDS_DIVE },
    { between: ["route-126-1", "sootopolis-city"], ...NEEDS_DIVE },
    { between: ["route-134-1", "sealed-chamber"], ...NEEDS_DIVE },
    {
      between: ["sootopolis-city", "cave-of-origin"],
      needs: { flag: HoennFlag.TitansSeen },
      reason: "hoenn.lock.caveOfOrigin",
    },
    {
      between: ["route-131-1", "sky-pillar"],
      needs: { flag: HoennFlag.WallaceMet },
      reason: "hoenn.lock.skyPillar",
    },
    { between: ["route-128-2", "victory-road-south"], ...NEEDS_ALL_BADGES },
    {
      between: ["victory-road-south", "victory-road-2"],
      needs: { flag: HoennFlag.WallyVictoryRoad },
      reason: "hoenn.lock.wallyVictoryRoad",
    },
  ],
  questSteps: [
    rivalStep(ROUTE_103_RIVAL, "route-103-1"),
    flagStep(HoennFlag.PokedexReceived, "littleroot-town"),
    badgeStep("leader-roxanne", "rustboro-city"),
    flagStep(HoennFlag.DevonPartsSaved, "rusturf-tunnel-west"),
    flagStep(HoennFlag.LetterReceived, "rustboro-city"),
    flagStep(HoennFlag.BrineyBoat, "route-104-1"),
    badgeStep("leader-brawly", "dewford-town"),
    flagStep(HoennFlag.LetterDelivered, "granite-cave"),
    flagStep(HoennFlag.MuseumFreed, "slateport-city"),
    flagStep(HoennFlag.DevonPartsDelivered, "slateport-city"),
    flagStep(HoennFlag.WallyMauville, "mauville-city"),
    badgeStep("leader-wattson", "mauville-city"),
    flagStep(HoennFlag.MeteoriteStolen, "meteor-falls-2"),
    flagStep(HoennFlag.ChimneyFreed, "mt-chimney"),
    badgeStep("leader-flannery", "lavaridge-town"),
    flagStep(HoennFlag.GoGoggles, "lavaridge-town"),
    badgeStep("leader-norman", "petalburg-city"),
    flagStep(HoennFlag.Surf, "petalburg-city"),
    flagStep(HoennFlag.WeatherFreed, "route-119-5"),
    rivalStep("hoenn-rival-route-119", "route-119-6"),
    flagStep(HoennFlag.DevonScope, "route-120-2"),
    badgeStep("leader-winona", "fortree-city"),
    flagStep(HoennFlag.MagmaEmblem, "mt-pyre"),
    flagStep(HoennFlag.MagmaHideoutCleared, "mt-chimney"),
    flagStep(HoennFlag.SubmarineStolen, "slateport-city"),
    flagStep(HoennFlag.AquaHideoutCleared, "lilycove-city"),
    badgeStep("leader-tate-and-liza", "mossdeep-city"),
    flagStep(HoennFlag.SpaceCenterFreed, "mossdeep-city"),
    flagStep(HoennFlag.Dive, "mossdeep-city"),
    flagStep(HoennFlag.KyogreAwake, "seafloor-cavern"),
    flagStep(HoennFlag.TitansSeen, "sootopolis-city"),
    flagStep(HoennFlag.WallaceMet, "cave-of-origin"),
    flagStep(HoennFlag.RayquazaAwake, "sky-pillar"),
    flagStep(HoennFlag.SootopolisSaved, "sootopolis-city"),
    badgeStep("leader-juan", "sootopolis-city"),
    flagStep(HoennFlag.WallyVictoryRoad, "victory-road-south"),
    flagStep(HoennFlag.HallOfFame, "ever-grande-city"),
    flagStep(legendFlag("rayquaza"), "sky-pillar"),
    flagStep(HoennFlag.WeatherReport, "route-119-5"),
    flagStep(legendFlag("groudon"), "route-115-2"),
    flagStep(legendFlag("kyogre"), "route-127-1"),
  ],
  placesWithoutSighting: [
    "sealed-chamber",
    "island-cave",
    "desert-ruins",
    "ancient-tomb",
    "granite-cave",
    "mt-chimney",
    "hoenn-safari-zone",
    "abandoned-ship",
    "new-mauville",
    "mt-pyre",
    "shoal-cave",
    "seafloor-cavern",
    "cave-of-origin",
    "sky-pillar",
  ],
} as const satisfies RegionStory<string>;
