import {
  type AuraKind,
  type BattleState,
  CT_THRESHOLD,
  type CtTimelineEntry,
  type DisplayStat,
  type EntryHazardKind,
  effectiveAbilityId,
  effectiveCombatStats,
  effectiveDisplayStat,
  FieldGlobalKind,
  type FieldTerrain,
  getEntryHazardsAt,
  getMovementFactor,
  getNatureEffect,
  getTerrainBonusType,
  getTerrainDotFraction,
  getTerrainImmuneTypes,
  getTerrainStatusOnStop,
  hasSubstitute,
  isTerrainPassable,
  isWithinAuraRadius,
  type MegaOffer,
  maxLayersFor,
  PokemonGender,
  type PokemonInstance,
  type Position,
  StatName,
  StatusType,
  startingDefinitionId,
  type TerrainType,
  Weather,
} from "@pokemon-tactic/core";
import {
  abilityHandlers,
  getBattleFormName,
  getMegaName,
  getMoveName,
  getPokemonNameParts,
  getTypeName,
  getUnitName,
  isMegaForm,
  strongestMoveId,
} from "@pokemon-tactic/data";
import type {
  InfoPanelBadge,
  InfoPanelBadgeVariant,
  InfoPanelData,
  InfoPanelStat,
  InfoPanelType,
  MegaPreviewView,
  PresentationContext,
  TailwindView,
  TileInfoChip,
  TileInfoData,
  TimelineEntryView,
  TimelineView,
  WeatherKind,
  WeatherView,
} from "@pokemon-tactic/render-ports";

/**
 * Core → DOM view-model adapters for the combat chrome (plan 121 step 4b-1).
 * The orchestrator owns the engine state, so it builds these plain view-models
 * and hands them to the DOM chrome — keeping the panels dumb renderers. These
 * feed the info panel (`updateBadges`/`addAuraBadges`) and weather HUD.
 *
 * The view-model *types* live in `@pokemon-tactic/render-ports` (plan 125);
 * re-exported here for callers that still import them from this module.
 */

export type {
  InfoPanelAttack,
  InfoPanelData,
  TailwindView,
  TileInfoChip,
  TileInfoData,
  TileInfoTone,
  TimelineEntryView,
  TimelineView,
  WeatherKind,
  WeatherView,
} from "@pokemon-tactic/render-ports";
export { CombatPreviewOutcome } from "@pokemon-tactic/render-ports";

const MAJOR_STATUS_LABEL: Partial<Record<StatusType, string>> = {
  [StatusType.Burned]: "status.burned",
  [StatusType.Paralyzed]: "status.paralyzed",
  [StatusType.Poisoned]: "status.poisoned",
  [StatusType.BadlyPoisoned]: "status.badlyPoisoned",
  [StatusType.Frozen]: "status.frozen",
  [StatusType.Asleep]: "status.asleep",
};

const STAT_LABEL: Record<string, string> = {
  [StatName.Attack]: "stat.atk",
  [StatName.Defense]: "stat.def",
  [StatName.SpAttack]: "stat.spA",
  [StatName.SpDefense]: "stat.spD",
  [StatName.Speed]: "stat.spd",
  [StatName.Accuracy]: "stat.acc",
  [StatName.Evasion]: "stat.eva",
};

const VOLATILE_LABEL: Partial<Record<StatusType, string>> = {
  [StatusType.Confused]: "status.confused",
  [StatusType.Seeded]: "status.seeded",
  [StatusType.Trapped]: "status.trapped",
  [StatusType.Flinch]: "status.flinched",
  [StatusType.Infatuated]: "status.infatuated",
  [StatusType.Intimidated]: "status.intimidated",
  [StatusType.LockedOn]: "status.lockedOn",
  [StatusType.Charged]: "status.charged",
  [StatusType.Ingrain]: "status.ingrain",
  [StatusType.AquaRing]: "status.aquaRing",
  [StatusType.Imprisoning]: "infoPanel.volatile.imprison",
  [StatusType.DestinyBond]: "infoPanel.volatile.destinyBond",
  [StatusType.Grudge]: "infoPanel.volatile.grudge",
  [StatusType.Cursed]: "infoPanel.volatile.cursed",
  [StatusType.Tormented]: "infoPanel.volatile.tormented",
  [StatusType.Identified]: "infoPanel.volatile.identified",
  [StatusType.Raging]: "infoPanel.volatile.raging",
  [StatusType.MagicCoat]: "infoPanel.volatile.magicCoat",
  [StatusType.Snatching]: "infoPanel.volatile.snatching",
  [StatusType.IonDeluge]: "infoPanel.volatile.ionDeluge",
  [StatusType.Salted]: "infoPanel.volatile.salted",
  [StatusType.Exposed]: "infoPanel.volatile.exposed",
};

