import type {
  AdventureBattleState,
  BattleFormatRules,
  Direction,
  HeldItemId,
  MapDefinition,
  MoveDefinition,
  Nature,
  PlacementEntry,
  PlacementTeam,
  PokemonDefinition,
  PokemonGender,
  PokemonInstance,
  StatSpread,
  TileState,
} from "@pokemon-tactic/core";
import {
  type AbilityHandlerRegistry,
  BattleEngine,
  type BattleForm,
  type BattleState,
  buildBattleForms,
  computeCombatStats,
  computeMovement,
  createPrng,
  DEFAULT_BATTLE_LEVEL,
  type HeldItemHandlerRegistry,
  type MegaEvolution,
  PlacementMode,
  PlacementPhase,
  PlayerController,
  PlayerId,
  type PokemonType,
  rollGender,
  rollNature,
  StatName,
  TurnPipeline,
  validateBattleData,
  validateMapDefinition,
  Weather,
} from "@pokemon-tactic/core";
import {
  allTrainerDefinitions,
  BATTLE_FORMS,
  getBattleAbility,
  loadData,
  lockedHeldItemIds,
  lockedMegaStones,
  megaEvolutionWith,
  pocArena,
  resolveHeldItemForm,
  resolveHeldItemFormMoves,
  typeChart,
} from "@pokemon-tactic/data";

const ZERO_STAT_STAGES = {
  [StatName.Hp]: 0,
  [StatName.Attack]: 0,
  [StatName.Defense]: 0,
  [StatName.SpAttack]: 0,
  [StatName.SpDefense]: 0,
  [StatName.Speed]: 0,
  [StatName.Accuracy]: 0,
  [StatName.Evasion]: 0,
};

interface CreateInstanceOverrides {
  level?: number;
  gender?: PokemonGender;
  nature?: Nature;
  heldItemId?: HeldItemId;
  statSpread?: StatSpread;
  moveIds?: readonly string[];
  abilityId?: string;
  lockedHeldItemIds?: HeldItemId[];
  /** What it may turn into during the battle (`BATTLE_FORMS`). */
  battleFormDefinitions?: readonly PokemonDefinition[];
  /** What the stone it holds may turn it into, and that Mega. */
  mega?: { evolution: MegaEvolution; definition: PokemonDefinition };
}

