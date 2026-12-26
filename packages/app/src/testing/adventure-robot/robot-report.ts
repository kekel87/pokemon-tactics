import { AdventureItemId } from "@pokemon-tactic/core";
import {
  type AdventureRegion,
  AlolaFlag,
  badgesOf,
  GalarFlag,
  getLocationName,
  getMegaName,
  getPokemonName,
  HoennFlag,
  JohtoFlag,
  KalosFlag,
  legendFlag,
  PaldeaFlag,
  type QuestGoal,
  SinnohFlag,
  UnovaFlag,
} from "@pokemon-tactic/data";
import type { AdventureEncounter } from "../../adventure/campaign/adventure-combat";
import type { AdventureSave } from "../../adventure/campaign/adventure-save";
import { hasFlag } from "../../adventure/campaign/adventure-store";
import { badgeOfLeader, regionOf } from "../../adventure/story/regions";
import {
  badgeName,
  itemName,
  type StoryKey,
  story as text,
} from "../../adventure/story/story-text";
import {
  Flag,
  facesPlayer,
  giftFlag,
  siteCleared,
  visitDone,
} from "../../adventure/story/storyline";

/** Ce que le robot a vu de quelqu'un posé sur la carte (plan 337). */
export interface CharacterRecord {
  /** Fois où il était posé à trois étapes ou moins. */
  near: number;
  /** Fois où Red a atteint son étape. */
  met: number;
  battles: number;
  losses: number;
}

/** Ce que coûte une étape de la trame. */
export interface StageRecord {
  readonly label: string;
  trainerBattles: number;
  wildBattles: number;
  /** Combats cherchés après une défaite, pour monter de niveau. */
  trainingBattles: number;
  /** Adversaire → défaites. */
  losses: Record<string, number>;
  captures: number;
  /** Tours du combat le plus long. */
  longestBattle: number;
  /** Attaques perdues par désobéissance. */
  ignoredOrders: number;
  /** Combats où cette Méga est apparue, d'un camp ou de l'autre. */
  megas: Record<string, number>;
  /** À la fin de l'étape. */
  levels: number[];
  money: number;
}

/** Un combat, pour les mesures d'équilibre : une ligne du fichier de `--fights`. */
export interface FightRecord {
  readonly nodeId: string;
  readonly kind: AdventureEncounter["kind"] | "training";
  /** Ids des dresseurs, ou espèces sauvages. */
  readonly foes: readonly string[];
  /** Badges de la région en cours. */
  readonly badges: number;
  readonly foeLevels: readonly number[];
  /** Toute l'équipe, à l'entrée du combat. */
  readonly teamLevels: readonly number[];
  /** Les mêmes, dans le même ordre : qui s'est battu, et qui tenait debout à la fin pour gagner l'expérience. */
  readonly members: readonly MemberRecord[];
  /** Part des PV de l'équipe à l'entrée du combat, de 0 à 1. */
  readonly health: number;
  readonly won: boolean;
  readonly stalled: boolean;
  /** Tours d'un combattant, tous camps confondus. */
  readonly turns: number;
  readonly potions: number;
  readonly ignoredOrders: number;
  /** Ce que l'équipe y gagne : qui monte, évolue ou se voit proposer des attaques. */
  growth: readonly GrowthRecord[];
}

export interface MemberRecord {
  readonly uid: string;
  readonly fielded: boolean;
  readonly standing: boolean;
}

export interface GrowthRecord {
  readonly uid: string;
  readonly from: { readonly species: string; readonly level: number };
  readonly to: { readonly species: string; readonly level: number };
  readonly offered: readonly string[];
}

export interface RunReport {
  readonly region: AdventureRegion<StoryKey>;
  /** Badge ou drapeau où la partie s'arrête ; sans lui, la fin de la trame. */
  readonly until?: string;
  readonly starter: string;
  readonly seed: number;
  readonly stages: StageRecord[];
  readonly fights: FightRecord[];
  /** Le but est atteint. */
  finished: boolean;
  /** Pourquoi la partie s'arrête avant d'avoir tout ramassé, ou `null`. */
  stop: string | null;
  /** Constat → nombre de fois. */
  readonly findings: Map<string, number>;
  /** Par `MapCharacter.id`. */
  readonly characters: Map<string, CharacterRecord>;
  /** Ce que la partie n'a jamais donné, une fois la trame finie. */
  missing: string[];
  team: string;
  battles: number;
}