const TIMED_VOLATILE_LABEL: Partial<Record<StatusType, string>> = {
  [StatusType.Taunted]: "infoPanel.volatile.taunted",
  [StatusType.Disabled]: "infoPanel.volatile.disabled",
  [StatusType.Encored]: "infoPanel.volatile.encored",
  [StatusType.HealBlocked]: "infoPanel.volatile.healBlock",
  [StatusType.SoundBlocked]: "infoPanel.volatile.soundBlock",
  [StatusType.Telekinesis]: "infoPanel.volatile.telekinesis",
  [StatusType.Electrified]: "infoPanel.volatile.electrified",
  [StatusType.SyrupCovered]: "infoPanel.volatile.syrupCovered",
};

function formatMovementFactor(movementFactor: number): string {
  if (movementFactor === 0.5) {
    return "½";
  }
  if (movementFactor === 0.75) {
    return "¾";
  }
  return String(movementFactor);
}

const AURA_KIND_LABEL: Record<AuraKind, string> = {
  reflect: "aura.kind.reflect",
  "light-screen": "aura.kind.lightScreen",
  mist: "aura.kind.mist",
  safeguard: "aura.kind.safeguard",
  "aurora-veil": "aura.kind.auroraVeil",
};

/**
 * The tooltip text of a label (plan 225): its `describe.`-prefixed twin key, so a label never ships
 * without its explanation — the two keys sit side by side in every locale.
 */
function describedText(
  context: Pick<PresentationContext, "translate">,
  labelKey: string,
  params?: Record<string, string>,
): string {
  return context.translate(`describe.${labelKey}`, params);
}

/** A badge labelled by `labelKey` and explained by its `describe.` twin. */
const SLOW_START_TURNS =
  abilityHandlers.find((handler) => handler.id === "slow-start")?.slowStartTurns ?? 0;

/** Turns of Début Calme the holder still has to sit through (0 once it wears off). */
function slowStartTurnsLeft(pokemon: PokemonInstance): number {
  if (effectiveAbilityId(pokemon) !== "slow-start") {
    return 0;
  }
  return Math.max(0, SLOW_START_TURNS - (pokemon.abilityTurnCounter ?? 0));
}

function describedBadge(
  context: PresentationContext,
  labelKey: string,
  variant: InfoPanelBadgeVariant,
  params?: Record<string, string>,
): InfoPanelBadge {
  return {
    label: context.translate(labelKey, params),
    variant,
    description: describedText(context, labelKey, params),
  };
}

function genderOf(gender: PokemonGender): "male" | "female" | undefined {
  if (gender === PokemonGender.Male) {
    return "male";
  }
  if (gender === PokemonGender.Female) {
    return "female";
  }
  return undefined;
}

/** "player-2" → 2 (1-based team index for the `--team-N` color token). */
function teamNumberOf(playerId: string): number {
  return Number(playerId.match(/(\d+)/)?.[1] ?? "1");
}

/** Mirror of `InfoPanel.addAuraBadges`: own auras (with turns) + ally auras covering this mon. */
function pushAuraBadges(
  context: PresentationContext,
  badges: InfoPanelBadge[],
  pokemon: PokemonInstance,
  state: BattleState,
): void {
  for (const aura of state.auras) {
    if (aura.casterPokemonId !== pokemon.id) {
      continue;
    }
    badges.push({
      label: context.translate("infoPanel.aura.caster", {
        kind: context.translate(AURA_KIND_LABEL[aura.kind]),
        turns: String(aura.remainingRounds),
      }),
      variant: "volatile",
      description: describedText(context, AURA_KIND_LABEL[aura.kind]),
    });
  }

  for (const aura of state.auras) {
    if (aura.casterPokemonId === pokemon.id) {
      continue;
    }
    const caster = state.pokemon.get(aura.casterPokemonId);
    if (!caster || caster.currentHp <= 0 || caster.playerId !== pokemon.playerId) {
      continue;
    }
    if (!isWithinAuraRadius(caster.position, pokemon.position)) {
      continue;
    }
    badges.push({
      label: context.translate("infoPanel.aura.protected", {
        kind: context.translate(AURA_KIND_LABEL[aura.kind]),
      }),
      variant: "volatile",
      description: describedText(context, AURA_KIND_LABEL[aura.kind]),
    });
  }
}

/** Ordered battle stats shown in the ally InfoPanel (HP is the life bar, not a row). */
const INFO_PANEL_STAT_ROWS: ReadonlyArray<{ readonly stat: DisplayStat; readonly key: string }> = [
  { stat: StatName.Attack, key: "stat.atk" },
  { stat: StatName.Defense, key: "stat.def" },
  { stat: StatName.SpAttack, key: "stat.spA" },
  { stat: StatName.SpDefense, key: "stat.spD" },
  { stat: StatName.Speed, key: "stat.spd" },
];

