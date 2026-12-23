export { abilityHandlers } from "./abilities/ability-definitions";
export { type AdventureSpecies, adventureSpecies } from "./adventure/adventure-species";
export type { WildEncounterSlot } from "./adventure/kanto-encounters";
export { KANTO_ENCOUNTERS } from "./adventure/kanto-encounters";
export type { LevelEvolution } from "./adventure/kanto-evolutions";
export {
  ITEM_EVOLUTIONS,
  type ItemEvolution,
  itemEvolutionOf,
  LEVEL_EVOLUTIONS,
} from "./adventure/kanto-evolutions";
export type {
  AdventureTrainer,
  AdventureTrainerKind,
  AdventureTrainerMember,
} from "./adventure/kanto-trainers";
export { KANTO_TRAINERS } from "./adventure/kanto-trainers";
export { loadKantoWorldMap } from "./adventure/kanto-world-map";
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
export {
  getLocationName,
  getMoveName,
  getPokemonName,
  getTypeName,
  getUnitName,
  localizedText,
} from "./i18n/index";
export { itemHandlers } from "./items/item-definitions";
export type { GameData } from "./load-data";
export { loadAllPokemonTypes, loadData } from "./load-data";
export { pocArena, sandboxArena } from "./maps/index";
export type { OpSet } from "./op-sets/load-op-sets";
export { getAllOpSets, getOpSetsForPokemon } from "./op-sets/load-op-sets";
export { isFinalEvolutionStage } from "./playable/final-evolution-stage";
export { playablePokemon } from "./playable/playable-pokemon";
export type {
  PlayablePokemonCustom,
  PlayablePokemonEntry,
} from "./playable/playable-pokemon-entry";
export { strongestMoveId } from "./reveal/strongest-move";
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
export { getLegalMoves, initializeLearnsetResolver } from "./team/learnset-resolver";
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
