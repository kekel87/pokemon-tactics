import { MAX_LEVEL } from "@pokemon-tactic/core";
import { KANTO_ROCKET_CAMPS } from "./kanto-rocket-camps";
import {
  BADGE_COUNT_FOR_LEAGUE,
  BICYCLE,
  badgeStep,
  bikeShop,
  flagStep,
  keyStep,
  leagueSite,
  legendFlag,
  POKEDEX,
  type RegionStory,
  type StoryPerson,
} from "./region-story";
import { EVOLUTION_ITEMS, LATE_ITEMS, SHOP_ITEMS } from "./shop-items";

/**
 * La trame de Kanto (plans 255 et 259), de Bourg Palette à la Ligue puis Mewtwo : celle de Rouge Feu.
 */

/** Drapeaux de la trame de Kanto. */
export const KantoFlag = {
  IntroDone: "intro-done",
  ParcelReceived: "parcel-received",
  ParcelDelivered: "parcel-delivered",
  SnorlaxRoute12: "snorlax-route-12",
  SnorlaxRoute16: "snorlax-route-16",
  BikeVoucher: "bike-voucher",
  SafariExplored: "safari-explored",
  /** La Tour, pas la Pokéflûte : Kalos en donne une aussi. */
  TowerFreed: "pokemon-tower",
  SilphFreed: "silph-freed",
  HallOfFame: "hall-of-fame",
} as const;

/** Objets clés de Kanto (rangés dans `keyItems`) ; les CS ouvrent un verrou, avec leur badge. */
export const KantoKeyItem = {
  SsTicket: "ss-ticket",
  Cut: "hm-cut",
  SilphScope: "silph-scope",
  PokeFlute: "poke-flute",
  Surf: "hm-surf",
  Strength: "hm-strength",
  SecretKey: "secret-key",
  Pokedex: POKEDEX,
} as const;

const BADGE_COUNT_FOR_GIOVANNI = 7;

const NEEDS_CUT = {
  needs: { keyItem: KantoKeyItem.Cut, badge: "cascade-badge" },
  reason: "lock.cut",
} as const;
const NEEDS_SURF = {
  needs: { keyItem: KantoKeyItem.Surf, badge: "soul-badge" },
  reason: "lock.surf",
} as const;
/** Ronflex ferme la route tant qu'il dort ; la Pokéflûte le réveille depuis le menu d'action. */
const SNORLAX = {
  wakeItem: KantoKeyItem.PokeFlute,
  reason: "lock.snorlax",
  readyReason: "lock.snorlaxFlute",
} as const;

const OAK = { portrait: "oak", name: "person.oak" } as const satisfies StoryPerson<string>;
const BLUE = { portrait: "blue", name: "person.blue" } as const satisfies StoryPerson<string>;
const BILL = { portrait: "bill", name: "person.bill" } as const satisfies StoryPerson<string>;
const CLERK = { portrait: "clerk", name: "menu.shop" } as const satisfies StoryPerson<string>;