/** Effective types (override > transform > species, plus an added one), localised into chips. */
function buildTypeChips(
  context: PresentationContext,
  pokemon: PokemonInstance,
  language: string,
): InfoPanelType[] {
  const typeIds: readonly string[] =
    pokemon.typeOverride ??
    pokemon.transformState?.types ??
    context.getPokemonTypes(pokemon.definitionId);
  return typeChips(
    context,
    pokemon.addedType === undefined ? typeIds : [...typeIds, pokemon.addedType],
    language,
  );
}

function typeChips(
  context: PresentationContext,
  typeIds: readonly string[],
  language: string,
): InfoPanelType[] {
  return typeIds.map((id) => ({
    id,
    label: getTypeName(id, language),
    iconUrl: context.getTypeIconUrl(id),
  }));
}

/** What `pokemon` becomes with its Mega Stone, for the player to weigh before confirming. */
export function buildMegaPreview(
  context: PresentationContext,
  pokemon: PokemonInstance,
  offer: MegaOffer,
): Omit<MegaPreviewView, "onConfirm" | "onCancel"> | null {
  const mega = pokemon.battleForms?.find(({ definitionId }) => definitionId === offer.definitionId);
  if (mega?.abilityId === undefined) {
    return null;
  }
  const language = context.getLanguage();
  return {
    name: getMegaName(offer.definitionId, language) ?? offer.definitionId,
    types: typeChips(context, context.getPokemonTypes(offer.definitionId), language),
    ability: context.getAbilityName(mega.abilityId) ?? mega.abilityId,
    abilityDescription: context.getAbilityDescription(mega.abilityId),
    stats: INFO_PANEL_STAT_ROWS.map(({ stat, key }) => ({
      label: context.translate(key),
      before: pokemon.combatStats[stat],
      after: mega.combatStats[stat],
    })),
    isFatal: offer.isFatal,
  };
}

/**
 * Battle stats for the ally panel: base (EV/nature) + crans + stat-modifying statuses, via the core
 * `effectiveDisplayStat` (mirrors the damage-calc math, incl. burn + Cran) and `speed`, read on the board. The nature's boosted/lowered stat colours its label.
 */
function buildStatRows(
  context: PresentationContext,
  pokemon: PokemonInstance,
  speed: number,
): InfoPanelStat[] {
  const combat = effectiveCombatStats(pokemon);
  const natureEffect = getNatureEffect(pokemon.nature);
  return INFO_PANEL_STAT_ROWS.map(({ stat, key }) => {
    const row: InfoPanelStat = {
      label: context.translate(key),
      value: combat[stat],
      stage: pokemon.statStages[stat] ?? 0,
      modified: stat === StatName.Speed ? speed : effectiveDisplayStat(pokemon, stat),
      ...(natureEffect.boost === stat
        ? { natureEffect: "boost" as const }
        : natureEffect.lowered === stat
          ? { natureEffect: "lower" as const }
          : {}),
    };
    return row;
  });
}

/**
 * Build the InfoPanel view-model for a Pokémon (mirror of `InfoPanel.update`).
 *
 * Two levers, both decided by the caller (the orchestrator) from the viewing player's perspective:
 * `isAlly` (plan 174) and the host's fog switch (plan 176, `isEnemyInfoHidden`).
 *
 * - ally → full readout: exact HP, stats, ability, item.
 * - enemy + fog → HP as a percentage, `???` placeholders for ability and item until each is scouted
 *   (Fouille / Anticipation) or watched in action, Substitute HP withheld. Types stay public.
 * - enemy, no fog → same full readout as an ally (studio only: a real battle always fogs). The point
 *   of switching the fog off is to inspect everything (human 2026-08-05).
 *
 * `speed` is `BattleEngine.getDisplaySpeed`: weather, terrain and talents weigh on it.
 */
