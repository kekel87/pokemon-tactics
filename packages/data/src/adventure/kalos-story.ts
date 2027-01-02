import { kalosStoneVisits } from "./kalos-mega-stones";
import {
  BADGE_COUNT_FOR_LEAGUE,
  badgeStep,
  bikeShop,
  flagStep,
  keyStep,
  leagueSite,
  legendFlag,
  MEGA_RING,
  POKEDEX,
  PokedexGoal,
  pokedexLines,
  type RegionStory,
  rivalStep,
  type StoryPerson,
} from "./region-story";
import { EVOLUTION_ITEMS, LATE_ITEMS, SHOP_ITEMS } from "./shop-items";
import { TRAINER_CHARACTERS } from "./trainer-characters";

/** La trame de Kalos (plan 330) : celle de Pokémon X, réduite à ses verrous. */
export const KalosFlag = {
  IntroDone: "kalos-intro-done",
  PokedexReceived: "kalos-pokedex-received",
  SycamoreMet: "kalos-sycamore-met",
  LysandreMet: "kalos-lysandre-met",
  SnorlaxAwake: "kalos-snorlax-awake",
  GlitteringFreed: "kalos-glittering-freed",
  MegaScene: "kalos-mega-scene",
  Surf: "kalos-surf",
  PowerPlantFreed: "kalos-power-plant-freed",
  BallFactoryFreed: "kalos-ball-factory-freed",
  FrostCavernFreed: "kalos-frost-cavern-freed",
  FlareBroadcast: "kalos-flare-broadcast",
  LabsCleared: "kalos-labs-cleared",
  HeadquartersCleared: "kalos-headquarters-cleared",
  WulfricMet: "kalos-wulfric-met",
  HallOfFame: "kalos-hall-of-fame",
} as const;

const POKE_FLUTE = "poke-flute";

const CHAMPION = { flag: KalosFlag.HallOfFame } as const;
const NEEDS_SURF = { needs: { flag: KalosFlag.Surf }, reason: "kalos.lock.surf" } as const;
const NEEDS_ALL_BADGES = {
  needs: { badgeCount: BADGE_COUNT_FOR_LEAGUE },
  reason: "kalos.lock.badges",
} as const;

const SHAUNA_VANIVILLE = "kalos-shauna-vaniville-town";
const SYCAMORE_LUMIOSE = "kalos-sycamore-lumiose-city";
const TIERNO_ROUTE_5 = "kalos-tierno-route-5-1";
const TREVOR_ROUTE_7 = "kalos-trevor-route-7-1";
const TIERNO_ROUTE_7 = "kalos-tierno-route-7-1";
const KORRINA_GEOSENGE = "kalos-korrina-geosenge-town";
const SERENA_TOWER = "kalos-serena-tower-of-mastery";
const KORRINA_TOWER = "kalos-korrina-tower-of-mastery";
const SERENA_COUMARINE = "kalos-serena-coumarine-city";
const SERENA_ROUTE_14 = "kalos-serena-route-14-1";
const SERENA_ANISTAR = "kalos-serena-anistar-city";
const SYCAMORE_COURIWAY = "kalos-sycamore-couriway-town";
const SHAUNA_ROUTE_19 = "kalos-shauna-route-19-1";
const TIERNO_ROUTE_19 = "kalos-tierno-route-19-1";
const TREVOR_ROUTE_19 = "kalos-trevor-route-19-1";
const SERENA_VICTORY_ROAD = "kalos-serena-victory-road-south";
const AZ_LUMIOSE = "kalos-az-lumiose-city";
const SERENA_KILOUDE = "kalos-serena-kiloude-city";

const person = <const Id extends keyof typeof TRAINER_CHARACTERS>(id: Id) =>
  ({
    portrait: TRAINER_CHARACTERS[id].portrait,
    name: `person.${id}`,
  }) as const satisfies StoryPerson<string>;

const SYCAMORE = person("sycamore");
const SERENA = person("serena");
const SHAUNA = person("shauna");
const TIERNO = person("tierno");
const TREVOR = person("trevor");
const LYSANDRE = person("lysandre");
const KORRINA = person("korrina");
const WULFRIC = person("wulfric");
const AZ = person("az");
const GURKINN = { portrait: "gurkinn", name: "person.gurkinn" } as const;