function createPokemonInstance(
  definition: PokemonDefinition,
  playerId: PlayerId,
  instanceId: string,
  position: { x: number; y: number },
  orientation: Direction,
  rng: () => number,
  overrides: CreateInstanceOverrides = {},
): PokemonInstance {
  const movepoolHead = definition.movepool.slice(0, 4);
  const activeMoveIds =
    overrides.moveIds && overrides.moveIds.length > 0 ? [...overrides.moveIds] : movepoolHead;
  const gender = overrides.gender ?? rollGender(definition.genderRatio, rng);
  const nature = overrides.nature ?? rollNature(rng);
  const level = overrides.level ?? DEFAULT_BATTLE_LEVEL;
  // Échouer fort plutôt que produire des statistiques absurdes en silence : le niveau traverse
  // depuis un JSON non validé, et c'est le premier champ de cette forme dont une valeur folle
  // change les DÉGÂTS. Un `0` ou un `"30"` texte y arriverait sans un mot.
  if (!Number.isInteger(level) || level < 1 || level > 100) {
    throw new Error(
      `Niveau invalide pour ${instanceId} : ${String(level)} (attendu : entier de 1 à 100)`,
    );
  }
  const combatStats = computeCombatStats(definition.baseStats, level, nature, overrides.statSpread);
  const abilityId = overrides.abilityId ?? definition.abilityId;
  // Only the Mega brings a talent of its own; its holder takes back the one it came with at its K.O.
  const formDefinitions = [
    { ...definition, ownAbilityId: overrides.mega ? abilityId : undefined },
    ...(overrides.battleFormDefinitions ?? []),
    ...(overrides.mega
      ? [
          {
            ...overrides.mega.definition,
            ownAbilityId: overrides.mega.definition.abilityId,
          },
        ]
      : []),
  ];
  const battleForms: BattleForm[] =
    formDefinitions.length > 1
      ? buildBattleForms(formDefinitions, level, nature, overrides.statSpread)
      : [];
  return {
    id: instanceId,
    definitionId: definition.id,
    playerId,
    level,
    currentHp: combatStats.hp,
    maxHp: combatStats.hp,
    baseStats: { ...definition.baseStats },
    combatStats,
    weight: definition.weight,
    derivedStats: {
      movement: computeMovement(definition.baseStats.speed, 0),
      jump: 1,
      initiative: combatStats.speed,
    },
    statStages: { ...ZERO_STAT_STAGES },
    statusEffects: [],
    position,
    orientation,
    moveIds: activeMoveIds,
    activeDefense: null,
    lastEndureAtAction: null,
    toxicCounter: 0,
    volatileStatuses: [],
    recharging: false,
    gender,
    nature,
    ...(overrides.statSpread ? { statSpread: overrides.statSpread } : {}),
    ...(abilityId ? { abilityId } : {}),
    ...(overrides.heldItemId ? { heldItemId: overrides.heldItemId } : {}),
    ...(overrides.lockedHeldItemIds && overrides.lockedHeldItemIds.length > 0
      ? { lockedHeldItemIds: overrides.lockedHeldItemIds }
      : {}),
    ...(battleForms.length > 0 ? { battleForms } : {}),
    ...(overrides.mega ? { megaEvolution: overrides.mega.evolution } : {}),
  };
}

export interface BattleSetupResult {
  engine: BattleEngine;
  state: BattleState;
  pokemonDefinitions: Map<string, PokemonDefinition>;
  moveDefinitions: Map<string, MoveDefinition>;
  abilityRegistry: AbilityHandlerRegistry;
  itemRegistry: HeldItemHandlerRegistry;
  map: MapDefinition;
}

export interface BattleSetupConfig {
  map: MapDefinition;
  teams: PlacementTeam[];
  placements: PlacementEntry[];
  /** Battle RNG seed → seeded PRNG in the engine (deterministic, replayable). The live edge
   *  generates one seed; tests/sandbox pass a fixed seed. Omitted → 0 (deterministic). */
  seed?: number;
  creationRng?: () => number;
  genderOverrides?: Record<string, PokemonGender>;
  natureOverrides?: Record<string, Nature>;
  heldItemOverrides?: Record<string, HeldItemId>;
  statSpreadOverrides?: Record<string, StatSpread>;
  moveOverrides?: Record<string, readonly string[]>;
  abilityOverrides?: Record<string, string>;
  /**
   * Vœu Soin peut-il ramener le dernier mort d'un camp entièrement à terre ? (plan 210, lot D0)
   *
   * Omis → **vrai**, le comportement historique. Le combat **en ligne** le pose à `false` : là-bas,
   * le camp ressuscité a peut-être déjà quitté le salon, et sa place redeviendrait vivante sans
   * personne pour la jouer. En local l'humain le garde ouvert (décision #1047).
   */
  reviveDefeatedCamps?: boolean;
  /**
   * Le niveau de CHAQUE Pokemon, par identifiant d'emplacement, 1 à 100. Un emplacement absent →
   * `DEFAULT_BATTLE_LEVEL` (50).
   *
   * 🔴 Le niveau appartient au Pokemon, pas au combat : une équipe d'Aventure mélange les niveaux.
   * C'est le FORMAT de partie qui les normalise quand il le décide (mode Combat → tout le monde à
   * 50), et ce forçage-là n'existe pas encore — plan 215, lot B.
   *
   * ⚠️ `battle-resume.ts` ne transporte PAS ces niveaux : une reprise d'un combat hors niveau 50 se
   * reconstruirait à 50 et divergerait de son journal. Sans conséquence tant que seul le bac à
   * sable les pose ; bloquant dès que le forçage par format arrive (plan 215, lot B).
   */
  levelOverrides?: Record<string, number>;
  /**
   * Les règles que le FORMAT de partie impose, indépendamment de la carte — voir
   * {@link BattleFormatRules}. Omis → aucune règle, chaque Pokemon garde son niveau.
   *
   * Le mode Combat pose `{ adjustLevel: DEFAULT_BATTLE_LEVEL }` : c'est ce qui rend explicite la
   * parité 50 qui était jusqu'ici une constante recopiée.
   */
  formatRules?: BattleFormatRules;
  /** Mode Aventure (plan 255) : état propre au combat et ce qui persiste d'un combat à l'autre. */
  adventure?: AdventureBattleSetup;
}