export function buildInfoPanelView(
  context: PresentationContext,
  pokemon: PokemonInstance,
  state: BattleState,
  speed: number,
  isAlly = false,
): InfoPanelData {
  const language = context.getLanguage();
  // Fog (plan 176): an enemy withholds its exact HP, its held item until a reveal effect scouts it,
  // and its Substitute's HP. Everything else it shows is either public (name/level/types) or already
  // announced in the log and floating texts when it happened (stat crans, statuses, auras).
  // `fogged` is the only lever: an ally is never fogged, and an enemy is fogged exactly when the host
  // asks for it. Not fogged ⇒ full readout (stats + ability + item), whether ally or enemy — the
  // studio switches the fog off precisely to inspect everything (human 2026-08-05), and a real battle
  // always fogs, so an enemy never gets the full readout there.
  const fogged = !isAlly && context.isEnemyInfoHidden();
  const itemKnown = !fogged || pokemon.revealedItem === true;
  const abilityKnown = !fogged || pokemon.revealedAbility === true;
  const badges: InfoPanelBadge[] = [];

  const majorStatus = pokemon.statusEffects[0]?.type;
  const majorKey = majorStatus ? MAJOR_STATUS_LABEL[majorStatus] : undefined;
  if (majorKey) {
    badges.push(describedBadge(context, majorKey, "debuff"));
  }

  // A panel carrying the stats block shows Atk/Déf/Atk Spé/Déf Spé/Vit crans inline (plan 174), so
  // only Précision/Esquive (absent from the block) still need a badge. A fogged enemy has no block →
  // it keeps every stat-stage badge.
  const inlineStats: ReadonlySet<string> = fogged
    ? new Set<string>()
    : new Set<string>([
        StatName.Attack,
        StatName.Defense,
        StatName.SpAttack,
        StatName.SpDefense,
        StatName.Speed,
      ]);
  for (const [stat, key] of Object.entries(STAT_LABEL)) {
    if (inlineStats.has(stat)) {
      continue;
    }
    const stages = pokemon.statStages[stat as keyof typeof pokemon.statStages];
    if (stages === undefined || stages === 0) {
      continue;
    }
    const sign = stages > 0 ? "+" : "";
    badges.push({
      label: `${context.translate(key)} ${sign}${stages}`,
      variant: stages > 0 ? "buff" : "debuff",
      description: describedText(context, key),
    });
  }

  for (const volatile of pokemon.volatileStatuses) {
    // Intimidation bloquée (Talisman Sain, Corps Sain… plan 227) : le statut reste posé pour que
    // l'aura ne se redéclenche pas, mais rien n'a été subi — il ne se montre pas.
    if (volatile.type === StatusType.Intimidated && volatile.statChangeApplied === false) {
      continue;
    }
    const timedKey = TIMED_VOLATILE_LABEL[volatile.type];
    if (timedKey) {
      badges.push(
        describedBadge(context, timedKey, "volatile", { turns: String(volatile.remainingTurns) }),
      );
      continue;
    }
    const key = VOLATILE_LABEL[volatile.type];
    if (key) {
      badges.push(describedBadge(context, key, "volatile"));
    }
  }

  if (pokemon.chargingMove) {
    badges.push(
      describedBadge(context, "status.charging", "volatile", {
        move: getMoveName(pokemon.chargingMove.moveId, language),
      }),
    );
  }

  if (pokemon.lockInMoveId !== undefined && (pokemon.lockInTurnsRemaining ?? 0) > 0) {
    badges.push(
      describedBadge(context, "infoPanel.volatile.lockIn", "volatile", {
        move: getMoveName(pokemon.lockInMoveId, language),
        turns: String(pokemon.lockInTurnsRemaining),
      }),
    );
  }

  if (hasSubstitute(pokemon)) {
    // Under fog the exact HP of an enemy's Substitut is withheld like its own HP (plan 176).
    badges.push({
      label: fogged
        ? context.translate("infoPanel.volatile.substituteHidden")
        : context.translate("infoPanel.volatile.substitute", {
            hp: String(pokemon.substituteHp),
          }),
      variant: "volatile",
      description: describedText(context, "infoPanel.volatile.substitute"),
    });
  }

  // Début Calme: the halved Attack and Speed live in the damage and CT formulas, not in the stat
  // block, so the remaining turns get their own badge.
  const slowStartLeft = abilityKnown ? slowStartTurnsLeft(pokemon) : 0;
  if (slowStartLeft > 0) {
    badges.push(
      describedBadge(context, "infoPanel.volatile.slowStart", "debuff", {
        turns: String(slowStartLeft),
      }),
    );
  }

  if (pokemon.pendingWish !== undefined) {
    badges.push(describedBadge(context, "infoPanel.volatile.wish", "volatile"));
  }

  if (pokemon.helpingHand === true) {
    badges.push(describedBadge(context, "infoPanel.volatile.helpingHand", "buff"));
  }

  if ((pokemon.critStageBoost ?? 0) > 0) {
    badges.push(
      describedBadge(context, "infoPanel.volatile.focusEnergy", "buff", {
        stages: String(pokemon.critStageBoost),
      }),
    );
  }

  if (pokemon.guaranteedCritArmed === true) {
    badges.push(describedBadge(context, "infoPanel.volatile.laserFocus", "buff"));
  }

  if (pokemon.perishAura !== undefined) {
    badges.push(
      describedBadge(context, "infoPanel.volatile.perish", "debuff", {
        turns: String(pokemon.perishAura.turnsRemaining),
      }),
    );
  }

  if (pokemon.smackedDown === true) {
    badges.push(describedBadge(context, "infoPanel.volatile.smackedDown", "debuff"));
  }

  if (pokemon.drowsyTurns !== undefined) {
    badges.push(describedBadge(context, "infoPanel.volatile.drowsy", "debuff"));
  }

  if ((pokemon.magnetRiseTurns ?? 0) > 0) {
    badges.push(
      describedBadge(context, "infoPanel.volatile.magnetRise", "buff", {
        turns: String(pokemon.magnetRiseTurns),
      }),
    );
  }

  if ((pokemon.stockpileCount ?? 0) > 0) {
    badges.push(
      describedBadge(context, "infoPanel.volatile.stockpile", "buff", {
        count: String(pokemon.stockpileCount),
      }),
    );
  }

  if (pokemon.typeOverride !== undefined) {
    if (pokemon.typeOverride.length === 0) {
      badges.push(describedBadge(context, "infoPanel.volatile.noType", "volatile"));
    } else {
      const typeLabel = pokemon.typeOverride.map((type) => getTypeName(type, language)).join(" / ");
      badges.push(
        describedBadge(context, "infoPanel.volatile.typeChanged", "volatile", { types: typeLabel }),
      );
    }
  }

  if (pokemon.addedType !== undefined) {
    badges.push(
      describedBadge(context, "infoPanel.volatile.typeAdded", "volatile", {
        type: getTypeName(pokemon.addedType, language),
      }),
    );
  }

  if (pokemon.abilitySuppressed === true) {
    badges.push(describedBadge(context, "infoPanel.volatile.abilitySealed", "debuff"));
  } else if (pokemon.abilityIdOverride !== undefined) {
    // The manip itself is public (Échange / Détrempage are announced), but the RESULTING ability is
    // only named when the panel is allowed to name it — otherwise this badge would spell out what the
    // slot two lines above is hiding behind `???` (plan 176).
    badges.push({
      label: abilityKnown
        ? context.translate("infoPanel.volatile.abilityChanged", {
            ability: context.getAbilityName(pokemon.abilityIdOverride) ?? pokemon.abilityIdOverride,
          })
        : context.translate("infoPanel.volatile.abilityChangedHidden"),
      variant: "volatile",
      description: describedText(context, "infoPanel.volatile.abilityChanged"),
    });
  }

  const formName = getBattleFormName(pokemon.definitionId, language);
  const megaName = getMegaName(pokemon.definitionId, language);
  if (
    formName !== null &&
    megaName === null &&
    pokemon.definitionId !== startingDefinitionId(pokemon)
  ) {
    badges.push(
      describedBadge(context, "infoPanel.volatile.battleForm", "volatile", { form: formName }),
    );
  }

  if (pokemon.arenaTrapped === true) {
    badges.push(describedBadge(context, "status.trapped", "debuff"));
  }

  if (pokemon.abilitySuppressedByGas === true && pokemon.abilitySuppressed !== true) {
    badges.push(describedBadge(context, "infoPanel.volatile.gasSuppressed", "debuff"));
  }

  // Info-reveal (plan 163 scouting + plan 176 reveal-on-use). Item and ability get NO badge: both
  // have a real slot below, filled the moment they become known — a badge naming them again said it
  // twice. Menace (Prédiction) keeps its badge: nothing in the panel lists an enemy's moves.
  if (pokemon.revealedTopMove === true) {
    const topMoveId = strongestMoveId(pokemon.moveIds);
    if (topMoveId !== undefined) {
      badges.push(
        describedBadge(context, "infoPanel.reveal.topMove", "volatile", {
          move: getMoveName(topMoveId, language),
        }),
      );
    }
  }
  pushAuraBadges(context, badges, pokemon, state);

  // Fog (plan 176): item and ability are hidden information until scouted (Fouille / Anticipation,
  // plan 163) or watched in action. Both keep a PLACEHOLDER slot while unknown — an empty item line
  // would leak "holds nothing", and a missing ability line would leak nothing-to-fear. The player
  // sees that there is something to learn, not what it is.
  const abilityId = abilityKnown ? effectiveAbilityId(pokemon) : undefined;
  const ability = abilityId ? (context.getAbilityName(abilityId) ?? undefined) : undefined;
  const unknownLabel = context.translate("infoPanel.unknown");
  const abilityDescription = abilityId ? context.getAbilityDescription(abilityId) : undefined;

  // Three states, not two: known-and-held (name + official icon — the id stands in when a translation
  // is missing, rather than dropping the line), known-and-empty (no line at all), unknown (placeholder).
  // Tooltip text (plan 225): the official — or rewritten — description, or under fog the reason the
  // slot is blank. A description missing from the data drops the tooltip rather than showing nothing.
  const itemFields: Pick<
    InfoPanelData,
    "heldItem" | "itemIconUrl" | "itemUnknown" | "heldItemDescription"
  > = itemKnown
    ? pokemon.heldItemId === undefined
      ? {}
      : {
          heldItem: context.getItemName(pokemon.heldItemId) ?? pokemon.heldItemId,
          itemIconUrl: context.getItemIconUrl(pokemon.heldItemId),
          heldItemDescription: context.getItemDescription(pokemon.heldItemId),
        }
    : {
        heldItem: unknownLabel,
        itemUnknown: true,
        heldItemDescription: describedText(context, "infoPanel.unknown"),
      };

  // Un dresseur n'a ni stats, ni types, ni talent, ni objet tenu : ses coups restants suffisent.
  if (pokemon.isTrainer === true) {
    return {
      name: getUnitName(pokemon, language),
      level: pokemon.level,
      hpCurrent: pokemon.currentHp,
      hpMax: pokemon.maxHp,
      trainerHits: true,
      team: teamNumberOf(pokemon.playerId),
      portraitUrl: context.getPortraitUrl(pokemon.portraitId ?? pokemon.definitionId),
      isAlly,
      types: [],
      badges: [],
    };
  }

  const { species, form } = getPokemonNameParts(startingDefinitionId(pokemon), language);

  return {
    ...(megaName === null
      ? { name: species, ...(form ? { form } : {}) }
      : { name: megaName, megaLabel: context.translate("action.megaEvolve") }),
    level: pokemon.level,
    gender: genderOf(pokemon.gender),
    hpCurrent: pokemon.currentHp,
    hpMax: pokemon.maxHp,
    ...(fogged ? { hideExactHp: true } : {}),
    team: teamNumberOf(pokemon.playerId),
    portraitUrl: context.getPortraitUrl(pokemon.definitionId),
    isAlly,
    types: buildTypeChips(context, pokemon, language),
    ...(abilityKnown
      ? ability === undefined
        ? {}
        : { ability, abilityDescription }
      : {
          ability: unknownLabel,
          abilityUnknown: true,
          abilityDescription: describedText(context, "infoPanel.unknown"),
        }),
    ...(fogged ? {} : { stats: buildStatRows(context, pokemon, speed) }),
    badges,
    ...itemFields,
  };
}

