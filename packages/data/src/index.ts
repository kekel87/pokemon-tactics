export { abilityHandlers } from "./abilities/ability-definitions";
export {
  type AdventureRegion,
  AdventureRegionId,
  ALOLA_REGION,
  GALAR_REGION,
  HOENN_REGION,
  JOHTO_REGION,
  KALOS_REGION,
  KANTO_REGION,
  PALDEA_REGION,
  SINNOH_REGION,
  UNOVA_REGION,
} from "./adventure/adventure-region";
export {
  type AdventureSpecies,
  adventureSpecies,
  movesByLevel,
} from "./adventure/adventure-species";
export type {
  AdventureTrainer,
  AdventureTrainerKind,
  AdventureTrainerMember,
} from "./adventure/adventure-trainer";
export { AlolaFlag } from "./adventure/alola-story";
export { loadAlolaWorldMap } from "./adventure/alola-world-map";
export {
  type BattleSceneries,
  BattleScenery,
  battleSceneryException,
  battleSceneryPlace,
} from "./adventure/battle-scenery";
export { PERSONALITY_VALUES } from "./adventure/evolution-personality";
export { formMoveOf, formPartnerOf, formsOf } from "./adventure/form-changes";
export { GalarFlag } from "./adventure/galar-story";
export { loadGalarWorldMap } from "./adventure/galar-world-map";
export { HoennFlag } from "./adventure/hoenn-story";
export { HOENN_TRAINERS } from "./adventure/hoenn-trainers";
export { loadHoennWorldMap } from "./adventure/hoenn-world-map";
export type { LevelEvolution } from "./adventure/johto-evolutions";
export { JohtoFlag } from "./adventure/johto-story";
export { JOHTO_TRAINERS } from "./adventure/johto-trainers";
export { loadJohtoWorldMap } from "./adventure/johto-world-map";
export { KalosFlag } from "./adventure/kalos-story";
export { loadKalosWorldMap } from "./adventure/kalos-world-map";
export { KANTO_ENCOUNTERS } from "./adventure/kanto-encounters";
export {
  hasPersonality,
  ITEM_EVOLUTIONS,
  type ItemEvolution,
  itemEvolutionOf,
  LEVEL_EVOLUTIONS,
  levelEvolutionOf,
} from "./adventure/kanto-evolutions";
export { KantoFlag, KantoKeyItem } from "./adventure/kanto-story";
export { KANTO_TRAINERS } from "./adventure/kanto-trainers";
export { loadKantoWorldMap } from "./adventure/kanto-world-map";
export { MACHINE_OF_BADGE } from "./adventure/leader-machines";
export { PaldeaFlag } from "./adventure/paldea-story";
export { loadPaldeaWorldMap } from "./adventure/paldea-world-map";
export type { PokedexFacts } from "./adventure/pokedex-facts";
export { evolutionFamily, pokedexFacts } from "./adventure/pokedex-facts";
export {
  BICYCLE,
  badgesOf,
  capturedFlag,
  type EdgeLock,
  facesStarter,
  flagOfLegend,
  type Gift,
  type Legend,
  legendFlag,
  MEGA_RING,
  MEGA_RING_SCENE,
  type MountSpecies,
  type OtherRival,
  onRoute,
  openQuestSteps,
  PokedexGoal,
  type QuestGoal,
  type QuestStep,
  type RegionRival,
  type RegionStory,
  type RegionWording,
  type RivalStage,
  type SpokenLine,
  type StoryCondition,
  type StoryGain,
  type StoryLock,
  type StoryPerson,
  type StorySite,
  type StoryVisit,
} from "./adventure/region-story";
export { SHOP_MACHINES } from "./adventure/shop-machines";
export { SinnohFlag } from "./adventure/sinnoh-story";
export { SINNOH_TRAINERS } from "./adventure/sinnoh-trainers";
export { loadSinnohWorldMap } from "./adventure/sinnoh-world-map";
export {
  allTrainerDefinitions,
  personIdOf,
  TRAINER_CHARACTERS,
  TRAINER_DEFINITION_PREFIX,
  TRAINER_PORTRAIT_PREFIX,
  type TrainerCharacter,
  trainerCharacterFor,
  trainerDefinition,
} from "./adventure/trainer-characters";
export { UnovaFlag } from "./adventure/unova-story";
export { loadUnovaWorldMap } from "./adventure/unova-world-map";
export type { WildEncounterSlot } from "./adventure/wild-encounter";
export * from "./custom-map/index";
export {
  getLocationName,
  getMoveName,
  getPokemonName,
  getPokemonNameParts,
  getTrainerName,
  getTrainerPeople,
  getTypeName,
  getUnitName,
  localizedText,
} from "./i18n/index";
export { itemHandlers } from "./items/item-definitions";
export type { GameData } from "./load-data";
export { loadAllPokemonTypes, loadData } from "./load-data";
export { getSpeciesId } from "./loaders/reference-index";
export { pocArena, sandboxArena } from "./maps/index";
export type { OpSet } from "./op-sets/load-op-sets";
export { getAllOpSets, getOpSetsForPokemon, OpSetRole } from "./op-sets/load-op-sets";
export { BATTLE_FORMS, getBattleFormName } from "./playable/battle-forms";
export { isFinalEvolutionStage } from "./playable/final-evolution-stage";
export type { HeldItemForm } from "./playable/held-item-form";
export {
  HELD_ITEM_FORMS,
  lockedHeldItemIds,
  resolveHeldItemForm,
  resolveHeldItemFormMoves,
} from "./playable/held-item-forms";
export type { MegaForm, MegaStoneRank } from "./playable/mega-stones";
export {
  getCurrentUnitName,
  getMegaHolderId,
  getMegaName,
  isMegaForm,
  lockedMegaStones,
  MEGA_DEFINITIONS,
  MEGA_STONES,
  megaEvolutionWith,
  megaStoneRank,
} from "./playable/mega-stones";
export { playablePokemon } from "./playable/playable-pokemon";
export type {
  PlayablePokemonCustom,
  PlayablePokemonEntry,
} from "./playable/playable-pokemon-entry";
export { strongestMoveId } from "./reveal/strongest-move";
export { getBattleAbility } from "./team/battle-ability";
export type {
  CatalogAbility,
  CatalogItem,
  CatalogMove,
  CatalogPokemonAbilities,
  TeamBuilderRegistry,
} from "./team/index";
export {
  buildTeamBuilderRegistry,
  getCatalogAbilities,
  getCatalogItems,
  getCatalogMoves,
  getPokemonAbilities,
  isAbilityImplemented,
  isItemImplemented,
  isMoveImplemented,
  isPokemonImplemented,
} from "./team/index";
export {
  type AbilitySlot,
  abilitySlotsOf,
  getLegalAbilities,
  getLegalMoves,
  getSpecialMoves,
} from "./team/learnset-resolver";
export type {
  DecorationObject,
  ElevationLayer,
  ParseResult,
  TiledGidDecoded,
  TiledMap,
  TiledMapValidation,
  TiledTileset,
} from "./tiled/index";
export {
  DecorationKind,
  decodeTiledGid,
  parseTiledMap,
  REQUIRED_TEAM_COUNTS,
  validateTiledMap,
} from "./tiled/index";
export { typeChart } from "./type-chart";