/** Ce que l'Aventure pose sur les instances créées, par identifiant d'emplacement (plan 255). */
export interface AdventureBattleSetup {
  battle: AdventureBattleState;
  /** PV au début du combat (ils persistent jusqu'au soin, decision-1221). */
  currentHp: Record<string, number>;
  /** Emplacements tenus par un dresseur sur la grille. */
  trainerIds: readonly string[];
  /** Nom affiché de chaque dresseur, par emplacement. */
  trainerNames: Record<string, string>;
  /** Portrait de chaque dresseur, par id d'instance. */
  trainerPortraits: Record<string, string>;
  /** Taux de capture des sauvages. */
  catchRates: Record<string, number>;
  /** Hausses de stats au début du combat : l'aura d'un Pokémon Dominant. */
  statStages: Record<string, Partial<Readonly<Record<StatName, number>>>>;
}

function loadGameData() {
  const gameData = loadData();
  const validation = validateBattleData(gameData);
  if (!validation.valid) {
    throw new Error(`Invalid battle data: ${validation.errors.join(", ")}`);
  }

  // Held-item forms are battle definitions too: a placed Giratina holding the Griseous Orb is one.
  const battleDefinitions = [...gameData.pokemon, ...gameData.forms];
  const pokemonDefinitions = new Map<string, PokemonDefinition>();
  for (const definition of battleDefinitions) {
    pokemonDefinitions.set(definition.id, definition);
  }
  // Les dresseurs de l'Aventure (plan 255) sont des unités de la grille : leur définition entre au
  // registre, sans rien changer pour le Stade de Combat qui n'en place jamais.
  for (const definition of allTrainerDefinitions()) {
    pokemonDefinitions.set(definition.id, definition);
  }

  const moveDefinitions = new Map<string, MoveDefinition>();
  for (const move of gameData.moves) {
    moveDefinitions.set(move.id, move);
  }

  const pokemonTypesMap = new Map<string, PokemonType[]>();
  for (const definition of pokemonDefinitions.values()) {
    pokemonTypesMap.set(definition.id, definition.types);
  }

  return {
    gameData,
    pokemonDefinitions,
    moveDefinitions,
    pokemonTypesMap,
    abilityRegistry: gameData.abilityRegistry,
    itemRegistry: gameData.itemRegistry,
  };
}