export const KANTO_STORY = {
  home: "pallet-town",
  gateway: "indigo-plateau",
  intro: {
    doneFlag: KantoFlag.IntroDone,
    hello: [
      { by: OAK, text: "oak.hello" },
      { by: OAK, text: "oak.me" },
      { by: OAK, text: "oak.world" },
    ],
    askName: { by: OAK, text: "oak.askName" },
    beforeChoice: [
      { by: OAK, text: "oak.rival" },
      { by: BLUE, text: "blue.hey" },
    ],
    choose: { by: OAK, text: "oak.choose" },
    confirm: { by: OAK, text: "oak.confirm" },
    rivalPick: { by: BLUE, text: "blue.pick" },
    end: [
      { by: BLUE, text: "blue.challenge" },
      { by: OAK, text: "starter.lesson" },
    ],
    champion: {
      hello: [
        { by: OAK, text: "oak.champion" },
        { by: BLUE, text: "blue.hey" },
      ],
      end: [{ by: BLUE, text: "blue.challenge" }],
    },
    battle: {
      won: "blue.wonLab",
      lost: "blue.lostLab",
      after: { by: OAK, text: "oak.afterLab" },
    },
  },
  tutorialTrainer: "rival-oaks-lab",
  starters: ["bulbasaur", "charmander", "squirtle"],
  rivalStarters: {
    bulbasaur: ["charmander", "charmeleon", "charizard"],
    charmander: ["squirtle", "wartortle", "blastoise"],
    squirtle: ["bulbasaur", "ivysaur", "venusaur"],
  },
  badgeOfLeader: {
    "leader-brock": "boulder-badge",
    "leader-misty": "cascade-badge",
    "leader-lt-surge": "thunder-badge",
    "leader-erika": "rainbow-badge",
    "leader-koga": "soul-badge",
    "leader-sabrina": "marsh-badge",
    "leader-blaine": "volcano-badge",
    "leader-giovanni": "earth-badge",
  },
  // Rouge Feu : `IsMonDisobedient`, pret/pokefirered `ce6406d8`, `src/battle_util.c`.
  obedience: [
    { badge: "cascade-badge", level: 30 },
    { badge: "rainbow-badge", level: 50 },
    { badge: "marsh-badge", level: 70 },
    { badge: "earth-badge", level: MAX_LEVEL },
  ],
  championFlag: KantoFlag.HallOfFame,
  congratulations: [{ by: OAK, text: "oak.hallOfFame" }],
  rival: {
    ...BLUE,
    won: "rival.won",
    lost: "rival.lost",
    site: "rival.site",
    champion: { intro: "rival.champion", won: "champion.won" },
  },
  visits: [
    {
      id: "parcel",
      nodeId: "viridian-city",
      label: "menu.shop",
      before: [
        { by: CLERK, text: "clerk.parcel" },
        { text: "parcel.got", obtained: true },
      ],
      gives: { keyItems: ["parcel"], flag: KantoFlag.ParcelReceived },
    },
    {
      id: "parcel-delivery",
      nodeId: "pallet-town",
      label: "menu.lab",
      needs: { flag: KantoFlag.ParcelReceived },
      before: [
        {
          by: OAK,
          text: "oak.parcel",
          ifOwned: { item: KantoKeyItem.Pokedex, text: "oak.parcelOwned" },
        },
      ],
      gives: {
        takes: "parcel",
        keyItems: [KantoKeyItem.Pokedex],
        items: { "poke-ball": 5 },
        flag: KantoFlag.ParcelDelivered,
      },
      after: [
        {
          text: "parcel.reward",
          obtained: true,
          ifOwned: { item: KantoKeyItem.Pokedex, text: "balls.got" },
        },
        { by: OAK, text: "oak.go" },
      ],
    },
    {
      id: "bill",
      nodeId: "route-25-2",
      label: "bill.place",
      busy: "bill.busy",
      gives: { keyItems: [KantoKeyItem.SsTicket] },
      after: [{ by: BILL, text: "bill.thanks", obtained: true }],
      again: { by: BILL, text: "bill.done" },
    },
    {
      id: "fan-club",
      nodeId: "vermilion-city",
      label: "fanClub.place",
      needs: { lacks: BICYCLE },
      before: [{ text: "fanClub.chairman" }],
      gives: { flag: KantoFlag.BikeVoucher },
      after: [{ text: "fanClub.voucher", obtained: true }],
    },
    bikeShop({
      id: "kanto-bicycle",
      nodeId: "cerulean-city",
      text: "ride.kantoShop",
      needs: { flag: KantoFlag.BikeVoucher },
    }),
    {
      id: "safari",
      nodeId: "safari-zone",
      label: "safari.place",
      gives: {
        keyItems: [KantoKeyItem.Surf, KantoKeyItem.Strength],
        flag: KantoFlag.SafariExplored,
      },
      after: [{ text: "safari.reward", obtained: true }],
    },
  ],
  // À partir de Céladopole, de quoi finir la Ligue ; les pierres à son Centre Commercial, comme dans Rouge Feu.
  shops: {
    everywhere: SHOP_ITEMS,
    inTown: {
      "celadon-city": [...LATE_ITEMS, ...EVOLUTION_ITEMS],
      "fuchsia-city": LATE_ITEMS,
      "saffron-city": LATE_ITEMS,
      "cinnabar-island": LATE_ITEMS,
      "indigo-plateau": LATE_ITEMS,
    },
  },
  rivalStages: [
    { nodeId: "cerulean-city", trainerPrefix: "rival-cerulean", text: "rival.cerulean" },
    {
      nodeId: "route-22-1",
      trainerPrefix: "rival-route-22-vs",
      text: "rival.route22",
      needs: { flag: KantoFlag.ParcelDelivered },
    },
    {
      // Le second combat de la Route 22, juste avant la Ligue.
      nodeId: "route-22-1",
      trainerPrefix: "rival-route-22-late",
      text: "rival.route22Late",
      needs: { flag: KantoFlag.ParcelDelivered, badgeCount: BADGE_COUNT_FOR_LEAGUE },
    },
  ],
  // Il change d'étape une fois sur deux, donc Red le rattrape toujours s'il le veut.
  wanderers: [
    { id: "rival", kind: "rival", line: "rival.wandering", pace: 2, sight: 3, rest: 12 },
    // Un seul des trois, selon le starter, au niveau 50 et après la Ligue (`roamer.c` de pret/pokefirered).
    {
      id: "roaming-legend",
      kind: "legend",
      speciesByStarter: { bulbasaur: "entei", charmander: "suicune", default: "raikou" },
      level: 50,
      needs: { flag: KantoFlag.HallOfFame },
      pace: 2,
      sight: 3,
      rest: 12,
    },
  ],
  villains: {
    camps: [
      { ...KANTO_ROCKET_CAMPS.nuggetBridge, needs: { badge: "boulder-badge" } },
      { ...KANTO_ROCKET_CAMPS.route5, needs: { keyItem: KantoKeyItem.SsTicket } },
      { ...KANTO_ROCKET_CAMPS.diglettsCave, needs: { badge: "thunder-badge" } },
      { ...KANTO_ROCKET_CAMPS.cyclingRoad, needs: { flag: KantoFlag.TowerFreed } },
      { ...KANTO_ROCKET_CAMPS.route7, needs: { flag: KantoFlag.SilphFreed } },
      { ...KANTO_ROCKET_CAMPS.route1, needs: { badge: "volcano-badge" } },
    ],
    // Giovanni battu, il dissout la Team Rocket.
    over: { badge: "earth-badge" },
    line: "villains.here",
    reason: "lock.villains",
    gone: "villains.gone",
  },
  gymLocks: {
    "vermilion-city": { needs: { keyItem: KantoKeyItem.Cut }, reason: "lock.gymTree" },
    "saffron-city": { needs: { flag: KantoFlag.SilphFreed }, reason: "lock.gymRocket" },
    "cinnabar-island": { needs: { keyItem: KantoKeyItem.SecretKey }, reason: "lock.gymKey" },
    "viridian-city": { needs: { badgeCount: BADGE_COUNT_FOR_GIOVANNI }, reason: "lock.gymAway" },
  },
  sites: [
    {
      id: "ss-anne",
      nodeId: "vermilion-city",
      label: "site.ss-anne",
      lock: { needs: { keyItem: KantoKeyItem.SsTicket }, reason: "lock.ssTicket" },
      reward: { keyItem: KantoKeyItem.Cut, text: "reward.cut" },
    },
    {
      id: "rocket-hideout",
      nodeId: "celadon-city",
      label: "site.rocket-hideout",
      reward: { keyItem: KantoKeyItem.SilphScope, text: "reward.silphScope" },
    },
    {
      id: "pokemon-tower",
      nodeId: "pokemon-tower",
      label: "site.pokemon-tower",
      reward: {
        keyItem: KantoKeyItem.PokeFlute,
        flag: KantoFlag.TowerFreed,
        text: "reward.pokeFlute",
      },
    },
    {
      id: "silph-co",
      nodeId: "saffron-city",
      label: "site.silph-co",
      lock: { needs: { flag: KantoFlag.TowerFreed }, reason: "lock.silph" },
      reward: { flag: KantoFlag.SilphFreed, item: "master-ball", text: "reward.silph" },
    },
    {
      id: "pokemon-mansion",
      nodeId: "pokemon-mansion",
      label: "site.pokemon-mansion",
      reward: { keyItem: KantoKeyItem.SecretKey, text: "reward.secretKey" },
    },
    leagueSite({
      id: "elite-four",
      nodeId: "indigo-plateau",
      flag: KantoFlag.HallOfFame,
      reason: "lock.badges",
    }),
  ],
  challenges: [
    {
      id: "elite-four-together",
      nodeId: "indigo-plateau",
      label: "challenge.elite-four",
      needs: { flag: KantoFlag.HallOfFame },
      offer: "challenge.elite-four.offer",
      trainerIds: [
        "elite-four-lorelei",
        "elite-four-bruno",
        "elite-four-agatha",
        "elite-four-lance",
      ],
      strongest: 2,
      intro: [
        { trainerId: "elite-four-lance", text: "challenge.elite-four.lance" },
        { trainerId: "elite-four-lorelei", text: "challenge.elite-four.lorelei" },
        { trainerId: "elite-four-bruno", text: "challenge.elite-four.bruno" },
        { trainerId: "elite-four-agatha", text: "challenge.elite-four.agatha" },
      ],
      won: [{ trainerId: "elite-four-lance", text: "challenge.elite-four.won" }],
    },
  ],
  legends: [
    { species: "articuno", level: 50, nodeId: "seafoam-islands-4" },
    { species: "zapdos", level: 50, nodeId: "power-plant" },
    { species: "moltres", level: 50, nodeId: "victory-road-2" },
    {
      species: "mewtwo",
      level: 70,
      nodeId: "cerulean-cave",
      needs: { flag: KantoFlag.HallOfFame },
    },
    {
      species: "mew",
      level: 30,
      nodeId: "pokemon-mansion",
      needs: { flag: KantoFlag.HallOfFame },
    },
  ],
  // Comme dans Rouge Feu ; les fossiles se raniment à Cramoisi'Île sans passer par l'objet.
  gifts: [
    {
      id: "eevee",
      nodeId: "celadon-city",
      label: "gift.eevee.place",
      text: "gift.eevee.text",
      choices: ["eevee"],
      level: 25,
    },
    {
      id: "fighting-dojo",
      nodeId: "saffron-city",
      label: "gift.dojo.place",
      text: "gift.dojo.text",
      choices: ["hitmonlee", "hitmonchan"],
      level: 25,
      needs: { flag: KantoFlag.SilphFreed },
    },
    {
      id: "lapras",
      nodeId: "saffron-city",
      label: "gift.lapras.place",
      text: "gift.lapras.text",
      choices: ["lapras"],
      level: 25,
      needs: { flag: KantoFlag.SilphFreed },
    },
    {
      id: "fossil",
      nodeId: "cinnabar-island",
      label: "gift.fossil.place",
      text: "gift.fossil.text",
      choices: ["omanyte", "kabuto"],
      level: 5,
    },
    {
      id: "old-amber",
      nodeId: "cinnabar-island",
      label: "gift.amber.place",
      text: "gift.amber.text",
      choices: ["aerodactyl"],
      level: 5,
    },
  ],
  edgeLocks: [
    {
      between: ["viridian-city", "route-2-1"],
      needs: { flag: KantoFlag.ParcelDelivered },
      reason: "lock.north",
    },
    {
      between: ["viridian-city", "route-22-1"],
      needs: { flag: KantoFlag.ParcelDelivered },
      reason: "lock.parcel",
    },
    {
      between: ["pewter-city", "route-3-1"],
      needs: { badge: "boulder-badge" },
      reason: "lock.badge",
    },
    { between: ["cerulean-city", "route-9-1"], ...NEEDS_CUT },
    // L'entrée de la Cave Taupiqueur sur la Route 2 est derrière un arbre, comme dans le jeu.
    { between: ["route-2-2", "digletts-cave-route-2"], ...NEEDS_CUT },
    // Ces deux arêtes tiennent lieu du souterrain : dans le jeu, Céladopole et Lavanville ne
    // s'atteignent qu'après la Coupe.
    { between: ["saffron-city", "route-7-2"], ...NEEDS_CUT },
    { between: ["saffron-city", "route-8-1"], ...NEEDS_CUT },
    {
      between: ["lavender-town", "pokemon-tower"],
      needs: { keyItem: KantoKeyItem.SilphScope },
      reason: "lock.ghosts",
    },
    {
      between: ["route-12-1", "route-12-4"],
      sleeper: { ...SNORLAX, flag: KantoFlag.SnorlaxRoute12, node: "route-12-1" },
    },
    {
      between: ["route-16-1", "route-16-2"],
      sleeper: { ...SNORLAX, flag: KantoFlag.SnorlaxRoute16, node: "route-16-1" },
    },
    { between: ["fuchsia-city", "route-19-1"], ...NEEDS_SURF },
    { between: ["pallet-town", "route-21-1"], ...NEEDS_SURF },
    { between: ["cinnabar-island", "route-20-6"], ...NEEDS_SURF },
    { between: ["cinnabar-island", "route-21-2"], ...NEEDS_SURF },
    {
      between: ["route-22-2", "route-23-1"],
      needs: { badgeCount: BADGE_COUNT_FOR_LEAGUE },
      reason: "lock.badges",
    },
    {
      between: ["route-23-3", "victory-road-south"],
      needs: { keyItem: KantoKeyItem.Strength, badge: "rainbow-badge" },
      reason: "lock.strength",
    },
    {
      between: ["route-4-5", "cerulean-cave"],
      needs: { flag: KantoFlag.HallOfFame },
      reason: "lock.cave",
    },
  ],
  questSteps: [
    flagStep(KantoFlag.ParcelReceived, "viridian-city"),
    flagStep(KantoFlag.ParcelDelivered, "pallet-town"),
    badgeStep("leader-brock", "pewter-city"),
    badgeStep("leader-misty", "cerulean-city"),
    keyStep(KantoKeyItem.SsTicket, "route-25-2"),
    keyStep(KantoKeyItem.Cut, "vermilion-city"),
    badgeStep("leader-lt-surge", "vermilion-city"),
    badgeStep("leader-erika", "celadon-city"),
    keyStep(KantoKeyItem.SilphScope, "celadon-city"),
    flagStep(KantoFlag.TowerFreed, "pokemon-tower"),
    badgeStep("leader-koga", "fuchsia-city"),
    flagStep(KantoFlag.SafariExplored, "safari-zone"),
    flagStep(KantoFlag.SilphFreed, "saffron-city"),
    badgeStep("leader-sabrina", "saffron-city"),
    keyStep(KantoKeyItem.SecretKey, "pokemon-mansion"),
    badgeStep("leader-blaine", "cinnabar-island"),
    badgeStep("leader-giovanni", "viridian-city"),
    flagStep(KantoFlag.HallOfFame, "indigo-plateau"),
    flagStep(legendFlag("mewtwo"), "cerulean-cave"),
  ],
  placesWithoutSighting: [
    "cerulean-cave",
    "power-plant",
    "pokemon-tower",
    "safari-zone",
    "pokemon-mansion",
    "route-25-2",
  ],
} as const satisfies RegionStory<string>;
