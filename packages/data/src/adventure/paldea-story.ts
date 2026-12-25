import { MAX_LEVEL } from "@pokemon-tactic/core";
import {
  BADGE_COUNT_FOR_LEAGUE,
  badgeStep,
  flagStep,
  onRoute,
  POKEDEX,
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
  HallOfFame: "paldea-hall-of-fame",
} as const;

/** Les routes ouvertes ensemble après la rentrée. */
const GYMS = "gyms";

const NEMONA_CABO_POCO = "paldea-nemona-1";
const NEMONA_MESAGOZA = "paldea-nemona-2";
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

const HUNT_LOCK = {
  needs: { flag: PaldeaFlag.TreasureHunt },
  reason: "paldea.lock.treasureHunt",
} as const;

export const PALDEA_STORY = {
  home: "cabo-poco",
  gateway: "mesagoza",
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
  // Le nombre de badges compte, pas lesquels (Bulbapedia, « Badge », relevé du 2026-12-25) ; la page ne donne pas les
  // paliers, à vérifier en jeu (plan 333).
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
  ],
  shops: {
    everywhere: SHOP_ITEMS,
    inTown: {
      mesagoza: EVOLUTION_ITEMS,
      levincia: [...EVOLUTION_ITEMS, ...LATE_ITEMS],
      cascarrafa: EVOLUTION_ITEMS,
    },
  },
  rivalStages: [
    { nodeId: "poco-path-2", trainerPrefix: ARVEN_LIGHTHOUSE, text: "paldea.arven.lighthouse" },
    { nodeId: "south-one-3", trainerPrefix: NEMONA_MESAGOZA, text: "paldea.nemona.mesagoza" },
  ],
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
  ],
  legends: [],
  gifts: [],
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
      needs: { flag: PaldeaFlag.HallOfFame },
      reason: "paldea.lock.areaZero",
    },
  ],
  questSteps: [
    flagStep(PaldeaFlag.KoraidonMet, "inlet-grotto"),
    rivalStep(ARVEN_LIGHTHOUSE, "poco-path-2"),
    rivalStep(NEMONA_MESAGOZA, "south-one-3"),
    flagStep(PaldeaFlag.GateCleared, "mesagoza"),
    flagStep(PaldeaFlag.TreasureHunt, "mesagoza"),
    ...onRoute(
      GYMS,
      badgeStep("leader-katy", "cortondo"),
      badgeStep("leader-brassius", "artazon"),
      badgeStep("leader-iono", "levincia"),
      flagStep(PaldeaFlag.WalletReturned, "porto-marinada"),
      badgeStep("leader-kofu", "cascarrafa"),
      badgeStep("leader-larry", "medali"),
      badgeStep("leader-ryme", "montenevera"),
      badgeStep("leader-tulip", "alfornada"),
      badgeStep("leader-grusha", "glaseado-gym"),
    ),
  ],
  placesWithoutSighting: ["inlet-grotto", "paldea-league", "glaseado-gym", "zero-gate"],
} as const satisfies RegionStory<string>;