export function createBattleFromPlacements(config: BattleSetupConfig): BattleSetupResult {
  const { pokemonDefinitions, moveDefinitions, pokemonTypesMap, abilityRegistry, itemRegistry } =
    loadGameData();

  const mapValidation = validateMapDefinition(config.map);
  if (!mapValidation.valid) {
    throw new Error(`Invalid map: ${mapValidation.errors.join(", ")}`);
  }

  const grid: TileState[][] = config.map.tiles.map((row) =>
    row.map((tile) => ({ ...tile, occupantId: null })),
  );

  const pokemonMap = new Map<string, PokemonInstance>();
  const creationRng = config.creationRng ?? Math.random;
  const heldItemIds = config.placements.flatMap(
    ({ pokemonId }) => config.heldItemOverrides?.[pokemonId] ?? [],
  );

  for (const placement of config.placements) {
    const team = config.teams.find((t) => t.availablePokemonIds.includes(placement.pokemonId));
    if (!team) {
      throw new Error(`No team found for Pokemon ${placement.pokemonId}`);
    }

    // Instance ids are `p{team}-{def}` (placement path) or `p{team}-m{member}-{def}` (sandbox
    // multi-member teams); strip the player prefix and the optional member segment.
    const speciesId = placement.pokemonId.replace(/^p\d+-(?:m\d+-)?/, "");
    const heldItemId = config.heldItemOverrides?.[placement.pokemonId];
    // The held item may fix a form (Griseous Orb → giratina-origin, a Plate → arceus-<type>): the
    // instance fights as that definition, the instance id keeps the species.
    const definitionId = resolveHeldItemForm(speciesId, heldItemId);
    const definition = pokemonDefinitions.get(definitionId);
    if (!definition) {
      throw new Error(`Unknown Pokemon definition: ${definitionId}`);
    }

    const overrides: CreateInstanceOverrides = {
      lockedHeldItemIds: [
        ...lockedHeldItemIds(speciesId),
        ...lockedMegaStones(definitionId, heldItemIds),
      ],
    };
    // In Adventure a Mega Evolution takes a stone: Rayquaza's, which only needs a move, stays out of reach.
    const evolution =
      config.adventure === undefined || heldItemId !== undefined
        ? megaEvolutionWith(
            definitionId,
            heldItemId,
            config.moveOverrides?.[placement.pokemonId] ?? definition.movepool.slice(0, 4),
          )
        : undefined;
    const mega = evolution && pokemonDefinitions.get(evolution.definitionId);
    if (evolution && mega) {
      overrides.mega = { evolution, definition: mega };
    }
    const battleFormIds = BATTLE_FORMS[definitionId];
    if (battleFormIds !== undefined) {
      overrides.battleFormDefinitions = battleFormIds.map((formId) => {
        const form = pokemonDefinitions.get(formId);
        if (!form) {
          throw new Error(`Unknown battle form: ${formId}`);
        }
        return form;
      });
    }
    // `adjustLevel` RÉÉCRIT, il ne refuse pas : il l'emporte donc sur le niveau propre du Pokemon,
    // par définition (modèle Showdown, cf. BattleFormatRules). Un format qui ne l'impose pas laisse
    // chacun au sien.
    const level = config.formatRules?.adjustLevel ?? config.levelOverrides?.[placement.pokemonId];
    if (level !== undefined) {
      overrides.level = level;
    }
    const gender = config.genderOverrides?.[placement.pokemonId];
    if (gender !== undefined) {
      overrides.gender = gender;
    }
    const nature = config.natureOverrides?.[placement.pokemonId];
    if (nature !== undefined) {
      overrides.nature = nature;
    }
    if (heldItemId !== undefined) {
      overrides.heldItemId = heldItemId;
    }
    const statSpread = config.statSpreadOverrides?.[placement.pokemonId];
    if (statSpread !== undefined) {
      overrides.statSpread = statSpread;
    }
    const moveIds = config.moveOverrides?.[placement.pokemonId];
    if (moveIds !== undefined) {
      overrides.moveIds = resolveHeldItemFormMoves(speciesId, heldItemId, moveIds);
    }
    const abilityId = config.abilityOverrides?.[placement.pokemonId];
    if (abilityId !== undefined) {
      overrides.abilityId = getBattleAbility(speciesId, heldItemId, abilityId);
    }
    const instance = createPokemonInstance(
      definition,
      team.playerId,
      placement.pokemonId,
      placement.position,
      placement.direction,
      creationRng,
      overrides,
    );

    const adventure = config.adventure;
    if (adventure !== undefined) {
      if (adventure.trainerIds.includes(instance.id)) {
        instance.isTrainer = true;
        const name = adventure.trainerNames[instance.id];
        if (name !== undefined) {
          instance.displayName = name;
        }
        const portraitId = adventure.trainerPortraits[instance.id];
        if (portraitId !== undefined) {
          instance.portraitId = portraitId;
        }
        instance.moveIds = [];
        instance.abilityId = undefined;
      }
      const hp = adventure.currentHp[instance.id];
      if (hp !== undefined) {
        instance.currentHp = Math.max(0, Math.min(instance.maxHp, hp));
      }
      const catchRate = adventure.catchRates[instance.id];
      if (catchRate !== undefined) {
        instance.catchRate = catchRate;
      }
      const stages = adventure.statStages[instance.id];
      if (stages !== undefined) {
        Object.assign(instance.statStages, stages);
        instance.derivedStats.movement = computeMovement(
          instance.baseStats.speed,
          instance.statStages.speed,
        );
      }
    }
    pokemonMap.set(instance.id, instance);
    const row = grid[placement.position.y];
    if (row) {
      const tile = row[placement.position.x];
      if (tile) {
        tile.occupantId = instance.id;
      }
    }
  }

  const state: BattleState = {
    grid,
    pokemon: pokemonMap,
    activePokemonId: "",
    weather: Weather.None,
    weatherTurnsRemaining: 0,
    auras: [],
    fieldTerrains: [],
    distortionZones: [],
    fieldGlobalZones: [],
    entryHazards: [],
    pendingStrikes: [],
    reviveDefeatedCamps: config.reviveDefeatedCamps ?? true,
    ...(config.adventure === undefined
      ? {}
      : { adventure: structuredClone(config.adventure.battle) }),
  };

  const turnPipeline = new TurnPipeline();
  // Inject a seeded PRNG so combat RNG is deterministic + replayable, and the shipped app never
  // touches global Math.random. The seed is recorded by the engine (replay ≡ live). The edge
  // (app) generates one entropy seed per live battle; tests/sandbox pass a fixed seed.
  const seed = config.seed ?? 0;
  const engine = new BattleEngine(
    state,
    moveDefinitions,
    typeChart,
    pokemonTypesMap,
    turnPipeline,
    createPrng(seed),
    seed,
    undefined,
    abilityRegistry,
    itemRegistry,
  );

  return {
    engine,
    state,
    pokemonDefinitions,
    moveDefinitions,
    abilityRegistry,
    itemRegistry,
    map: config.map,
  };
}

