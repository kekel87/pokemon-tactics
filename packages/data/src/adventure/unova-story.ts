import { MAX_LEVEL } from "@pokemon-tactic/core";
import {
  badgeStep,
  flagStep,
  leagueSite,
  POKEDEX,
  pokedexLines,
  type RegionStory,
  rivalStep,
  type StoryPerson,
} from "./region-story";
import { SHOP_ITEMS } from "./shop-items";
import { TRAINER_CHARACTERS } from "./trainer-characters";

/**
 * La trame d'Unys (plan 329) : celle de Pokémon Noir, réduite à ses verrous. La première tranche s'arrête au badge
 * Basique ; `StoryContinues` ferme la suite et n'est encore donné par rien.
 */
export const UnovaFlag = {
  IntroDone: "unova-intro-done",
  PokedexReceived: "unova-pokedex-received",
  AccumulaSpeech: "unova-accumula-speech",
  FennelMet: "unova-fennel-met",
  DreamyardFreed: "unova-dreamyard-freed",
  WellspringFreed: "unova-wellspring-freed",
  StoryContinues: "unova-story-continues",
  Surf: "unova-surf",
  PinwheelFreed: "unova-pinwheel-freed",
  CasteliaFreed: "unova-castelia-freed",
  BattleCompany: "unova-battle-company",
  CasteliaDancers: "unova-castelia-dancers",
  LibertyFreed: "unova-liberty-freed",
  RelicCastleFreed: "unova-relic-castle-freed",
  NimbasaFreed: "unova-nimbasa-freed",
  ColdStorageFreed: "unova-cold-storage-freed",
  DragonspiralFreed: "unova-dragonspiral-freed",
  HallOfFame: "unova-hall-of-fame",
} as const;

const NEEDS_SURF = { needs: { flag: UnovaFlag.Surf }, reason: "unova.lock.surf" } as const;

const BIANCA_NUVEMA = "unova-bianca-nuvema";
const CHEREN_NUVEMA = "unova-cheren-nuvema";
const N_ACCUMULA = "unova-n-accumula-town";
const BIANCA_ROUTE_2 = "unova-bianca-route-2";
const CHEREN_STRIATON = "unova-cheren-striaton";
const CHEREN_ROUTE_3 = "unova-cheren-route-3";
const N_NACRENE = "unova-n-nacrene-city";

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
  congratulations: [{ by: JUNIPER, text: "unova.juniper.hallOfFame" }],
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
  ],
  shops: { everywhere: SHOP_ITEMS, inTown: {} },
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
  ],
  gymLocks: {},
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
      reward: { flag: UnovaFlag.CasteliaFreed, text: "unova.reward.plasma" },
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
      reward: { flag: UnovaFlag.LibertyFreed, text: "unova.reward.plasma" },
    },
    {
      id: "relic-plasma",
      nodeId: "relic-castle",
      label: "unova.site.plasma",
      reward: { flag: UnovaFlag.RelicCastleFreed, text: "unova.reward.plasma" },
    },
    {
      id: "nimbasa-plasma",
      nodeId: "nimbasa-city",
      label: "unova.site.plasma",
      reward: { flag: UnovaFlag.NimbasaFreed, text: "unova.reward.plasma" },
    },
    {
      id: "cold-storage-plasma",
      nodeId: "cold-storage",
      label: "unova.site.plasma",
      reward: { flag: UnovaFlag.ColdStorageFreed, text: "unova.reward.plasma" },
    },
    {
      id: "dragonspiral-plasma",
      nodeId: "dragonspiral-tower",
      label: "unova.site.plasma",
      reward: { flag: UnovaFlag.DragonspiralFreed, text: "unova.reward.plasma" },
    },
    leagueSite({
      id: "unova-elite-four",
      nodeId: "pokemon-league",
      flag: UnovaFlag.HallOfFame,
      reason: "unova.lock.badges",
    }),
  ],
  legends: [],
  gifts: [monkey("snivy", "panpour"), monkey("tepig", "pansage"), monkey("oshawott", "pansear")],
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
      needs: { flag: UnovaFlag.StoryContinues },
      reason: "unova.lock.pinwheel",
    },
    { between: ["castelia-city", "liberty-garden"], ...NEEDS_SURF },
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
