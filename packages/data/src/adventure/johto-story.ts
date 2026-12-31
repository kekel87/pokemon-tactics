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
  type StoryPerson,
} from "./region-story";
import { EVOLUTION_ITEMS, LATE_ITEMS, SHOP_ITEMS } from "./shop-items";
import { TRAINER_CHARACTERS } from "./trainer-characters";

/**
 * La trame de Johto (plan 322), de Bourg Geon à la Ligue : celle de HeartGold, réduite à ses verrous.
 * Un joueur peut arriver de Kanto avec ses objets clés : tout ce que Johto fait gagner est donc un drapeau à
 * elle, jamais un objet clé de Kanto.
 */
export const JohtoFlag = {
  IntroDone: "johto-intro-done",
  EggReceived: "johto-egg-received",
  EggDelivered: "johto-egg-delivered",
  SproutTowerCleared: "johto-sprout-tower",
  SlowpokeWellFreed: "johto-slowpoke-well",
  UnionCaveDepths: "johto-union-cave-depths",
  TunnelExplored: "johto-goldenrod-tunnel",
  BurnedTowerCleared: "johto-burned-tower",
  Surf: "johto-surf",
  LighthouseClimbed: "johto-lighthouse",
  MortarExplored: "johto-mt-mortar",
  MortarDepths: "johto-mt-mortar-depths",
  HideoutCleared: "johto-mahogany-hideout",
  BasementKey: "johto-basement-key",
  CardKey: "johto-card-key",
  RadioTowerFreed: "johto-radio-tower-freed",
  DragonsDenPassed: "johto-dragons-den",
  KimonoGirlsBeaten: "johto-kimono-girls",
  HallOfFame: "johto-hall-of-fame",
} as const;

const BADGE_COUNT_FOR_ROCKET = 7;

const NEEDS_SURF = {
  needs: { flag: JohtoFlag.Surf, badge: "fog-badge" },
  reason: "johto.lock.surf",
} as const;
const NEEDS_WATERFALL = {
  needs: { badge: "rising-badge" },
  reason: "johto.lock.waterfall",
} as const;
/** L'arbre bizarre de la Route 36 ; la Carapuce à O se gagne avec le badge de Blanche. */
const SUDOWOODO = { needs: { badge: "plain-badge" }, reason: "johto.lock.sudowoodo" } as const;
/** Des rebords : dans le jeu, ces routes ne font que descendre d'Ébènelle. */
const LEDGES = { needs: { flag: JohtoFlag.RadioTowerFreed }, reason: "johto.lock.ledges" } as const;

const ELM = { portrait: "elm", name: "person.elm" } as const satisfies StoryPerson<string>;
// Showdown n'a pas de portrait de M. Pokémon : celui du gentleman.
const MR_POKEMON = {
  portrait: "gentleman",
  name: "person.mrPokemon",
} as const satisfies StoryPerson<string>;
const OAK = { portrait: "oak", name: "person.oak" } as const satisfies StoryPerson<string>;
const SILVER = {
  portrait: TRAINER_CHARACTERS.silver.portrait,
  name: "person.silver",
} as const satisfies StoryPerson<string>;

/** L'Œuf Mystère de M. Pokémon, à rapporter au Prof. Orme : la seule clé de Johto qui se rend. */
const MYSTERY_EGG = "mystery-egg";