/** Kanto a déjà cette espèce : celle de Kalos est une autre. */
const kalosLegendFlag = (species: string): string => legendFlag(`kalos-${species}`);

/** L'oiseau légendaire que le jeu réserve à ce starter. */
const bird = <const Species extends string>(starter: string, species: Species) =>
  ({
    species,
    level: 70,
    nodeId: "sea-spirits-den",
    needs: { flag: `starter:${starter}` },
    flag: kalosLegendFlag(species),
  }) as const;

export const KALOS_STORY = {
  home: "vaniville-town",
  flight: { badge: "plant-badge" },
  intro: {
    doneFlag: KalosFlag.IntroDone,
    hello: [
      { by: SYCAMORE, text: "kalos.sycamore.hello" },
      { by: SYCAMORE, text: "kalos.sycamore.world" },
    ],
    askName: { by: SYCAMORE, text: "kalos.sycamore.askName" },
    beforeChoice: [
      { by: SERENA, text: "kalos.serena.neighbour" },
      { by: SHAUNA, text: "kalos.shauna.hello" },
      { by: TIERNO, text: "kalos.tierno.gift" },
    ],
    choose: { by: TIERNO, text: "starter.choose" },
    confirm: { by: TIERNO, text: "starter.confirm" },
    rivalPick: { by: SHAUNA, text: "kalos.shauna.pick" },
    end: [
      { by: SERENA, text: "starter.lesson" },
      { by: SHAUNA, text: "kalos.shauna.challenge" },
    ],
    champion: {
      hello: [
        { by: SERENA, text: "kalos.serena.champion" },
        { by: SHAUNA, text: "kalos.shauna.hello" },
        { by: TIERNO, text: "kalos.tierno.gift" },
      ],
      end: [{ by: SHAUNA, text: "kalos.shauna.challengeChampion" }],
    },
    battle: {
      won: "kalos.shauna.wonFirst",
      lost: "kalos.shauna.lostFirst",
      after: { by: SERENA, text: "kalos.serena.afterFirst" },
    },
  },
  tutorialTrainer: SHAUNA_VANIVILLE,
  starters: ["chespin", "fennekin", "froakie"],
  professor: { by: SYCAMORE, nodeId: "lumiose-city" },
  // Serena a le starter qui bat celui du joueur, Sannah celui qui perd.
  rivalStarters: {
    chespin: ["fennekin", "braixen", "delphox"],
    fennekin: ["froakie", "frogadier", "greninja"],
    froakie: ["chespin", "quilladin", "chesnaught"],
  },
  badgeOfLeader: {
    "leader-viola": "bug-badge",
    "leader-grant": "cliff-badge",
    "leader-korrina": "rumble-badge",
    "leader-ramos": "plant-badge",
    "leader-clemont": "voltage-badge",
    "leader-valerie": "fairy-badge",
    "leader-olympia": "psychic-badge",
    "leader-wulfric": "iceberg-badge",
  },
  championFlag: KalosFlag.HallOfFame,
  congratulations: [{ by: SYCAMORE, text: "kalos.sycamore.hallOfFame" }],
  rival: {
    ...SERENA,
    won: "kalos.serena.won",
    lost: "kalos.serena.lost",
    site: "kalos.serena.site",
  },
  otherRivals: {
    shauna: {
      ...SHAUNA,
      won: "kalos.shauna.won",
      lost: "kalos.shauna.lost",
      site: "kalos.shauna.route19",
      starters: {
        chespin: ["froakie", "frogadier", "greninja"],
        fennekin: ["chespin", "quilladin", "chesnaught"],
        froakie: ["fennekin", "braixen", "delphox"],
      },
    },
    tierno: {
      ...TIERNO,
      won: "kalos.tierno.won",
      lost: "kalos.tierno.lost",
      site: "kalos.tierno.route19",
    },
    trevor: {
      ...TREVOR,
      won: "kalos.trevor.won",
      lost: "kalos.trevor.lost",
      site: "kalos.trevor.route19",
    },
    sycamore: {
      ...SYCAMORE,
      won: "kalos.sycamore.won",
      lost: "kalos.sycamore.lost",
      site: "kalos.sycamore.battle",
    },
    korrina: {
      ...KORRINA,
      won: "kalos.korrina.won",
      lost: "kalos.korrina.lost",
      site: "kalos.korrina.geosenge",
    },
    az: { ...AZ, won: "kalos.az.won", lost: "kalos.az.lost", site: "kalos.az.battle" },
  },
  visits: [
    {
      id: "kalos-pokedex",
      nodeId: "vaniville-town",
      label: "kalos.visit.friends",
      before: pokedexLines(TREVOR, "kalos.trevor.pokedex", "kalos.trevor.pokedexOwned"),
      gives: {
        keyItems: [POKEDEX],
        items: { "poke-ball": 10 },
        flag: KalosFlag.PokedexReceived,
        heals: true,
      },
      after: [
        { by: SERENA, text: "kalos.serena.balls" },
        { text: "kalos.balls.got", obtained: true },
        { by: TIERNO, text: "kalos.tierno.leave" },
      ],
    },
    {
      id: "kalos-sycamore",
      nodeId: "lumiose-city",
      label: "kalos.visit.sycamoreLab",
      before: [
        { by: SYCAMORE, text: "kalos.sycamore.lab" },
        { by: SYCAMORE, text: "kalos.sycamore.mega" },
      ],
      gives: { flag: KalosFlag.SycamoreMet, heals: true },
      rivalStepsIn: true,
    },
    {
      id: "kalos-lysandre",
      nodeId: "lumiose-city",
      label: "kalos.visit.lysandreCafe",
      needs: { rivalFought: SYCAMORE_LUMIOSE },
      before: [
        { by: LYSANDRE, text: "kalos.lysandre.hello" },
        { by: LYSANDRE, text: "kalos.lysandre.beauty" },
      ],
      gives: { flag: KalosFlag.LysandreMet },
      after: [{ by: SHAUNA, text: "kalos.shauna.stones" }],
    },
    {
      id: "kalos-poke-flute",
      nodeId: "parfum-palace",
      label: "kalos.visit.palace",
      before: [
        { by: SHAUNA, text: "kalos.shauna.palace" },
        { text: "kalos.palace.furfrou" },
        { text: "kalos.palace.owner", ifOwned: { item: POKE_FLUTE, text: "kalos.palace.owned" } },
      ],
      gives: { keyItems: [POKE_FLUTE], flag: "kalos-palace-visited", heals: true },
      after: [{ by: SHAUNA, text: "kalos.shauna.fireworks" }],
    },
    {
      id: "kalos-mega-scene",
      nodeId: "tower-of-mastery",
      label: "kalos.visit.towerTop",
      needs: { rivalFought: KORRINA_TOWER },
      // No ring from him: whoever has won enough Leagues came with theirs (`MEGA_RING_SCENE`).
      before: [
        { by: GURKINN, text: "kalos.gurkinn.mega" },
        {
          by: GURKINN,
          text: "kalos.gurkinn.promise",
          ifOwned: { item: MEGA_RING, text: "kalos.gurkinn.owned" },
        },
      ],
      gives: { flag: KalosFlag.MegaScene, heals: true },
      after: [{ by: KORRINA, text: "kalos.korrina.lucario" }],
    },
    {
      id: "kalos-surf",
      nodeId: "shalour-city",
      label: "kalos.visit.serenaShalour",
      needs: { flag: KalosFlag.MegaScene },
      before: [{ by: SERENA, text: "kalos.serena.surf" }],
      gives: { flag: KalosFlag.Surf },
      after: [{ text: "kalos.surf.got", obtained: true }],
    },
    {
      id: "kalos-master-ball",
      nodeId: "poke-ball-factory",
      label: "kalos.visit.factoryBoss",
      needs: { flag: KalosFlag.BallFactoryFreed },
      before: [{ text: "kalos.factory.boss" }],
      gives: { flag: "kalos-master-ball", items: { "master-ball": 1 } },
      after: [{ text: "kalos.masterBall.got", obtained: true }],
    },
    {
      id: "kalos-flare-broadcast",
      nodeId: "anistar-city",
      label: "kalos.visit.broadcast",
      needs: { badge: "psychic-badge" },
      before: [
        { by: LYSANDRE, text: "kalos.lysandre.broadcast" },
        { by: SERENA, text: "kalos.serena.broadcast" },
      ],
      gives: { flag: KalosFlag.FlareBroadcast },
    },
    {
      id: "kalos-wulfric",
      nodeId: "pokemon-village",
      label: "kalos.visit.wulfric",
      before: [
        { by: WULFRIC, text: "kalos.wulfric.village" },
        { by: WULFRIC, text: "kalos.wulfric.gym" },
      ],
      gives: { flag: KalosFlag.WulfricMet, heals: true },
    },
    {
      id: "kalos-parade",
      nodeId: "lumiose-city",
      label: "kalos.visit.parade",
      needs: CHAMPION,
      before: [{ by: SYCAMORE, text: "kalos.sycamore.parade" }],
      gives: { flag: "kalos-parade" },
      rivalStepsIn: true,
    },
    ...kalosStoneVisits({
      sycamoreFought: SYCAMORE_LUMIOSE,
      serenaFought: SERENA_KILOUDE,
      glitteringFreed: KalosFlag.GlitteringFreed,
      megaScene: KalosFlag.MegaScene,
      frostCavernFreed: KalosFlag.FrostCavernFreed,
      champion: KalosFlag.HallOfFame,
    }),
    bikeShop({
      id: "kalos-bicycle",
      nodeId: "cyllage-city",
      text: "kalos.ride.shop",
    }),
  ],
  shops: {
    everywhere: SHOP_ITEMS,
    inTown: { "lumiose-city": [...EVOLUTION_ITEMS, ...LATE_ITEMS] },
  },
  rivalStages: [
    {
      nodeId: "lumiose-city",
      trainerPrefix: SYCAMORE_LUMIOSE,
      text: "kalos.sycamore.battle",
      needs: { flag: KalosFlag.SycamoreMet },
    },
    { nodeId: "kalos-route-5-1", trainerPrefix: TIERNO_ROUTE_5, text: "kalos.tierno.route5" },
    { nodeId: "kalos-route-7-1", trainerPrefix: TREVOR_ROUTE_7, text: "kalos.trevor.route7" },
    { nodeId: "kalos-route-7-1", trainerPrefix: TIERNO_ROUTE_7, text: "kalos.tierno.route7" },
    { nodeId: "geosenge-town", trainerPrefix: KORRINA_GEOSENGE, text: "kalos.korrina.geosenge" },
    { nodeId: "tower-of-mastery", trainerPrefix: SERENA_TOWER, text: "kalos.serena.tower" },
    {
      nodeId: "tower-of-mastery",
      trainerPrefix: KORRINA_TOWER,
      text: "kalos.korrina.tower",
      needs: { badge: "rumble-badge" },
    },
    { nodeId: "coumarine-city", trainerPrefix: SERENA_COUMARINE, text: "kalos.serena.coumarine" },
    { nodeId: "kalos-route-14-1", trainerPrefix: SERENA_ROUTE_14, text: "kalos.serena.route14" },
    { nodeId: "anistar-city", trainerPrefix: SERENA_ANISTAR, text: "kalos.serena.anistar" },
    { nodeId: "couriway-town", trainerPrefix: SYCAMORE_COURIWAY, text: "kalos.sycamore.couriway" },
    { nodeId: "kalos-route-19-1", trainerPrefix: SHAUNA_ROUTE_19, text: "kalos.shauna.route19" },
    { nodeId: "kalos-route-19-1", trainerPrefix: TIERNO_ROUTE_19, text: "kalos.tierno.route19" },
    { nodeId: "kalos-route-19-1", trainerPrefix: TREVOR_ROUTE_19, text: "kalos.trevor.route19" },
    {
      nodeId: "victory-road-south",
      trainerPrefix: SERENA_VICTORY_ROAD,
      text: "kalos.serena.victoryRoad",
    },
    {
      nodeId: "lumiose-city",
      trainerPrefix: AZ_LUMIOSE,
      text: "kalos.az.battle",
      needs: { flag: "kalos-parade" },
    },
    { nodeId: "kiloude-city", trainerPrefix: SERENA_KILOUDE, text: "kalos.serena.kiloude" },
  ],
  gymLocks: {
    "shalour-city": { needs: { rivalFought: SERENA_TOWER }, reason: "kalos.lock.shalourGym" },
    "lumiose-city": {
      needs: { flag: KalosFlag.PowerPlantFreed },
      reason: "kalos.lock.lumioseGym",
    },
    "snowbelle-city": {
      needs: { flag: KalosFlag.WulfricMet },
      reason: "kalos.lock.snowbelleGym",
    },
  },
  sites: [
    {
      id: "glittering-flare",
      nodeId: "glittering-cave",
      label: "kalos.site.flare",
      reward: { flag: KalosFlag.GlitteringFreed, text: "kalos.reward.glittering" },
    },
    {
      id: "power-plant-flare",
      nodeId: "kalos-power-plant",
      label: "kalos.site.flare",
      lock: { needs: { badge: "plant-badge" }, reason: "kalos.lock.powerPlant" },
      reward: { flag: KalosFlag.PowerPlantFreed, text: "kalos.reward.powerPlant" },
    },
    {
      id: "ball-factory-flare",
      nodeId: "poke-ball-factory",
      label: "kalos.site.flare",
      lock: { needs: { badge: "fairy-badge" }, reason: "kalos.lock.ballFactory" },
      reward: {
        flag: KalosFlag.BallFactoryFreed,
        text: "kalos.reward.ballFactory",
      },
    },
    {
      id: "frost-flare",
      nodeId: "frost-cavern",
      label: "kalos.site.flare",
      reward: { flag: KalosFlag.FrostCavernFreed, text: "kalos.reward.frostCavern" },
    },
    {
      id: "lysandre-labs",
      nodeId: "lumiose-city",
      label: "kalos.site.labs",
      lock: { needs: { flag: KalosFlag.FlareBroadcast }, reason: "kalos.lock.labs" },
      reward: { flag: KalosFlag.LabsCleared, text: "kalos.reward.labs" },
    },
    {
      id: "flare-hq",
      nodeId: "geosenge-town",
      label: "kalos.site.headquarters",
      lock: { needs: { flag: KalosFlag.LabsCleared }, reason: "kalos.lock.headquarters" },
      reward: { flag: KalosFlag.HeadquartersCleared, text: "kalos.reward.headquarters" },
    },
    leagueSite({
      id: "kalos-elite-four",
      nodeId: "pokemon-league",
      flag: KalosFlag.HallOfFame,
      reason: "kalos.lock.badges",
    }),
  ],
  legends: [
    // Dans le jeu, le joueur le capture au repaire, avant le dernier combat de Lysandre.
    {
      species: "xerneas",
      level: 50,
      nodeId: "geosenge-town",
      needs: { flag: KalosFlag.HeadquartersCleared },
    },
    { species: "zygarde", level: 70, nodeId: "terminus-cave", needs: CHAMPION },
    {
      species: "mewtwo",
      level: 70,
      nodeId: "unknown-dungeon",
      needs: CHAMPION,
      flag: kalosLegendFlag("mewtwo"),
    },
    bird("chespin", "articuno"),
    bird("fennekin", "zapdos"),
    bird("froakie", "moltres"),
    // Celui de l'autre version.
    { species: "yveltal", level: 50, nodeId: "geosenge-town", needs: CHAMPION },
    // Les fabuleux de la génération, quand son Pokédex est complet (decision-1383).
    {
      species: "diancie",
      level: 50,
      nodeId: "reflection-cave-2",
      needs: { pokedex: PokedexGoal.Complete },
    },
    {
      species: "hoopa",
      level: 50,
      nodeId: "parfum-palace",
      needs: { pokedex: PokedexGoal.Complete },
    },
    {
      species: "volcanion",
      level: 70,
      nodeId: "kalos-power-plant",
      needs: { pokedex: PokedexGoal.Complete },
    },
  ],
  gifts: [
    {
      id: "kalos-kanto-starter",
      nodeId: "lumiose-city",
      label: "kalos.gift.kanto.place",
      text: "kalos.gift.kanto.text",
      choices: ["bulbasaur", "charmander", "squirtle"],
      level: 10,
      needs: { rivalFought: SYCAMORE_LUMIOSE },
    },
    {
      // Les fossiles Mâchoire et Nageoire de la Grotte Étincelante, sans passer par l'objet.
      id: "kalos-fossil",
      nodeId: "ambrette-town",
      label: "kalos.gift.fossil.place",
      text: "kalos.gift.fossil.text",
      choices: ["tyrunt", "amaura"],
      level: 20,
      needs: { flag: KalosFlag.GlitteringFreed },
    },
    {
      id: "kalos-lucario",
      nodeId: "tower-of-mastery",
      label: "kalos.gift.lucario.place",
      text: "kalos.gift.lucario.text",
      choices: ["lucario"],
      level: 32,
      needs: { flag: KalosFlag.MegaScene },
    },
    {
      id: "kalos-lapras",
      nodeId: "kalos-route-12-1",
      label: "kalos.gift.lapras.place",
      text: "kalos.gift.lapras.text",
      choices: ["lapras"],
      level: 30,
      needs: { badge: "rumble-badge" },
    },
    {
      // AZ la confie dans Légendes Z-A, à Illumis aussi.
      id: "kalos-floette-eternal",
      nodeId: "lumiose-city",
      label: "kalos.gift.floette.place",
      text: "kalos.gift.floette.text",
      choices: ["floette-eternal"],
      level: 50,
      needs: { rivalFought: AZ_LUMIOSE },
    },
  ],
  edgeLocks: [
    {
      between: ["vaniville-town", "kalos-route-1-1"],
      needs: { flag: KalosFlag.PokedexReceived },
      reason: "kalos.lock.pokedex",
    },
    {
      between: ["santalune-city", "kalos-route-4-1"],
      needs: { badge: "bug-badge" },
      reason: "kalos.lock.route4",
    },
    { between: ["kalos-route-22-3", "kalos-route-22-4"], ...NEEDS_ALL_BADGES },
    { between: ["kalos-route-22-4", "victory-road-south"], ...NEEDS_ALL_BADGES },
    {
      between: ["lumiose-city", "kalos-route-5-1"],
      needs: { flag: KalosFlag.LysandreMet },
      reason: "kalos.lock.route5",
    },
    // Dans le jeu, le nord d'Illumis reste sans courant jusqu'à la Centrale.
    {
      between: ["lumiose-city", "kalos-route-13-5"],
      needs: { flag: KalosFlag.PowerPlantFreed },
      reason: "kalos.lock.blackout",
    },
    {
      between: ["lumiose-city", "kalos-route-14-1"],
      needs: { badge: "voltage-badge" },
      reason: "kalos.lock.route14",
    },
    {
      between: ["lumiose-city", "kalos-route-16-1"],
      needs: { badge: "fairy-badge" },
      reason: "kalos.lock.route16",
    },
    { between: ["lumiose-city", "kiloude-city"], needs: CHAMPION, reason: "kalos.lock.tgv" },
    {
      between: ["camphrier-town", "kalos-route-7-1"],
      sleeper: {
        flag: KalosFlag.SnorlaxAwake,
        // Couché à Fort-Vanitas, les maisons le cacheraient.
        node: "kalos-route-7-1",
        wakeItem: POKE_FLUTE,
        reason: "lock.snorlax",
        readyReason: "lock.snorlaxFlute",
      },
    },
    {
      between: ["kalos-route-8-4", "kalos-route-8-5"],
      needs: { flag: KalosFlag.GlitteringFreed },
      reason: "kalos.lock.route8",
    },
    {
      between: ["cyllage-city", "kalos-route-10-1"],
      needs: { badge: "cliff-badge" },
      reason: "kalos.lock.route10",
    },
    {
      between: ["geosenge-town", "kalos-route-11-1"],
      needs: { rivalFought: KORRINA_GEOSENGE },
      reason: "kalos.lock.route11",
    },
    { between: ["kalos-route-12-1", "kalos-route-12-2"], ...NEEDS_SURF },
    { between: ["kalos-route-12-3", "azure-bay"], ...NEEDS_SURF },
    // Dans le jeu, l'oiseau parcourt la région après la Ligue, puis se pose ici.
    { between: ["azure-bay", "sea-spirits-den"], needs: CHAMPION, reason: "kalos.lock.den" },
    {
      between: ["coumarine-city", "kalos-route-13-1"],
      needs: { badge: "plant-badge" },
      reason: "kalos.lock.route13",
    },
    {
      between: ["laverre-city", "kalos-route-15-1"],
      needs: { flag: KalosFlag.BallFactoryFreed },
      reason: "kalos.lock.route15",
    },
    {
      between: ["dendemille-town", "kalos-route-17-1"],
      needs: { flag: KalosFlag.FrostCavernFreed },
      reason: "kalos.lock.route17",
    },
    {
      between: ["anistar-city", "kalos-route-18-1"],
      needs: { flag: KalosFlag.HeadquartersCleared },
      reason: "kalos.lock.route18",
    },
    {
      between: ["snowbelle-city", "kalos-route-21-1"],
      needs: { badge: "iceberg-badge" },
      reason: "kalos.lock.route21",
    },
    { between: ["pokemon-village", "unknown-dungeon"], needs: CHAMPION, reason: "kalos.lock.cave" },
  ],
  questSteps: [
    flagStep(KalosFlag.PokedexReceived, "vaniville-town"),
    badgeStep("leader-viola", "santalune-city"),
    flagStep(KalosFlag.SycamoreMet, "lumiose-city"),
    rivalStep(SYCAMORE_LUMIOSE, "lumiose-city"),
    flagStep(KalosFlag.LysandreMet, "lumiose-city"),
    rivalStep(TIERNO_ROUTE_5, "kalos-route-5-1"),
    keyStep(POKE_FLUTE, "parfum-palace"),
    rivalStep(TREVOR_ROUTE_7, "kalos-route-7-1"),
    rivalStep(TIERNO_ROUTE_7, "kalos-route-7-1"),
    flagStep(KalosFlag.GlitteringFreed, "glittering-cave"),
    badgeStep("leader-grant", "cyllage-city"),
    rivalStep(KORRINA_GEOSENGE, "geosenge-town"),
    rivalStep(SERENA_TOWER, "tower-of-mastery"),
    badgeStep("leader-korrina", "shalour-city"),
    rivalStep(KORRINA_TOWER, "tower-of-mastery"),
    flagStep(KalosFlag.MegaScene, "tower-of-mastery"),
    flagStep(KalosFlag.Surf, "shalour-city"),
    rivalStep(SERENA_COUMARINE, "coumarine-city"),
    badgeStep("leader-ramos", "coumarine-city"),
    flagStep(KalosFlag.PowerPlantFreed, "kalos-power-plant"),
    badgeStep("leader-clemont", "lumiose-city"),
    rivalStep(SERENA_ROUTE_14, "kalos-route-14-1"),
    badgeStep("leader-valerie", "laverre-city"),
    flagStep(KalosFlag.BallFactoryFreed, "poke-ball-factory"),
    flagStep(KalosFlag.FrostCavernFreed, "frost-cavern"),
    rivalStep(SERENA_ANISTAR, "anistar-city"),
    badgeStep("leader-olympia", "anistar-city"),
    flagStep(KalosFlag.FlareBroadcast, "anistar-city"),
    flagStep(KalosFlag.LabsCleared, "lumiose-city"),
    flagStep(KalosFlag.HeadquartersCleared, "geosenge-town"),
    rivalStep(SYCAMORE_COURIWAY, "couriway-town"),
    rivalStep(SHAUNA_ROUTE_19, "kalos-route-19-1"),
    rivalStep(TIERNO_ROUTE_19, "kalos-route-19-1"),
    rivalStep(TREVOR_ROUTE_19, "kalos-route-19-1"),
    flagStep(KalosFlag.WulfricMet, "pokemon-village"),
    badgeStep("leader-wulfric", "snowbelle-city"),
    rivalStep(SERENA_VICTORY_ROAD, "victory-road-south"),
    flagStep(KalosFlag.HallOfFame, "pokemon-league"),
  ],
  placesWithoutSighting: [
    "parfum-palace",
    "shabboneau-castle",
    "glittering-cave",
    "tower-of-mastery",
    "azure-bay",
    "sea-spirits-den",
    "kalos-power-plant",
    "poke-ball-factory",
    "lost-hotel",
    "frost-cavern",
    "terminus-cave",
    "pokemon-village",
    "unknown-dungeon",
  ],
} as const satisfies RegionStory<string>;
