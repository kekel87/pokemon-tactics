import type { WorldMap } from "@pokemon-tactic/core";
import { ADDED_WILDS, withAddedWilds } from "./added-encounters";
import type { AdventureTrainer } from "./adventure-trainer";
import { ALOLA_ENCOUNTERS } from "./alola-encounters";
import { ALOLA_STORY } from "./alola-story";
import { ALOLA_TRAINERS } from "./alola-trainers";
import { loadAlolaWorldMap } from "./alola-world-map";
import {
  ALOLA_SCENERIES,
  type BattleSceneries,
  GALAR_SCENERIES,
  HOENN_SCENERIES,
  JOHTO_SCENERIES,
  KALOS_SCENERIES,
  KANTO_SCENERIES,
  PALDEA_SCENERIES,
  SINNOH_SCENERIES,
  UNOVA_SCENERIES,
} from "./battle-scenery";
import { GALAR_ENCOUNTERS } from "./galar-encounters";
import { GALAR_STORY } from "./galar-story";
import { GALAR_TRAINERS } from "./galar-trainers";
import { loadGalarWorldMap } from "./galar-world-map";
import { withHabitatStones } from "./habitat-mega-stones";
import { HOENN_ENCOUNTERS } from "./hoenn-encounters";
import { HOENN_STORY } from "./hoenn-story";
import { HOENN_TRAINERS } from "./hoenn-trainers";
import { loadHoennWorldMap } from "./hoenn-world-map";
import { JOHTO_ENCOUNTERS } from "./johto-encounters";
import { JOHTO_STORY } from "./johto-story";
import { JOHTO_TRAINERS } from "./johto-trainers";
import { loadJohtoWorldMap } from "./johto-world-map";
import { KALOS_ENCOUNTERS } from "./kalos-encounters";
import { KALOS_STORY } from "./kalos-story";
import { KALOS_TRAINERS } from "./kalos-trainers";
import { loadKalosWorldMap } from "./kalos-world-map";
import { KANTO_ENCOUNTERS } from "./kanto-encounters";
import { KANTO_STORY } from "./kanto-story";
import { KANTO_TRAINERS } from "./kanto-trainers";
import { loadKantoWorldMap } from "./kanto-world-map";
import { PALDEA_ENCOUNTERS } from "./paldea-encounters";
import { PALDEA_STORY } from "./paldea-story";
import { PALDEA_TRAINERS } from "./paldea-trainers";
import { loadPaldeaWorldMap } from "./paldea-world-map";
import type { RegionStory } from "./region-story";
import { SINNOH_ENCOUNTERS } from "./sinnoh-encounters";
import { SINNOH_STORY } from "./sinnoh-story";
import { SINNOH_TRAINERS } from "./sinnoh-trainers";
import { loadSinnohWorldMap } from "./sinnoh-world-map";
import { UNOVA_ENCOUNTERS } from "./unova-encounters";
import { UNOVA_STORY } from "./unova-story";
import { UNOVA_TRAINERS } from "./unova-trainers";
import { loadUnovaWorldMap } from "./unova-world-map";
import type { WildEncounterSlot } from "./wild-encounter";

export const AdventureRegionId = {
  Kanto: "kanto",
  Johto: "johto",
  Hoenn: "hoenn",
  Sinnoh: "sinnoh",
  Unova: "unova",
  Kalos: "kalos",
  Alola: "alola",
  Galar: "galar",
  Paldea: "paldea",
} as const;
export type AdventureRegionId = (typeof AdventureRegionId)[keyof typeof AdventureRegionId];

/**
 * Une région de l'Aventure : ses données et sa trame (plan 322). `Text` : la clé des textes affichés.
 * Les nœuds partagés (Plateau Indigo, Route Victoire) gardent le même id d'une région à l'autre : leurs
 * dresseurs et leurs sauvages se lisent donc toujours dans la région en cours.
 */
export interface AdventureRegion<Text extends string> {
  readonly id: AdventureRegionId;
  readonly name: Text;
  /** Pistes de combat (`music-track-table.ts`) ; les sauvages et le rival ont les mêmes partout. */
  readonly music: { readonly trainer: string; readonly leader: string };
  readonly trainers: readonly AdventureTrainer[];
  /** Par nœud de la carte. */
  readonly encounters: Readonly<Record<string, readonly WildEncounterSlot[]>>;
  /** Les décors de combat qui sortent de l'ordinaire. */
  readonly battleSceneries: BattleSceneries;
  readonly story: RegionStory<Text>;
  readonly loadWorldMap: () => Promise<WorldMap>;
}

const KANTO_WILDS = withAddedWilds(KANTO_ENCOUNTERS, ADDED_WILDS.kanto);
const JOHTO_WILDS = withAddedWilds(JOHTO_ENCOUNTERS, ADDED_WILDS.johto);
const HOENN_WILDS = withAddedWilds(HOENN_ENCOUNTERS, ADDED_WILDS.hoenn);
const SINNOH_WILDS = withAddedWilds(SINNOH_ENCOUNTERS, ADDED_WILDS.sinnoh);
const UNOVA_WILDS = withAddedWilds(UNOVA_ENCOUNTERS, ADDED_WILDS.unova);
const KALOS_WILDS = withAddedWilds(KALOS_ENCOUNTERS, ADDED_WILDS.kalos);
const ALOLA_WILDS = withAddedWilds(ALOLA_ENCOUNTERS, ADDED_WILDS.alola);
const GALAR_WILDS = withAddedWilds(GALAR_ENCOUNTERS, ADDED_WILDS.galar);
const PALDEA_WILDS = withAddedWilds(PALDEA_ENCOUNTERS, ADDED_WILDS.paldea);