/* ── Tile info panel (plan 177) ───────────────────────────────────────────── */

const TERRAIN_LABEL: Record<TerrainType, string> = {
  normal: "tileInfo.terrain.normal",
  tall_grass: "tileInfo.terrain.tallGrass",
  obstacle: "tileInfo.terrain.obstacle",
  water: "tileInfo.terrain.water",
  deep_water: "tileInfo.terrain.deepWater",
  magma: "tileInfo.terrain.magma",
  lava: "tileInfo.terrain.lava",
  ice: "tileInfo.terrain.ice",
  sand: "tileInfo.terrain.sand",
  snow: "tileInfo.terrain.snow",
  swamp: "tileInfo.terrain.swamp",
};

const HAZARD_LABEL: Record<EntryHazardKind, string> = {
  spikes: "tileInfo.hazard.spikes",
  "stealth-rock": "tileInfo.hazard.stealthRock",
  "toxic-spikes": "tileInfo.hazard.toxicSpikes",
  "sticky-web": "tileInfo.hazard.stickyWeb",
};

const FIELD_LABEL: Record<FieldTerrain, string> = {
  grassy: "tileInfo.field.grassy",
  electric: "tileInfo.field.electric",
  misty: "tileInfo.field.misty",
  psychic: "tileInfo.field.psychic",
};

