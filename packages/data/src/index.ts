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
  getPokemonNameParts,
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
export type { MegaForm } from "./playable/mega-stones";
export {
  getMegaHolderId,
  getMegaName,
  isMegaForm,
  lockedMegaStones,
  MEGA_DEFINITIONS,
  MEGA_STONES,
  megaEvolutionWith,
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
export { getLegalAbilities, getLegalMoves } from "./team/learnset-resolver";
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
