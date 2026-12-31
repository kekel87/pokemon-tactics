import { MAX_LEVEL } from "@pokemon-tactic/core";
import {
  badgeStep,
  flagStep,
  leagueSite,
  POKEDEX,
  PokedexGoal,
  pokedexLines,
  type RegionStory,
  rivalStep,
  type StoryPerson,
} from "./region-story";
import { EVOLUTION_ITEMS, LATE_ITEMS, SHOP_ITEMS } from "./shop-items";
import { TRAINER_CHARACTERS } from "./trainer-characters";

/** La trame d'Alola (plan 331) : celle de Pokémon Soleil, réduite à ses verrous. */
export const AlolaFlag = {
  IntroDone: "alola-intro-done",
  PokedexReceived: "alola-pokedex-received",
  LillieMet: "alola-lillie-met",
  TrialIlima: "alola-trial-ilima",
  NebbyFound: "alola-nebby-found",
  /** Lokhlass monture : l'eau s'ouvre avec lui. */
  TrialLana: "alola-trial-lana",
  TrialKiawe: "alola-trial-kiawe",
  TrialMallow: "alola-trial-mallow",
  AetherVisited: "alola-aether-visited",
  BreachClosed: "alola-breach-closed",
  TrialSophocles: "alola-trial-sophocles",
  AcerolaMet: "alola-acerola-met",
  TrialAcerola: "alola-trial-acerola",
  ShadyHouseCleared: "alola-shady-house-cleared",
  LillieTaken: "alola-lillie-taken",
  AetherRaid: "alola-aether-raid",
  HapuKahuna: "alola-hapu-kahuna",
  FluteFound: "alola-flute-found",
  TrialCanyon: "alola-trial-canyon",
  AltarAwake: "alola-altar-awake",
  UltraSpace: "alola-ultra-space",
  HallOfFame: "alola-hall-of-fame",
} as const;

const STAMP_COUNT = 4;

const CHAMPION = { flag: AlolaFlag.HallOfFame } as const;
const NEEDS_LAPRAS = { needs: { flag: AlolaFlag.TrialLana }, reason: "alola.lock.water" } as const;
const NEEDS_LEAGUE = { needs: CHAMPION, reason: "alola.lock.league" } as const;

const HAU_FIRST = "alola-hau-first";
const HAU_FESTIVAL = "alola-hau-festival";
const ILIMA_HAUOLI = "alola-ilima-hauoli-city";
const HAU_ROUTE_3 = "alola-hau-route-3";
const DEXIO_HEAHEA = "alola-dexio-heahea-city";
const HAU_PANIOLA = "alola-hau-paniola-town";
const GLADION_ROUTE_5 = "alola-gladion-route-5";
const KIAWE_ROYAL = "alola-kiawe-royal-avenue";
const PLUMERIA_AKALA = "alola-plumeria-akala";
const HAU_MALIE = "alola-hau-malie-city";
const GUZMA_GARDEN = "alola-guzma-malie-garden";
const MOLAYNE_HOKULANI = "alola-molayne-hokulani";
const PLUMERIA_ROUTE_15 = "alola-plumeria-route-15";
const GLADION_HOUSE = "alola-gladion-aether-house";
const GLADION_LANAKILA = "alola-gladion-lanakila";
const HAU_LANAKILA = "alola-hau-lanakila";
const ANABEL_ROUTE_8 = "alola-anabel-route-8";
const GUZMA_HAUOLI = "alola-guzma-hauoli-city";
const MINA_GAUNTLET = "alola-mina-poni-gauntlet";
const DEXIO_PONI = "alola-dexio-poni-path";
const NANU_SEAFOLK = "alola-nanu-seafolk";

const person = <const Id extends keyof typeof TRAINER_CHARACTERS>(id: Id) =>
  ({
    portrait: TRAINER_CHARACTERS[id].portrait,
    name: `person.${id}`,
  }) as const satisfies StoryPerson<string>;

const KUKUI = person("kukui");
const HAU = person("hau");
const LILLIE = person("lillie");
const HALA = person("hala");
const ACEROLA = person("acerola");
const GLADION = person("gladion");
const LUSAMINE = person("lusamine");
const WICKE = person("wicke");
const HAPU = person("hapu");
const NANU = person("nanu");

