import { MAX_LEVEL } from "@pokemon-tactic/core";
import {
  BADGE_COUNT_FOR_LEAGUE,
  badgeStep,
  flagStep,
  leagueSite,
  onRoute,
  POKEDEX,
  PokedexGoal,
  pokedexLines,
  type RegionStory,
  rivalStep,
  type StoryPerson,
} from "./region-story";
import { EVOLUTION_ITEMS, LATE_ITEMS, SHOP_ITEMS } from "./shop-items";
import { TRAINER_CHARACTERS } from "./trainer-characters";

/** La trame de Paldea (plan 333) : celle de Pokémon Écarlate, réduite à ses verrous. */
export const PaldeaFlag = {
  IntroDone: "paldea-intro-done",
  KoraidonMet: "paldea-koraidon-met",
  GateCleared: "paldea-gate-cleared",
  TreasureHunt: "paldea-treasure-hunt",
  WalletReturned: "paldea-wallet-returned",
  /** Koraidon nage : la capacité que rend le deuxième Pokémon dominant. */
  Swim: "paldea-swim",
  TitanCliff: "paldea-titan-cliff",
  TitanSky: "paldea-titan-sky",
  TitanSteel: "paldea-titan-steel",
  TitanQuake: "paldea-titan-quake",
  TitanDragon: "paldea-titan-dragon",
  HerbSweet: "paldea-herb-sweet",
  HerbSalty: "paldea-herb-salty",
  HerbSour: "paldea-herb-sour",
  HerbSpicy: "paldea-herb-spicy",
  /** La route des dominants est finie : Pepper est prêt pour la Zone Zéro. */
  TitansDone: "paldea-titans-done",
  StarSegin: "paldea-star-segin",
  StarSchedar: "paldea-star-schedar",
  StarTsih: "paldea-star-tsih",
  StarRuchbah: "paldea-star-ruchbah",
  StarCaph: "paldea-star-caph",
  /** La route de la Team Star est finie. */
  StarDone: "paldea-star-done",
  Interview: "paldea-interview",
  HallOfFame: "paldea-hall-of-fame",
  /** Les quatre amis sont réunis au Portail Zéro. */
  Gathered: "paldea-gathered",
  Station: "paldea-station",
  StationCleared: "paldea-station-cleared",
  LabOpen: "paldea-lab-open",
  OlimBeaten: "paldea-olim-beaten",
  /** La machine s'est tue, la Zone Zéro est calme. */
  WayHome: "paldea-way-home",
  Celebrated: "paldea-celebrated",
  Tournament: "paldea-tournament",
  ShrinesTold: "paldea-shrines-told",
} as const;

/** Les routes ouvertes ensemble après la rentrée. */
const GYMS = "gyms";
const TITANS = "titans";
const STAR = "star";

const NEMONA_CABO_POCO = "paldea-nemona-1";
const NEMONA_MESAGOZA = "paldea-nemona-2";
const NEMONA_THIRD_BADGE = "paldea-nemona-3";
const NEMONA_FIFTH_BADGE = "paldea-nemona-4";
const NEMONA_SEVENTH_BADGE = "paldea-nemona-5";
const NEMONA_CHAMPION = "paldea-nemona-6";
const ARVEN_LIGHTHOUSE = "paldea-arven-lighthouse";

const person = <const Id extends keyof typeof TRAINER_CHARACTERS>(id: Id) =>
  ({
    portrait: TRAINER_CHARACTERS[id].portrait,
    name: `person.${id}`,
  }) as const satisfies StoryPerson<string>;

const CLAVELL = person("clavell");
const NEMONA = person("nemona");
const ARVEN = person("arven");
const PENNY = person("penny");
const JACQ = person("jacq");
const GEETA = person("geeta");
const KOFU = person("kofu");
const RIKA = person("rika");
const OLIM = person("sada-ai");

const HUNT_LOCK = {
  needs: { flag: PaldeaFlag.TreasureHunt },
  reason: "paldea.lock.treasureHunt",
} as const;