export function newStage(label: string): StageRecord {
  return {
    label,
    trainerBattles: 0,
    wildBattles: 0,
    trainingBattles: 0,
    losses: {},
    captures: 0,
    longestBattle: 0,
    ignoredOrders: 0,
    megas: {},
    levels: [],
    money: 0,
  };
}

const FLAG_LABELS: Readonly<Record<string, string>> = {
  [Flag.ParcelReceived]: "Colis reçu",
  [Flag.ParcelDelivered]: "Colis livré",
  [Flag.BikeVoucher]: "Bon pour une Bicyclette",
  [Flag.SafariExplored]: "Parc Safari",
  [Flag.SilphFreed]: "Sylphe SARL",
  [Flag.HallOfFame]: "Ligue Pokémon",
  [JohtoFlag.EggReceived]: "Œuf Mystère reçu",
  [JohtoFlag.EggDelivered]: "Œuf Mystère livré",
  [JohtoFlag.Surf]: "CS Surf",
  [JohtoFlag.HideoutCleared]: "Repaire Rocket",
  [JohtoFlag.BasementKey]: "Clé Sous-Sol",
  [JohtoFlag.CardKey]: "Carte Magnétique",
  [JohtoFlag.KimonoGirlsBeaten]: "Kimonos",
  [JohtoFlag.HallOfFame]: "Ligue Pokémon",
  [HoennFlag.PokedexReceived]: "Pokédex",
  [HoennFlag.DevonPartsSaved]: "Pack Devon",
  [HoennFlag.LetterReceived]: "Lettre reçue",
  [HoennFlag.BrineyBoat]: "Bateau de M. Marco",
  [HoennFlag.LetterDelivered]: "Lettre livrée",
  [HoennFlag.MuseumFreed]: "Musée Océanographique",
  [HoennFlag.DevonPartsDelivered]: "Pack Devon livré",
  [HoennFlag.WallyMauville]: "Timmy à Lavandia",
  [HoennFlag.MeteoriteStolen]: "Site Météore",
  [HoennFlag.ChimneyFreed]: "Mont Chimnée",
  [HoennFlag.GoGoggles]: "Lunettes Sable",
  [HoennFlag.Surf]: "Surf",
  [HoennFlag.WeatherFreed]: "Centre Météo",
  [HoennFlag.DevonScope]: "Devon Scope",
  [HoennFlag.MagmaEmblem]: "Sceau Magma",
  [HoennFlag.MagmaHideoutCleared]: "Planque Magma",
  [HoennFlag.SubmarineStolen]: "Port de Poivressel",
  [HoennFlag.AquaHideoutCleared]: "Planque Aqua",
  [HoennFlag.SpaceCenterFreed]: "Centre Spatial",
  [HoennFlag.Dive]: "CS Plongée",
  [HoennFlag.TitansSeen]: "Groudon et Kyogre",
  [HoennFlag.WallaceMet]: "Marc à la Grotte Origine",
  [HoennFlag.RayquazaAwake]: "Éveil de Rayquaza",
  [HoennFlag.SootopolisSaved]: "Atalanopolis sauvée",
  [HoennFlag.WallyVictoryRoad]: "Timmy, Route Victoire",
  [HoennFlag.HallOfFame]: "Ligue Pokémon",
  [HoennFlag.WeatherReport]: "Relevés météo",
  [UnovaFlag.PokedexReceived]: "Pokédex",
  [UnovaFlag.AccumulaSpeech]: "Discours d'Arabelle",
  [UnovaFlag.FennelMet]: "Oryse",
  [UnovaFlag.DreamyardFreed]: "Vestiges du Rêve",
  [UnovaFlag.WellspringFreed]: "Veine Souterraine",
  [UnovaFlag.PinwheelFreed]: "Forêt d'Empoigne",
  [UnovaFlag.CasteliaFreed]: "Repaire de Volucité",
  [UnovaFlag.NimbasaFreed]: "Pension de Méanville",
  [UnovaFlag.ClayMet]: "Bardane",
  [UnovaFlag.ColdStorageFreed]: "Hangar Frigorifique",
  [UnovaFlag.BellRung]: "Tour des Cieux",
  [UnovaFlag.Surf]: "CS Surf",
  [UnovaFlag.DragonspiralFreed]: "Tour Dragospire",
  [UnovaFlag.RelicCastleFreed]: "Château Enfoui",
  [UnovaFlag.LightStone]: "Galet Blanc",
  [UnovaFlag.DragonLegend]: "Légende des dragons",
  [UnovaFlag.HallOfFame]: "Ligue Pokémon",
  [KalosFlag.PokedexReceived]: "Pokédex",
  [KalosFlag.SycamoreMet]: "Prof. Platane",
  [KalosFlag.LysandreMet]: "Lysandre",
  [KalosFlag.GlitteringFreed]: "Grotte Étincelante",
  [KalosFlag.MegaScene]: "Tour Maîtrise",
  [KalosFlag.Surf]: "CS Surf",
  [KalosFlag.PowerPlantFreed]: "Centrale de Kalos",
  [KalosFlag.BallFactoryFreed]: "Usine de Poké Balls",
  [KalosFlag.FrostCavernFreed]: "Caverne Gelée",
  [KalosFlag.FlareBroadcast]: "Message de Lysandre",
  [KalosFlag.LabsCleared]: "Labos Lysandre",
  [KalosFlag.HeadquartersCleared]: "Repaire Team Flare",
  [KalosFlag.WulfricMet]: "Urup",
  [KalosFlag.HallOfFame]: "Ligue Pokémon",
  [PaldeaFlag.KoraidonMet]: "Koraidon",
  [PaldeaFlag.GateCleared]: "Sbires devant l'école",
  [PaldeaFlag.TreasureHunt]: "Chasse aux trésors",
  [PaldeaFlag.WalletReturned]: "Portefeuille de Kombu",
  [GalarFlag.WealdSeen]: "Forêt de Sleepwood",
  [GalarFlag.PokedexReceived]: "Pokédex",
  [GalarFlag.Endorsed]: "Lettre de Recommandation",
  [GalarFlag.InnCleared]: "Hôtel de Motorby",
  [GalarFlag.Ceremony]: "Cérémonie",
  [GalarFlag.Bike]: "Bicyclette",
  [GalarFlag.RoseMet]: "Dîner avec Shehroz",
  [GalarFlag.VaultSeen]: "Salle du trésor",
  [GalarFlag.NoiseHeard]: "Bruit à la fresque",
  [GalarFlag.HeroBath]: "Bain des Héros",
  [GalarFlag.MuralSeen]: "Fresque",
  [GalarFlag.WaterBike]: "Bicyclette sur l'eau",
  [GalarFlag.SpikemuthOpen]: "Smashings",
  [GalarFlag.SemifinalsWon]: "Demi-finales",
  [GalarFlag.TowerCleared]: "Shehroz Tower",
  [GalarFlag.FinalsWon]: "Tournoi des Champions",
  [GalarFlag.HeroesCalled]: "Épée et bouclier",
  [GalarFlag.RoseStopped]: "Centrale de Kickenham",
  [GalarFlag.HallOfFame]: "Tarak",
  [AlolaFlag.PokedexReceived]: "Pokédex",
  [AlolaFlag.LillieMet]: "Lilie",
  [AlolaFlag.TrialIlima]: "Épreuve d'Althéo",
  [AlolaFlag.NebbyFound]: "Doudou",
  [AlolaFlag.TrialLana]: "Épreuve de Néphie",
  [AlolaFlag.TrialKiawe]: "Épreuve de Kiawe",
  [AlolaFlag.TrialMallow]: "Épreuve de Barbara",
  [AlolaFlag.AetherVisited]: "Paradis Æther",
  [AlolaFlag.BreachClosed]: "Zéroïd",
  [AlolaFlag.TrialSophocles]: "Épreuve de Chrys",
  [AlolaFlag.AcerolaMet]: "Margie",
  [AlolaFlag.TrialAcerola]: "Épreuve de Margie",
  [AlolaFlag.ShadyHouseCleared]: "Manoir Chelou",
  [AlolaFlag.LillieTaken]: "Lilie enlevée",
  [AlolaFlag.AetherRaid]: "Assaut du Paradis Æther",
  [AlolaFlag.HapuKahuna]: "Paulie",
  [AlolaFlag.FluteFound]: "Flûte du Soleil",
  [AlolaFlag.TrialCanyon]: "Épreuve du Grand Canyon",
  [AlolaFlag.AltarAwake]: "Autel du Soleil",
  [AlolaFlag.UltraSpace]: "Ultra-Dimension",
  [AlolaFlag.HallOfFame]: "Ligue Pokémon",
  [SinnohFlag.LakeVerity]: "Lac Vérité",
  [SinnohFlag.PokedexReceived]: "Pokédex",
  [SinnohFlag.RoarkFound]: "Pierrick à la mine",
  [SinnohFlag.JubilifeFreed]: "Sbires à Féli-Cité",
  [SinnohFlag.WorksKey]: "Clé Centrale",
  [SinnohFlag.EternaStatue]: "Statue de Vestigion",
  [SinnohFlag.EternaBuildingFreed]: "Centre Galaxie",
  [SinnohFlag.CyrusCoronet]: "Hélio au Mt Couronné",
  [SinnohFlag.WarehouseFreed]: "Pokédex d'Aurore",
  [SinnohFlag.SecretMedicine]: "Potion Secrète",
  [SinnohFlag.Surf]: "Hélio à Célestia",
  [SinnohFlag.LakeValorFreed]: "Lac Courage",
  [SinnohFlag.LakeVerityFreed]: "Mars au Lac Vérité",
  [SinnohFlag.LakeAcuity]: "Lac Savoir",
  [SinnohFlag.HeadquartersFreed]: "QG de Voilaroc",
  [SinnohFlag.SpearPillar]: "Colonnes Lances",
  [SinnohFlag.VolknerMet]: "Tanguy au phare",
  [SinnohFlag.StarkMountain]: "Mont Abrupt",
};

