import { MAX_LEVEL } from "@pokemon-tactic/core";
import { KantoKeyItem } from "./kanto-story";
import { badgeStep, flagStep, type RegionStory, type StoryPerson } from "./region-story";
import { EVOLUTION_ITEMS, LATE_ITEMS, SHOP_ITEMS } from "./shop-items";
import { TRAINER_CHARACTERS } from "./trainer-characters";

/**
 * La trame de Hoenn (plan 326) : celle d'Émeraude, réduite à ses verrous. Elle se joue de Bourg-en-Vol au badge
 * de Bastien ; `unfinished` ferme la suite. Comme à Johto, tout ce que la région fait gagner est un drapeau à elle.
 */
export const HoennFlag = {
  IntroDone: "hoenn-intro-done",
  PokedexReceived: "hoenn-pokedex-received",
  DevonPartsSaved: "hoenn-devon-parts-saved",
  LetterReceived: "hoenn-letter-received",
  BrineyBoat: "hoenn-briney-boat",
  LetterDelivered: "hoenn-letter-delivered",
  Surf: "hoenn-surf",
  HallOfFame: "hoenn-hall-of-fame",
} as const;

const SURF = { flag: HoennFlag.Surf, badge: "balance-badge" } as const;
const NEEDS_SURF = { needs: SURF, reason: "hoenn.lock.surf" } as const;
/** Posé par le moteur dès que Flora a été affrontée sur la Route 103, gagné ou perdu. */
const RIVAL_FACED = "rival-faced:route-103-1";
const STEVEN_LETTER = "steven-letter";
const DEVON_PARTS = "devon-parts";

const BIRCH = { portrait: "birch", name: "person.birch" } as const satisfies StoryPerson<string>;
const MAY = {
  portrait: TRAINER_CHARACTERS.may.portrait,
  name: "person.may",
} as const satisfies StoryPerson<string>;
const STEVEN = { portrait: "steven", name: "person.steven" } as const satisfies StoryPerson<string>;
// Showdown n'a ni M. Rochard ni M. Marco : les portraits du gentleman et du marin.
const MR_STONE = {
  portrait: "gentleman",
  name: "person.mrStone",
} as const satisfies StoryPerson<string>;
const MR_BRINEY = {
  portrait: "sailor",
  name: "person.mrBriney",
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
    choose: { by: BIRCH, text: "hoenn.birch.choose" },
    confirm: { by: BIRCH, text: "hoenn.birch.confirm" },
    end: [
      { by: BIRCH, text: "hoenn.birch.saved" },
      { by: BIRCH, text: "hoenn.birch.trainer" },
      { by: BIRCH, text: "hoenn.birch.go" },
    ],
    champion: {
      hello: [{ by: BIRCH, text: "hoenn.birch.champion" }],
      end: [{ by: BIRCH, text: "hoenn.birch.go" }],
    },
  },
  tutorialTrainer: "hoenn-rival-route-103",
  // À bord du bateau de M. Marco, on passe les nageurs (niveau 26) et les sauvages (jusqu'au 35) sans s'arrêter.
  trainersWaitFor: { "route-105-1": SURF, "route-106-1": SURF },
  wildsWaitFor: { "route-105-1": SURF, "route-106-1": SURF },
  starters: ["treecko", "torchic", "mudkip"],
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
  rival: { ...MAY, won: "hoenn.rival.won", lost: "hoenn.rival.lost", site: "hoenn.rival.site" },
  visits: [
    {
      id: "hoenn-pokedex",
      nodeId: "littleroot-town",
      label: "hoenn.visit.birchLab",
      needs: { flag: RIVAL_FACED },
      before: [
        {
          by: BIRCH,
          text: "hoenn.birch.pokedex",
          ifOwned: { item: KantoKeyItem.Pokedex, text: "hoenn.birch.pokedexOwned" },
        },
        { text: "hoenn.pokedex.got", obtained: true, ifOwned: { item: KantoKeyItem.Pokedex } },
      ],
      gives: {
        keyItems: [KantoKeyItem.Pokedex],
        items: { "poke-ball": 5 },
        flag: HoennFlag.PokedexReceived,
        heals: true,
      },
      after: [
        { by: MAY, text: "hoenn.may.balls" },
        { text: "hoenn.balls.got", obtained: true },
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
      trainerPrefix: "hoenn-rival-route-103",
      text: "hoenn.rival.route103",
    },
    {
      nodeId: "rustboro-city",
      trainerPrefix: "hoenn-rival-rustboro",
      text: "hoenn.rival.rustboro",
      needs: { flag: HoennFlag.LetterReceived },
    },
  ],
  gymLocks: {
    // Norman ne se bat contre son enfant, dans le jeu, qu'à partir de quatre badges.
    "petalburg-city": { needs: { badgeCount: 4 }, reason: "hoenn.lock.gymNorman" },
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
  ],
  legends: [],
  gifts: [],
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
    { between: ["route-105-1", "island-cave"], ...NEEDS_SURF },
    { between: ["rustboro-city", "route-115-1"], ...NEEDS_SURF },
  ],
  // Tranche 1 du plan 326 : Poivressel vient ensuite.
  unfinished: {
    between: [["dewford-town", "route-107-1"]],
    reason: "hoenn.lock.unfinished",
  },
  questSteps: [
    flagStep(RIVAL_FACED, "route-103-1"),
    flagStep(HoennFlag.PokedexReceived, "littleroot-town"),
    badgeStep("leader-roxanne", "rustboro-city"),
    flagStep(HoennFlag.DevonPartsSaved, "rusturf-tunnel-west"),
    flagStep(HoennFlag.LetterReceived, "rustboro-city"),
    flagStep(HoennFlag.BrineyBoat, "route-104-1"),
    badgeStep("leader-brawly", "dewford-town"),
    flagStep(HoennFlag.LetterDelivered, "granite-cave"),
  ],
  placesWithoutSighting: [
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