export const KANTO_REGION = {
  id: AdventureRegionId.Kanto,
  name: "region.kanto",
  music: { trainer: "hgss-kanto-trainer", leader: "bw2-kanto-gym-leader" },
  trainers: KANTO_TRAINERS,
  encounters: KANTO_WILDS,
  battleSceneries: KANTO_SCENERIES,
  story: withHabitatStones(AdventureRegionId.Kanto, KANTO_STORY, KANTO_WILDS),
  loadWorldMap: loadKantoWorldMap,
} as const satisfies AdventureRegion<string>;

export const JOHTO_REGION = {
  id: AdventureRegionId.Johto,
  name: "region.johto",
  // Aucun thème de champion de Johto dans le paquet : celui de Kanto en attendant.
  music: { trainer: "hgss-johto-trainer", leader: "bw2-kanto-gym-leader" },
  trainers: JOHTO_TRAINERS,
  encounters: JOHTO_WILDS,
  battleSceneries: JOHTO_SCENERIES,
  story: withHabitatStones(AdventureRegionId.Johto, JOHTO_STORY, JOHTO_WILDS),
  loadWorldMap: loadJohtoWorldMap,
} as const satisfies AdventureRegion<string>;

export const HOENN_REGION = {
  id: AdventureRegionId.Hoenn,
  name: "region.hoenn",
  // Aucun thème de champion de Hoenn dans le paquet : celui de Kanto en attendant.
  music: { trainer: "oras-trainer", leader: "bw2-kanto-gym-leader" },
  trainers: HOENN_TRAINERS,
  encounters: HOENN_WILDS,
  battleSceneries: HOENN_SCENERIES,
  story: withHabitatStones(AdventureRegionId.Hoenn, HOENN_STORY, HOENN_WILDS),
  loadWorldMap: loadHoennWorldMap,
} as const satisfies AdventureRegion<string>;

export const SINNOH_REGION = {
  id: AdventureRegionId.Sinnoh,
  name: "region.sinnoh",
  // Aucun thème de champion de Sinnoh dans le paquet : celui de Kanto en attendant.
  music: { trainer: "dpp-trainer", leader: "bw2-kanto-gym-leader" },
  trainers: SINNOH_TRAINERS,
  encounters: SINNOH_WILDS,
  battleSceneries: SINNOH_SCENERIES,
  story: withHabitatStones(AdventureRegionId.Sinnoh, SINNOH_STORY, SINNOH_WILDS),
  loadWorldMap: loadSinnohWorldMap,
} as const satisfies AdventureRegion<string>;

export const UNOVA_REGION = {
  id: AdventureRegionId.Unova,
  name: "region.unova",
  // Aucun thème de champion d'Unys dans le paquet : celui de Kanto en attendant.
  music: { trainer: "bw-trainer", leader: "bw2-kanto-gym-leader" },
  trainers: UNOVA_TRAINERS,
  encounters: UNOVA_WILDS,
  battleSceneries: UNOVA_SCENERIES,
  story: withHabitatStones(AdventureRegionId.Unova, UNOVA_STORY, UNOVA_WILDS),
  loadWorldMap: loadUnovaWorldMap,
} as const satisfies AdventureRegion<string>;

export const KALOS_REGION = {
  id: AdventureRegionId.Kalos,
  name: "region.kalos",
  music: { trainer: "xy-trainer", leader: "xy-gym" },
  trainers: KALOS_TRAINERS,
  encounters: KALOS_WILDS,
  battleSceneries: KALOS_SCENERIES,
  story: KALOS_STORY,
  loadWorldMap: loadKalosWorldMap,
} as const satisfies AdventureRegion<string>;

export const ALOLA_REGION = {
  id: AdventureRegionId.Alola,
  name: "region.alola",
  music: { trainer: "sm-trainer", leader: "sm-elite" },
  trainers: ALOLA_TRAINERS,
  encounters: ALOLA_WILDS,
  battleSceneries: ALOLA_SCENERIES,
  story: withHabitatStones(AdventureRegionId.Alola, ALOLA_STORY, ALOLA_WILDS),
  loadWorldMap: loadAlolaWorldMap,
} as const satisfies AdventureRegion<string>;

export const GALAR_REGION = {
  id: AdventureRegionId.Galar,
  name: "region.galar",
  music: { trainer: "swsh-champion", leader: "swsh-champion" },
  trainers: GALAR_TRAINERS,
  encounters: GALAR_WILDS,
  battleSceneries: GALAR_SCENERIES,
  story: withHabitatStones(AdventureRegionId.Galar, GALAR_STORY, GALAR_WILDS),
  loadWorldMap: loadGalarWorldMap,
} as const satisfies AdventureRegion<string>;

export const PALDEA_REGION = {
  id: AdventureRegionId.Paldea,
  name: "region.paldea",
  music: { trainer: "sv-gym", leader: "sv-gym" },
  trainers: PALDEA_TRAINERS,
  encounters: PALDEA_WILDS,
  battleSceneries: PALDEA_SCENERIES,
  story: withHabitatStones(AdventureRegionId.Paldea, PALDEA_STORY, PALDEA_WILDS),
  loadWorldMap: loadPaldeaWorldMap,
} as const satisfies AdventureRegion<string>;