export const defaultTeams: PlacementTeam[] = [
  {
    playerId: PlayerId.Player1,
    availablePokemonIds: [
      "p1-venusaur",
      "p1-blastoise",
      "p1-raichu",
      "p1-machamp",
      "p1-alakazam",
      "p1-snorlax",
    ],
    controller: PlayerController.Human,
  },
  {
    playerId: PlayerId.Player2,
    availablePokemonIds: [
      "p2-charizard",
      "p2-gyarados",
      "p2-dragonite",
      "p2-vaporeon",
      "p2-flareon",
      "p2-jolteon",
    ],
    controller: PlayerController.Ai,
  },
];

export function createDefaultBattleConfig(): BattleSetupConfig {
  const map = pocArena;
  const format = map.formats[0];
  if (!format) {
    throw new Error("POC arena has no formats defined");
  }

  const teams = defaultTeams;

  const gridCenter = {
    x: Math.floor(map.width / 2),
    y: Math.floor(map.height / 2),
  };

  const placementPhase = new PlacementPhase(map, teams, format, PlacementMode.Random, 12345);
  const placements = placementPhase.autoPlaceAll(gridCenter);

  return { map, teams, placements };
}

export function createBattle(): BattleSetupResult {
  return createBattleFromPlacements(createDefaultBattleConfig());
}