function flagLabel(region: AdventureRegion<StoryKey>, flag: string): string {
  const legend = region.story.legends.find(({ species }) => legendFlag(species) === flag);
  const site = region.story.sites.find(({ id, reward }) => (reward.flag ?? id) === flag);
  return (
    FLAG_LABELS[flag] ??
    (legend && getPokemonName(legend.species, "fr")) ??
    (site && getLocationName(site.nodeId, "fr")) ??
    flag
  );
}

/** Le but de la partie, en clair : le badge ou le drapeau demandé, sinon la dernière étape de la trame. */
export function runGoal({ region, until }: Pick<RunReport, "region" | "until">): string {
  if (until !== undefined) {
    return badgesOf(region.story).includes(until) ? badgeName(until) : flagLabel(region, until);
  }
  const last = region.story.questSteps.at(-1);
  return last === undefined ? "" : goalLabel(region, last.goal);
}

export function goalLabel(region: AdventureRegion<StoryKey>, goal: QuestGoal): string {
  switch (goal.kind) {
    case "badge":
      return badgeName(badgeOfLeader(goal.leaderId) ?? goal.leaderId);
    case "key":
      return itemName(goal.item);
    case "flag":
      return flagLabel(region, goal.flag);
    case "rival":
      return "Combat du rival";
  }
}

