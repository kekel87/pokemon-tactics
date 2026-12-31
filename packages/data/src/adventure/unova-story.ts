import { MAX_LEVEL } from "@pokemon-tactic/core";
import {
  BICYCLE,
  BICYCLE_LINES,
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

/** La trame d'Unys (plan 329) : celle de Pokémon Noir, réduite à ses verrous. */
export const UnovaFlag = {
  IntroDone: "unova-intro-done",
  PokedexReceived: "unova-pokedex-received",
  AccumulaSpeech: "unova-accumula-speech",
  FennelMet: "unova-fennel-met",
  DreamyardFreed: "unova-dreamyard-freed",
  WellspringFreed: "unova-wellspring-freed",
  Surf: "unova-surf",
  PinwheelFreed: "unova-pinwheel-freed",
  CasteliaFreed: "unova-castelia-freed",
  BattleCompany: "unova-battle-company",
  CasteliaDancers: "unova-castelia-dancers",
  LibertyFreed: "unova-liberty-freed",
  RelicCastleFreed: "unova-relic-castle-freed",
  NimbasaFreed: "unova-nimbasa-freed",
  ClayMet: "unova-clay-met",
  BellRung: "unova-bell-rung",
  LightStone: "unova-light-stone",
  DragonLegend: "unova-dragon-legend",
  MasterBall: "unova-master-ball",
  ColdStorageFreed: "unova-cold-storage-freed",
  DragonspiralFreed: "unova-dragonspiral-freed",
  HallOfFame: "unova-hall-of-fame",
  AlderBeaten: "unova-alder-beaten",
  CynthiaBeaten: "unova-cynthia-beaten",
} as const;

const NEEDS_SURF = { needs: { flag: UnovaFlag.Surf }, reason: "unova.lock.surf" } as const;

const CHAMPION = { flag: UnovaFlag.HallOfFame } as const;
const AFTER_COBALION = { flag: legendFlag("cobalion") } as const;

const BIANCA_NUVEMA = "unova-bianca-nuvema";
const CHEREN_NUVEMA = "unova-cheren-nuvema";
const N_ACCUMULA = "unova-n-accumula-town";
const BIANCA_ROUTE_2 = "unova-bianca-route-2";
const CHEREN_STRIATON = "unova-cheren-striaton";
const CHEREN_ROUTE_3 = "unova-cheren-route-3";
const N_NACRENE = "unova-n-nacrene-city";
const BIANCA_ROUTE_4 = "unova-bianca-route-4";
const CHEREN_ROUTE_4 = "unova-cheren-route-4";
const N_NIMBASA = "unova-n-nimbasa-city";
const CHEREN_ROUTE_5 = "unova-cheren-route-5";
const BIANCA_ROUTE_6 = "unova-bianca-route-6";
const N_CHARGESTONE = "unova-n-chargestone-cave-north";
const CHEREN_TWIST = "unova-cheren-twist-mountain";
const BIANCA_ROUTE_8 = "unova-bianca-route-8";
const CHEREN_ROUTE_10 = "unova-cheren-route-10";

const JUNIPER = {
  portrait: "juniper",
  name: "person.juniper",
} as const satisfies StoryPerson<string>;
const FENNEL = { portrait: "fennel", name: "person.fennel" } as const satisfies StoryPerson<string>;
const GHETSIS = {
  portrait: TRAINER_CHARACTERS.ghetsis.portrait,
  name: "person.ghetsis",
} as const satisfies StoryPerson<string>;
const BIANCA = {
  portrait: TRAINER_CHARACTERS.bianca.portrait,
  name: "person.bianca",
} as const satisfies StoryPerson<string>;
const CHEREN = {
  portrait: TRAINER_CHARACTERS.cheren.portrait,
  name: "person.cheren",
} as const satisfies StoryPerson<string>;
const N = {
  portrait: TRAINER_CHARACTERS.n.portrait,
  name: "person.n",
} as const satisfies StoryPerson<string>;

const CLAY = {
  portrait: TRAINER_CHARACTERS.clay.portrait,
  name: "person.clay",
} as const satisfies StoryPerson<string>;
const ALDER = {
  portrait: TRAINER_CHARACTERS.alder.portrait,
  name: "person.alder",
} as const satisfies StoryPerson<string>;
const LENORA = {
  portrait: TRAINER_CHARACTERS.lenora.portrait,
  name: "person.lenora",
} as const satisfies StoryPerson<string>;
const DRAYDEN = {
  portrait: TRAINER_CHARACTERS.drayden.portrait,
  name: "person.drayden",
} as const satisfies StoryPerson<string>;
const SKYLA = {
  portrait: TRAINER_CHARACTERS.skyla.portrait,
  name: "person.skyla",
} as const satisfies StoryPerson<string>;

/** Aux Vestiges du Rêve, le singe qui aide contre le champion que ce starter affronte. */
const monkey = <const Species extends string>(starter: string, species: Species) =>
  ({
    id: `unova-${species}`,
    nodeId: "dreamyard",
    label: "unova.gift.monkey.place",
    text: "unova.gift.monkey.text",
    choices: [species],
    level: 10,
    needs: { flag: `starter:${starter}` },
  }) as const;

export const UNOVA_STORY = {
  home: "nuvema-town",
  gateway: "pokemon-league",
  intro: {
    doneFlag: UnovaFlag.IntroDone,
    hello: [
      { by: JUNIPER, text: "unova.juniper.hello" },
      { by: JUNIPER, text: "unova.juniper.world" },
    ],
    askName: { by: JUNIPER, text: "unova.juniper.askName" },
    beforeChoice: [
      { by: CHEREN, text: "unova.cheren.gift" },
      { by: BIANCA, text: "unova.bianca.late" },
    ],
    choose: { by: CHEREN, text: "starter.choose" },
    confirm: { by: CHEREN, text: "starter.confirm" },
    rivalPick: { by: BIANCA, text: "unova.bianca.pick" },
    end: [
      { by: CHEREN, text: "starter.lesson" },
      { by: BIANCA, text: "unova.bianca.challenge" },
    ],
    champion: {
      hello: [
        { by: JUNIPER, text: "unova.juniper.champion" },
        { by: BIANCA, text: "unova.bianca.champion" },
      ],
      end: [{ by: BIANCA, text: "unova.bianca.challenge" }],
    },
    battle: {
      won: "unova.bianca.wonFirst",
      lost: "unova.bianca.lostFirst",
      after: { by: CHEREN, text: "unova.cheren.afterFirst" },
    },
  },
  tutorialTrainer: BIANCA_NUVEMA,
  starters: ["snivy", "tepig", "oshawott"],
  professor: { by: JUNIPER, nodeId: "nuvema-town" },
  // Tcheren a le starter qui bat celui du joueur, Bianca celui qui perd.
  rivalStarters: {
    snivy: ["tepig", "pignite", "emboar"],
    tepig: ["oshawott", "dewott", "samurott"],
    oshawott: ["snivy", "servine", "serperior"],
  },
  badgeOfLeader: {
    "leader-cilan": "trio-badge",
    "leader-chili": "trio-badge",
    "leader-cress": "trio-badge",
    "leader-lenora": "basic-badge",
    "leader-burgh": "insect-badge",
    "leader-elesa": "bolt-badge",
    "leader-clay": "quake-badge",
    "leader-skyla": "jet-badge",
    "leader-brycen": "freeze-badge",
    "leader-drayden": "legend-badge",
  },
  leaderAgainst: { snivy: "leader-chili", tepig: "leader-cress", oshawott: "leader-cilan" },
  // Dix niveaux de plus à chaque badge (Bulbapedia et Poképédia, « Badge », relevé du 2026-12-25).
  obedience: [
    { badge: "trio-badge", level: 20 },
    { badge: "basic-badge", level: 30 },
    { badge: "insect-badge", level: 40 },
    { badge: "bolt-badge", level: 50 },
    { badge: "quake-badge", level: 60 },
    { badge: "jet-badge", level: 70 },
    { badge: "freeze-badge", level: 80 },
    { badge: "legend-badge", level: MAX_LEVEL },
  ],
  championFlag: UnovaFlag.HallOfFame,
  congratulations: [
    { text: "unova.ghetsis.taken" },
    { by: JUNIPER, text: "unova.juniper.hallOfFame" },
  ],
  rival: {
    ...CHEREN,
    won: "unova.cheren.won",
    lost: "unova.cheren.lost",
    site: "unova.cheren.site",
  },
  otherRivals: {
    bianca: {
      ...BIANCA,
      won: "unova.bianca.won",
      lost: "unova.bianca.lost",
      site: "unova.bianca.site",
      starters: {
        snivy: ["oshawott", "dewott", "samurott"],
        tepig: ["snivy", "servine", "serperior"],
        oshawott: ["tepig", "pignite", "emboar"],
      },
    },
    n: { ...N, won: "unova.n.won", lost: "unova.n.lost", site: "unova.n.site" },
  },
  visits: [
    {
      id: "unova-pokedex",
      nodeId: "nuvema-town",
      label: "unova.visit.juniperLab",
      needs: { rivalFought: CHEREN_NUVEMA },
      before: pokedexLines(JUNIPER, "unova.juniper.pokedex", "unova.juniper.pokedexOwned"),
      // Dans le jeu, elle donne ses Poké Balls un peu plus loin, sur la Route 1.
      gives: {
        keyItems: [POKEDEX],
        items: { "poke-ball": 5 },
        flag: UnovaFlag.PokedexReceived,
        heals: true,
      },
      after: [
        { by: JUNIPER, text: "unova.juniper.balls" },
        { text: "balls.got", obtained: true },
        { by: BIANCA, text: "unova.bianca.route1" },
      ],
    },
    {
      id: "unova-accumula-speech",
      nodeId: "accumula-town",
      label: "unova.visit.accumulaSquare",
      before: [
        { by: GHETSIS, text: "unova.ghetsis.speech" },
        { by: GHETSIS, text: "unova.ghetsis.free" },
      ],
      gives: { flag: UnovaFlag.AccumulaSpeech },
      after: [{ by: CHEREN, text: "unova.cheren.speech" }],
      rivalStepsIn: true,
    },
    {
      id: "unova-fennel",
      nodeId: "striaton-city",
      label: "unova.visit.fennel",
      needs: { badge: "trio-badge" },
      before: [
        { by: FENNEL, text: "unova.fennel.hello" },
        { by: FENNEL, text: "unova.fennel.mist" },
      ],
      gives: { flag: UnovaFlag.FennelMet, heals: true },
      after: [{ by: BIANCA, text: "unova.bianca.dreamyard" }],
    },
    {
      id: "unova-clay",
      nodeId: "driftveil-city",
      label: "unova.visit.clay",
      before: [
        { by: CLAY, text: "unova.clay.welcome" },
        { by: CLAY, text: "unova.clay.errand" },
      ],
      gives: { flag: UnovaFlag.ClayMet },
    },
    {
      id: "unova-celestial-bell",
      nodeId: "celestial-tower",
      label: "unova.visit.celestialBell",
      before: [{ by: SKYLA, text: "unova.skyla.tower" }, { text: "unova.celestial.bell" }],
      gives: { flag: UnovaFlag.BellRung, heals: true },
      after: [{ by: SKYLA, text: "unova.skyla.bell" }],
    },
    {
      id: "unova-alder",
      nodeId: "twist-mountain-west",
      label: "unova.visit.alder",
      needs: { rivalFought: CHEREN_TWIST },
      before: [
        { by: ALDER, text: "unova.alder.strength" },
        { by: ALDER, text: "unova.alder.surf" },
      ],
      gives: { flag: UnovaFlag.Surf, heals: true },
      after: [{ text: "unova.surf.got", obtained: true }],
    },
    {
      id: "unova-light-stone",
      nodeId: "nacrene-city",
      label: "unova.visit.museum",
      needs: { flag: UnovaFlag.RelicCastleFreed },
      before: [{ by: LENORA, text: "unova.lenora.stone" }],
      gives: { flag: UnovaFlag.LightStone },
      after: [
        { text: "unova.lightStone.got", obtained: true },
        { by: ALDER, text: "unova.alder.opelucid" },
      ],
    },
    {
      id: "unova-dragon-legend",
      nodeId: "opelucid-city",
      label: "unova.visit.draydenHouse",
      before: [
        { by: DRAYDEN, text: "unova.drayden.legend" },
        { by: DRAYDEN, text: "unova.drayden.gym" },
      ],
      gives: { flag: UnovaFlag.DragonLegend },
    },
    {
      id: "unova-master-ball",
      nodeId: "opelucid-city",
      label: "unova.visit.juniperOpelucid",
      needs: { badge: "legend-badge" },
      before: [{ by: JUNIPER, text: "unova.juniper.masterBall" }],
      gives: { flag: UnovaFlag.MasterBall, items: { "master-ball": 1 } },
      after: [{ text: "unova.masterBall.got", obtained: true }],
    },
    {
      id: "unova-bicycle",
      nodeId: "nimbasa-city",
      label: "unova.visit.dayCare",
      needs: { flag: UnovaFlag.NimbasaFreed },
      before: [{ text: "unova.ride.dayCare" }],
      gives: { keyItems: [BICYCLE] },
      after: BICYCLE_LINES,
    },
  ],
  shops: {
    everywhere: SHOP_ITEMS,
    inTown: { "castelia-city": [...EVOLUTION_ITEMS, ...LATE_ITEMS] },
  },
  rivalStages: [
    { nodeId: "nuvema-town", trainerPrefix: CHEREN_NUVEMA, text: "unova.cheren.nuvema" },
    {
      nodeId: "accumula-town",
      trainerPrefix: N_ACCUMULA,
      text: "unova.n.accumula",
      needs: { flag: UnovaFlag.AccumulaSpeech },
    },
    { nodeId: "unova-route-2-3", trainerPrefix: BIANCA_ROUTE_2, text: "unova.bianca.route2" },
    { nodeId: "striaton-city", trainerPrefix: CHEREN_STRIATON, text: "unova.cheren.striaton" },
    { nodeId: "unova-route-3-2", trainerPrefix: CHEREN_ROUTE_3, text: "unova.cheren.route3" },
    { nodeId: "nacrene-city", trainerPrefix: N_NACRENE, text: "unova.n.nacrene" },
    // Dans le jeu, elle attend à la sortie de Volucité, d'où part cette route.
    {
      nodeId: "unova-route-4-1",
      trainerPrefix: BIANCA_ROUTE_4,
      text: "unova.bianca.route4",
      needs: { badge: "insect-badge" },
    },
    { nodeId: "unova-route-4-3", trainerPrefix: CHEREN_ROUTE_4, text: "unova.cheren.route4" },
    {
      nodeId: "nimbasa-city",
      trainerPrefix: N_NIMBASA,
      text: "unova.n.nimbasa",
      needs: { flag: UnovaFlag.NimbasaFreed },
    },
    {
      nodeId: "unova-route-5-1",
      trainerPrefix: CHEREN_ROUTE_5,
      text: "unova.cheren.route5",
      needs: { badge: "bolt-badge" },
    },
    // Dans le jeu, elle attend à la sortie de Port Yoneuve, d'où part cette route.
    {
      nodeId: "unova-route-6-1",
      trainerPrefix: BIANCA_ROUTE_6,
      text: "unova.bianca.route6",
      needs: { badge: "quake-badge" },
    },
    {
      nodeId: "chargestone-cave-north",
      trainerPrefix: N_CHARGESTONE,
      text: "unova.n.chargestone",
    },
    { nodeId: "twist-mountain-west", trainerPrefix: CHEREN_TWIST, text: "unova.cheren.twist" },
    {
      nodeId: "unova-route-8-3",
      trainerPrefix: BIANCA_ROUTE_8,
      text: "unova.bianca.route8",
      needs: { flag: UnovaFlag.LightStone },
    },
    { nodeId: "unova-route-10-1", trainerPrefix: CHEREN_ROUTE_10, text: "unova.cheren.route10" },
    {
      nodeId: "nuvema-town",
      trainerPrefix: "unova-bianca-hall-of-fame",
      text: "unova.bianca.hallOfFame",
      needs: CHAMPION,
    },
  ],
  gymLocks: {
    "castelia-city": {
      needs: { flag: UnovaFlag.CasteliaFreed },
      reason: "unova.lock.casteliaGym",
    },
    "nimbasa-city": { needs: { rivalFought: N_NIMBASA }, reason: "unova.lock.nimbasaGym" },
    "driftveil-city": {
      needs: { flag: UnovaFlag.ColdStorageFreed },
      reason: "unova.lock.driftveilGym",
    },
    "mistralton-city": {
      needs: { flag: UnovaFlag.BellRung },
      reason: "unova.lock.mistraltonGym",
    },
    "opelucid-city": {
      needs: { flag: UnovaFlag.DragonLegend },
      reason: "unova.lock.opelucidGym",
    },
  },
  sites: [
    {
      id: "dreamyard-plasma",
      nodeId: "dreamyard",
      label: "unova.site.dreamyard",
      lock: { needs: { flag: UnovaFlag.FennelMet }, reason: "unova.lock.dreamyard" },
      reward: { flag: UnovaFlag.DreamyardFreed, text: "unova.reward.dreamyard" },
    },
    {
      id: "wellspring-plasma",
      nodeId: "wellspring-cave",
      label: "unova.site.wellspring",
      lock: { needs: { rivalFought: CHEREN_ROUTE_3 }, reason: "unova.lock.wellspring" },
      reward: { flag: UnovaFlag.WellspringFreed, text: "unova.reward.wellspring" },
    },
    {
      id: "pinwheel-plasma",
      nodeId: "pinwheel-forest-west",
      label: "unova.site.plasma",
      reward: { flag: UnovaFlag.PinwheelFreed, text: "unova.reward.pinwheel" },
    },
    {
      id: "castelia-plasma",
      nodeId: "castelia-city",
      label: "unova.site.plasma",
      reward: { flag: UnovaFlag.CasteliaFreed, text: "unova.reward.castelia" },
    },
    {
      id: "battle-company",
      nodeId: "castelia-city",
      label: "unova.site.battleCompany",
      reward: { flag: UnovaFlag.BattleCompany, text: "unova.reward.battleCompany" },
    },
    {
      id: "castelia-dancers",
      nodeId: "castelia-city",
      label: "unova.site.casteliaDancers",
      reward: { flag: UnovaFlag.CasteliaDancers, text: "unova.reward.casteliaDancers" },
    },
    {
      id: "liberty-plasma",
      nodeId: "liberty-garden",
      label: "unova.site.plasma",
      reward: { flag: UnovaFlag.LibertyFreed, text: "unova.reward.liberty" },
    },
    {
      id: "relic-plasma",
      nodeId: "relic-castle",
      label: "unova.site.plasma",
      lock: { needs: { flag: UnovaFlag.DragonspiralFreed }, reason: "unova.lock.relic" },
      reward: { flag: UnovaFlag.RelicCastleFreed, text: "unova.reward.relic" },
    },
    {
      id: "nimbasa-plasma",
      nodeId: "nimbasa-city",
      label: "unova.site.plasma",
      reward: { flag: UnovaFlag.NimbasaFreed, text: "unova.reward.nimbasa", rivalStepsIn: true },
    },
    {
      id: "cold-storage-plasma",
      nodeId: "cold-storage",
      label: "unova.site.plasma",
      lock: { needs: { flag: UnovaFlag.ClayMet }, reason: "unova.lock.coldStorage" },
      reward: { flag: UnovaFlag.ColdStorageFreed, text: "unova.reward.coldStorage" },
    },
    {
      id: "dragonspiral-plasma",
      nodeId: "dragonspiral-tower",
      label: "unova.site.plasma",
      lock: { needs: { badge: "freeze-badge" }, reason: "unova.lock.dragonspiral" },
      reward: { flag: UnovaFlag.DragonspiralFreed, text: "unova.reward.dragonspiral" },
    },
    leagueSite({
      id: "unova-elite-four",
      nodeId: "pokemon-league",
      flag: UnovaFlag.HallOfFame,
      reason: "unova.lock.badges",
    }),
    {
      id: "unova-alder-rematch",
      nodeId: "pokemon-league",
      label: "unova.site.alder",
      lock: { needs: CHAMPION, reason: "unova.lock.alder" },
      reward: { flag: UnovaFlag.AlderBeaten, text: "unova.reward.alder" },
    },
    {
      id: "unova-cynthia-villa",
      nodeId: "undella-town",
      label: "unova.site.cynthia",
      lock: { needs: CHAMPION, reason: "unova.lock.cynthia" },
      reward: { flag: UnovaFlag.CynthiaBeaten, text: "unova.reward.cynthia" },
    },
  ],
  legends: [
    {
      species: "victini",
      level: 15,
      nodeId: "liberty-garden",
      needs: { flag: UnovaFlag.LibertyFreed },
    },
    // Un évènement dans le jeu : ici il attend, comme les autres.
    { species: "zoroark", level: 25, plain: true, nodeId: "lostlorn-forest" },
    // Le chef des trois épéistes ouvre la voie aux deux autres.
    { species: "cobalion", level: 42, nodeId: "mistralton-cave" },
    { species: "virizion", level: 42, nodeId: "pinwheel-forest-2", needs: AFTER_COBALION },
    { species: "terrakion", level: 42, nodeId: "victory-road-2", needs: AFTER_COBALION },
    // Dans le jeu il parcourt la région, à partir de l'orage de cette route.
    {
      species: "tornadus",
      level: 40,
      nodeId: "unova-route-7-2",
      needs: { badge: "legend-badge" },
    },
    // Il s'éveille dans la salle de N ; quand il n'y est pas capturé, le jeu le fait attendre au sommet de la tour.
    { species: "reshiram", level: 50, nodeId: "dragonspiral-tower", needs: CHAMPION },
    { species: "volcarona", level: 70, plain: true, nodeId: "relic-castle", needs: CHAMPION },
    { species: "kyurem", level: 75, nodeId: "giant-chasm" },
    // Dans le jeu, il faut aussi le Fulguris de l'autre version.
    {
      species: "landorus",
      level: 70,
      nodeId: "abundant-shrine",
      needs: { flag: legendFlag("tornadus") },
    },
    // Ceux de l'autre version, dans les mêmes conditions.
    {
      species: "thundurus",
      level: 40,
      nodeId: "unova-route-10-2",
      needs: { badge: "legend-badge" },
    },
    { species: "zekrom", level: 50, nodeId: "dragonspiral-tower", needs: CHAMPION },
    // Les fabuleux de la génération, quand son Pokédex est complet (decision-1383).
    {
      species: "keldeo",
      level: 50,
      nodeId: "moor-of-icirrus",
      needs: { pokedex: PokedexGoal.Complete },
    },
    {
      species: "meloetta",
      level: 50,
      nodeId: "abundant-shrine",
      needs: { pokedex: PokedexGoal.Complete },
    },
    {
      species: "genesect",
      level: 50,
      nodeId: "p2-laboratory",
      needs: { pokedex: PokedexGoal.Complete },
    },
  ],
  gifts: [
    monkey("snivy", "panpour"),
    monkey("tepig", "pansage"),
    monkey("oshawott", "pansear"),
    {
      // Le Fossile Plume du Château Enfoui, sans passer par l'objet ; Carapagos n'est pas dans le jeu.
      id: "unova-fossil",
      nodeId: "nacrene-city",
      label: "unova.gift.fossil.place",
      text: "unova.gift.fossil.text",
      choices: ["archen"],
      level: 25,
      needs: { badge: "insect-badge" },
    },
  ],
  edgeLocks: [
    {
      between: ["nuvema-town", "unova-route-1-1"],
      needs: { flag: UnovaFlag.PokedexReceived },
      reason: "unova.lock.pokedex",
    },
    { between: ["nuvema-town", "unova-route-17-1"], ...NEEDS_SURF },
    {
      between: ["accumula-town", "unova-route-2-1"],
      needs: { flag: UnovaFlag.AccumulaSpeech },
      reason: "unova.lock.accumula",
    },
    {
      between: ["striaton-city", "unova-route-3-1"],
      needs: { flag: UnovaFlag.DreamyardFreed },
      reason: "unova.lock.route3",
    },
    {
      between: ["pinwheel-forest-east", "pinwheel-forest-2"],
      needs: { badge: "basic-badge" },
      reason: "unova.lock.pinwheelForest",
    },
    {
      between: ["pinwheel-forest-west", "castelia-city"],
      needs: { flag: UnovaFlag.PinwheelFreed },
      reason: "unova.lock.skyarrow",
    },
    {
      between: ["castelia-city", "liberty-garden"],
      needs: { badge: "insect-badge" },
      reason: "unova.lock.liberty",
    },
    {
      between: ["unova-route-4-2", "unova-route-4-3"],
      needs: { badge: "insect-badge" },
      reason: "unova.lock.route4",
    },
    {
      between: ["unova-route-16-1", "unova-route-15-2"],
      needs: CHAMPION,
      reason: "unova.lock.marvelousBridge",
    },
    {
      between: ["unova-route-5-3", "driftveil-city"],
      needs: { badge: "bolt-badge" },
      reason: "unova.lock.driftveil",
    },
    {
      between: ["unova-route-6-3", "chargestone-cave-south"],
      needs: { badge: "quake-badge" },
      reason: "unova.lock.chargestone",
    },
    {
      between: ["unova-route-7-3", "twist-mountain-west"],
      needs: { badge: "jet-badge" },
      reason: "unova.lock.twist",
    },
    {
      between: ["unova-route-8-3", "unova-route-9-1"],
      needs: { flag: UnovaFlag.LightStone },
      reason: "unova.lock.tubeline",
    },
    {
      between: ["opelucid-city", "unova-route-11-1"],
      needs: CHAMPION,
      reason: "unova.lock.east",
    },
    {
      between: ["opelucid-city", "unova-route-10-1"],
      needs: { badge: "legend-badge" },
      reason: "unova.lock.route10",
    },
    { between: ["unova-route-6-2", "mistralton-cave"], ...NEEDS_SURF },
    { between: ["undella-town", "undella-bay"], ...NEEDS_SURF },
  ],
  questSteps: [
    rivalStep(CHEREN_NUVEMA, "nuvema-town"),
    flagStep(UnovaFlag.PokedexReceived, "nuvema-town"),
    flagStep(UnovaFlag.AccumulaSpeech, "accumula-town"),
    rivalStep(N_ACCUMULA, "accumula-town"),
    rivalStep(BIANCA_ROUTE_2, "unova-route-2-3"),
    rivalStep(CHEREN_STRIATON, "striaton-city"),
    badgeStep("leader-cilan", "striaton-city"),
    flagStep(UnovaFlag.FennelMet, "striaton-city"),
    flagStep(UnovaFlag.DreamyardFreed, "dreamyard"),
    rivalStep(CHEREN_ROUTE_3, "unova-route-3-2"),
    flagStep(UnovaFlag.WellspringFreed, "wellspring-cave"),
    rivalStep(N_NACRENE, "nacrene-city"),
    badgeStep("leader-lenora", "nacrene-city"),
    flagStep(UnovaFlag.PinwheelFreed, "pinwheel-forest-west"),
    flagStep(UnovaFlag.CasteliaFreed, "castelia-city"),
    badgeStep("leader-burgh", "castelia-city"),
    rivalStep(BIANCA_ROUTE_4, "unova-route-4-1"),
    rivalStep(CHEREN_ROUTE_4, "unova-route-4-3"),
    flagStep(UnovaFlag.NimbasaFreed, "nimbasa-city"),
    rivalStep(N_NIMBASA, "nimbasa-city"),
    badgeStep("leader-elesa", "nimbasa-city"),
    rivalStep(CHEREN_ROUTE_5, "unova-route-5-1"),
    flagStep(UnovaFlag.ClayMet, "driftveil-city"),
    flagStep(UnovaFlag.ColdStorageFreed, "cold-storage"),
    badgeStep("leader-clay", "driftveil-city"),
    rivalStep(BIANCA_ROUTE_6, "unova-route-6-1"),
    rivalStep(N_CHARGESTONE, "chargestone-cave-north"),
    flagStep(UnovaFlag.BellRung, "celestial-tower"),
    badgeStep("leader-skyla", "mistralton-city"),
    rivalStep(CHEREN_TWIST, "twist-mountain-west"),
    flagStep(UnovaFlag.Surf, "twist-mountain-west"),
    badgeStep("leader-brycen", "icirrus-city"),
    flagStep(UnovaFlag.DragonspiralFreed, "dragonspiral-tower"),
    flagStep(UnovaFlag.RelicCastleFreed, "relic-castle"),
    flagStep(UnovaFlag.LightStone, "nacrene-city"),
    rivalStep(BIANCA_ROUTE_8, "unova-route-8-3"),
    flagStep(UnovaFlag.DragonLegend, "opelucid-city"),
    badgeStep("leader-drayden", "opelucid-city"),
    rivalStep(CHEREN_ROUTE_10, "unova-route-10-1"),
    flagStep(UnovaFlag.HallOfFame, "pokemon-league"),
  ],
  placesWithoutSighting: [
    "dreamyard",
    "wellspring-cave",
    "relic-castle",
    "lostlorn-forest",
    "cold-storage",
    "mistralton-cave",
    "celestial-tower",
    "dragonspiral-tower",
    "moor-of-icirrus",
    "challengers-cave",
    "giant-chasm",
    "abundant-shrine",
    "p2-laboratory",
    "liberty-garden",
    "undella-bay",
  ],
} as const satisfies RegionStory<string>;