const ON_STOP_STATUS_LABEL: Partial<Record<StatusType, string>> = {
  [StatusType.Burned]: "tileInfo.onStop.burn",
  [StatusType.Poisoned]: "tileInfo.onStop.poison",
};

/** Per-terrain status trigger glyph (human 2026-07-25): 👣 = inflicted on pass-through, 🛑 = on stop. */
const TERRAIN_STATUS_TRIGGER: Partial<Record<TerrainType, string>> = {
  magma: "👣",
  swamp: "🛑",
};

const FIELD_GLOBAL_ORDER: readonly FieldGlobalKind[] = [
  FieldGlobalKind.Gravity,
  FieldGlobalKind.WonderRoom,
  FieldGlobalKind.MagicRoom,
  FieldGlobalKind.WaterSport,
];

const FIELD_GLOBAL_LABEL: Record<FieldGlobalKind, string> = {
  gravity: "tileInfo.zone.gravity",
  "wonder-room": "tileInfo.zone.wonderRoom",
  "magic-room": "tileInfo.zone.magicRoom",
  "water-sport": "tileInfo.zone.waterSport",
};

/** A field / zone line: its name, its remaining turns as the leading badge, its explanation. */
function zoneChip(
  context: Pick<PresentationContext, "translate">,
  labelKey: string,
  duration: number,
): TileInfoChip {
  const name = context.translate(labelKey);
  return {
    text: name,
    duration,
    title: name,
    tone: "info",
    description: describedText(context, labelKey),
  };
}