export const JOHTO_STORY = {
  home: "new-bark-town",
  gateway: "indigo-plateau",
  intro: {
    doneFlag: JohtoFlag.IntroDone,
    hello: [
      { by: ELM, text: "johto.elm.hello" },
      { by: ELM, text: "johto.elm.me" },
      { by: ELM, text: "johto.elm.world" },
    ],
    askName: { by: ELM, text: "johto.elm.askName" },
    beforeChoice: [{ by: ELM, text: "johto.elm.errand" }],
    choose: { by: ELM, text: "johto.elm.choose" },
    confirm: { by: ELM, text: "johto.elm.confirm" },
    end: [
      { by: ELM, text: "starter.lesson" },
      { by: ELM, text: "johto.elm.go" },
    ],
    champion: {
      hello: [{ by: ELM, text: "johto.elm.champion" }],
      end: [{ by: ELM, text: "johto.elm.go" }],
    },
  },
  // Pas de combat au labo dans ce jeu : le rival, à Ville Griotte, est le premier dresseur affronté.
  tutorialTrainer: "johto-rival-cherrygrove",
  // Comme dans HeartGold : Joey et Mikey s'affrontent entre eux jusqu'au retour de l'œuf.
  trainersWaitFor: {
    "route-30-1": { flag: JohtoFlag.EggDelivered },
    "route-30-2": { flag: JohtoFlag.EggDelivered },
    "route-30-3": { flag: JohtoFlag.EggDelivered },
  },
  starters: ["chikorita", "cyndaquil", "totodile"],
  professor: { by: ELM, nodeId: "new-bark-town" },
  rivalStarters: {
    chikorita: ["cyndaquil", "quilava", "typhlosion"],
    cyndaquil: ["totodile", "croconaw", "feraligatr"],
    totodile: ["chikorita", "bayleef", "meganium"],
  },
  badgeOfLeader: {
    "leader-falkner": "zephyr-badge",
    "leader-bugsy": "hive-badge",
    "leader-whitney": "plain-badge",
    "leader-morty": "fog-badge",
    "leader-chuck": "storm-badge",
    "leader-jasmine": "mineral-badge",
    "leader-pryce": "glacier-badge",
    "leader-clair": "rising-badge",
  },
  // HeartGold : pret/pokeheartgold `da82c9d3`, `src/battle/battle_controller_player.c`.
  obedience: [
    { badge: "zephyr-badge", level: 20 },
    { badge: "hive-badge", level: 30 },
    { badge: "fog-badge", level: 50 },
    { badge: "mineral-badge", level: 70 },
    { badge: "rising-badge", level: MAX_LEVEL },
  ],
  championFlag: JohtoFlag.HallOfFame,
  congratulations: [{ by: OAK, text: "oak.hallOfFame" }],
  rival: {
    ...SILVER,
    won: "johto.rival.won",
    lost: "johto.rival.lost",
    site: "johto.rival.site",
  },
  visits: [
    {
      id: "mystery-egg",
      nodeId: "route-30-3",
      label: "johto.visit.mrPokemon",
      before: [
        { by: MR_POKEMON, text: "johto.mrPokemon.egg" },
        { text: "johto.egg.got", obtained: true },
        ...pokedexLines(OAK, "johto.oak.pokedex", "johto.oak.pokedexOwned"),
        { by: MR_POKEMON, text: "johto.mrPokemon.rest" },
      ],
      gives: {
        keyItems: [MYSTERY_EGG, POKEDEX],
        flag: JohtoFlag.EggReceived,
        heals: true,
      },
    },
    {
      id: "mystery-egg-delivery",
      nodeId: "new-bark-town",
      label: "johto.visit.elmLab",
      needs: { flag: JohtoFlag.EggReceived },
      before: [{ by: ELM, text: "johto.elm.egg" }],
      gives: { takes: MYSTERY_EGG, items: { "poke-ball": 5 }, flag: JohtoFlag.EggDelivered },
      after: [
        { text: "balls.got", obtained: true },
        { by: ELM, text: "johto.elm.gyms" },
      ],
    },
    bikeShop({
      id: "johto-bicycle",
      nodeId: "goldenrod-city",
      text: "johto.ride.shop",
    }),
  ],
  // Le Centre Commercial de Doublonville tient lieu de celui de Céladopole ; la suite après le Repaire Rocket.
  shops: {
    everywhere: SHOP_ITEMS,
    inTown: {
      "goldenrod-city": EVOLUTION_ITEMS,
      "mahogany-town": LATE_ITEMS,
      "blackthorn-city": LATE_ITEMS,
      "indigo-plateau": LATE_ITEMS,
    },
  },
  rivalStages: [
    {
      nodeId: "cherrygrove-city",
      trainerPrefix: "johto-rival-cherrygrove",
      text: "johto.rival.cherrygrove",
      needs: { flag: JohtoFlag.EggReceived },
    },
    {
      nodeId: "azalea-town",
      trainerPrefix: "johto-rival-azalea",
      text: "johto.rival.azalea",
      needs: { flag: JohtoFlag.SlowpokeWellFreed },
    },
    {
      nodeId: "victory-road-2",
      trainerPrefix: "johto-rival-victory-road",
      text: "johto.rival.victoryRoad",
    },
  ],
  gymLocks: {
    "violet-city": {
      needs: { flag: JohtoFlag.SproutTowerCleared },
      reason: "johto.lock.gymSprout",
    },
    "azalea-town": {
      needs: { flag: JohtoFlag.SlowpokeWellFreed },
      reason: "johto.lock.gymSlowpoke",
    },
    "ecruteak-city": {
      needs: { flag: JohtoFlag.BurnedTowerCleared },
      reason: "johto.lock.gymBurnedTower",
    },
    // Jasmine veille sur Pharamp : le médicament vient d'Irisia, et Chuck est battu en chemin.
    "olivine-city": { needs: { badge: "storm-badge" }, reason: "johto.lock.gymMedicine" },
    "mahogany-town": {
      needs: { flag: JohtoFlag.HideoutCleared },
      reason: "johto.lock.gymRocket",
    },
    "blackthorn-city": {
      needs: { flag: JohtoFlag.RadioTowerFreed },
      reason: "johto.lock.gymClair",
    },
  },
  sites: [
    {
      id: "sprout-tower",
      nodeId: "sprout-tower",
      label: "johto.site.sproutTower",
      reward: { flag: JohtoFlag.SproutTowerCleared, text: "johto.reward.sproutTower" },
    },
    {
      id: "union-cave-depths",
      nodeId: "union-cave-2",
      label: "johto.site.unionCaveDepths",
      lock: NEEDS_SURF,
      reward: { flag: JohtoFlag.UnionCaveDepths, text: "johto.reward.unionCaveDepths" },
    },
    {
      id: "slowpoke-well",
      nodeId: "slowpoke-well",
      label: "johto.site.slowpokeWell",
      reward: { flag: JohtoFlag.SlowpokeWellFreed, text: "johto.reward.slowpokeWell" },
    },
    {
      id: "goldenrod-tunnel",
      nodeId: "goldenrod-city",
      label: "johto.site.goldenrodTunnel",
      reward: { flag: JohtoFlag.TunnelExplored, text: "johto.reward.goldenrodTunnel" },
    },
    {
      id: "burned-tower",
      nodeId: "burned-tower",
      label: "johto.site.burnedTower",
      reward: { flag: JohtoFlag.BurnedTowerCleared, text: "johto.reward.burnedTower" },
    },
    {
      id: "dance-theater",
      nodeId: "ecruteak-city",
      label: "johto.site.danceTheater",
      reward: { flag: JohtoFlag.Surf, text: "johto.reward.surf" },
    },
    {
      id: "lighthouse",
      nodeId: "lighthouse",
      label: "johto.site.lighthouse",
      reward: { flag: JohtoFlag.LighthouseClimbed, text: "johto.reward.lighthouse" },
    },
    {
      id: "mt-mortar",
      nodeId: "mt-mortar",
      label: "johto.site.mtMortar",
      reward: { flag: JohtoFlag.MortarExplored, text: "johto.reward.mtMortar" },
    },
    {
      id: "mt-mortar-depths",
      nodeId: "mt-mortar",
      label: "johto.site.mtMortarDepths",
      lock: NEEDS_WATERFALL,
      reward: { flag: JohtoFlag.MortarDepths, text: "johto.reward.mtMortarDepths" },
    },
    {
      id: "mahogany-hideout",
      nodeId: "mahogany-town",
      label: "johto.site.mahoganyHideout",
      lock: { needs: { flag: legendFlag("gyarados") }, reason: "johto.lock.hideout" },
      reward: { flag: JohtoFlag.HideoutCleared, text: "johto.reward.mahoganyHideout" },
    },
    {
      id: "radio-tower",
      nodeId: "radio-tower",
      label: "johto.site.radioTower",
      lock: { needs: { badgeCount: BADGE_COUNT_FOR_ROCKET }, reason: "johto.lock.radioTower" },
      reward: { flag: JohtoFlag.BasementKey, text: "johto.reward.basementKey" },
    },
    {
      id: "goldenrod-warehouse",
      nodeId: "goldenrod-city",
      label: "johto.site.goldenrodWarehouse",
      lock: { needs: { flag: JohtoFlag.BasementKey }, reason: "johto.lock.warehouse" },
      reward: { flag: JohtoFlag.CardKey, text: "johto.reward.cardKey" },
    },
    {
      id: "radio-tower-top",
      nodeId: "radio-tower",
      label: "johto.site.radioTowerTop",
      lock: { needs: { flag: JohtoFlag.CardKey }, reason: "johto.lock.radioTowerTop" },
      reward: { flag: JohtoFlag.RadioTowerFreed, text: "johto.reward.radioTower" },
    },
    {
      // Dans le jeu, la Master Ball vient du Prof. Orme une fois tous les badges gagnés : elle est remise ici.
      id: "dragons-den",
      nodeId: "dragons-den",
      label: "johto.site.dragonsDen",
      reward: {
        flag: JohtoFlag.DragonsDenPassed,
        item: "master-ball",
        text: "johto.reward.dragonsDen",
      },
    },
    {
      id: "kimono-girls",
      nodeId: "ecruteak-city",
      label: "johto.site.kimonoGirls",
      lock: { needs: { badge: "rising-badge" }, reason: "johto.lock.kimonoGirls" },
      reward: { flag: JohtoFlag.KimonoGirlsBeaten, text: "johto.reward.kimonoGirls" },
    },
    leagueSite({
      id: "johto-elite-four",
      nodeId: "indigo-plateau",
      flag: JohtoFlag.HallOfFame,
      reason: "johto.lock.badges",
    }),
  ],
  // Niveaux de HeartGold. Raikou, Entei, Suicune et Celebi ne sont pas là (plan 322).
  legends: [
    {
      species: "sudowoodo",
      level: 20,
      plain: true,
      nodeId: "route-36-2",
      needs: { badge: "plain-badge" },
    },
    {
      species: "lapras",
      level: 20,
      plain: true,
      nodeId: "union-cave-2",
      needs: { flag: JohtoFlag.UnionCaveDepths },
    },
    { species: "gyarados", level: 30, plain: true, nodeId: "lake-of-rage" },
    {
      species: "ho-oh",
      level: 45,
      plain: true,
      nodeId: "bell-tower",
      needs: { flag: JohtoFlag.KimonoGirlsBeaten },
    },
    {
      species: "lugia",
      level: 70,
      nodeId: "whirl-islands",
      needs: { flag: JohtoFlag.HallOfFame },
    },
    // Dans le jeu ils parcourent la région depuis la Tour Cendrée : ici chacun attend sur une route où on le croise.
    { species: "raikou", level: 50, nodeId: "route-38-2", needs: { flag: JohtoFlag.HallOfFame } },
    { species: "entei", level: 50, nodeId: "route-44-1", needs: { flag: JohtoFlag.HallOfFame } },
    { species: "suicune", level: 50, nodeId: "route-42-1", needs: { flag: JohtoFlag.HallOfFame } },
    // Les fabuleux de la génération, quand son Pokédex est complet (decision-1383).
    {
      species: "celebi",
      level: 30,
      nodeId: "ilex-forest-2",
      needs: { pokedex: PokedexGoal.Complete },
    },
  ],
  gifts: [
    {
      // Un œuf dans le jeu : il éclot tout de suite, l'Aventure n'a pas d'œufs.
      id: "togepi",
      nodeId: "violet-city",
      label: "johto.gift.togepi.place",
      text: "johto.gift.togepi.text",
      choices: ["togepi"],
      level: 5,
      needs: { badge: "zephyr-badge" },
    },
    {
      id: "johto-eevee",
      nodeId: "goldenrod-city",
      label: "johto.gift.eevee.place",
      text: "johto.gift.eevee.text",
      choices: ["eevee"],
      level: 5,
      needs: { flag: JohtoFlag.BurnedTowerCleared },
    },
    {
      id: "tyrogue",
      nodeId: "mt-mortar",
      label: "johto.gift.tyrogue.place",
      text: "johto.gift.tyrogue.text",
      choices: ["tyrogue"],
      level: 10,
      needs: { flag: JohtoFlag.MortarDepths },
    },
    {
      id: "dratini",
      nodeId: "dragons-den",
      label: "johto.gift.dratini.place",
      text: "johto.gift.dratini.text",
      choices: ["dratini"],
      level: 15,
      needs: { flag: JohtoFlag.DragonsDenPassed },
    },
  ],
  edgeLocks: [
    {
      between: ["route-30-3", "route-31-1"],
      needs: { flag: JohtoFlag.EggDelivered },
      reason: "johto.lock.egg",
    },
    {
      between: ["violet-city", "route-32-1"],
      needs: { badge: "zephyr-badge" },
      reason: "johto.lock.zephyr",
    },
    // La CS Coupe est donnée à Écorcia, et le badge de Hector permet de s'en servir.
    {
      between: ["azalea-town", "ilex-forest-east"],
      needs: { badge: "hive-badge" },
      reason: "johto.lock.cut",
    },
    { between: ["route-36-2", "route-36-3"], ...SUDOWOODO },
    { between: ["route-36-2", "route-37-1"], ...SUDOWOODO },
    {
      between: ["ecruteak-city", "bell-tower"],
      needs: { badge: "fog-badge" },
      reason: "johto.lock.bellTower",
    },
    // Les sauvages et le dresseur des Ruines ont le niveau de Rosalia, pas celui de la Route 32.
    { between: ["route-32-2", "ruins-of-alph"], ...NEEDS_SURF },
    { between: ["route-40-1", "route-40-2"], ...NEEDS_SURF },
    { between: ["route-41-3", "cianwood-city"], ...NEEDS_SURF },
    {
      between: ["route-41-2", "whirl-islands"],
      needs: { badge: "glacier-badge" },
      reason: "johto.lock.whirlpool",
    },
    { between: ["route-42-1", "route-42-2"], ...NEEDS_SURF },
    {
      between: ["mahogany-town", "route-44-1"],
      needs: { flag: JohtoFlag.RadioTowerFreed },
      reason: "johto.lock.route44",
    },
    { between: ["dark-cave-2", "dark-cave-east"], ...NEEDS_SURF },
    { between: ["blackthorn-city", "route-45-1"], ...LEDGES },
    { between: ["route-46-1", "route-46-2"], ...LEDGES },
    {
      between: ["blackthorn-city", "dragons-den"],
      needs: { badge: "rising-badge" },
      reason: "johto.lock.dragonsDen",
    },
    { between: ["new-bark-town", "route-27-1"], ...NEEDS_SURF },
    { between: ["tohjo-falls-west", "tohjo-falls-2"], ...NEEDS_WATERFALL },
    {
      between: ["route-26-7", "victory-road-south"],
      needs: { badgeCount: BADGE_COUNT_FOR_LEAGUE },
      reason: "johto.lock.badges",
    },
  ],
  questSteps: [
    flagStep(JohtoFlag.EggReceived, "route-30-3"),
    flagStep(JohtoFlag.EggDelivered, "new-bark-town"),
    flagStep(JohtoFlag.SproutTowerCleared, "sprout-tower"),
    badgeStep("leader-falkner", "violet-city"),
    flagStep(JohtoFlag.SlowpokeWellFreed, "slowpoke-well"),
    badgeStep("leader-bugsy", "azalea-town"),
    badgeStep("leader-whitney", "goldenrod-city"),
    flagStep(JohtoFlag.BurnedTowerCleared, "burned-tower"),
    flagStep(JohtoFlag.Surf, "ecruteak-city"),
    badgeStep("leader-morty", "ecruteak-city"),
    flagStep(JohtoFlag.LighthouseClimbed, "lighthouse"),
    badgeStep("leader-chuck", "cianwood-city"),
    badgeStep("leader-jasmine", "olivine-city"),
    flagStep(legendFlag("gyarados"), "lake-of-rage"),
    flagStep(JohtoFlag.HideoutCleared, "mahogany-town"),
    badgeStep("leader-pryce", "mahogany-town"),
    flagStep(JohtoFlag.BasementKey, "radio-tower"),
    flagStep(JohtoFlag.CardKey, "goldenrod-city"),
    flagStep(JohtoFlag.RadioTowerFreed, "radio-tower"),
    badgeStep("leader-clair", "blackthorn-city"),
    flagStep(JohtoFlag.DragonsDenPassed, "dragons-den"),
    flagStep(JohtoFlag.KimonoGirlsBeaten, "ecruteak-city"),
    flagStep(legendFlag("ho-oh"), "bell-tower"),
    flagStep(JohtoFlag.HallOfFame, "indigo-plateau"),
    flagStep(legendFlag("lugia"), "whirl-islands"),
  ],
  placesWithoutSighting: [
    "sprout-tower",
    "ruins-of-alph",
    "slowpoke-well",
    "burned-tower",
    "bell-tower",
    "mt-mortar",
    "lake-of-rage",
    "whirl-islands",
    "dragons-den",
  ],
} as const satisfies RegionStory<string>;
