import { badgeStep, flagStep, legendFlag, type RegionStory } from "./region-story";

/**
 * La trame de Johto (plan 322), de Bourg Geon à la Ligue : celle de HeartGold, réduite à ses verrous.
 * Un joueur peut arriver de Kanto avec ses objets clés : tout ce que Johto fait gagner est donc un drapeau à
 * elle, jamais un objet clé de Kanto.
 */
export const JohtoFlag = {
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
const BADGE_COUNT_FOR_LEAGUE = 8;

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

export const JOHTO_STORY = {
  starters: ["chikorita", "cyndaquil", "totodile"],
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
  championFlag: JohtoFlag.HallOfFame,
  // L'Œuf Mystère de M. Pokémon, à rapporter au Prof. Orme.
  errand: {
    receive: { nodeId: "route-30-3", flag: JohtoFlag.EggReceived },
    deliver: { nodeId: "new-bark-town", flag: JohtoFlag.EggDelivered },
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
    {
      id: "johto-elite-four",
      nodeId: "indigo-plateau",
      label: "johto.site.eliteFour",
      lock: { needs: { badgeCount: BADGE_COUNT_FOR_LEAGUE }, reason: "johto.lock.badges" },
      reward: { flag: JohtoFlag.HallOfFame, text: "johto.reward.hallOfFame" },
    },
  ],
  // Niveaux de HeartGold. Raikou, Entei, Suicune et Celebi ne sont pas là (plan 322).
  legends: [
    {
      species: "sudowoodo",
      level: 20,
      nodeId: "route-36-2",
      needs: { badge: "plain-badge" },
    },
    {
      species: "lapras",
      level: 20,
      nodeId: "union-cave-2",
      needs: { flag: JohtoFlag.UnionCaveDepths },
    },
    { species: "gyarados", level: 30, nodeId: "lake-of-rage" },
    {
      species: "ho-oh",
      level: 45,
      nodeId: "bell-tower",
      needs: { flag: JohtoFlag.KimonoGirlsBeaten },
    },
    {
      species: "lugia",
      level: 70,
      nodeId: "whirl-islands",
      needs: { flag: JohtoFlag.HallOfFame },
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