/**
 * Build the tile-info view-model (plan 177): the terrain of `position` + every modifier active on it
 * (movement cost, DoT/status, type bonus, immunities, hazards, field terrain, global zones). Effects
 * are read intrinsically (occupant-agnostic: what the tile does to a grounded, non-immune mon), so the
 * panel is meaningful even over an empty tile. Returns null when `position` is out of bounds.
 */
export function buildTileInfoView(
  context: Pick<
    PresentationContext,
    "translate" | "getLanguage" | "getStatusIconUrl" | "getTypeIconUrl"
  >,
  state: Pick<
    BattleState,
    "grid" | "entryHazards" | "fieldTerrains" | "fieldGlobalZones" | "distortionZones"
  >,
  position: Position,
): TileInfoData | null {
  const tile = state.grid?.[position.y]?.[position.x];
  if (!tile) {
    return null;
  }
  const language = context.getLanguage();
  const { terrain } = tile;
  const covers = (tiles: readonly Position[]): boolean =>
    tiles.some((t) => t.x === position.x && t.y === position.y);

  // Line 1 = the terrain's intrinsic combat effects (traversal / status / DoT) grouped on one row
  // (the height sits beside the name in the header, human 2026-07-25). The rest is stacked below.
  const summary: TileInfoChip[] = [];

  const dotFraction = getTerrainDotFraction(terrain);
  const fatal = dotFraction === 1;
  const movementFactor = getMovementFactor(terrain, [], false);
  if (!isTerrainPassable(terrain)) {
    summary.push({
      emoji: fatal ? "⛔💀" : "⛔",
      title: context.translate(fatal ? "tileInfo.dotFatal" : "tileInfo.impassable"),
      tone: "danger",
    });
  } else if (movementFactor < 1) {
    const factorLabel = formatMovementFactor(movementFactor);
    summary.push({
      emoji: "🥾",
      text: `×${factorLabel}`,
      title: context.translate("tileInfo.movementPenalty", { factor: factorLabel }),
      tone: "danger",
    });
  }

  // Status: trigger glyph (👣 = inflicted on pass-through / 🛑 = on stop, per terrain) + status sprite.
  const onStop = getTerrainStatusOnStop(terrain, [], false);
  const onStopKey = onStop ? ON_STOP_STATUS_LABEL[onStop] : undefined;
  if (onStop && onStopKey) {
    summary.push({
      emoji: TERRAIN_STATUS_TRIGGER[terrain] ?? "🛑",
      iconUrls: [context.getStatusIconUrl(onStop)],
      title: context.translate(onStopKey),
      tone: "danger",
    });
  }

  // Recurring damage while standing (🛑 = on stop). Shown small (secondary). Fatal → traversal row above.
  if (dotFraction !== null && !fatal) {
    summary.push({
      emoji: "🛑",
      text: `−1/${dotFraction}`,
      small: true,
      title: context.translate("tileInfo.dot", { fraction: String(dotFraction) }),
      tone: "danger",
    });
  }

  const lines: TileInfoChip[][] = [];
  if (summary.length > 0) {
    lines.push(summary);
  }

  // Stacked (one per line): hazards (no ⚠ glyph, human 2026-07-25), then field + global zones with
  // their remaining-turns count in place of a glyph, then distortion.
  for (const cell of getEntryHazardsAt(state, position)) {
    const name = context.translate(HAZARD_LABEL[cell.kind]);
    lines.push([
      {
        text: maxLayersFor(cell.kind) > 1 ? `${name} ×${cell.layers}` : name,
        title: name,
        tone: "danger",
        description: describedText(context, HAZARD_LABEL[cell.kind]),
      },
    ]);
  }

  const fieldZone = [...state.fieldTerrains].reverse().find((zone) => covers(zone.tiles));
  if (fieldZone) {
    lines.push([zoneChip(context, FIELD_LABEL[fieldZone.kind], fieldZone.remainingTurns)]);
  }

  for (const kind of FIELD_GLOBAL_ORDER) {
    const zone = state.fieldGlobalZones.find((z) => z.kind === kind && covers(z.tiles));
    if (zone) {
      lines.push([zoneChip(context, FIELD_GLOBAL_LABEL[kind], zone.remainingTurns)]);
    }
  }

  const distortion = state.distortionZones.find((zone) => covers(zone.tiles));
  if (distortion) {
    lines.push([zoneChip(context, "tileInfo.zone.distortion", distortion.remainingTurns)]);
  }

  // Damage bonus: own line — the real type sprite + the multiplier.
  const bonusType = getTerrainBonusType(terrain);
  if (bonusType) {
    lines.push([
      {
        iconUrls: [context.getTypeIconUrl(bonusType)],
        text: "×1.15",
        title: context.translate("tileInfo.typeBonus", { type: getTypeName(bonusType, language) }),
        tone: "buff",
      },
    ]);
  }

  // Immunity: own line — a "free/unaffected" marker (🆓) then the spared type sprites.
  const immuneTypes = getTerrainImmuneTypes(terrain);
  if (immuneTypes.length > 0) {
    lines.push([
      {
        emoji: "🆓",
        iconUrls: immuneTypes.map((type) => context.getTypeIconUrl(type)),
        title: context.translate("tileInfo.immune", {
          types: immuneTypes.map((type) => getTypeName(type, language)).join(", "),
        }),
        tone: "info",
      },
    ]);
  }

  return {
    terrainLabel: context.translate(TERRAIN_LABEL[terrain]),
    height: tile.height,
    lines,
  };
}