/** Récompenses, objets, dons, légendaires et dresseurs que la partie n'a jamais croisés. */
export function neverGiven(save: AdventureSave, offered: ReadonlySet<string>): string[] {
  const { trainers, story } = regionOf(save);
  const missing: string[] = [];
  const leaders = trainers.filter(
    (trainer) => trainer.id in story.badgeOfLeader && facesPlayer(save, trainer),
  );
  for (const [leader, badge] of Object.entries(story.badgeOfLeader)) {
    if (leaders.some(({ id }) => id === leader) && !save.badges.includes(badge)) {
      missing.push(`${badgeName(badge)} (${leader})`);
    }
  }
  const taken = new Set(story.visits.map(({ gives }) => gives.takes));
  const keyItems = [
    ...story.visits.flatMap(({ gives }) => gives.keyItems ?? []),
    ...story.sites.flatMap(({ reward }) => reward.keyItem ?? []),
  ].filter((item) => !taken.has(item));
  for (const item of keyItems) {
    if (!save.keyItems.includes(item)) {
      missing.push(itemName(item));
    }
  }
  for (const site of story.sites) {
    if (!siteCleared(save, site)) {
      missing.push(`récompense de « ${site.id} »`);
    }
  }
  for (const visit of story.visits) {
    if (!visitDone(save, visit)) {
      missing.push(`visite « ${visit.id} » (${visit.nodeId})`);
    }
  }
  for (const item of Object.values(AdventureItemId)) {
    if (!offered.has(item)) {
      missing.push(`${itemName(item)}, ni vendu ni donné`);
    }
  }
  for (const gift of story.gifts) {
    if (!hasFlag(save, giftFlag(gift))) {
      missing.push(`don « ${gift.id} » (${gift.nodeId})`);
    }
  }
  for (const { species } of story.legends) {
    if (!hasFlag(save, legendFlag(species))) {
      missing.push(`rencontre de ${getPokemonName(species, "fr")}`);
    }
  }
  const standing = trainers.filter(
    (trainer) => !save.defeatedTrainers.includes(trainer.id) && facesPlayer(save, trainer),
  );
  if (standing.length > 0) {
    const who = standing.map((trainer) => `${trainer.name}, ${trainer.site ?? trainer.nodeId}`);
    missing.push(`${standing.length} dresseur(s) jamais battu(s) (${who.join(" ; ")})`);
  }
  return missing;
}