/** Un personnage qu'on affronte en chemin : `site`, sa première réplique, ne sert que dans un lieu à étapes. */
const companion = <const Id extends keyof typeof TRAINER_CHARACTERS, const Site extends string>(
  id: Id,
  site: Site,
) => ({ ...person(id), won: `alola.${id}.won`, lost: `alola.${id}.lost`, site }) as const;

/** Une Ultra-Chimère ou Necrozma : la traque ne commence qu'avec Anabel, après la Ligue. */
const hunted = <const Species extends string>(species: Species, level: number, nodeId: string) => ({
  species,
  level,
  nodeId,
  needs: { ...CHAMPION, rivalFought: ANABEL_ROUTE_8 },
});

const tapu = <const Species extends string>(species: Species, nodeId: string) => ({
  species,
  level: 60,
  nodeId,
  needs: CHAMPION,
});

export const ALOLA_STORY = {
  home: "iki-town",
  gateway: "pokemon-league",
  wording: {
    "menu.gym": "alola.wording.grandTrial",
    "gym.trainer": "alola.wording.trainer",
    "badge.got": "alola.wording.stampGot",
    "panel.badgeCase": "alola.wording.stamps",
    "panel.disobeys": "alola.wording.disobeys",
    "adventure.saveSummary": "alola.wording.saveSummary",
    "travel.first": "alola.wording.travel",
  },
  intro: {
    doneFlag: AlolaFlag.IntroDone,
    hello: [
      { by: KUKUI, text: "alola.kukui.hello" },
      { by: KUKUI, text: "alola.kukui.world" },
    ],
    askName: { by: KUKUI, text: "alola.kukui.askName" },
    beforeChoice: [
      { text: "alola.bridge.nebby" },
      { by: LILLIE, text: "alola.lillie.thanks" },
      { by: HALA, text: "alola.hala.gift" },
    ],
    choose: { by: HALA, text: "starter.choose" },
    confirm: { by: HALA, text: "starter.confirm" },
    rivalPick: { by: HAU, text: "alola.hau.pick" },
    end: [
      { by: KUKUI, text: "starter.lesson" },
      { by: HAU, text: "alola.hau.challenge" },
    ],
    champion: {
      hello: [
        { by: KUKUI, text: "alola.kukui.champion" },
        { by: HALA, text: "alola.hala.gift" },
      ],
      end: [{ by: HAU, text: "alola.hau.challenge" }],
    },
    battle: {
      won: "alola.hau.wonFirst",
      lost: "alola.hau.lostFirst",
      after: { by: KUKUI, text: "alola.kukui.afterFirst" },
    },
  },
  tutorialTrainer: HAU_FIRST,
  starters: ["rowlet", "litten", "popplio"],
  professor: { by: KUKUI, nodeId: "iki-town" },
  // Tili prend le starter que bat celui du joueur.
  rivalStarters: {
    rowlet: ["popplio", "brionne", "primarina"],
    litten: ["rowlet", "dartrix", "decidueye"],
    popplio: ["litten", "torracat", "incineroar"],
  },
  // Les tampons du Passe Épreuves : une grande épreuve par île.
  badgeOfLeader: {
    "leader-hala": "melemele-stamp",
    "leader-olivia": "akala-stamp",
    "leader-nanu": "ulaula-stamp",
    "leader-hapu": "poni-stamp",
  },
  // Bulbapedia, « Trainer Card » et « Obedience », relevés du 2026-12-25.
  obedienceAtStart: 20,
  obedience: [
    { badge: "melemele-stamp", level: 35 },
    { badge: "akala-stamp", level: 50 },
    { badge: "ulaula-stamp", level: 65 },
    { badge: "poni-stamp", level: 80 },
    { flag: AlolaFlag.HallOfFame, level: MAX_LEVEL },
  ],
  championFlag: AlolaFlag.HallOfFame,
  congratulations: [
    { by: KUKUI, text: "alola.kukui.hallOfFame" },
    { by: LILLIE, text: "alola.lillie.hallOfFame" },
  ],
  rival: { ...HAU, won: "alola.hau.won", lost: "alola.hau.lost", site: "alola.hau.lanakila" },
  otherRivals: {
    ilima: companion("ilima", "alola.ilima.hauoli"),
    dexio: companion("dexio", "alola.dexio.heahea"),
    gladion: companion("gladion", "alola.gladion.route5"),
    kiawe: companion("kiawe", "alola.kiawe.royalAvenue"),
    plumeria: companion("plumeria", "alola.plumeria.akala"),
    guzma: companion("guzma", "alola.guzma.garden"),
    molayne: companion("molayne", "alola.molayne.hokulani"),
    anabel: companion("anabel", "alola.anabel.route8"),
    mina: companion("mina", "alola.mina.gauntlet"),
    nanu: companion("nanu", "alola.nanu.seafolk"),
    // Le premier Maître : la Ligue vient d'ouvrir, son fondateur tient le dernier siège.
    kukui: {
      ...companion("kukui", "alola.kukui.league"),
      champion: { intro: "alola.kukui.league", won: "alola.kukui.won" },
      starters: {
        rowlet: ["litten", "torracat", "incineroar"],
        litten: ["popplio", "brionne", "primarina"],
        popplio: ["rowlet", "dartrix", "decidueye"],
      },
    },
  },
  visits: [
    {
      id: "alola-pokedex",
      nodeId: "iki-town",
      label: "alola.visit.festival",
      before: pokedexLines(KUKUI, "alola.kukui.pokedex", "alola.kukui.pokedexOwned"),
      gives: {
        keyItems: [POKEDEX],
        items: { "poke-ball": 10 },
        flag: AlolaFlag.PokedexReceived,
        heals: true,
      },
      after: [
        { text: "alola.balls.got", obtained: true },
        { by: HALA, text: "alola.hala.festival" },
      ],
      rivalStepsIn: true,
    },
    {
      id: "alola-lab",
      nodeId: "alola-route-1-6",
      label: "alola.visit.lab",
      before: [
        { by: LILLIE, text: "alola.lillie.lab" },
        { by: LILLIE, text: "alola.lillie.nebby" },
        { by: KUKUI, text: "alola.kukui.challenge" },
      ],
      gives: { flag: AlolaFlag.LillieMet, heals: true },
      after: [{ text: "alola.amulet.got", obtained: true }],
    },
    {
      id: "alola-meadow",
      nodeId: "melemele-meadow",
      label: "alola.visit.meadow",
      needs: { rivalFought: HAU_ROUTE_3 },
      before: [
        { by: LILLIE, text: "alola.lillie.meadow" },
        { text: "alola.meadow.nebby" },
        { by: LILLIE, text: "alola.lillie.meadowThanks" },
      ],
      gives: { flag: AlolaFlag.NebbyFound, heals: true },
      after: [{ by: HAU, text: "alola.hau.meadow" }],
    },
    {
      id: "alola-breaches",
      nodeId: "heahea-city",
      label: "alola.visit.burnet",
      needs: { flag: AlolaFlag.TrialMallow, until: AlolaFlag.AltarAwake },
      before: [
        { by: KUKUI, text: "alola.kukui.burnet" },
        { by: LILLIE, text: "alola.lillie.altar" },
      ],
      gives: { flag: "alola-burnet-met", heals: true },
    },
    {
      id: "alola-aether-visit",
      nodeId: "aether-paradise",
      label: "alola.visit.aether",
      before: [
        { by: WICKE, text: "alola.wicke.hello" },
        { by: LUSAMINE, text: "alola.lusamine.hello" },
        { text: "alola.aether.tremor" },
      ],
      gives: { flag: AlolaFlag.AetherVisited, heals: true },
    },
    {
      id: "alola-acerola",
      nodeId: "aether-house",
      label: "alola.visit.aetherHouse",
      before: [
        { by: ACEROLA, text: "alola.acerola.hello" },
        { by: ACEROLA, text: "alola.acerola.trial" },
      ],
      gives: { flag: AlolaFlag.AcerolaMet, heals: true },
    },
    {
      id: "alola-lillie-taken",
      nodeId: "aether-house",
      label: "alola.visit.acerola",
      needs: { rivalFought: GLADION_HOUSE },
      before: [
        { by: ACEROLA, text: "alola.acerola.taken" },
        { by: GLADION, text: "alola.gladion.taken" },
        { by: NANU, text: "alola.nanu.taken" },
      ],
      gives: { flag: AlolaFlag.LillieTaken, heals: true },
    },
    {
      id: "alola-hapu-kahuna",
      nodeId: "ruins-of-hope",
      label: "alola.visit.hapu",
      before: [
        { by: HAPU, text: "alola.hapu.ruins" },
        { by: LILLIE, text: "alola.lillie.ruins" },
        { by: HAPU, text: "alola.hapu.flute" },
      ],
      gives: { flag: AlolaFlag.HapuKahuna, heals: true },
    },
    {
      id: "alola-flute",
      nodeId: "exeggutor-island",
      label: "alola.visit.flute",
      before: [{ by: LILLIE, text: "alola.lillie.rain" }],
      gives: { flag: AlolaFlag.FluteFound, heals: true },
      after: [{ text: "alola.flute.got", obtained: true }],
    },
    {
      id: "alola-altar",
      nodeId: "altar-of-the-sunne",
      label: "alola.visit.altar",
      before: [
        { by: LILLIE, text: "alola.lillie.flutes" },
        { text: "alola.altar.solgaleo" },
        { by: LILLIE, text: "alola.lillie.solgaleo" },
      ],
      gives: { flag: AlolaFlag.AltarAwake, heals: true },
    },
    {
      id: "alola-farewell",
      nodeId: "hauoli-city",
      label: "alola.visit.farewell",
      needs: CHAMPION,
      before: [
        { by: LILLIE, text: "alola.lillie.farewell" },
        { by: HAU, text: "alola.hau.farewell" },
      ],
      gives: { flag: "alola-farewell" },
    },
  ],
  shops: {
    everywhere: SHOP_ITEMS,
    // Les pierres se vendent chez Alyxia, à Konikoni.
    inTown: { "konikoni-city": [...EVOLUTION_ITEMS, ...LATE_ITEMS] },
  },
  // Le doyen Pectorius prête Tauros après sa grande épreuve.
  mount: { badge: "melemele-stamp" },
  rivalStages: [
    {
      nodeId: "iki-town",
      trainerPrefix: HAU_FESTIVAL,
      text: "alola.hau.festival",
      needs: { flag: AlolaFlag.PokedexReceived },
    },
    { nodeId: "hauoli-city", trainerPrefix: ILIMA_HAUOLI, text: "alola.ilima.hauoli" },
    { nodeId: "alola-route-3-2", trainerPrefix: HAU_ROUTE_3, text: "alola.hau.route3" },
    { nodeId: "heahea-city", trainerPrefix: DEXIO_HEAHEA, text: "alola.dexio.heahea" },
    { nodeId: "paniola-town", trainerPrefix: HAU_PANIOLA, text: "alola.hau.paniola" },
    { nodeId: "alola-route-5-1", trainerPrefix: GLADION_ROUTE_5, text: "alola.gladion.route5" },
    { nodeId: "akala-outskirts", trainerPrefix: PLUMERIA_AKALA, text: "alola.plumeria.akala" },
    {
      nodeId: "royal-avenue",
      trainerPrefix: KIAWE_ROYAL,
      text: "alola.kiawe.royalAvenue",
      needs: { badge: "akala-stamp" },
    },
    { nodeId: "malie-city", trainerPrefix: HAU_MALIE, text: "alola.hau.malie" },
    { nodeId: "malie-garden", trainerPrefix: GUZMA_GARDEN, text: "alola.guzma.garden" },
    { nodeId: "mount-hokulani", trainerPrefix: MOLAYNE_HOKULANI, text: "alola.molayne.hokulani" },
    {
      nodeId: "alola-route-15-1",
      trainerPrefix: PLUMERIA_ROUTE_15,
      text: "alola.plumeria.route15",
      needs: { flag: AlolaFlag.TrialAcerola },
    },
    {
      nodeId: "aether-house",
      trainerPrefix: GLADION_HOUSE,
      text: "alola.gladion.aetherHouse",
      needs: { flag: AlolaFlag.ShadyHouseCleared },
    },
    {
      nodeId: "mount-lanakila-base",
      trainerPrefix: GLADION_LANAKILA,
      text: "alola.gladion.lanakila",
    },
    { nodeId: "mount-lanakila-summit", trainerPrefix: HAU_LANAKILA, text: "alola.hau.lanakila" },
    {
      nodeId: "alola-route-8-1",
      trainerPrefix: ANABEL_ROUTE_8,
      text: "alola.anabel.route8",
      needs: CHAMPION,
    },
    {
      nodeId: "hauoli-city",
      trainerPrefix: GUZMA_HAUOLI,
      text: "alola.guzma.hauoli",
      needs: CHAMPION,
    },
    {
      nodeId: "poni-gauntlet",
      trainerPrefix: MINA_GAUNTLET,
      text: "alola.mina.gauntlet",
      needs: CHAMPION,
    },
    {
      nodeId: "ancient-poni-path",
      trainerPrefix: DEXIO_PONI,
      text: "alola.dexio.poni",
      needs: CHAMPION,
    },
    {
      nodeId: "seafolk-village",
      trainerPrefix: NANU_SEAFOLK,
      text: "alola.nanu.seafolk",
      needs: CHAMPION,
    },
  ],
  gymLocks: {
    "iki-town": { needs: { flag: AlolaFlag.NebbyFound }, reason: "alola.lock.hala" },
    "ruins-of-life": { needs: { rivalFought: PLUMERIA_AKALA }, reason: "alola.lock.olivia" },
    "malie-city": { needs: { flag: AlolaFlag.LillieTaken }, reason: "alola.lock.nanu" },
  },
  sites: [
    {
      id: "trial-ilima",
      nodeId: "verdant-cavern",
      label: "alola.site.ilima",
      reward: { flag: AlolaFlag.TrialIlima, text: "alola.reward.ilima" },
    },
    {
      id: "trial-lana",
      nodeId: "brooklet-hill",
      label: "alola.site.lana",
      reward: { flag: AlolaFlag.TrialLana, text: "alola.reward.lana" },
    },
    {
      id: "trial-kiawe",
      nodeId: "wela-volcano-park",
      label: "alola.site.kiawe",
      reward: { flag: AlolaFlag.TrialKiawe, text: "alola.reward.kiawe" },
    },
    {
      id: "trial-mallow",
      nodeId: "lush-jungle",
      label: "alola.site.mallow",
      reward: { flag: AlolaFlag.TrialMallow, text: "alola.reward.mallow" },
    },
    {
      id: "aether-breach",
      nodeId: "aether-paradise",
      label: "alola.site.breach",
      appears: { flag: AlolaFlag.AetherVisited },
      reward: { flag: AlolaFlag.BreachClosed, text: "alola.reward.breach" },
    },
    {
      id: "trial-sophocles",
      nodeId: "mount-hokulani",
      label: "alola.site.sophocles",
      lock: { needs: { rivalFought: MOLAYNE_HOKULANI }, reason: "alola.lock.sophocles" },
      reward: { flag: AlolaFlag.TrialSophocles, text: "alola.reward.sophocles" },
    },
    {
      id: "trial-acerola",
      nodeId: "thrifty-megamart",
      label: "alola.site.acerola",
      reward: { flag: AlolaFlag.TrialAcerola, text: "alola.reward.acerola" },
    },
    {
      id: "shady-house",
      nodeId: "po-town",
      label: "alola.site.shadyHouse",
      lock: { needs: { rivalFought: PLUMERIA_ROUTE_15 }, reason: "alola.lock.poTown" },
      reward: { flag: AlolaFlag.ShadyHouseCleared, text: "alola.reward.shadyHouse" },
    },
    {
      id: "aether-raid",
      nodeId: "aether-paradise",
      label: "alola.site.aetherRaid",
      appears: { badge: "ulaula-stamp" },
      reward: { flag: AlolaFlag.AetherRaid, text: "alola.reward.aetherRaid" },
    },
    {
      id: "trial-canyon",
      nodeId: "vast-poni-canyon",
      label: "alola.site.canyon",
      lock: { needs: { badge: "poni-stamp" }, reason: "alola.lock.canyon" },
      reward: { flag: AlolaFlag.TrialCanyon, text: "alola.reward.canyon" },
    },
    {
      id: "ultra-space",
      nodeId: "altar-of-the-sunne",
      label: "alola.site.ultraSpace",
      appears: { flag: AlolaFlag.AltarAwake },
      reward: { flag: AlolaFlag.UltraSpace, text: "alola.reward.ultraSpace" },
    },
    leagueSite({
      id: "alola-elite-four",
      nodeId: "pokemon-league",
      flag: AlolaFlag.HallOfFame,
      reason: "alola.lock.stamps",
      badgeCount: STAMP_COUNT,
    }),
  ],
  legends: [
    {
      species: "solgaleo",
      level: 55,
      nodeId: "altar-of-the-sunne",
      needs: { flag: AlolaFlag.UltraSpace },
    },
    // Celui de l'autre version : l'unique Cosmog ne donne que Solgaleo.
    { species: "lunala", level: 55, nodeId: "lake-of-the-sunne", needs: CHAMPION },
    tapu("tapu-koko", "ruins-of-conflict"),
    tapu("tapu-lele", "ruins-of-life"),
    tapu("tapu-bulu", "ruins-of-abundance"),
    tapu("tapu-fini", "ruins-of-hope"),
    hunted("nihilego", 55, "wela-volcano-park"),
    hunted("buzzwole", 65, "melemele-meadow"),
    hunted("xurkitree", 65, "lush-jungle"),
    hunted("kartana", 60, "alola-route-17-2"),
    hunted("guzzlord", 70, "resolution-cave"),
    hunted("necrozma", 75, "ten-carat-hill"),
    // Celles des autres versions.
    hunted("pheromosa", 60, "verdant-cavern"),
    hunted("celesteela", 65, "malie-garden"),
    hunted("stakataka", 60, "poni-grove"),
    hunted("blacephalon", 60, "poni-gauntlet"),
    hunted("poipole", 40, "lake-of-the-sunne"),
    // Les fabuleux de la génération, quand son Pokédex est complet (decision-1383).
    {
      species: "magearna",
      level: 50,
      nodeId: "ten-carat-hill",
      needs: { pokedex: PokedexGoal.Complete },
    },
    {
      species: "marshadow",
      level: 50,
      nodeId: "memorial-hill",
      needs: { pokedex: PokedexGoal.Complete },
    },
    {
      species: "zeraora",
      level: 50,
      nodeId: "blush-mountain",
      needs: { pokedex: PokedexGoal.Complete },
    },
    {
      species: "meltan",
      level: 50,
      nodeId: "mount-hokulani",
      needs: { pokedex: PokedexGoal.Complete },
    },
  ],
  gifts: [
    {
      id: "alola-eevee",
      nodeId: "paniola-ranch",
      label: "alola.gift.eevee.place",
      text: "alola.gift.eevee.text",
      choices: ["eevee"],
      level: 1,
    },
    {
      // Les fossiles de la Boutique de Konikoni, sans passer par l'objet.
      id: "alola-fossil",
      nodeId: "alola-route-8-2",
      label: "alola.gift.fossil.place",
      text: "alola.gift.fossil.text",
      choices: ["cranidos", "shieldon"],
      level: 15,
    },
    {
      id: "alola-porygon",
      nodeId: "aether-house",
      label: "alola.gift.porygon.place",
      text: "alola.gift.porygon.text",
      choices: ["porygon"],
      level: 30,
      needs: { flag: AlolaFlag.LillieTaken },
    },
    {
      id: "alola-aerodactyl",
      nodeId: "seafolk-village",
      label: "alola.gift.aerodactyl.place",
      text: "alola.gift.aerodactyl.text",
      choices: ["aerodactyl"],
      level: 40,
    },
    {
      id: "alola-type-null",
      nodeId: "aether-paradise",
      label: "alola.gift.typeNull.place",
      text: "alola.gift.typeNull.text",
      choices: ["type-null"],
      level: 40,
      needs: CHAMPION,
    },
    {
      id: "alola-cosmog",
      nodeId: "lake-of-the-sunne",
      label: "alola.gift.cosmog.place",
      text: "alola.gift.cosmog.text",
      choices: ["cosmog"],
      level: 5,
      needs: CHAMPION,
    },
  ],
  edgeLocks: [
    // Mele-Mele.
    {
      between: ["iki-town", "alola-route-1-1"],
      needs: { rivalFought: HAU_FESTIVAL },
      reason: "alola.lock.festival",
    },
    {
      between: ["iki-town", "ruins-of-conflict"],
      needs: CHAMPION,
      reason: "alola.lock.bridge",
    },
    {
      between: ["alola-route-1-1", "alola-route-3-6"],
      needs: { flag: AlolaFlag.TrialIlima },
      reason: "alola.lock.route3",
    },
    {
      between: ["alola-route-1-6", "alola-route-1-7"],
      needs: { flag: AlolaFlag.LillieMet },
      reason: "alola.lock.lab",
    },
    {
      between: ["alola-route-1-6", "ten-carat-hill"],
      needs: { badge: "melemele-stamp" },
      reason: "alola.lock.tenCarat",
    },
    {
      between: ["hauoli-city", "alola-route-2-1"],
      needs: { rivalFought: ILIMA_HAUOLI },
      reason: "alola.lock.route2",
    },
    {
      between: ["alola-route-2-5", "alola-route-3-1"],
      needs: { flag: AlolaFlag.TrialIlima },
      reason: "alola.lock.route3",
    },
    { between: ["hauoli-city", "melemele-sea"], ...NEEDS_LAPRAS },
    { between: ["seaward-cave", "kalae-bay"], ...NEEDS_LAPRAS },
    {
      between: ["hauoli-city", "heahea-city"],
      needs: { badge: "melemele-stamp" },
      reason: "alola.lock.boatAkala",
    },
    // Akala.
    {
      between: ["paniola-town", "alola-route-6-1"],
      needs: { flag: AlolaFlag.TrialLana },
      reason: "alola.lock.route6",
    },
    {
      between: ["alola-route-5-3", "alola-route-8-4"],
      needs: { flag: AlolaFlag.TrialKiawe },
      reason: "alola.lock.route8",
    },
    {
      between: ["alola-route-7-3", "alola-route-8-1"],
      needs: { flag: AlolaFlag.TrialKiawe },
      reason: "alola.lock.route8",
    },
    {
      between: ["alola-route-5-3", "lush-jungle"],
      needs: { flag: AlolaFlag.TrialKiawe },
      reason: "alola.lock.jungle",
    },
    {
      between: ["heahea-city", "alola-digletts-tunnel-north"],
      needs: { flag: AlolaFlag.TrialMallow },
      reason: "alola.lock.tunnel",
    },
    {
      between: ["heahea-city", "aether-paradise"],
      needs: { badge: "akala-stamp" },
      reason: "alola.lock.boatAether",
    },
    // Ula-Ula.
    {
      between: ["aether-paradise", "malie-city"],
      needs: { flag: AlolaFlag.BreachClosed },
      reason: "alola.lock.boatMalie",
    },
    {
      between: ["malie-city", "alola-route-10-1"],
      needs: { rivalFought: GUZMA_GARDEN },
      reason: "alola.lock.route10",
    },
    {
      between: ["malie-city", "alola-route-11-1"],
      needs: { flag: AlolaFlag.TrialSophocles },
      reason: "alola.lock.route11",
    },
    {
      between: ["haina-desert", "ruins-of-abundance"],
      needs: CHAMPION,
      reason: "alola.lock.desert",
    },
    {
      between: ["alola-route-14-2", "thrifty-megamart"],
      needs: { flag: AlolaFlag.AcerolaMet },
      reason: "alola.lock.megamart",
    },
    {
      between: ["alola-route-15-1", "alola-route-15-2"],
      needs: { rivalFought: PLUMERIA_ROUTE_15 },
      reason: "alola.lock.route15",
    },
    {
      between: ["malie-city", "seafolk-village"],
      needs: { flag: AlolaFlag.AetherRaid },
      reason: "alola.lock.boatPoni",
    },
    {
      between: ["tapu-village", "mount-lanakila-base"],
      needs: { flag: AlolaFlag.UltraSpace },
      reason: "alola.lock.lanakila",
    },
    // Poni.
    {
      between: ["seafolk-village", "exeggutor-island"],
      needs: { flag: AlolaFlag.HapuKahuna },
      reason: "alola.lock.exeggutor",
    },
    {
      between: ["ancient-poni-path", "vast-poni-canyon"],
      needs: { flag: AlolaFlag.FluteFound },
      reason: "alola.lock.canyonGate",
    },
    {
      between: ["vast-poni-canyon", "altar-of-the-sunne"],
      needs: { flag: AlolaFlag.TrialCanyon },
      reason: "alola.lock.altar",
    },
    { between: ["vast-poni-canyon", "poni-coast"], ...NEEDS_LEAGUE },
  ],
  questSteps: [
    flagStep(AlolaFlag.PokedexReceived, "iki-town"),
    rivalStep(HAU_FESTIVAL, "iki-town"),
    flagStep(AlolaFlag.LillieMet, "alola-route-1-6"),
    rivalStep(ILIMA_HAUOLI, "hauoli-city"),
    flagStep(AlolaFlag.TrialIlima, "verdant-cavern"),
    rivalStep(HAU_ROUTE_3, "alola-route-3-2"),
    flagStep(AlolaFlag.NebbyFound, "melemele-meadow"),
    badgeStep("leader-hala", "iki-town"),
    rivalStep(DEXIO_HEAHEA, "heahea-city"),
    rivalStep(HAU_PANIOLA, "paniola-town"),
    rivalStep(GLADION_ROUTE_5, "alola-route-5-1"),
    flagStep(AlolaFlag.TrialLana, "brooklet-hill"),
    flagStep(AlolaFlag.TrialKiawe, "wela-volcano-park"),
    flagStep(AlolaFlag.TrialMallow, "lush-jungle"),
    rivalStep(PLUMERIA_AKALA, "akala-outskirts"),
    badgeStep("leader-olivia", "ruins-of-life"),
    flagStep(AlolaFlag.AetherVisited, "aether-paradise"),
    flagStep(AlolaFlag.BreachClosed, "aether-paradise"),
    rivalStep(HAU_MALIE, "malie-city"),
    rivalStep(GUZMA_GARDEN, "malie-garden"),
    rivalStep(MOLAYNE_HOKULANI, "mount-hokulani"),
    flagStep(AlolaFlag.TrialSophocles, "mount-hokulani"),
    flagStep(AlolaFlag.AcerolaMet, "aether-house"),
    flagStep(AlolaFlag.TrialAcerola, "thrifty-megamart"),
    rivalStep(PLUMERIA_ROUTE_15, "alola-route-15-1"),
    flagStep(AlolaFlag.ShadyHouseCleared, "po-town"),
    rivalStep(GLADION_HOUSE, "aether-house"),
    flagStep(AlolaFlag.LillieTaken, "aether-house"),
    badgeStep("leader-nanu", "malie-city"),
    flagStep(AlolaFlag.AetherRaid, "aether-paradise"),
    flagStep(AlolaFlag.HapuKahuna, "ruins-of-hope"),
    flagStep(AlolaFlag.FluteFound, "exeggutor-island"),
    badgeStep("leader-hapu", "vast-poni-canyon"),
    flagStep(AlolaFlag.TrialCanyon, "vast-poni-canyon"),
    flagStep(AlolaFlag.AltarAwake, "altar-of-the-sunne"),
    flagStep(AlolaFlag.UltraSpace, "altar-of-the-sunne"),
    rivalStep(GLADION_LANAKILA, "mount-lanakila-base"),
    rivalStep(HAU_LANAKILA, "mount-lanakila-summit"),
    flagStep(AlolaFlag.HallOfFame, "pokemon-league"),
  ],
  placesWithoutSighting: [
    "ten-carat-hill",
    "melemele-sea",
    "hauoli-cemetery",
    "verdant-cavern",
    "kalae-bay",
    "hano-beach",
    "brooklet-hill",
    "lush-jungle",
    "wela-volcano-park",
    "malie-garden",
    "mount-hokulani",
    "blush-mountain",
    "thrifty-megamart",
    "exeggutor-island",
    "resolution-cave",
  ],
} as const satisfies RegionStory<string>;