/** Build the WeatherHud view-model (mirror of `WeatherHud.update`); null = clear weather. */
export function buildWeatherView(state: BattleState): WeatherView | null {
  if (state.weather === Weather.None) {
    return null;
  }
  return {
    kind: state.weather as WeatherKind,
    turnsRemaining: state.weatherTurnsRemaining,
  };
}

export function buildTailwindView(state: BattleState): TailwindView | null {
  if (!state.tailwind) {
    return null;
  }
  return {
    direction: state.tailwind.direction,
    turnsRemaining: state.tailwind.remainingTurns,
  };
}

function timelineEntry(
  pokemon: PokemonInstance,
  opts: { isActive?: boolean; isSelf?: boolean; ct?: number | null; dimmed?: boolean },
): TimelineEntryView {
  const ct = opts.ct ?? null;
  return {
    definitionId: pokemon.definitionId,
    ...(pokemon.portraitId === undefined ? {} : { portraitId: pokemon.portraitId }),
    team: teamNumberOf(pokemon.playerId),
    isActive: opts.isActive ?? false,
    isSelf: opts.isSelf ?? false,
    ctRatio: ct === null ? null : Math.max(0, Math.min(1, ct / CT_THRESHOLD)),
    dimmed: opts.dimmed ?? false,
    isMega: isMegaForm(pokemon.definitionId),
  };
}

/**
 * Build the TurnTimeline view-model (Charge Time).
 *
 * Live (`preview=false`): the active mon is pinned on top with no bar (a full bar would read as
 * "almost ready" rather than "acting now"); upcoming mons show their CURRENT charge bar; a mon's
 * later turns are dimmed (their future charge isn't reliably known).
 *
 * Move-cost preview (`preview=true`): show the EXACT resulting order — the deciding mon is no longer
 * pinned on top but appears where it will slot back in after paying the move's cost (marked
 * `isSelf`), so "what you see is what happens". No bars (these are future projections).
 */
export function buildTimelineView(
  state: BattleState,
  ctSequence: readonly CtTimelineEntry[],
  preview = false,
): TimelineView {
  const alive = (id: string | undefined): PokemonInstance | null => {
    const pokemon = id ? state.pokemon.get(id) : undefined;
    return pokemon && pokemon.currentHp > 0 ? pokemon : null;
  };
  const entries: TimelineEntryView[] = [];
  const seen = new Set<string>();

  if (preview) {
    for (const entry of ctSequence) {
      const pokemon = alive(entry.pokemonId);
      if (!pokemon) {
        continue;
      }
      if (seen.has(pokemon.id)) {
        entries.push(timelineEntry(pokemon, { dimmed: true }));
        continue;
      }
      seen.add(pokemon.id);
      // The deciding mon's first slot in the resulting order = where "you" land after this move.
      entries.push(timelineEntry(pokemon, { isSelf: pokemon.id === state.activePokemonId }));
    }
    return { showCtBars: false, entries };
  }

  const active = alive(state.activePokemonId);
  if (active) {
    entries.push(timelineEntry(active, { isActive: true }));
    seen.add(active.id);
  }
  for (const entry of ctSequence) {
    const pokemon = alive(entry.pokemonId);
    if (!pokemon) {
      continue;
    }
    if (seen.has(pokemon.id)) {
      entries.push(timelineEntry(pokemon, { dimmed: true }));
      continue;
    }
    seen.add(pokemon.id);
    entries.push(timelineEntry(pokemon, { ct: state.ctSnapshot?.[pokemon.id] ?? 0 }));
  }
  return { showCtBars: true, entries };
}