/** Les cinq épices : celle de Lestombaile rend la nage à Koraidon. */
const ALL_HERBS = {
  flags: [
    PaldeaFlag.HerbSweet,
    PaldeaFlag.Swim,
    PaldeaFlag.HerbSalty,
    PaldeaFlag.HerbSour,
    PaldeaFlag.HerbSpicy,
  ],
} as const;
const ALL_BASES = {
  flags: [
    PaldeaFlag.StarSegin,
    PaldeaFlag.StarSchedar,
    PaldeaFlag.StarTsih,
    PaldeaFlag.StarRuchbah,
    PaldeaFlag.StarCaph,
  ],
} as const;
/** Les trois routes finies : la Zone Zéro s'ouvre. */
const ALL_ROUTES = {
  flags: [PaldeaFlag.HallOfFame, PaldeaFlag.TitansDone, PaldeaFlag.StarDone],
  rivalFought: NEMONA_CHAMPION,
} as const;

export const PALDEA_STORY = {
  wording: {
    "trial.next": "paldea.wording.titanBack",
    "trial.totem": "paldea.wording.titan",
    "league.lost": "paldea.wording.leagueLost",
  },
  home: "cabo-poco",
  gateway: "paldea-league",
  intro: {
    doneFlag: PaldeaFlag.IntroDone,
    hello: [
      { by: CLAVELL, text: "paldea.clavell.hello" },
      { by: CLAVELL, text: "paldea.clavell.world" },
    ],
    askName: { by: CLAVELL, text: "paldea.clavell.askName" },
    beforeChoice: [{ by: CLAVELL, text: "paldea.clavell.gift" }],
    choose: { by: CLAVELL, text: "starter.choose" },
    confirm: { by: CLAVELL, text: "starter.confirm" },
    rivalPick: { by: NEMONA, text: "paldea.nemona.pick" },
    end: [
      { by: CLAVELL, text: "starter.lesson" },
      { by: NEMONA, text: "paldea.nemona.challenge" },
    ],
    champion: {
      hello: [
        { by: NEMONA, text: "paldea.nemona.champion" },
        { by: CLAVELL, text: "paldea.clavell.gift" },
      ],
      end: [{ by: NEMONA, text: "paldea.nemona.challenge" }],
    },
    battle: {
      won: "paldea.nemona.wonFirst",
      lost: "paldea.nemona.lostFirst",
      after: { by: NEMONA, text: "paldea.nemona.afterFirst" },
    },
  },
  tutorialTrainer: NEMONA_CABO_POCO,
  starters: ["sprigatito", "fuecoco", "quaxly"],
  professor: { by: JACQ, nodeId: "mesagoza" },
  // Menzi prend le starter qui perd contre celui du joueur.
  rivalStarters: {
    sprigatito: ["quaxly", "quaxwell", "quaquaval"],
    fuecoco: ["sprigatito", "floragato", "meowscarada"],
    quaxly: ["fuecoco", "crocalor", "skeledirge"],
  },
  // Dans l'ordre des niveaux du jeu, qui n'en impose aucun.
  badgeOfLeader: {
    "leader-katy": "paldea-bug-badge",
    "leader-brassius": "paldea-grass-badge",
    "leader-iono": "paldea-electric-badge",
    "leader-kofu": "paldea-water-badge",
    "leader-larry": "paldea-normal-badge",
    "leader-ryme": "paldea-ghost-badge",
    "leader-tulip": "paldea-psychic-badge",
    "leader-grusha": "paldea-ice-badge",
  },
  // Le nombre de badges compte, pas lesquels (WikiDex, « Medalla de Gimnasio Bicho », lu le 2026-12-25).
  obedienceAtStart: 20,
  obedience: [
    ...[25, 30, 35, 40, 45, 50, 55].map((level, index) => ({ badgeCount: index + 1, level })),
    { badgeCount: BADGE_COUNT_FOR_LEAGUE, level: MAX_LEVEL },
  ],
  championFlag: PaldeaFlag.HallOfFame,
  congratulations: [{ by: GEETA, text: "paldea.geeta.hallOfFame" }],
  rival: {
    ...NEMONA,
    won: "paldea.nemona.won",
    lost: "paldea.nemona.lost",
    site: "paldea.nemona.challenge",
  },
  otherRivals: {
    arven: {
      ...ARVEN,
      won: "paldea.arven.won",
      lost: "paldea.arven.lost",
      site: "paldea.arven.lighthouse",
    },
    clavell: {
      ...CLAVELL,
      won: "paldea.clavell.won",
      lost: "paldea.clavell.lost",
      site: "paldea.clavell.yard",
      // Clavel prend le starter qui reste.
      starters: {
        sprigatito: ["fuecoco", "crocalor", "skeledirge"],
        fuecoco: ["quaxly", "quaxwell", "quaquaval"],
        quaxly: ["sprigatito", "floragato", "meowscarada"],
      },
    },
  },
  visits: [
    {
      id: "paldea-koraidon",
      nodeId: "inlet-grotto",
      label: "paldea.visit.grotto",
      before: [
        { text: "paldea.grotto.found" },
        { text: "paldea.grotto.sandwich" },
        { text: "paldea.grotto.houndoom" },
      ],
      gives: { flag: PaldeaFlag.KoraidonMet, heals: true },
      after: [{ text: "paldea.grotto.follow" }],
    },
    {
      id: "paldea-academy",
      nodeId: "mesagoza",
      label: "paldea.visit.academy",
      needs: { flag: PaldeaFlag.GateCleared },
      before: [
        { by: PENNY, text: "paldea.penny.thanks" },
        ...pokedexLines(JACQ, "paldea.jacq.pokedex", "paldea.jacq.pokedexOwned"),
        { by: CLAVELL, text: "paldea.clavell.hunt" },
        { by: NEMONA, text: "paldea.nemona.gyms" },
        { by: ARVEN, text: "paldea.arven.titans" },
        { text: "paldea.cassiopeia.call" },
      ],
      gives: {
        keyItems: [POKEDEX],
        items: { "poke-ball": 10 },
        flag: PaldeaFlag.TreasureHunt,
        heals: true,
      },
      after: [{ text: "paldea.balls.got", obtained: true }],
    },
    {
      id: "paldea-wallet",
      nodeId: "porto-marinada",
      label: "paldea.visit.wallet",
      before: [{ by: KOFU, text: "paldea.kofu.wallet" }],
      gives: { flag: PaldeaFlag.WalletReturned },
      after: [{ by: KOFU, text: "paldea.kofu.back" }],
    },
    {
      id: "paldea-herb-sweet",
      nodeId: "south-three-5",
      label: "paldea.visit.sweet",
      needs: { flag: PaldeaFlag.TitanCliff },
      before: [{ by: ARVEN, text: "paldea.arven.sweet" }, { text: "paldea.herb.sweet" }],
      gives: { flag: PaldeaFlag.HerbSweet, heals: true },
      after: [{ by: ARVEN, text: "paldea.arven.sweetAfter" }],
    },
    {
      id: "paldea-herb-bitter",
      nodeId: "west-one-2",
      label: "paldea.visit.bitter",
      needs: { flag: PaldeaFlag.TitanSky },
      before: [{ by: ARVEN, text: "paldea.arven.bitter" }, { text: "paldea.herb.bitter" }],
      gives: { flag: PaldeaFlag.Swim, heals: true },
      after: [{ by: ARVEN, text: "paldea.arven.bitterAfter" }],
    },
    {
      id: "paldea-herb-salty",
      nodeId: "east-three-3",
      label: "paldea.visit.salty",
      needs: { flag: PaldeaFlag.TitanSteel },
      before: [{ by: ARVEN, text: "paldea.arven.salty" }, { text: "paldea.herb.salty" }],
      gives: { flag: PaldeaFlag.HerbSalty, heals: true },
      after: [{ by: ARVEN, text: "paldea.arven.saltyAfter" }],
    },
    {
      id: "paldea-herb-sour",
      nodeId: "asado-desert-3",
      label: "paldea.visit.sour",
      needs: { flag: PaldeaFlag.TitanQuake },
      before: [{ by: ARVEN, text: "paldea.arven.sour" }, { text: "paldea.herb.sour" }],
      gives: { flag: PaldeaFlag.HerbSour, heals: true },
      after: [{ by: ARVEN, text: "paldea.arven.sourAfter" }],
    },
    {
      id: "paldea-herb-spicy",
      nodeId: "casseroya-lake-6",
      label: "paldea.visit.spicy",
      needs: { flag: PaldeaFlag.TitanDragon },
      before: [{ by: ARVEN, text: "paldea.arven.spicy" }, { text: "paldea.herb.spicy" }],
      gives: { flag: PaldeaFlag.HerbSpicy, heals: true },
      after: [{ by: ARVEN, text: "paldea.arven.spicyAfter" }],
    },
    {
      id: "paldea-interview",
      nodeId: "paldea-league",
      label: "paldea.visit.interview",
      before: [{ by: RIKA, text: "paldea.rika.interview" }, { text: "paldea.interview.answer" }],
      gives: { flag: PaldeaFlag.Interview },
      after: [{ by: RIKA, text: "paldea.rika.passed" }],
    },
    {
      id: "paldea-gathering",
      nodeId: "zero-gate",
      label: "paldea.visit.gathering",
      needs: ALL_ROUTES,
      before: [
        { by: OLIM, text: "paldea.olim.call" },
        { by: ARVEN, text: "paldea.arven.gathering" },
        { by: NEMONA, text: "paldea.nemona.gathering" },
        { by: PENNY, text: "paldea.penny.gathering" },
      ],
      gives: { flag: PaldeaFlag.Gathered, heals: true },
      after: [{ text: "paldea.gathering.descent" }],
    },
    {
      id: "paldea-station",
      nodeId: "area-zero-1",
      label: "paldea.visit.station",
      before: [
        { text: "paldea.station.journal" },
        { by: PENNY, text: "paldea.penny.station" },
        { by: OLIM, text: "paldea.olim.station" },
      ],
      gives: { flag: PaldeaFlag.Station, heals: true },
      after: [{ by: ARVEN, text: "paldea.arven.station" }],
    },
    {
      id: "paldea-farewell",
      nodeId: "area-zero-3",
      label: "paldea.visit.farewell",
      needs: { flag: PaldeaFlag.OlimBeaten },
      before: [
        { text: "paldea.farewell.rival" },
        { text: "paldea.farewell.koraidon" },
        { by: OLIM, text: "paldea.olim.sorry" },
        { by: OLIM, text: "paldea.olim.farewell" },
      ],
      gives: { flag: PaldeaFlag.WayHome, heals: true },
      after: [
        { by: ARVEN, text: "paldea.arven.farewell" },
        { by: NEMONA, text: "paldea.nemona.farewell" },
      ],
    },
    {
      id: "paldea-celebration",
      nodeId: "mesagoza",
      label: "paldea.visit.celebration",
      needs: { flag: PaldeaFlag.WayHome },
      before: [
        { by: CLAVELL, text: "paldea.clavell.secret" },
        { by: CLAVELL, text: "paldea.clavell.tournament" },
      ],
      gives: { flag: PaldeaFlag.Celebrated, items: { "master-ball": 1 } },
      after: [{ text: "paldea.masterBall.got", obtained: true }],
    },
    {
      id: "paldea-shrines",
      nodeId: "mesagoza",
      label: "paldea.visit.shrines",
      needs: { flag: PaldeaFlag.HallOfFame },
      before: [{ text: "paldea.shrines.lesson" }],
      gives: { flag: PaldeaFlag.ShrinesTold },
      after: [{ text: "paldea.shrines.places" }],
    },
  ],
  shops: {
    everywhere: SHOP_ITEMS,
    inTown: {
      mesagoza: EVOLUTION_ITEMS,
      levincia: [...EVOLUTION_ITEMS, ...LATE_ITEMS],
      cascarrafa: EVOLUTION_ITEMS,
    },
  },
  // Le joueur monte Koraidon à Mesaledo, quand s'ouvre la Chasse aux Trésors.
  mount: { flag: PaldeaFlag.TreasureHunt },
  rivalStages: [
    { nodeId: "poco-path-2", trainerPrefix: ARVEN_LIGHTHOUSE, text: "paldea.arven.lighthouse" },
    { nodeId: "south-one-3", trainerPrefix: NEMONA_MESAGOZA, text: "paldea.nemona.mesagoza" },
    {
      nodeId: "mesagoza",
      trainerPrefix: NEMONA_THIRD_BADGE,
      text: "paldea.nemona.thirdBadge",
      needs: { badgeCount: 3 },
    },
    {
      nodeId: "medali",
      trainerPrefix: NEMONA_FIFTH_BADGE,
      text: "paldea.nemona.fifthBadge",
      needs: { badgeCount: 5 },
    },
    {
      nodeId: "alfornada",
      trainerPrefix: NEMONA_SEVENTH_BADGE,
      text: "paldea.nemona.seventhBadge",
      needs: { badgeCount: 7 },
    },
    {
      nodeId: "mesagoza",
      trainerPrefix: NEMONA_CHAMPION,
      text: "paldea.nemona.champions",
      needs: { flag: PaldeaFlag.HallOfFame },
    },
  ],
  trainersOnRequest: true,
  gymLocks: {
    cascarrafa: { needs: { flag: PaldeaFlag.WalletReturned }, reason: "paldea.lock.wallet" },
  },
  sites: [
    {
      id: "academy-gate",
      nodeId: "mesagoza",
      label: "paldea.site.gate",
      reward: { flag: PaldeaFlag.GateCleared, text: "paldea.reward.gate" },
    },
    {
      id: "titan-cliff",
      nodeId: "south-three-5",
      label: "paldea.site.cliff",
      reward: { flag: PaldeaFlag.TitanCliff, text: "paldea.reward.cliff" },
    },
    {
      id: "titan-sky",
      nodeId: "west-one-2",
      label: "paldea.site.sky",
      reward: { flag: PaldeaFlag.TitanSky, text: "paldea.reward.sky" },
    },
    {
      id: "titan-steel",
      nodeId: "east-three-3",
      label: "paldea.site.steel",
      reward: { flag: PaldeaFlag.TitanSteel, text: "paldea.reward.steel" },
    },
    {
      id: "titan-quake",
      nodeId: "asado-desert-3",
      label: "paldea.site.quake",
      reward: { flag: PaldeaFlag.TitanQuake, text: "paldea.reward.quake" },
    },
    {
      id: "titan-dragon",
      nodeId: "casseroya-lake-6",
      label: "paldea.site.dragon",
      reward: { flag: PaldeaFlag.TitanDragon, text: "paldea.reward.dragon" },
    },
    {
      id: "titan-finale",
      nodeId: "poco-path-2",
      label: "paldea.site.lighthouse",
      appears: ALL_HERBS,
      reward: { flag: PaldeaFlag.TitansDone, text: "paldea.reward.lighthouse" },
    },
    {
      id: "star-segin",
      nodeId: "west-one-4",
      label: "paldea.site.segin",
      reward: { flag: PaldeaFlag.StarSegin, text: "paldea.reward.segin" },
    },
    {
      id: "star-schedar",
      nodeId: "east-one-2",
      label: "paldea.site.schedar",
      reward: { flag: PaldeaFlag.StarSchedar, text: "paldea.reward.schedar" },
    },
    {
      id: "star-tsih",
      nodeId: "tagtree-thicket-2",
      label: "paldea.site.tsih",
      reward: { flag: PaldeaFlag.StarTsih, text: "paldea.reward.tsih" },
    },
    {
      id: "star-ruchbah",
      nodeId: "north-three-3",
      label: "paldea.site.ruchbah",
      reward: { flag: PaldeaFlag.StarRuchbah, text: "paldea.reward.ruchbah" },
    },
    {
      id: "star-caph",
      nodeId: "north-two-2",
      label: "paldea.site.caph",
      reward: { flag: PaldeaFlag.StarCaph, text: "paldea.reward.caph" },
    },
    {
      id: "star-finale",
      nodeId: "mesagoza",
      label: "paldea.site.yard",
      appears: ALL_BASES,
      reward: { flag: PaldeaFlag.StarDone, text: "paldea.reward.yard" },
    },
    {
      ...leagueSite({
        id: "paldea-elite-four",
        nodeId: "paldea-league",
        flag: PaldeaFlag.HallOfFame,
        reason: "paldea.lock.interview",
      }),
      lock: { needs: { flag: PaldeaFlag.Interview }, reason: "paldea.lock.interview" },
    },
    {
      id: "area-zero-station",
      nodeId: "area-zero-2",
      label: "paldea.site.station",
      lock: { needs: { flag: PaldeaFlag.Station }, reason: "paldea.lock.station" },
      reward: { flag: PaldeaFlag.StationCleared, text: "paldea.reward.station" },
    },
    {
      id: "zero-lab-door",
      nodeId: "area-zero-3",
      label: "paldea.site.labDoor",
      lock: { needs: { flag: PaldeaFlag.StationCleared }, reason: "paldea.lock.station" },
      reward: { flag: PaldeaFlag.LabOpen, text: "paldea.reward.labDoor" },
    },
    {
      id: "zero-lab",
      nodeId: "area-zero-3",
      label: "paldea.site.lab",
      appears: { flag: PaldeaFlag.LabOpen },
      reward: { flag: PaldeaFlag.OlimBeaten, text: "paldea.reward.lab" },
    },
    {
      id: "academy-ace",
      nodeId: "mesagoza",
      label: "paldea.site.tournament",
      restartsOnDefeat: true,
      appears: { flag: PaldeaFlag.Celebrated },
      reward: { flag: PaldeaFlag.Tournament, text: "paldea.reward.tournament" },
    },
  ],
  // Deux des quatre trésors du Fléau : les autres ne sont pas dans le jeu.
  legends: [
    {
      species: "ting-lu",
      level: 60,
      nodeId: "socarrat-trail-3",
      needs: { flag: PaldeaFlag.ShrinesTold },
    },
    {
      species: "chi-yu",
      level: 60,
      nodeId: "north-two-3",
      needs: { flag: PaldeaFlag.ShrinesTold },
    },
    // Les Paradoxe qu'on ne croise qu'une fois, une fois la Zone Zéro finie, et ceux de Septentria.
    {
      species: "walking-wake",
      level: 75,
      nodeId: "area-zero-1",
      needs: { flag: PaldeaFlag.WayHome },
    },
    {
      species: "iron-leaves",
      level: 75,
      nodeId: "area-zero-2",
      needs: { flag: PaldeaFlag.WayHome },
    },
    {
      species: "raging-bolt",
      level: 75,
      nodeId: "area-zero-3",
      needs: { flag: PaldeaFlag.WayHome },
    },
    {
      species: "gouging-fire",
      level: 75,
      nodeId: "area-zero-3",
      needs: { flag: PaldeaFlag.WayHome },
    },
    {
      species: "munkidori",
      level: 70,
      nodeId: "north-three-2",
      needs: { flag: PaldeaFlag.HallOfFame },
    },
    {
      species: "fezandipiti",
      level: 70,
      nodeId: "south-six-2",
      needs: { flag: PaldeaFlag.HallOfFame },
    },
    {
      species: "ogerpon",
      level: 70,
      nodeId: "tagtree-thicket-2",
      needs: { flag: PaldeaFlag.HallOfFame },
    },
    // Les fabuleux de la génération, quand son Pokédex est complet (decision-1383).
    {
      species: "pecharunt",
      level: 88,
      nodeId: "tagtree-thicket-north",
      needs: { pokedex: PokedexGoal.Complete },
    },
  ],
  gifts: [
    {
      id: "paldea-koraidon-battle",
      nodeId: "area-zero-3",
      label: "paldea.gift.koraidon.place",
      text: "paldea.gift.koraidon.text",
      choices: ["koraidon"],
      level: 68,
      needs: { flag: PaldeaFlag.WayHome },
    },
  ],
  // Les Pokémon du passé n'y vivent en liberté qu'une fois l'histoire finie, comme dans le jeu.
  wildsWaitFor: {
    "area-zero-1": { flag: PaldeaFlag.WayHome },
    "area-zero-2": { flag: PaldeaFlag.WayHome },
    "area-zero-3": { flag: PaldeaFlag.WayHome },
  },
  edgeLocks: [
    {
      between: ["poco-path-1", "poco-path-2"],
      needs: { flag: PaldeaFlag.KoraidonMet },
      reason: "paldea.lock.grotto",
    },
    {
      between: ["poco-path-2", "los-platos"],
      needs: { rivalFought: ARVEN_LIGHTHOUSE },
      reason: "paldea.lock.lighthouse",
    },
    {
      between: ["south-one-3", "mesagoza"],
      needs: { rivalFought: NEMONA_MESAGOZA },
      reason: "paldea.lock.mesagoza",
    },
    { between: ["los-platos", "south-four-1"], ...HUNT_LOCK },
    { between: ["mesagoza", "south-two-1"], ...HUNT_LOCK },
    { between: ["mesagoza", "south-three-1"], ...HUNT_LOCK },
    {
      between: ["south-two-3", "paldea-league"],
      needs: { badgeCount: BADGE_COUNT_FOR_LEAGUE },
      reason: "paldea.lock.league",
    },
    {
      between: ["casseroya-lake-4", "casseroya-lake-5"],
      needs: { flag: PaldeaFlag.Swim },
      reason: "paldea.lock.swim",
    },
    {
      between: ["zero-gate", "area-zero-1"],
      needs: { flag: PaldeaFlag.Gathered },
      reason: "paldea.lock.areaZero",
    },
  ],
  questSteps: [
    flagStep(PaldeaFlag.KoraidonMet, "inlet-grotto"),
    rivalStep(ARVEN_LIGHTHOUSE, "poco-path-2"),
    rivalStep(NEMONA_MESAGOZA, "south-one-3"),
    flagStep(PaldeaFlag.GateCleared, "mesagoza"),
    flagStep(PaldeaFlag.TreasureHunt, "mesagoza"),
    // Les trois routes avancent ensemble ; la liste suit les niveaux du jeu, le « ! » conseillé aussi.
    ...onRoute(GYMS, badgeStep("leader-katy", "cortondo")),
    ...onRoute(
      TITANS,
      flagStep(PaldeaFlag.TitanCliff, "south-three-5"),
      flagStep(PaldeaFlag.HerbSweet, "south-three-5"),
    ),
    ...onRoute(GYMS, badgeStep("leader-brassius", "artazon")),
    ...onRoute(
      TITANS,
      flagStep(PaldeaFlag.TitanSky, "west-one-2"),
      flagStep(PaldeaFlag.Swim, "west-one-2"),
    ),
    ...onRoute(STAR, flagStep(PaldeaFlag.StarSegin, "west-one-4")),
    ...onRoute(GYMS, badgeStep("leader-iono", "levincia")),
    ...onRoute(STAR, flagStep(PaldeaFlag.StarSchedar, "east-one-2")),
    ...onRoute(
      TITANS,
      flagStep(PaldeaFlag.TitanSteel, "east-three-3"),
      flagStep(PaldeaFlag.HerbSalty, "east-three-3"),
    ),
    ...onRoute(
      GYMS,
      flagStep(PaldeaFlag.WalletReturned, "porto-marinada"),
      badgeStep("leader-kofu", "cascarrafa"),
    ),
    ...onRoute(STAR, flagStep(PaldeaFlag.StarTsih, "tagtree-thicket-2")),
    ...onRoute(GYMS, badgeStep("leader-larry", "medali"), badgeStep("leader-ryme", "montenevera")),
    ...onRoute(
      TITANS,
      flagStep(PaldeaFlag.TitanQuake, "asado-desert-3"),
      flagStep(PaldeaFlag.HerbSour, "asado-desert-3"),
    ),
    ...onRoute(
      GYMS,
      badgeStep("leader-tulip", "alfornada"),
      badgeStep("leader-grusha", "glaseado-gym"),
    ),
    ...onRoute(
      STAR,
      flagStep(PaldeaFlag.StarRuchbah, "north-three-3"),
      flagStep(PaldeaFlag.StarCaph, "north-two-2"),
    ),
    ...onRoute(
      TITANS,
      flagStep(PaldeaFlag.TitanDragon, "casseroya-lake-6"),
      flagStep(PaldeaFlag.HerbSpicy, "casseroya-lake-6"),
    ),
    ...onRoute(
      GYMS,
      flagStep(PaldeaFlag.Interview, "paldea-league"),
      flagStep(PaldeaFlag.HallOfFame, "paldea-league"),
    ),
    ...onRoute(TITANS, flagStep(PaldeaFlag.TitansDone, "poco-path-2")),
    ...onRoute(STAR, flagStep(PaldeaFlag.StarDone, "mesagoza")),
    ...onRoute(GYMS, rivalStep(NEMONA_CHAMPION, "mesagoza")),
    flagStep(PaldeaFlag.Gathered, "zero-gate"),
    flagStep(PaldeaFlag.Station, "area-zero-1"),
    flagStep(PaldeaFlag.StationCleared, "area-zero-2"),
    flagStep(PaldeaFlag.LabOpen, "area-zero-3"),
    flagStep(PaldeaFlag.OlimBeaten, "area-zero-3"),
    flagStep(PaldeaFlag.WayHome, "area-zero-3"),
  ],
  placesWithoutSighting: [
    "inlet-grotto",
    "paldea-league",
    "glaseado-gym",
    "zero-gate",
    "area-zero-1",
    "area-zero-2",
    "area-zero-3",
  ],
} as const satisfies RegionStory<string>;