const pad = (value: string | number, width: number): string => String(value).padStart(width);

export function formatRun(run: RunReport): string {
  const lines = [
    `=== ${getPokemonName(run.starter, "fr")}, graine ${run.seed} : ${
      run.finished
        ? run.until === undefined
          ? `${text(run.region.name)} terminé`
          : `${runGoal(run)} atteint`
        : "ARRÊTÉ"
    }, ${run.battles} combats ===`,
  ];
  if (run.stop !== null) {
    lines.push(`Arrêt${run.finished ? ` après ${runGoal(run)}` : ""} : ${run.stop}`);
  }
  lines.push(
    `${"Étape".padEnd(20)} dress. sauv. entr. capt. défaites niveaux       argent  tours max`,
  );
  for (const stage of run.stages) {
    const lost = Object.values(stage.losses).reduce((sum, count) => sum + count, 0);
    const levels =
      stage.levels.length === 0
        ? "-"
        : `${Math.min(...stage.levels)}-${Math.max(...stage.levels)} (${stage.levels.length})`;
    lines.push(
      [
        stage.label.padEnd(20),
        pad(stage.trainerBattles, 6),
        pad(stage.wildBattles, 5),
        pad(stage.trainingBattles, 5),
        pad(stage.captures, 5),
        pad(lost, 8),
        levels.padEnd(13),
        pad(stage.money, 7),
        pad(stage.longestBattle, 10),
      ].join(" "),
    );
  }
  const losses = run.stages.flatMap((stage) => Object.entries(stage.losses));
  if (losses.length > 0) {
    lines.push(`Défaites : ${losses.map(([foe, count]) => `${foe} ×${count}`).join(", ")}`);
  }
  const disobeyed = run.stages.filter((stage) => stage.ignoredOrders > 0);
  if (disobeyed.length > 0) {
    lines.push(
      `Ordres ignorés : ${disobeyed.map((stage) => `${stage.label} ${stage.ignoredOrders}`).join(", ")}`,
    );
  }
  const megas = new Map<string, number>();
  for (const [id, count] of run.stages.flatMap((stage) => Object.entries(stage.megas))) {
    megas.set(id, (megas.get(id) ?? 0) + count);
  }
  if (megas.size > 0) {
    const named = [...megas].map(([id, count]) => `${getMegaName(id, "fr") ?? id} ×${count}`);
    lines.push(`Méga-Évolutions : ${named.join(", ")}`);
  }
  for (const [id, { near, met, battles, losses }] of run.characters) {
    lines.push(
      `Sur la carte, ${id} : ${near} fois à portée, ${met} sur la route, ${battles} combats, ${losses} défaites`,
    );
  }
  lines.push(`Équipe : ${run.team}`);
  if (run.missing.length > 0) {
    lines.push("Jamais donné ni croisé :", ...run.missing.map((entry) => `  - ${entry}`));
  }
  lines.push(
    run.findings.size === 0
      ? "Constats : aucun par les contrôles du robot, non exhaustif."
      : "Constats :",
    ...[...run.findings].map(([text, count]) => `  - ${text}${count > 1 ? ` (×${count})` : ""}`),
  );
  return lines.join("\n");
}
