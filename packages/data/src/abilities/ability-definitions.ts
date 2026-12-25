import type {
  AbilityHandler,
  AfterDamageContext,
  AfterDamageDealtContext,
  AuraCheckContext,
  BattleEvent,
  BattleStartContext,
  LastHitContext,
  MoveDefinition,
  PokemonInstance,
  StatusType as StatusTypeAlias,
  VolatileStatus,
} from "@pokemon-tactic/core";
import {
  AbilityChangeReason,
  Arrival,
  abilityLeftByCopy,
  abilityShieldBlock,
  applyAbilityChange,
  applyOpponentStatDrop,
  applyStageWrite,
  applyStatStage,
  applyTransform,
  applyTypeOverride,
  areOppositeGenders,
  BattleEventType,
  Category,
  carriedAbilityId,
  changeBattleForm,
  consumeHeldItem,
  EffectKind,
  EntryHazardKind,
  effectiveAbilityId,
  effectiveCombatStats,
  effectiveGender,
  effectiveHeldItem,
  FieldTerrain,
  fightersOf,
  formsTurnedBy,
  getFieldTerrainAt,
  hasSubstitute,
  hitsDefense,
  holdsAbilityShield,
  inflictAbilityStatus,
  isAbilityUncopyable,
  isAbilityUntransferable,
  isHeldItemLocked,
  isHome,
  isImmuneToPowderMove,
  isMajorStatus,
  manhattanDistance,
  moveHasSecondaryEffect,
  PokemonGender,
  PokemonType,
  ProtectionReason,
  pickUpSpentItem,
  postEntryHazard,
  postFieldTerrain,
  recycleConsumedItem,
  removeDamageScreens,
  resetStatStages,
  resolveBaseTypes,
  restoreHp,
  StatName,
  StatusType,
  settleParadoxStat,
  setVisualForm,
  shrugsOffAddedFlinch,
  stealHeldItem,
  summonWeather,
  TargetingKind,
  TypeChangeReason,
  tryDestinyKnot,
  turnBattleForm,
  WEATHER_DEFAULT_DURATION,
  Weather,
} from "@pokemon-tactic/core";

const SYNC_STATUSES: ReadonlySet<StatusTypeAlias> = new Set<StatusTypeAlias>([
  StatusType.Burned,
  StatusType.Paralyzed,
  StatusType.Poisoned,
  StatusType.BadlyPoisoned,
]);

function hasMajorStatus(pokemon: PokemonInstance): boolean {
  return pokemon.statusEffects.some((s) => isMajorStatus(s.type));
}

function chebyshev(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

/** Nearest living enemy of `self` by Chebyshev distance (ties keep the first) — shared by Copie/Imposteur. */
function nearestLivingEnemy(
  self: PokemonInstance,
  state: { pokemon: Map<string, PokemonInstance> },
  isEligible: (enemy: PokemonInstance) => boolean = () => true,
): PokemonInstance | undefined {
  const enemies = fightersOf(state).filter(
    (p) => p.playerId !== self.playerId && p.currentHp > 0 && isEligible(p),
  );
  if (enemies.length === 0) {
    return undefined;
  }
  return enemies.reduce((a, b) =>
    chebyshev(self.position, a.position) <= chebyshev(self.position, b.position) ? a : b,
  );
}

const PINCH_THRESHOLD = 1 / 3;

function checkPinchThresholdCross(pokemon: PokemonInstance, abilityId: string): BattleEvent[] {
  // A blow that knocks its holder out crosses the threshold too, but there is nothing left to boost.
  if (pokemon.currentHp <= 0) {
    return [];
  }
  const ratio = pokemon.currentHp / pokemon.maxHp;
  if (ratio > PINCH_THRESHOLD) {
    pokemon.abilityFirstTriggered = false;
    return [];
  }
  if (pokemon.abilityFirstTriggered) {
    return [];
  }
  pokemon.abilityFirstTriggered = true;
  return [
    {
      type: BattleEventType.AbilityActivated,
      pokemonId: pokemon.id,
      abilityId,
      targetIds: [pokemon.id],
    },
  ];
}

function pinchBooster(id: string, moveType: PokemonType): AbilityHandler {
  return {
    id,
    onDamageModify: (context) => {
      if (
        context.isAttacker &&
        context.move.type === moveType &&
        context.self.currentHp / context.self.maxHp <= PINCH_THRESHOLD
      ) {
        return 1.5;
      }
      return 1.0;
    },
    onAfterDamageReceived: (context) => checkPinchThresholdCross(context.self, id),
    onBattleStart: (context) => checkPinchThresholdCross(context.self, id),
  };
}

const overgrow = pinchBooster("overgrow", PokemonType.Grass);
const blaze = pinchBooster("blaze", PokemonType.Fire);
const torrent = pinchBooster("torrent", PokemonType.Water);

/** Regard Vif, Œil Révélateur: nobody lowers the Accuracy of the holder. */
const accuracyGuard = (id: string): AbilityHandler => ({
  id,
  onStatChangeBlocked: (context) => {
    if (context.stat !== StatName.Accuracy || context.stages >= 0) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: id,
          targetIds: [context.self.id],
        },
      ],
    };
  },
});
const keenEye = accuracyGuard("keen-eye");

function abilityEvent(self: PokemonInstance, abilityId: string, targetIds: string[]): BattleEvent {
  return { type: BattleEventType.AbilityActivated, pokemonId: self.id, abilityId, targetIds };
}

/** The status a reactive talent gives, announced when it takes (Statik, Synchro, Chaîne Toxique). */
function giveStatus(
  context: AfterDamageContext | AfterDamageDealtContext,
  abilityId: string,
  status: StatusTypeAlias,
): BattleEvent[] {
  const [target, targetTypes] =
    "attacker" in context
      ? [context.attacker, context.attackerTypes]
      : [context.target, context.targetTypes];
  const events = inflictAbilityStatus({
    state: context.state,
    source: context.self,
    sourceTypes: context.selfTypes,
    target,
    targetTypes,
    status,
    random: context.random,
    abilityRegistry: context.abilityRegistry,
    ...("attacker" in context ? { statusRules: context.statusRules } : {}),
  });
  return events.length === 0 ? [] : [abilityEvent(context.self, abilityId, [target.id]), ...events];
}

function isTouched(context: AfterDamageContext): boolean {
  return context.move.flags?.contact === true && context.contactNullified !== true;
}

/** Statik, Point Poison, Corps Ardent: three times out of ten, touching the holder gives a status. */
function contactStatus(abilityId: string, status: StatusTypeAlias): AbilityHandler {
  return {
    id: abilityId,
    onAfterDamageReceived: (context) =>
      isTouched(context) && context.random() < 0.3 ? giveStatus(context, abilityId, status) : [],
  };
}

const staticAbility = contactStatus("static", StatusType.Paralyzed);

const guts: AbilityHandler = {
  id: "guts",
  onDamageModify: (context) => {
    if (
      context.isAttacker &&
      context.move.category === Category.Physical &&
      // Guts boosts the user's Attack stat only; moves that draw from another stat
      // (attackStatSource set) are not affected.
      context.move.attackStatSource === undefined &&
      hasMajorStatus(context.self)
    ) {
      return 1.5;
    }
    return 1.0;
  },
  onAfterStatusReceived: (context) => {
    if (!isMajorStatus(context.status)) {
      return [];
    }
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "guts",
        targetIds: [context.self.id],
      },
    ];
  },
};

const synchronize: AbilityHandler = {
  id: "synchronize",
  onAfterStatusReceived: (context) => {
    if (!SYNC_STATUSES.has(context.status) || !context.source) {
      return [];
    }
    const events = inflictAbilityStatus({
      state: context.state,
      source: context.self,
      sourceTypes: context.selfTypes,
      target: context.source,
      targetTypes: context.sourceTypes,
      status: context.status,
      random: context.random,
      abilityRegistry: context.abilityRegistry,
    });
    return events.length === 0
      ? []
      : [abilityEvent(context.self, "synchronize", [context.source.id]), ...events];
  },
};

/** Lévitation, Lévitaboost: Ground moves pass under the holder (`effective-flying` does the rest). */
const floats = (abilityId: string): AbilityHandler => ({
  id: abilityId,
  onTypeImmunity: (context) => {
    if (context.moveType !== PokemonType.Ground || context.hitsAirborne === true) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId,
          targetIds: [context.self.id],
        },
      ],
    };
  },
});
const levitate = floats("levitate");

const sturdy: AbilityHandler = {
  id: "sturdy",
};

/** An ability immune to the listed statuses, announcing itself when it blocks one. */
function blocksStatuses(
  abilityId: string,
  statuses: readonly StatusTypeAlias[],
): NonNullable<AbilityHandler["onStatusBlocked"]> {
  return (context) =>
    statuses.includes(context.status)
      ? {
          blocked: true,
          events: [
            {
              type: BattleEventType.AbilityActivated,
              pokemonId: context.self.id,
              abilityId,
              targetIds: [context.self.id],
            },
          ],
        }
      : { blocked: false, events: [] };
}

/** Intimidation and Nectar Mielleux stop at the Clone standing in front of `target`. */
function stoppedBySubstitute(target: PokemonInstance, stat: StatName): BattleEvent {
  return {
    type: BattleEventType.StatChangeBlocked,
    pokemonId: target.id,
    stat,
    reason: ProtectionReason.Substitute,
  };
}

/**
 * One Intimidation hit on `target`, pushing its events; says whether Attack actually moved and
 * which Acharné / Battant boost it woke, both kept on the status so the aura can undo them.
 *
 * Canon order (plan 227): a Clone stops everything, then an ability immune to Intimidation itself (Tempo Perso, Attention, Benêt,
 * Querelleur — via `onStatusBlocked` on the Intimidated status), then the blockers of any
 * opponent stat drop (Corps Sain, Hyper Cutter, Talisman Sain, Brume), then the drop, then
 * Acharné / Battant. A blocked target still receives the status (with `statChangeApplied: false`)
 * so the aura does not fire again on every check while the Pokemon stays adjacent.
 */
function intimidateTarget(
  context: AuraCheckContext,
  target: PokemonInstance,
  events: BattleEvent[],
): Pick<VolatileStatus, "statChangeApplied" | "appliedStages" | "retaliation"> {
  if (hasSubstitute(target)) {
    events.push(stoppedBySubstitute(target, StatName.Attack));
    return { statChangeApplied: false };
  }
  const immunity = context.abilityRegistry?.getForPokemon(target)?.onStatusBlocked?.({
    self: target,
    status: StatusType.Intimidated,
    source: context.self,
    weather: context.readWeather(),
  });
  if (immunity?.blocked) {
    events.push(...immunity.events);
    // Chien de Garde: its boost leaves with the aura, like Acharné's.
    const retaliation = immunity.events.flatMap((event) =>
      event.type === BattleEventType.StatChanged
        ? [{ stat: event.stat, stages: event.stages }]
        : [],
    );
    return { statChangeApplied: false, retaliation };
  }

  const {
    events: dropEvents,
    actualChange,
    retaliation,
  } = applyOpponentStatDrop({
    state: context.state,
    abilityRegistry: context.abilityRegistry,
    itemRegistry: context.itemRegistry,
    target,
    targetTypes: resolveBaseTypes(target, context.pokemonTypesMap),
    source: context.self,
    sourceTypes: resolveBaseTypes(context.self, context.pokemonTypesMap),
    stat: StatName.Attack,
    stages: -1,
  });
  events.push(...dropEvents);
  intimidationItemReaction(context, target, events);
  return { statChangeApplied: actualChange !== 0, appliedStages: actualChange, retaliation };
}

/**
 * Orbe Frousse (adrenaline-orb): the holder reacts to an Intimidation that reached its stat drop,
 * landed or blocked (Showdown: blocked by Hyper Cutter still counts), unless the Pokémon is immune to
 * the Intimidation itself.
 */
function intimidationItemReaction(
  context: AuraCheckContext,
  target: PokemonInstance,
  events: BattleEvent[],
): void {
  const item = effectiveHeldItem(context.state, target, context.itemRegistry);
  if (item?.onIntimidated === undefined) {
    return;
  }
  const result = item.onIntimidated(target);
  events.push(...result.events);
  if (result.consumeItem) {
    consumeHeldItem(target, { isBerry: item.isBerry });
  }
}

const intimidate: AbilityHandler = {
  id: "intimidate",
  onAuraCheck: (context) => {
    const events: BattleEvent[] = [];
    const targetIds: string[] = [];

    for (const pokemon of fightersOf(context.state)) {
      if (pokemon.playerId === context.self.playerId) {
        continue;
      }
      if (pokemon.currentHp <= 0) {
        continue;
      }
      if (chebyshev(context.self.position, pokemon.position) > 1) {
        continue;
      }

      const alreadyIntimidated = pokemon.volatileStatuses.some(
        (v) => v.type === StatusType.Intimidated && v.sourceId === context.self.id,
      );
      if (alreadyIntimidated) {
        continue;
      }

      const outcome = intimidateTarget(context, pokemon, events);
      pokemon.volatileStatuses.push({
        type: StatusType.Intimidated,
        remainingTurns: -1,
        sourceId: context.self.id,
        ...outcome,
      });
      targetIds.push(pokemon.id);
      // Annoncé seulement s'il a été subi : un blocage s'annonce déjà par son talent ou son objet.
      if (outcome.statChangeApplied) {
        events.push({
          type: BattleEventType.StatusApplied,
          targetId: pokemon.id,
          status: StatusType.Intimidated,
        });
      }
    }

    if (targetIds.length > 0) {
      events.unshift({
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "intimidate",
        targetIds,
      });
    }

    return events;
  },
};

const cuteCharm: AbilityHandler = {
  id: "cute-charm",
  onAfterDamageReceived: (context) => {
    if (!isTouched(context)) {
      return [];
    }
    if (!areOppositeGenders(context.self, context.attacker)) {
      return [];
    }
    if (context.random() >= 0.3) {
      return [];
    }
    const events = giveStatus(context, "cute-charm", StatusType.Infatuated);
    return events.length === 0
      ? []
      : [...events, ...tryDestinyKnot(context.state, context.attacker, context.self)];
  },
};

const thickFat: AbilityHandler = {
  id: "thick-fat",
  onDamageModify: (context) => {
    if (
      !context.isAttacker &&
      (context.move.type === PokemonType.Fire || context.move.type === PokemonType.Ice)
    ) {
      return 0.5;
    }
    return 1.0;
  },
  onAfterDamageReceived: (context) => {
    if (context.self.currentHp <= 0) {
      return [];
    }
    if (context.move.type !== PokemonType.Fire && context.move.type !== PokemonType.Ice) {
      return [];
    }
    if (context.damageDealt <= 0) {
      return [];
    }
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "thick-fat",
        targetIds: [context.self.id],
      },
    ];
  },
};

const adaptability: AbilityHandler = {
  id: "adaptability",
};

// Blocks every stat drop another Pokémon inflicts (Corps Sain, Écran Fumée).
function statDropBlocker(abilityId: string): AbilityHandler {
  return {
    id: abilityId,
    onStatChangeBlocked: (context) => {
      if (context.stages >= 0) {
        return { blocked: false, events: [] };
      }
      return {
        blocked: true,
        events: [
          {
            type: BattleEventType.AbilityActivated,
            pokemonId: context.self.id,
            abilityId,
            targetIds: [context.self.id],
          },
        ],
      };
    },
  };
}

const clearBody = statDropBlocker("clear-body");

const poisonPoint = contactStatus("poison-point", StatusType.Poisoned);

const technician: AbilityHandler = {
  id: "technician",
  onDamageModify: (context) => {
    if (
      context.isAttacker &&
      context.move.power !== undefined &&
      context.move.power > 0 &&
      context.move.power <= 60
    ) {
      return 1.5;
    }
    return 1.0;
  },
};

const magnetPull: AbilityHandler = {
  id: "magnet-pull",
  onAuraCheck: (context) => {
    const events: BattleEvent[] = [];
    const targetIds: string[] = [];

    for (const pokemon of fightersOf(context.state)) {
      if (pokemon.playerId === context.self.playerId) {
        continue;
      }
      if (pokemon.currentHp <= 0) {
        continue;
      }
      if (chebyshev(context.self.position, pokemon.position) > 1) {
        continue;
      }

      const types = context.pokemonTypesMap.get(pokemon.definitionId) ?? [];
      if (!types.includes(PokemonType.Steel)) {
        continue;
      }

      const alreadyTrapped = pokemon.volatileStatuses.some(
        (v) =>
          v.type === StatusType.Trapped &&
          v.remainingTurns === -1 &&
          v.sourceId === context.self.id,
      );
      if (alreadyTrapped) {
        continue;
      }

      pokemon.volatileStatuses.push({
        type: StatusType.Trapped,
        remainingTurns: -1,
        sourceId: context.self.id,
      });
      targetIds.push(pokemon.id);
      events.push({
        type: BattleEventType.StatusApplied,
        targetId: pokemon.id,
        status: StatusType.Trapped,
      });
    }

    if (targetIds.length > 0) {
      events.unshift({
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "magnet-pull",
        targetIds,
      });
    }

    return events;
  },
};

const sandVeil: AbilityHandler = {
  id: "sand-veil",
  weatherEvasionBoost: { weather: Weather.Sandstorm, stages: 1 },
};

const ownTempo: AbilityHandler = {
  id: "own-tempo",
  onStatusBlocked: blocksStatuses("own-tempo", [StatusType.Confused, StatusType.Intimidated]),
};

const earlyBird: AbilityHandler = {
  id: "early-bird",
  onStatusDurationModify: (context) => {
    if (context.status !== StatusType.Asleep) {
      return { duration: context.duration, events: [] };
    }
    return { duration: Math.ceil(context.duration / 2), events: [] };
  },
};

// Glu (sticky-hold): a marker ability. Its effect — blocking item removal / theft / swap — is read
// directly by the item-manipulation guard in the core (isItemProtectedByStickyHold); no hook needed.
const stickyHold: AbilityHandler = {
  id: "sticky-hold",
};

// Paratonnerre and Lavabo (storm-drain): absorb one type, heal 1/4 and raise Sp. Atk by one stage
// (no redirection on the grid).
function typeAbsorbSpAttack(abilityId: string, absorbedType: PokemonType): AbilityHandler {
  return {
    id: abilityId,
    onTypeImmunity: (context) => {
      if (context.moveType !== absorbedType) {
        return { blocked: false, events: [] };
      }
      const events: BattleEvent[] = [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId,
          targetIds: [context.self.id],
        },
      ];
      events.push(...restoreHp(context.self, context.self.maxHp / 4));
      events.push(
        ...applyStageWrite(
          context.self,
          StatName.SpAttack,
          context.self.statStages[StatName.SpAttack] + 1,
        ),
      );
      return { blocked: true, events };
    },
  };
}

const lightningRod = typeAbsorbSpAttack("lightning-rod", PokemonType.Electric);

const magicGuard: AbilityHandler = {
  id: "magic-guard",
  blocksIndirectDamage: true,
};

const noGuard: AbilityHandler = {
  id: "no-guard",
  onAccuracyOverride: () => true,
};

const moxie: AbilityHandler = {
  id: "moxie",
  onAfterKO: (context) => raiseOwnStat(context.self, StatName.Attack, 1, "moxie"),
};

const multiscale: AbilityHandler = {
  id: "multiscale",
  onDamageModify: (context) => {
    if (!context.isAttacker && context.self.currentHp === context.self.maxHp) {
      return 0.5;
    }
    return 1.0;
  },
};

const waterAbsorb: AbilityHandler = {
  id: "water-absorb",
  onTypeImmunity: (context) => {
    if (context.moveType !== PokemonType.Water) {
      return { blocked: false, events: [] };
    }
    const events: BattleEvent[] = [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "water-absorb",
        targetIds: [context.self.id],
      },
    ];
    events.push(...restoreHp(context.self, context.self.maxHp / 4));
    return { blocked: true, events };
  },
};

// Torche (flash-fire): the boost outlives the ability (Champions), so the damage calculator applies it.
const flashFire: AbilityHandler = {
  id: "flash-fire",
  onTypeImmunity: (context) => {
    if (context.moveType !== PokemonType.Fire) {
      return { blocked: false, events: [] };
    }
    context.self.hasAbsorbedFire = true;
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "flash-fire",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

const voltAbsorb: AbilityHandler = {
  id: "volt-absorb",
  onTypeImmunity: (context) => {
    if (context.moveType !== PokemonType.Electric) {
      return { blocked: false, events: [] };
    }
    const events: BattleEvent[] = [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "volt-absorb",
        targetIds: [context.self.id],
      },
    ];
    events.push(...restoreHp(context.self, context.self.maxHp / 4));
    return { blocked: true, events };
  },
};

// Batch B abilities

const vitalSpirit: AbilityHandler = {
  id: "vital-spirit",
  onStatusBlocked: (context) => {
    if (context.status !== StatusType.Asleep) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "vital-spirit",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

const insomnia: AbilityHandler = {
  id: "insomnia",
  onStatusBlocked: (context) => {
    if (context.status !== StatusType.Asleep) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "insomnia",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

const cursedBody: AbilityHandler = {
  id: "cursed-body",
  onAfterDamageReceived: (context) =>
    context.self.currentHp > 0 && isTouched(context) && context.random() < 0.3
      ? giveStatus(context, "cursed-body", StatusType.Confused)
      : [],
};

const rockHead: AbilityHandler = {
  id: "rock-head",
  blocksRecoil: true,
};

const limber: AbilityHandler = {
  id: "limber",
  onStatusBlocked: (context) => {
    if (context.status !== StatusType.Paralyzed) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "limber",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

const ironFist: AbilityHandler = {
  id: "iron-fist",
  onDamageModify: (context) => {
    if (context.isAttacker && context.move.flags?.punch) {
      return 1.2;
    }
    return 1.0;
  },
};

const MAJOR_STATUSES_FOR_CURE: ReadonlySet<StatusTypeAlias> = new Set<StatusTypeAlias>([
  StatusType.Burned,
  StatusType.Frozen,
  StatusType.Paralyzed,
  StatusType.Poisoned,
  StatusType.BadlyPoisoned,
  StatusType.Asleep,
]);

const naturalCure: AbilityHandler = {
  id: "natural-cure",
  onEndTurn: (context) => {
    const cured = context.self.statusEffects.filter((s) => MAJOR_STATUSES_FOR_CURE.has(s.type));
    if (cured.length === 0) {
      return [];
    }
    context.self.statusEffects = context.self.statusEffects.filter(
      (s) => !MAJOR_STATUSES_FOR_CURE.has(s.type),
    );
    return [
      ...cured.map((s) => ({
        type: BattleEventType.StatusRemoved as typeof BattleEventType.StatusRemoved,
        targetId: context.self.id,
        status: s.type,
      })),
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "natural-cure",
        targetIds: [context.self.id],
      },
    ];
  },
};

const battleArmor: AbilityHandler = {
  id: "battle-armor",
  preventsCrit: true,
};

// Batch C abilities

// Pose Spore (effect-spore): the spores are a powder, Envelocape and Plante mons breathe them safely.
const effectSpore: AbilityHandler = {
  id: "effect-spore",
  onAfterDamageReceived: (context) => {
    const { self, attacker, move, state } = context;
    const shrugsOffSpores = isImmuneToPowderMove(
      state,
      attacker,
      { ...move, flags: { powder: true } },
      context.attackerTypes,
      self,
      context.abilityRegistry,
      context.itemRegistry,
    );
    if (!isTouched(context) || shrugsOffSpores) {
      return [];
    }
    // One roll out of 100: 11 sleep, 10 paralysis, 9 poison.
    const roll = Math.floor(context.random() * 100);
    if (roll >= 30) {
      return [];
    }
    const status =
      roll < 11 ? StatusType.Asleep : roll < 21 ? StatusType.Paralyzed : StatusType.Poisoned;
    return giveStatus(context, "effect-spore", status);
  },
};

const cloudNine: AbilityHandler = {
  id: "cloud-nine",
  suppressesWeatherEffects: true,
};

const shellArmor: AbilityHandler = {
  id: "shell-armor",
  preventsCrit: true,
};

const hyperCutter: AbilityHandler = {
  id: "hyper-cutter",
  onStatChangeBlocked: (context) => {
    if (context.stat !== StatName.Attack || context.stages >= 0) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "hyper-cutter",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

const oblivious: AbilityHandler = {
  id: "oblivious",
  onStatusBlocked: blocksStatuses("oblivious", [StatusType.Infatuated, StatusType.Intimidated]),
  onMoveImmunity: (context) => {
    if (context.move.id !== "captivate") {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "oblivious",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

const flameBody = contactStatus("flame-body", StatusType.Burned);

/** Calque takes Garde Mystik, which Imitation can't; every other talent is out of reach of both (canon). */
const TRACEABLE_THOUGH_UNCOPYABLE = "wonder-guard";

const trace: AbilityHandler = {
  id: "trace",
  onBattleStart: (context) => {
    // Garde-Talent keeps Calque itself (canon).
    if (holdsAbilityShield(context.self)) {
      return [];
    }
    const isTraceable = (enemy: PokemonInstance): boolean => {
      const abilityId = carriedAbilityId(enemy);
      return (
        abilityId !== undefined &&
        (abilityId === TRACEABLE_THOUGH_UNCOPYABLE ||
          !isAbilityUncopyable(context.abilityRegistry, abilityId))
      );
    };
    const nearest = nearestLivingEnemy(context.self, context.state, isTraceable);
    const copiedId = nearest === undefined ? undefined : carriedAbilityId(nearest);
    if (nearest === undefined || copiedId === undefined) {
      return [];
    }
    context.self.abilityIdOverride = copiedId;
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "trace",
        targetIds: [nearest.id],
      },
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: copiedId,
        targetIds: [context.self.id],
      },
    ];
  },
};

// Imposteur (imposter, plan 157): at battle start, the holder Morphs into the nearest enemy —
// canon-faithful "the one it faces" (deterministic mirror slot → nearest on the grid, decision
// #652). Mechanically identical to the transform move. Skips a target behind a Substitute, an
// already-transformed target, or one whose ability is itself Imposteur (anti-loop, #652). The
// holder's own Imposteur no longer re-triggers once transformed (transformState replaces it as the
// effective ability, #652).
const imposter: AbilityHandler = {
  id: "imposter",
  onBattleStart: (context) => {
    if (context.self.transformState) {
      return [];
    }
    const nearest = nearestLivingEnemy(context.self, context.state);
    if (!nearest) {
      return [];
    }
    if (nearest.transformState || (nearest.substituteHp ?? 0) > 0) {
      return [];
    }
    const targetAbilityId = effectiveAbilityId(nearest);
    if (targetAbilityId === "imposter") {
      return [];
    }
    const targetTypes = resolveBaseTypes(nearest, context.pokemonTypesMap);
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "imposter",
        targetIds: [nearest.id],
      },
      ...applyTransform(
        context.self,
        nearest,
        targetTypes,
        abilityLeftByCopy(context.abilityRegistry, targetAbilityId),
      ),
    ];
  },
};

const swiftSwim: AbilityHandler = {
  id: "swift-swim",
  weatherSpeedBoost: { weather: Weather.Rain, multiplier: 2 },
};

// Batch D abilities

/** Écran Poudre and Cape Obscure stop Chaîne Toxique and Toxitouche, though neither is an added effect. */
function shrugsOffPoisonousTouch({
  state,
  target,
  itemRegistry,
}: AfterDamageDealtContext): boolean {
  return (
    effectiveAbilityId(target) === "shield-dust" ||
    effectiveHeldItem(state, target, itemRegistry)?.suppressesIncomingSecondary === true
  );
}

const poisonTouch: AbilityHandler = {
  id: "poison-touch",
  onAfterDamageDealt: (context) =>
    context.move.flags?.contact === true &&
    !shrugsOffPoisonousTouch(context) &&
    context.random() < 0.3
      ? giveStatus(context, "poison-touch", StatusType.Poisoned)
      : [],
};

const filter: AbilityHandler = {
  id: "filter",
  onDamageModify: (context) => {
    if (context.isAttacker) {
      return 1.0;
    }
    if (context.effectiveness <= 1.0) {
      return 1.0;
    }
    return 0.75;
  },
};

const compoundEyes: AbilityHandler = {
  id: "compound-eyes",
  accuracyMultiplier: 1.3,
};

const swarm = pinchBooster("swarm", PokemonType.Bug);

const waterVeil: AbilityHandler = {
  id: "water-veil",
  onStatusBlocked: (context) => {
    if (context.status !== StatusType.Burned) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "water-veil",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

const pressure: AbilityHandler = {
  id: "pressure",
  targetedCtBonus: 50,
};

const shieldDust: AbilityHandler = {
  id: "shield-dust",
};

// Attention (inner-focus): never flinches, immune to Intimidation (Gen 8+).
const innerFocus: AbilityHandler = {
  id: "inner-focus",
  onStatusBlocked: blocksStatuses("inner-focus", [StatusType.Flinch, StatusType.Intimidated]),
};

const chlorophyll: AbilityHandler = {
  id: "chlorophyll",
  weatherSpeedBoost: { weather: Weather.Sun, multiplier: 2 },
};

// Téméraire (reckless): +20% damage on moves that inflict recoil. Silent (damage modifier).
const reckless: AbilityHandler = {
  id: "reckless",
  onDamageModify: (context) => {
    if (!context.isAttacker) {
      return 1.0;
    }
    const hasRecoil = context.move.effects.some((effect) => effect.kind === EffectKind.Recoil);
    return hasRecoil ? 1.2 : 1.0;
  },
};

// Rivalité (rivalry): +25% vs same-gender target, -25% vs opposite gender, neutral if either is
// genderless. Silent (damage modifier).
const rivalry: AbilityHandler = {
  id: "rivalry",
  onDamageModify: (context) => {
    if (!context.isAttacker) {
      return 1.0;
    }
    const selfGender = effectiveGender(context.self);
    const opponentGender = effectiveGender(context.opponent);
    if (selfGender === PokemonGender.Genderless || opponentGender === PokemonGender.Genderless) {
      return 1.0;
    }
    return selfGender === opponentGender ? 1.25 : 0.75;
  },
};

// Lentiteintée (tinted-lens): "not very effective" hits deal double damage. Silent.
const tintedLens: AbilityHandler = {
  id: "tinted-lens",
  onDamageModify: (context) => {
    if (context.isAttacker && context.effectiveness < 1) {
      return 2.0;
    }
    return 1.0;
  },
};

// Régé-Force (regenerator): no switch mechanic in this tactical game (cf. plan 136), reinterpreted
// as a small passive heal (1/16 max HP) at end of turn.
const regenerator: AbilityHandler = {
  id: "regenerator",
  onEndTurn: (context) => {
    if (context.self.currentHp <= 0) {
      return [];
    }
    const healing = restoreHp(context.self, context.self.maxHp / 16);
    if (healing.length === 0) {
      return [];
    }
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "regenerator",
        targetIds: [context.self.id],
      },
      ...healing,
    ];
  },
};

// Sniper (sniper): critical hits deal 1.5x more (stacks with the 1.5x crit mod → 2.25x). Silent.
const sniper: AbilityHandler = {
  id: "sniper",
  onDamageModify: (context) => (context.isAttacker && context.isCrit ? 1.5 : 1.0),
};

// Colérique (anger-point): taking a critical hit maximizes Attack (+6 stages).
const angerPoint: AbilityHandler = {
  id: "anger-point",
  onAfterDamageReceived: (context) =>
    context.self.currentHp <= 0 || !context.isCrit
      ? []
      : raiseOwnStat(context.self, StatName.Attack, 12, "anger-point"),
};

// Acharné (defiant): when an opponent lowers one of our stats, raise Attack +2.
const defiant: AbilityHandler = {
  id: "defiant",
  onAfterStatLowered: (context) => raiseOwnStat(context.self, StatName.Attack, 2, "defiant"),
};

// Battant (competitive): when an opponent lowers one of our stats, raise Sp. Atk +2.
const competitive: AbilityHandler = {
  id: "competitive",
  onAfterStatLowered: (context) => raiseOwnStat(context.self, StatName.SpAttack, 2, "competitive"),
};

// Inconscient (unaware): ignores the opponent's stat stages in the damage formula.
// Implemented by id in damage-calculator.ts (marker handler).
const unaware: AbilityHandler = {
  id: "unaware",
};

// Querelleur (scrappy): Normal/Fighting moves ignore Ghost's type immunity.
// Implemented by id in damage-calculator.ts + effect-processor.ts. Immune to Intimidation (Gen 8+).
const scrappy: AbilityHandler = {
  id: "scrappy",
  onStatusBlocked: blocksStatuses("scrappy", [StatusType.Intimidated]),
};

// Multi-Coups (skill-link): variable-hit moves always land the maximum number of hits.
// Implemented by id in handle-damage.ts (marker handler).
const skillLink: AbilityHandler = {
  id: "skill-link",
};

// ===== Plan 137 — Tier B =====

/** Raise one of the holder's stats, announced by its ability; nothing at all once at +6. */
function raiseOwnStat(
  self: PokemonInstance,
  stat: StatName,
  stages: number,
  abilityId: string,
): BattleEvent[] {
  return applyStatChanges(self, abilityId, [{ stat, delta: stages }]);
}

/** End-of-turn heal of max(1, floor(maxHp/16)), gated on the given effective weather. */
function makeWeatherHeal(abilityId: string, weather: Weather): AbilityHandler {
  return {
    id: abilityId,
    onEndTurn: (context) => {
      if (context.feltWeather !== weather || context.self.currentHp <= 0) {
        return [];
      }
      const healing = restoreHp(context.self, context.self.maxHp / 16);
      if (healing.length === 0) {
        return [];
      }
      return [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId,
          targetIds: [context.self.id],
        },
        ...healing,
      ];
    },
  };
}

// Cœur de Coq (big-pecks): blocks Defense drops.
const bigPecks: AbilityHandler = {
  id: "big-pecks",
  onStatChangeBlocked: (context) => {
    if (context.stat !== StatName.Defense || context.stages >= 0) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "big-pecks",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

// Lumiattirance (illuminate): blocks Accuracy drops (Gen 9 effect).
const illuminate: AbilityHandler = {
  id: "illuminate",
  onStatChangeBlocked: (context) => {
    if (context.stat !== StatName.Accuracy || context.stages >= 0) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "illuminate",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

// Vaccin (immunity): immune to poison (Poisoned + BadlyPoisoned).
const immunity: AbilityHandler = {
  id: "immunity",
  onStatusBlocked: (context) => {
    if (context.status !== StatusType.Poisoned && context.status !== StatusType.BadlyPoisoned) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "immunity",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

// Baigne Sable (sand-rush): doubles speed (CT gain) under Sandstorm.
const sandRush: AbilityHandler = {
  id: "sand-rush",
  weatherSpeedBoost: { weather: Weather.Sandstorm, multiplier: 2 },
};

// Rideau Neige (snow-cloak): +1 evasion under Snow.
const snowCloak: AbilityHandler = {
  id: "snow-cloak",
  weatherEvasionBoost: { weather: Weather.Snow, stages: 1 },
};

// Phobique (rattled): hit by a Dark/Ghost/Bug move → +1 Speed.
const RATTLED_TRIGGER_TYPES: ReadonlySet<PokemonType> = new Set<PokemonType>([
  PokemonType.Dark,
  PokemonType.Ghost,
  PokemonType.Bug,
]);
const rattled: AbilityHandler = {
  id: "rattled",
  onAfterDamageReceived: (context) => {
    if (
      context.self.currentHp <= 0 ||
      !RATTLED_TRIGGER_TYPES.has(context.move.type) ||
      context.damageDealt <= 0
    ) {
      return [];
    }
    return raiseOwnStat(context.self, StatName.Speed, 1, "rattled");
  },
};

// Mue (shed-skin): 33% chance to cure a major status at end of turn.
const shedSkin: AbilityHandler = {
  id: "shed-skin",
  onEndTurn: (context) => {
    const cured = context.self.statusEffects.filter((s) => MAJOR_STATUSES_FOR_CURE.has(s.type));
    if (cured.length === 0 || context.random() >= 1 / 3) {
      return [];
    }
    context.self.statusEffects = context.self.statusEffects.filter(
      (s) => !MAJOR_STATUSES_FOR_CURE.has(s.type),
    );
    return [
      ...cured.map((s) => ({
        type: BattleEventType.StatusRemoved as typeof BattleEventType.StatusRemoved,
        targetId: context.self.id,
        status: s.type,
      })),
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "shed-skin",
        targetIds: [context.self.id],
      },
    ];
  },
};

// Hydratation (hydration): cures major status at end of turn under Rain.
const hydration: AbilityHandler = {
  id: "hydration",
  onEndTurn: (context) => {
    if (context.feltWeather !== Weather.Rain) {
      return [];
    }
    const cured = context.self.statusEffects.filter((s) => MAJOR_STATUSES_FOR_CURE.has(s.type));
    if (cured.length === 0) {
      return [];
    }
    context.self.statusEffects = context.self.statusEffects.filter(
      (s) => !MAJOR_STATUSES_FOR_CURE.has(s.type),
    );
    return [
      ...cured.map((s) => ({
        type: BattleEventType.StatusRemoved as typeof BattleEventType.StatusRemoved,
        targetId: context.self.id,
        status: s.type,
      })),
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "hydration",
        targetIds: [context.self.id],
      },
    ];
  },
};

// Cuvette (rain-dish): heals ~1/16 max HP per turn under Rain.
const rainDish = makeWeatherHeal("rain-dish", Weather.Rain);

// Corps Gel (ice-body): heals ~1/16 max HP per turn under Snow.
const iceBody = makeWeatherHeal("ice-body", Weather.Snow);

// Écaille Spéciale (marvel-scale): physical damage taken ÷1.5 while a major status is active.
const marvelScale: AbilityHandler = {
  id: "marvel-scale",
  onDamageModify: (context) => {
    if (
      context.isAttacker ||
      context.move.category !== Category.Physical ||
      !hasMajorStatus(context.self)
    ) {
      return 1.0;
    }
    return 1 / 1.5;
  },
};

// Cœur Noble (justified): hit by a Dark move → +1 Attack.
const justified: AbilityHandler = {
  id: "justified",
  onAfterDamageReceived: (context) => {
    if (
      context.self.currentHp <= 0 ||
      context.move.type !== PokemonType.Dark ||
      context.damageDealt <= 0
    ) {
      return [];
    }
    return raiseOwnStat(context.self, StatName.Attack, 1, "justified");
  },
};

// Sécheresse (drought): summons harsh sunlight on entry (5 turns).
const drought: AbilityHandler = {
  id: "drought",
  weatherAutoSetter: { weather: Weather.Sun, turns: 5 },
};

// Impassible (steadfast): +1 Speed whenever the bearer flinches.
const steadfast: AbilityHandler = {
  id: "steadfast",
  onFlinch: (context) => raiseOwnStat(context.self, StatName.Speed, 1, "steadfast"),
};

// ===== Plan 138 — Tier C =====
// (Groupe A — Engrais/Brasier/Torrent/Essaim — déjà implémenté via `pinchBooster`.)

/** End-of-turn HP loss of max(1, floor(maxHp * fraction)); may KO (indirect-damage model). */
function weatherEndTurnLoss(
  self: PokemonInstance,
  abilityId: string,
  fraction: number,
): BattleEvent[] {
  if (self.currentHp <= 0) {
    return [];
  }
  const loss = Math.min(self.currentHp, Math.max(1, Math.floor(self.maxHp * fraction)));
  self.currentHp -= loss;
  const events: BattleEvent[] = [
    { type: BattleEventType.AbilityActivated, pokemonId: self.id, abilityId, targetIds: [self.id] },
    { type: BattleEventType.DamageDealt, targetId: self.id, amount: loss, effectiveness: 1 },
  ];
  if (self.currentHp <= 0) {
    events.push({ type: BattleEventType.PokemonKo, pokemonId: self.id, countdownStart: 0 });
  }
  return events;
}

/**
 * Not a "fresh boost" (`applyStatStage`): Feu Envieux and Voix Envoûtante punish a boost the target
 * chose, not the one their own hit or the end of the turn just gave it.
 *
 * Apply several signed stat-stage changes with a single AbilityActivated, clamped to [-6, 6]. */
function applyStatChanges(
  self: PokemonInstance,
  abilityId: string,
  changes: { stat: StatName; delta: number }[],
): BattleEvent[] {
  const applied = changes.flatMap(({ stat, delta }) =>
    applyStageWrite(self, stat, self.statStages[stat] + delta),
  );
  return applied.length === 0
    ? []
    : [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: self.id,
          abilityId,
          targetIds: [self.id],
        },
        ...applied,
      ];
}

// --- B : météo-dégâts ---

// Force Soleil (solar-power): ×1.5 special damage in harsh sunlight; loses 1/8 max HP each sunny turn.
const solarPower: AbilityHandler = {
  id: "solar-power",
  onDamageModify: (context) => {
    if (
      context.isAttacker &&
      context.feltWeather === Weather.Sun &&
      context.move.category === Category.Special
    ) {
      return 1.5;
    }
    return 1.0;
  },
  onEndTurn: (context) =>
    context.feltWeather === Weather.Sun
      ? weatherEndTurnLoss(context.self, "solar-power", 1 / 8)
      : [],
};

// Force Sable (sand-force): ×1.3 to Rock/Ground/Steel moves during a Sandstorm.
const SAND_FORCE_TYPES: ReadonlySet<PokemonType> = new Set<PokemonType>([
  PokemonType.Rock,
  PokemonType.Ground,
  PokemonType.Steel,
]);
const sandForce: AbilityHandler = {
  id: "sand-force",
  onDamageModify: (context) => {
    if (
      context.isAttacker &&
      context.weather === Weather.Sandstorm &&
      SAND_FORCE_TYPES.has(context.move.type)
    ) {
      return 1.3;
    }
    return 1.0;
  },
};

// Peau Sèche (dry-skin): Rain heals 1/8, Sun burns 1/8; Fire hits ×1.25; Water is absorbed as heal.
const drySkin: AbilityHandler = {
  id: "dry-skin",
  onTypeImmunity: (context) => {
    if (context.moveType !== PokemonType.Water) {
      return { blocked: false, events: [] };
    }
    const events: BattleEvent[] = [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "dry-skin",
        targetIds: [context.self.id],
      },
    ];
    events.push(...restoreHp(context.self, context.self.maxHp / 4));
    return { blocked: true, events };
  },
  onDamageModify: (context) => {
    if (!context.isAttacker && context.move.type === PokemonType.Fire) {
      return 1.25;
    }
    return 1.0;
  },
  onEndTurn: (context) => {
    if (context.self.currentHp <= 0) {
      return [];
    }
    if (context.feltWeather === Weather.Rain) {
      const healing = restoreHp(context.self, context.self.maxHp / 8);
      if (healing.length === 0) {
        return [];
      }
      return [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "dry-skin",
          targetIds: [context.self.id],
        },
        ...healing,
      ];
    }
    if (context.feltWeather === Weather.Sun) {
      return weatherEndTurnLoss(context.self, "dry-skin", 1 / 8);
    }
    return [];
  },
};

// Feuille Garde (leaf-guard): blocks major-status infliction in harsh sunlight.
const leafGuard: AbilityHandler = {
  id: "leaf-guard",
  onStatusBlocked: (context) => {
    if (context.weather !== Weather.Sun || !MAJOR_STATUSES_FOR_CURE.has(context.status)) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "leaf-guard",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

// Envelocape (overcoat): immune to powder moves.
const overcoat: AbilityHandler = {
  id: "overcoat",
  onMoveImmunity: (context) => {
    if (context.move.flags?.powder !== true) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "overcoat",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

// --- C : réactif / stat ---

// Armurouillée (weak-armor): hit by a physical move → Defense -1, Speed +2.
const weakArmor: AbilityHandler = {
  id: "weak-armor",
  onAfterDamageReceived: (context) => {
    if (
      context.self.currentHp <= 0 ||
      context.move.category !== Category.Physical ||
      context.damageDealt <= 0
    ) {
      return [];
    }
    return applyStatChanges(context.self, "weak-armor", [
      { stat: StatName.Defense, delta: -1 },
      { stat: StatName.Speed, delta: 2 },
    ]);
  },
};

// Pieds Confus (tangled-feet): incoming accuracy halved while the holder is confused.
const tangledFeet: AbilityHandler = {
  id: "tangled-feet",
  onEvasionModify: (context) =>
    context.self.volatileStatuses.some((v) => v.type === StatusType.Confused) ? 0.5 : 1.0,
};

// Pied Véloce (quick-feet): ×1.5 Speed (and ignores the paralysis cut) while a major status is active.
const quickFeet: AbilityHandler = {
  id: "quick-feet",
  statusSpeedBoost: { multiplier: 1.5 },
};

// Anti-Bruit (soundproof): immune to sound-based moves.
const soundproof: AbilityHandler = {
  id: "soundproof",
  onMoveImmunity: (context) => {
    if (context.move.flags?.sound !== true) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "soundproof",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

// Télécharge (download): on entry, +1 Attack or +1 Sp. Atk vs the nearest foe's lower defense.
const download: AbilityHandler = {
  id: "download",
  onBattleStart: (context) => {
    const nearest = nearestLivingEnemy(context.self, context.state);
    if (nearest === undefined) {
      return [];
    }
    const { defense, spDefense } = effectiveCombatStats(nearest);
    const boostedStat = defense <= spDefense ? StatName.Attack : StatName.SpAttack;
    return raiseOwnStat(context.self, boostedStat, 1, "download");
  },
};

// Peau Miracle (wonder-skin): incoming status moves have their accuracy halved.
const wonderSkin: AbilityHandler = {
  id: "wonder-skin",
  onEvasionModify: (context) => (context.move.category === Category.Status ? 0.5 : 1.0),
};

// --- D : medium ---

// Agitation (hustle): +50% physical damage, -20% physical accuracy.
const hustle: AbilityHandler = {
  id: "hustle",
  onDamageModify: (context) => {
    if (context.isAttacker && context.move.category === Category.Physical) {
      return 1.5;
    }
    return 1.0;
  },
  onAccuracyModify: (context) => (context.move.category === Category.Physical ? 0.8 : 1.0),
};

// Analyste (analytic): ×1.3 damage when the holder acts after the target.
const analytic: AbilityHandler = {
  id: "analytic",
  onDamageModify: (context) => (context.isAttacker && context.targetAlreadyActed ? 1.3 : 1.0),
};

// Puanteur (stench): 10% chance to flinch the target on a damaging hit.
const stench: AbilityHandler = {
  id: "stench",
  onAfterDamageDealt: (context) => {
    if (context.damageDealt <= 0 || context.random() >= 0.1) {
      return [];
    }
    const { state, self, target, move, abilityRegistry, itemRegistry } = context;
    if (
      target.volatileStatuses.some((v) => v.type === StatusType.Flinch) ||
      shrugsOffAddedFlinch(state, self, target, move, abilityRegistry, itemRegistry)
    ) {
      return [];
    }
    target.volatileStatuses.push({ type: StatusType.Flinch, remainingTurns: 1 });
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: self.id,
        abilityId: "stench",
        targetIds: [target.id],
      },
      {
        type: BattleEventType.StatusApplied,
        targetId: target.id,
        status: StatusType.Flinch,
      },
    ];
  },
};

// Suintement (liquid-ooze): draining the holder backfires — the drainer takes the heal as damage.
const liquidOoze: AbilityHandler = {
  id: "liquid-ooze",
  onDrainAttempt: (context) => ({
    redirect: true,
    events: [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "liquid-ooze",
        targetIds: [context.attacker.id],
      },
    ],
  }),
};

/** A contact attacker loses `1 / fraction` of its max HP, unless Garde Magik shields it. */
function contactRetaliation(
  context: AfterDamageContext,
  abilityId: string,
  fraction: number,
): BattleEvent[] {
  const { attacker } = context;
  if (
    context.move.flags?.contact !== true ||
    context.contactNullified ||
    context.attackerIgnoresIndirectDamage ||
    attacker.currentHp <= 0
  ) {
    return [];
  }
  const loss = Math.min(attacker.currentHp, Math.max(1, Math.floor(attacker.maxHp / fraction)));
  attacker.currentHp -= loss;
  const events: BattleEvent[] = [
    {
      type: BattleEventType.AbilityActivated,
      pokemonId: context.self.id,
      abilityId,
      targetIds: [attacker.id],
    },
    {
      type: BattleEventType.DamageDealt,
      targetId: attacker.id,
      amount: loss,
      effectiveness: 1,
    },
  ];
  if (attacker.currentHp <= 0) {
    events.push({ type: BattleEventType.PokemonKo, pokemonId: attacker.id, countdownStart: 0 });
  }
  return events;
}

// Boom Final (aftermath): KO'd by a contact move → the attacker loses 1/4 of its max HP.
const aftermath: AbilityHandler = {
  id: "aftermath",
  onAfterDamageReceived: (context) =>
    // Moiteur (damp) on the attacker cancels the Boom Final recoil it would otherwise take (Gen 4+,
    // relational: the recoil recipient carries Moiteur, mirrors the explosion gate, not field-wide).
    context.self.currentHp > 0 || effectiveAbilityId(context.attacker) === "damp"
      ? []
      : contactRetaliation(context, "aftermath", 4),
};

// Infiltration (infiltrator): handled engine-side via `abilityId` checks (substitute / screens /
// Voile Sacré / Brume bypass). The data entry only needs to register the id for the team builder.
const infiltrator: AbilityHandler = {
  id: "infiltrator",
};

// ===== Plan 139 — Modèle effet secondaire =====

// Sérénité (serene-grace): doubles the chance of a move's secondary effects (capped at 100%).
// Implemented by id in effect-processor.ts (marker handler).
const sereneGrace: AbilityHandler = {
  id: "serene-grace",
};

// Sans Limite (sheer-force): a move carrying secondary effects loses them but gains ×1.3 power.
// Suppression is handled by id in effect-processor.ts; the boost is the onDamageModify below.
const sheerForce: AbilityHandler = {
  id: "sheer-force",
  onDamageModify: (context) => {
    if (
      context.isAttacker &&
      (context.move.sheerForceBoost === true || moveHasSecondaryEffect(context.move))
    ) {
      return 1.3;
    }
    return 1.0;
  },
};

// ===== Plan 140 — Brise Moule =====

// Brise Moule (mold-breaker): while attacking, the target's breakable abilities are ignored.
// Handled engine-side in `resolveDefensiveAbility` (id-check + `breakable` flag); the data entry
// only registers the id for the team builder. Silent (no AbilityActivated).
const moldBreaker: AbilityHandler = {
  id: "mold-breaker",
};

// ===== Plan 141 — Talents soutien & couplage objet =====

const HEALER_RADIUS = 2;
// Champions value (plan 223) — the radius stays our grid adaptation of "adjacent".
const HEALER_CURE_CHANCE = 0.5;

// Gloutonnerie (gluttony): pinch berries trigger at 50% HP instead of 25%. Handled in the
// `pinchStatBerry` item factory via `pokemon.abilityId`; the data entry only registers the id.
const gluttony: AbilityHandler = {
  id: "gluttony",
};

// Tension (unnerve): while this holder is alive, enemies cannot eat their berries. Enforced
// engine-side (berry-suppression) at each berry-consumption site; marker handler only.
const unnerve: AbilityHandler = {
  id: "unnerve",
};

// Moiteur (damp): relational, not field-wide (décision #559) — Destruction, Explosion and Explo-Brume
// fail only when a living holder is among the targets, and the holder takes no Boom Final
// (aftermath) recoil. Enforced engine-side (damp-system); marker handler only.
const damp: AbilityHandler = {
  id: "damp",
};

// Cœur Soin (healer): each end of turn, 50% chance (independent per ally) to cure the major
// statuses of each living ally within Manhattan r2. Volatile statuses are never cured.
const healer: AbilityHandler = {
  id: "healer",
  onEndTurn: (context) => {
    if (context.self.currentHp <= 0) {
      return [];
    }
    const events: BattleEvent[] = [];
    for (const ally of fightersOf(context.state)) {
      if (
        ally.id === context.self.id ||
        ally.currentHp <= 0 ||
        ally.playerId !== context.self.playerId ||
        manhattanDistance(context.self.position, ally.position) > HEALER_RADIUS
      ) {
        continue;
      }
      const cured = ally.statusEffects.filter((s) => MAJOR_STATUSES_FOR_CURE.has(s.type));
      if (cured.length === 0 || context.random() >= HEALER_CURE_CHANCE) {
        continue;
      }
      ally.statusEffects = ally.statusEffects.filter((s) => !MAJOR_STATUSES_FOR_CURE.has(s.type));
      for (const status of cured) {
        events.push({
          type: BattleEventType.StatusRemoved,
          targetId: ally.id,
          status: status.type,
        });
      }
      events.push({
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "healer",
        targetIds: [ally.id],
      });
    }
    return events;
  },
};

// Garde Amie (friend-guard): allies within Manhattan r2 take ×0.75 damage. Applied engine-side in
// handle-damage (friend-guard-system); marker handler only.
const friendGuard: AbilityHandler = {
  id: "friend-guard",
};

// Fuite (run-away): no-op in a tactical fight, it guarantees escape from wild Pokémon. Marker handler
// only, so its carriers stop resolving to an undefined ability. Precedent: Magné-Contrôle.
const runAway: AbilityHandler = {
  id: "run-away",
};

// Ramassage (pickup): as its turn ends empty-handed, the holder takes the item an adjacent Pokémon,
// friend or foe, has used up since that Pokémon's last turn started.
const pickup: AbilityHandler = {
  id: "pickup",
  onEndTurn: ({ self, state, random }) => {
    if (self.heldItemId !== undefined) {
      return [];
    }
    const spenders = fightersOf(state).filter(
      (mon) =>
        mon.id !== self.id &&
        mon.currentHp > 0 &&
        mon.justSpentItemId !== undefined &&
        chebyshev(mon.position, self.position) <= 1,
    );
    const spender = spenders[Math.floor(random() * spenders.length)];
    const itemId = spender && pickUpSpentItem(self, spender);
    return spender === undefined || itemId === undefined
      ? []
      : [
          abilityEvent(self, "pickup", [spender.id]),
          { type: BattleEventType.ItemPassedOn, fromId: spender.id, toId: self.id, itemId },
        ];
  },
};

// Récolte (harvest, plan 163): at end of turn, if the holder has no item but consumed a berry,
// restore it — always under Sun, 50% otherwise.
const harvest: AbilityHandler = {
  id: "harvest",
  onEndTurn: (context) => {
    const self = context.self;
    if (self.currentHp <= 0 || self.heldItemId !== undefined) {
      return [];
    }
    const consumed = self.consumedItemId;
    if (consumed === undefined || !consumed.endsWith("-berry")) {
      return [];
    }
    const chance = context.weather === Weather.Sun ? 1 : 0.5;
    if (context.random() >= chance) {
      return [];
    }
    const restored = recycleConsumedItem(self);
    if (restored === undefined) {
      return [];
    }
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: self.id,
        abilityId: "harvest",
        targetIds: [self.id],
      },
      { type: BattleEventType.ItemRecycled, pokemonId: self.id, itemId: restored },
    ];
  },
};

// Délestage (unburden, plan 163): marker. The Speed×2 (`effectiveBaseSpeed`) and the tempo (`speedTempoStages`) read the
// `unburdenActive` flag, which the held-item mutation helpers flip when the holder loses/regains an item.
const unburden: AbilityHandler = { id: "unburden" };

// Piège Sable (arena-trap, plan 163): marker. The movement lock on adjacent grounded enemies lives in
// the BattleEngine legal-action gate (`isArenaTrapped`), reading this ability off the neighbours.
const arenaTrap: AbilityHandler = { id: "arena-trap" };

// ===== Plan 256: Gen 2 base abilities =====

// Sable Volant (sand-stream): summons a sandstorm on entry (5 turns), mirror of Sécheresse.
const sandStream: AbilityHandler = {
  id: "sand-stream",
  weatherAutoSetter: { weather: Weather.Sandstorm, turns: 5 },
};

// Armumagma (magma-armor): the holder cannot be frozen, mirror of Ignifu-Voile on burns.
const magmaArmor: AbilityHandler = {
  id: "magma-armor",
  onStatusBlocked: (context) => {
    if (context.status !== StatusType.Frozen) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "magma-armor",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

// Turbo (speed-boost): +1 Speed at the end of each of the holder's turns.
const speedBoost: AbilityHandler = {
  id: "speed-boost",
  onEndTurn: (context) =>
    context.self.currentHp > 0 ? raiseOwnStat(context.self, StatName.Speed, 1, "speed-boost") : [],
};

// Marque Ombre (shadow-tag): marker. Adjacent enemies cannot move, even airborne ones; the lock lives
// in the BattleEngine legal-action gate (`isArenaTrapped`), next to Piège Sable.
const shadowTag: AbilityHandler = { id: "shadow-tag" };

// Ventouse (suction-cups): the holder resists knockback, phazing and the Carton Rouge eject
// (`resistsForcedDisplacement` in the core), the grid's forced switch-outs.
const suctionCups: AbilityHandler = { id: "suction-cups", resistsForcedDisplacement: true };

// Gaz Inhibiteur (neutralizing-gas, plan 163): marker. The r2 ability suppression is applied by
// `recomputeGasSuppression` (BattleEngine) via the `abilitySuppressedByGas` flag + `effectiveAbilityId`.
const neutralizingGas: AbilityHandler = { id: "neutralizing-gas", unswappable: true };

// ===== Plan 256: Gen 2 abilities from the other slots (lot D) =====

// Herbivore (sap-sipper): every Grass move, damaging or status, has no effect on the holder and
// raises its Attack by one stage instead (mirror of Paratonnerre). Gated through `onMoveImmunity`
// rather than `onTypeImmunity`, which only sees damaging moves.
const sapSipper: AbilityHandler = {
  id: "sap-sipper",
  onMoveImmunity: (context) => {
    if (context.move.type !== PokemonType.Grass) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "sap-sipper",
          targetIds: [context.self.id],
        },
        ...applyStatStage(context.self, StatName.Attack, 1).events,
      ],
    };
  },
};

// Chanceux (super-luck): +1 crit stage on the holder's moves (`critStageBonus`, read by the core).
const superLuck: AbilityHandler = { id: "super-luck", critStageBonus: 1 };

const MOODY_STATS: readonly StatName[] = [
  StatName.Attack,
  StatName.Defense,
  StatName.SpAttack,
  StatName.SpDefense,
  StatName.Speed,
];
const MOODY_RAISE = 2;
const MOODY_LOWER = -1;

function pickRandom<T>(items: readonly T[], random: () => number): T | undefined {
  return items[Math.floor(random() * items.length)];
}

// Lunatique (moody): at the end of each of the holder's turns, one random stat +2 and another -1
// (Gen 8+: accuracy and evasion are out). A stat already at +6 cannot be picked to rise, one at -6
// cannot be picked to fall, and the fallen stat is never the risen one.
const moody: AbilityHandler = {
  id: "moody",
  onEndTurn: (context) => {
    const self = context.self;
    if (self.currentHp <= 0) {
      return [];
    }
    const raised = pickRandom(
      MOODY_STATS.filter((stat) => self.statStages[stat] < 6),
      context.random,
    );
    const lowered = pickRandom(
      MOODY_STATS.filter((stat) => stat !== raised && self.statStages[stat] > -6),
      context.random,
    );
    const changes: { stat: StatName; delta: number }[] = [];
    if (raised !== undefined) {
      changes.push({ stat: raised, delta: MOODY_RAISE });
    }
    if (lowered !== undefined) {
      changes.push({ stat: lowered, delta: MOODY_LOWER });
    }
    return applyStatChanges(self, "moody", changes);
  },
};

// Miroir Magik (magic-bounce): an enemy's reflectable status move is sent back at its caster
// (`reflectsStatusMoves`, resolved in the BattleEngine target loop). Breakable by Brise Moule.
const magicBounce: AbilityHandler = { id: "magic-bounce", reflectsStatusMoves: true };

// Plus: marker. The ×1.5 on special moves beside a Plus / Minus ally within 2 tiles is applied by
// `plusMultiplier` (core plus-system); Magné-Contrôle reads the same pair through its `abilityGate`.
const plus: AbilityHandler = { id: "plus" };

// Coloforce (huge-power): the holder's Attack is doubled, i.e. ×2 on the physical moves that read it
// (not Tricherie, which reads the target's, nor Big Splash, which reads Defense).
const hugePower: AbilityHandler = {
  id: "huge-power",
  onDamageModify: (context) =>
    context.isAttacker &&
    context.move.category === Category.Physical &&
    context.move.attackStatSource === undefined
      ? 2
      : 1,
};

// Cherche Miel (honey-gather): finds Honey after battle, no effect in a fight. Marker only, like Ramassage.
const honeyGather: AbilityHandler = { id: "honey-gather" };

// Contestation (contrary): stat changes a move applies to the holder are inverted
// (`invertsStatChanges`, read by `abilityScaledStages`). Breakable by Brise Moule.
const contrary: AbilityHandler = { id: "contrary", invertsStatChanges: true };

// Crachin (drizzle): summons rain on entry (5 turns), mirror of Sécheresse and Sable Volant.
const drizzle: AbilityHandler = {
  id: "drizzle",
  weatherAutoSetter: { weather: Weather.Rain, turns: 5 },
};

// Farceur (prankster): no priority on the grid, so the holder's status moves cost 25% less CT
// (`statusMoveCtMultiplier`); those moves have no effect on Dark-type enemies (canon immunity).
const PRANKSTER_CT_MULTIPLIER = 0.75;
const prankster: AbilityHandler = {
  id: "prankster",
  statusMoveCtMultiplier: PRANKSTER_CT_MULTIPLIER,
  movePriorityBonusFor: (_holder, move) => (move.category === Category.Status ? 1 : 0),
  statusMovesFailOnDark: true,
};

// Light Metal (light-metal): marker. The holder's weight is halved in `effectiveWeight` (core).
const lightMetal: AbilityHandler = { id: "light-metal" };

// Pickpocket: when an empty-handed holder is hit by a contact move, it steals the attacker's item
// (Glu protects it, Pare-Effet mutes the contact like any contact reaction).
const pickpocket: AbilityHandler = {
  id: "pickpocket",
  isSilencedBySheerForce: true,
  onAfterDamageReceived: (context) => {
    const { self, attacker } = context;
    if (
      self.currentHp <= 0 ||
      attacker.id === self.id ||
      context.move.flags?.contact !== true ||
      context.contactNullified === true ||
      isHeldItemLocked(attacker.heldItemId, attacker, self)
    ) {
      return [];
    }
    if (effectiveAbilityId(attacker) === "sticky-hold") {
      const hasTried = self.heldItemId === undefined && attacker.heldItemId !== undefined;
      return hasTried ? [abilityEvent(attacker, "sticky-hold", [])] : [];
    }
    const itemId = stealHeldItem(self, attacker);
    if (itemId === undefined) {
      return [];
    }
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: self.id,
        abilityId: "pickpocket",
        targetIds: [attacker.id],
      },
      { type: BattleEventType.ItemStolen, thiefId: self.id, victimId: attacker.id, itemId },
    ];
  },
};

// Télépathe (telepathy): the holder ignores its allies' damaging moves, i.e. their zones no longer
// hit it (`ignoresAllyMoves`, resolved in the BattleEngine target loop). Breakable by Brise Moule.
const telepathy: AbilityHandler = { id: "telepathy", ignoresAllyMoves: true };

// Info-reveal abilities (plan 163): on battle start, flag each living enemy's info as revealed. The
// InfoPanel renders the matching hover badge. Latent in full-info solo, real scouting once enemy info
// is hidden (multiplayer).
function revealEnemyInfo(
  context: BattleStartContext,
  reveal: (pokemon: PokemonInstance) => void,
): BattleEvent[] {
  for (const pokemon of fightersOf(context.state)) {
    if (pokemon.playerId !== context.self.playerId && pokemon.currentHp > 0) {
      reveal(pokemon);
    }
  }
  return [];
}

const frisk: AbilityHandler = {
  id: "frisk",
  onBattleStart: (context) =>
    revealEnemyInfo(context, (pokemon) => {
      if (pokemon.heldItemId !== undefined) {
        pokemon.revealedItem = true;
      }
    }),
};

const forewarn: AbilityHandler = {
  id: "forewarn",
  onBattleStart: (context) =>
    revealEnemyInfo(context, (pokemon) => {
      pokemon.revealedTopMove = true;
    }),
};

const anticipation: AbilityHandler = {
  id: "anticipation",
  onBattleStart: (context) =>
    revealEnemyInfo(context, (pokemon) => {
      pokemon.revealedAbility = true;
    }),
};

// Force Pure (pure-power): same effect as Coloforce, the holder's Attack is doubled.
const purePower: AbilityHandler = { ...hugePower, id: "pure-power" };

// Moins (minus): marker, same effect as Plus (`plusMultiplier` reads both, core plus-system).
const minus: AbilityHandler = { id: "minus" };

// Air Lock: same effect as Ciel Gris, weather effects are negated while the holder is on the field.
const airLock: AbilityHandler = { ...cloudNine, id: "air-lock" };

// Écran Fumée (white-smoke): same effect as Corps Sain, other Pokémon cannot lower its stats.
const whiteSmoke = statDropBlocker("white-smoke");

// Peau Dure (rough-skin): a contact attacker loses 1/8 of its max HP, even when the hit KOs the holder.
const roughSkin: AbilityHandler = {
  id: "rough-skin",
  onAfterDamageReceived: (context) => contactRetaliation(context, "rough-skin", 8),
};

// Absentéisme (truant): after each move, a loafing turn (move only), read by BattleEngine.
const truant: AbilityHandler = { id: "truant", loafsAfterMove: true };

// Garde Mystik (wonder-guard): only super-effective damaging moves hit (effect-processor). Breakable.
const wonderGuard: AbilityHandler = {
  id: "wonder-guard",
  blocksNonSuperEffective: true,
  unswappable: true,
};

// Homochromie (color-change): hit by a damaging move of a type it lacks, the holder takes that type.
const colorChange: AbilityHandler = {
  id: "color-change",
  isSilencedBySheerForce: true,
  onAfterDamageReceived: (context) => {
    if (
      context.self.currentHp <= 0 ||
      context.move.category === Category.Status ||
      // The override, not selfTypes: selfTypes is read once before a multi-hit move's hits.
      (context.self.typeOverride ?? context.selfTypes).includes(context.move.type) ||
      context.self.addedType === context.move.type
    ) {
      return [];
    }
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "color-change",
        targetIds: [context.self.id],
      },
      ...applyTypeOverride(context.self, [context.move.type], TypeChangeReason.Ability),
    ];
  },
};

/**
 * Visual form of a weather-form species (Morphéo, Ceriflor) for `weather`: only the species itself
 * changes look (a copied ability or a Morphing copy keeps its sprite), `undefined` = base form.
 */
function weatherFormEvents(
  self: PokemonInstance,
  speciesId: string,
  formId: string | undefined,
): BattleEvent[] {
  if (self.definitionId !== speciesId || self.transformState !== undefined) {
    return [];
  }
  return setVisualForm(self, formId);
}

// Météo (forecast): the holder's type follows the weather (Fire in sun, Water in rain, Ice in snow,
// its own types otherwise), and Morphéo's sprite its weather form (look only, stats unchanged).
// Re-read on every aura pass, i.e. at battle start and after each action.
const FORECAST_TYPES: Partial<Record<Weather, PokemonType>> = {
  [Weather.Sun]: PokemonType.Fire,
  [Weather.Rain]: PokemonType.Water,
  [Weather.Snow]: PokemonType.Ice,
};
const FORECAST_FORMS: Partial<Record<Weather, string>> = {
  [Weather.Sun]: "castform-sunny",
  [Weather.Rain]: "castform-rainy",
  [Weather.Snow]: "castform-snowy",
};
const forecast: AbilityHandler = {
  id: "forecast",
  onAuraCheck: (context) => {
    if (context.self.currentHp <= 0) {
      return [];
    }
    const weather = context.readFeltWeather();
    const weatherType = FORECAST_TYPES[weather];
    const wanted =
      weatherType === undefined
        ? (context.pokemonTypesMap.get(context.self.definitionId) ?? [])
        : [weatherType];
    // Halloween's extra type stays until the weather really changes the others.
    const current = resolveBaseTypes(
      { ...context.self, addedType: undefined },
      context.pokemonTypesMap,
    );
    const typeEvents =
      current.length === wanted.length && current.every((type, index) => type === wanted[index])
        ? []
        : applyTypeOverride(context.self, wanted, TypeChangeReason.Ability);
    const formEvents = weatherFormEvents(context.self, "castform", FORECAST_FORMS[weather]);
    if (typeEvents.length === 0 && formEvents.length === 0) {
      return [];
    }
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "forecast",
        targetIds: [context.self.id],
      },
      ...typeEvents,
      ...formEvents,
    ];
  },
};

// Heavy Metal: weight doubled, read by id in `effectiveWeight` (mirror of Light Metal).
const heavyMetal: AbilityHandler = { id: "heavy-metal" };

// Lavabo (storm-drain): mirror of Paratonnerre for Water moves.
const stormDrain = typeAbsorbSpAttack("storm-drain", PokemonType.Water);

// Normalise (normalize): moves turn Normal-type with ×1.2 power (`BattleEngine.resolveEffectiveMove`).
const normalize: AbilityHandler = { id: "normalize", convertsMovesToNormal: true };

// Soin Poison (poison-heal): poison heals 1/8 max HP per tick instead (status tick handler).
const poisonHeal: AbilityHandler = { id: "poison-heal", healsFromPoison: true };

// Aéroporté (wind-rider): wind moves have no effect on the holder and raise its Attack by one stage.
const windRider: AbilityHandler = {
  id: "wind-rider",
  onMoveImmunity: (context) => {
    if (context.move.flags?.wind !== true) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "wind-rider",
          targetIds: [context.self.id],
        },
        ...applyStatStage(context.self, StatName.Attack, 1).events,
      ],
    };
  },
};

// Frein (stall): no priority bracket on the grid, so every move of the holder costs 25% more CT
// (`moveCtMultiplier`), the mirror of Farceur's discount.
const STALL_CT_MULTIPLIER = 1.25;
const stall: AbilityHandler = { id: "stall", moveCtMultiplier: STALL_CT_MULTIPLIER };

// Protéen (protean): before its first move, the holder takes that move's type, once per battle
// (BattleEngine).
const protean: AbilityHandler = { id: "protean", adoptsMoveType: true };

// Rage Poison (toxic-boost): ×2 (Champions, ×1.5 in the other games) on physical moves while poisoned.
const toxicBoost: AbilityHandler = {
  id: "toxic-boost",
  onDamageModify: (context) =>
    context.isAttacker &&
    context.move.category === Category.Physical &&
    context.self.statusEffects.some(
      (status) => status.type === StatusType.Poisoned || status.type === StatusType.BadlyPoisoned,
    )
      ? 2
      : 1,
};

// Simple: stat changes a move applies to the holder are doubled (`doublesStatChanges`).
const simple: AbilityHandler = { id: "simple", doublesStatChanges: true };

// Solide Roc (solid-rock): same effect as Filtre, super-effective hits deal 25% less.
const solidRock: AbilityHandler = { ...filter, id: "solid-rock" };

// ===== Plan 260: Gen 4 base abilities (lot B) =====

// Alerte Neige (snow-warning): summons snow on entry (5 turns), mirror of Sable Volant.
const snowWarning: AbilityHandler = {
  id: "snow-warning",
  weatherAutoSetter: { weather: Weather.Snow, turns: 5 },
};

// Motorisé (motor-drive): every Electric move has no effect on the holder and raises its Speed by one
// stage instead (mirror of Herbivore).
const motorDrive: AbilityHandler = {
  id: "motor-drive",
  onMoveImmunity: (context) => {
    if (context.move.type !== PokemonType.Electric) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "motor-drive",
          targetIds: [context.self.id],
        },
        ...applyStatStage(context.self, StatName.Speed, 1).events,
      ],
    };
  },
};

// Mauvais Rêve (bad-dreams): at the end of the holder's turn, each sleeping enemy within 2 tiles
// (Manhattan, the radius of the grid's auras) loses 1/8 of its max HP. Garde Magik protects.
const BAD_DREAMS_RADIUS = 2;
const badDreams: AbilityHandler = {
  id: "bad-dreams",
  onEndTurn: (context) => {
    if (context.self.currentHp <= 0) {
      return [];
    }
    const events: BattleEvent[] = [];
    for (const foe of fightersOf(context.state)) {
      if (
        foe.playerId === context.self.playerId ||
        foe.currentHp <= 0 ||
        manhattanDistance(context.self.position, foe.position) > BAD_DREAMS_RADIUS ||
        !foe.statusEffects.some((status) => status.type === StatusType.Asleep) ||
        effectiveAbilityId(foe) === "magic-guard"
      ) {
        continue;
      }
      const loss = Math.min(foe.currentHp, Math.max(1, Math.floor(foe.maxHp / 8)));
      foe.currentHp -= loss;
      events.push(
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "bad-dreams",
          targetIds: [foe.id],
        },
        { type: BattleEventType.DamageDealt, targetId: foe.id, amount: loss, effectiveness: 1 },
      );
      if (foe.currentHp <= 0) {
        events.push({ type: BattleEventType.PokemonKo, pokemonId: foe.id, countdownStart: 0 });
      }
    }
    return events;
  },
};

// Don Floral (flower-gift): under sun, the holder and its allies within 2 tiles deal ×1.5 with
// physical moves and take ÷1.5 from special ones (`flowerGiftMultiplier`, core). Ceriflor shows its
// Forme Ensoleillée while the sun shines (look only), re-read on every aura pass like Météo.
const flowerGift: AbilityHandler = {
  id: "flower-gift",
  onAuraCheck: (context) => {
    if (context.self.currentHp <= 0) {
      return [];
    }
    const formId = context.readFeltWeather() === Weather.Sun ? "cherrim-sunshine" : undefined;
    return weatherFormEvents(context.self, "cherrim", formId);
  },
};

// Début Calme (slow-start): for the holder's first 5 turns, its physical moves deal half damage
// (canon Attack ×0.5) and its Speed is halved (`slowStartTurns`, read in `current-speed`).
const SLOW_START_TURNS = 5;
const slowStart: AbilityHandler = {
  id: "slow-start",
  slowStartTurns: SLOW_START_TURNS,
  onDamageModify: (context) =>
    context.isAttacker &&
    context.move.category === Category.Physical &&
    (context.self.abilityTurnCounter ?? 0) < SLOW_START_TURNS
      ? 0.5
      : 1,
  onEndTurn: (context) => {
    const turns = (context.self.abilityTurnCounter ?? 0) + 1;
    context.self.abilityTurnCounter = turns;
    return turns === SLOW_START_TURNS
      ? [
          {
            type: BattleEventType.AbilityActivated,
            pokemonId: context.self.id,
            abilityId: "slow-start",
            targetIds: [context.self.id],
          },
        ]
      : [];
  },
};

// Multi-Type (multitype): marker. Arceus takes its Plate's type through its form, fixed at battle start
// (`HELD_ITEM_FORMS`); the Plate can't leave it (`lockedHeldItemIds`).
const multitype: AbilityHandler = { id: "multitype" };

// ===== Plan 260: Gen 4 abilities from the other slots (lot D) =====

// Ignifugé (heatproof): Fire moves deal half damage to the holder (canon: the attacker's attacking stat
// halved) and burn hurts 1/32 instead of 1/16 (`halvesBurnDamage`, status tick).
const heatproof: AbilityHandler = {
  id: "heatproof",
  halvesBurnDamage: true,
  onDamageModify: (context) =>
    !context.isAttacker && context.move.type === PokemonType.Fire ? 0.5 : 1,
};

// Maladresse (klutz): marker. The holder's held item has no effect (`isHeldItemSuppressed`, core).
const klutz: AbilityHandler = { id: "klutz" };

// Rage Brûlure (flare-boost): ×1.5 on special moves while burned, mirror of Rage Poison.
const flareBoost: AbilityHandler = {
  id: "flare-boost",
  onDamageModify: (context) =>
    context.isAttacker &&
    context.move.category === Category.Special &&
    context.self.statusEffects.some((status) => status.type === StatusType.Burned)
      ? 1.5
      : 1,
};

// Incisif (sharpness): slicing moves deal ×1.5.
const sharpness: AbilityHandler = {
  id: "sharpness",
  onDamageModify: (context) => (context.isAttacker && context.move.flags?.slicing ? 1.5 : 1),
};

// ===== Plan 261: Gen 5 base abilities (lot B) =====

// Épine de Fer (iron-barbs): same effect as Peau Dure.
const ironBarbs: AbilityHandler = {
  id: "iron-barbs",
  onAfterDamageReceived: (context) => contactRetaliation(context, "iron-barbs", 8),
};

// Téra-Voltage (teravolt) and TurboBrasier (turboblaze): same effect as Brise Moule
// (`ignoresBreakableAbilities`, core).
const teravolt: AbilityHandler = { id: "teravolt" };
const turboblaze: AbilityHandler = { id: "turboblaze" };

// Défaitiste (defeatist): at half max HP or less, the holder deals half damage (canon: Attack and
// Sp. Atk halved).
const defeatist: AbilityHandler = {
  id: "defeatist",
  onDamageModify: (context) =>
    context.isAttacker && context.self.currentHp * 2 <= context.self.maxHp ? 0.5 : 1,
};

/** Fantômasque, Mode Transe and the like: official abilities nothing takes from their holder. */
function isUnsuppressable(context: AfterDamageContext, pokemon: PokemonInstance): boolean {
  return context.abilityRegistry?.getForPokemon(pokemon)?.unsuppressable === true;
}

// Momie (mummy): a contact attacker's ability becomes Momie (as Soucigraine would set it).
const mummy: AbilityHandler = {
  id: "mummy",
  onAfterDamageReceived: (context) => {
    if (
      context.move.flags?.contact !== true ||
      context.contactNullified ||
      context.attacker.currentHp <= 0 ||
      // Suc Digestif keeps the attacker's ability suppressed: Momie does not revive it.
      context.attacker.abilitySuppressed === true ||
      effectiveAbilityId(context.attacker) === "mummy" ||
      isUnsuppressable(context, context.attacker)
    ) {
      return [];
    }
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: context.self.id,
        abilityId: "mummy",
        targetIds: [context.attacker.id],
      },
      ...applyAbilityChange(context.attacker, "mummy", AbilityChangeReason.SetByMove),
    ];
  },
};

// Victorieux (victory-star): marker. The holder and its allies within 2 tiles are ×1.1 accurate
// (`accuracy-check`, core).
const victoryStar: AbilityHandler = { id: "victory-star" };

// Illusion: marker. There is no bench to borrow an appearance from (no switching on the grid); the
// disguise waits for a team-aware design (plan 261).
const illusion: AbilityHandler = { id: "illusion", unswappable: true };

// ===== Plan 261: Gen 5 abilities from the other slots (lot D) =====

// Chasse-Neige (slush-rush): Speed ×2 under snow (Gen 9 rule, hail is snow), mirror of Glissade.
const slushRush: AbilityHandler = {
  id: "slush-rush",
  weatherSpeedBoost: { weather: Weather.Snow, multiplier: 2 },
};

// ===== Plan 314: forms taken in battle (`BATTLE_FORMS`) =====
// Read at the end of each of the holder's turns, the last thing the turn does.

/** The form `self` joined the battle in, or the other one `abilityId` gives it. */
function formOf(self: PokemonInstance, abilityId: string, isStarting: boolean): string | undefined {
  return formsTurnedBy(abilityId, self)[isStarting ? 0 : 1]?.definitionId;
}

// Mode Transe (zen-mode): Zen Mode at half HP or less, back above.
const zenMode: AbilityHandler = {
  id: "zen-mode",
  onEndTurn: ({ self }) =>
    changeBattleForm(self, formOf(self, "zen-mode", self.currentHp > self.maxHp / 2), "zen-mode"),
};

// Rassemblement (power-construct): Zygarde Complete at half HP or less, for good.
const powerConstruct: AbilityHandler = {
  id: "power-construct",
  onEndTurn: ({ self }) =>
    self.currentHp <= self.maxHp / 2
      ? changeBattleForm(self, formOf(self, "power-construct", false), "power-construct")
      : [],
};

// ===== Plan 262: Gen 6 base abilities (lot B) =====

// Griffe Dure (tough-claws): contact moves ×1.3.
const toughClaws: AbilityHandler = {
  id: "tough-claws",
  onDamageModify: (context) => (context.isAttacker && context.move.flags?.contact ? 1.3 : 1),
};

// Méga Blaster (mega-launcher): pulse moves ×1.5.
const megaLauncher: AbilityHandler = {
  id: "mega-launcher",
  onDamageModify: (context) => (context.isAttacker && context.move.flags?.pulse ? 1.5 : 1),
};

// Amour Filial (parental-bond): a single-target move strikes a second time for a quarter of the damage.
const parentalBond: AbilityHandler = { id: "parental-bond", secondStrikeShare: 0.25 };

// Prognathe (strong-jaw): bite moves ×1.5.
const strongJaw: AbilityHandler = {
  id: "strong-jaw",
  onDamageModify: (context) => (context.isAttacker && context.move.flags?.bite ? 1.5 : 1),
};

// Toison Épaisse (fur-coat): Defense ×2, so half the damage of every move that hits Defense.
const furCoat: AbilityHandler = {
  id: "fur-coat",
  onDamageModify: (context) => (!context.isAttacker && hitsDefense(context.move) ? 0.5 : 1),
};

// Peau Gelée (refrigerate): Normal moves turn Ice-type with ×1.2 power (`resolveEffectiveMove`).
const refrigerate: AbilityHandler = { id: "refrigerate", convertsNormalMovesTo: PokemonType.Ice };

// Magicien (magician): an empty-handed holder ends its attack with the item of a Pokémon it struck, the
// fastest first. The item has had its say (Casque Brut, a berry eaten). Glu protects it, like Larcin.
const magician: AbilityHandler = {
  id: "magician",
  onAfterAttack: ({ self, struck, heldItemAtStart }) => {
    const victim = struck.find(
      (target) =>
        target.id !== self.id &&
        target.currentHp > 0 &&
        target.heldItemId !== undefined &&
        effectiveAbilityId(target) !== "sticky-hold" &&
        !isHeldItemLocked(target.heldItemId, target, self),
    );
    const itemId =
      victim === undefined || heldItemAtStart ? undefined : stealHeldItem(self, victim);
    if (victim === undefined || itemId === undefined) {
      return [];
    }
    return [
      abilityEvent(self, "magician", [victim.id]),
      { type: BattleEventType.ItemStolen, thiefId: self.id, victimId: victim.id, itemId },
    ];
  },
};

// Markers read by core systems: Flora-Voile and Gluco-Voile (`veil-system`, r2 around the holder),
// Bajoues (`cheek-pouch`), the auras (`type-aura-system`, field-wide).
const flowerVeil: AbilityHandler = { id: "flower-veil" };
const sweetVeil: AbilityHandler = { id: "sweet-veil" };
const cheekPouch: AbilityHandler = { id: "cheek-pouch" };
const fairyAura: AbilityHandler = { id: "fairy-aura" };
const darkAura: AbilityHandler = { id: "dark-aura" };
const auraBreak: AbilityHandler = { id: "aura-break" };
// Déclic Tactique (stance-change): Blade Forme before any attack, Shield Forme before Bouclier Royal.
const stanceChange: AbilityHandler = {
  id: "stance-change",
  formForMove: (self, move) => {
    if (move.id === "kings-shield") {
      return formOf(self, "stance-change", true);
    }
    return move.category === Category.Status ? undefined : formOf(self, "stance-change", false);
  },
};

// ===== Plan 262: Gen 6 abilities from the other slots (lot D) =====

// Ailes Bourrasque (gale-wings): at full HP, Flying moves cost ×0.75 CT (the grid's reading of the
// canon +1 priority, like Farceur).
const GALE_WINGS_CT_MULTIPLIER = 0.75;
const catchesTheGale = (holder: PokemonInstance, move: MoveDefinition): boolean =>
  move.type === PokemonType.Flying && holder.currentHp === holder.maxHp;
const galeWings: AbilityHandler = {
  id: "gale-wings",
  moveCtMultiplierFor: (holder, move) =>
    catchesTheGale(holder, move) ? GALE_WINGS_CT_MULTIPLIER : 1,
  movePriorityBonusFor: (holder, move) => (catchesTheGale(holder, move) ? 1 : 0),
};

// Pare-Balles (bulletproof): immune to ball and bomb moves.
const bulletproof: AbilityHandler = {
  id: "bulletproof",
  onMoveImmunity: (context) => {
    if (context.move.flags?.bullet !== true) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: context.self.id,
          abilityId: "bulletproof",
          targetIds: [context.self.id],
        },
      ],
    };
  },
};

// Poisseux and Mèche Rebelle (gooey, tangling-hair): a contact attacker loses one Speed stage.
const slowsOnContact = (id: string): AbilityHandler => ({
  id,
  onAfterDamageReceived: (context) => {
    const { self, attacker } = context;
    if (
      attacker.id === self.id ||
      attacker.currentHp <= 0 ||
      context.move.flags?.contact !== true ||
      context.contactNullified === true
    ) {
      return [];
    }
    const { events } = applyOpponentStatDrop({
      state: context.state,
      abilityRegistry: context.abilityRegistry,
      itemRegistry: context.itemRegistry,
      target: attacker,
      targetTypes: context.attackerTypes,
      source: self,
      sourceTypes: context.selfTypes,
      stat: StatName.Speed,
      stages: -1,
    });
    if (events.length === 0) {
      return [];
    }
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: self.id,
        abilityId: id,
        targetIds: [attacker.id],
      },
      ...events,
    ];
  },
});
const gooey = slowsOnContact("gooey");
const tanglingHair = slowsOnContact("tangling-hair");

// Peau Féérique (pixilate): Normal moves turn Fairy-type with ×1.2 power (`resolveEffectiveMove`).
const pixilate: AbilityHandler = { id: "pixilate", convertsNormalMovesTo: PokemonType.Fairy };

// Peau Céleste (aerilate), Peau Draconique (dragonize): the same, Flying- or Dragon-type.
const aerilate: AbilityHandler = { id: "aerilate", convertsNormalMovesTo: PokemonType.Flying };
const dragonize: AbilityHandler = { id: "dragonize", convertsNormalMovesTo: PokemonType.Dragon };

// Aura Protectrice (aura-guard): contact moves deal half as much to the holder.
const auraGuard: AbilityHandler = {
  id: "aura-guard",
  onDamageModify: (context) =>
    !context.isAttacker && context.move.flags?.contact === true ? 0.5 : 1,
};

// Habanéruption (spicy-spray): whatever hits the holder, from near or far, burns.
const spicySpray: AbilityHandler = {
  id: "spicy-spray",
  onAfterDamageReceived: (context) =>
    context.hpLost > 0 ? giveStatus(context, "spicy-spray", StatusType.Burned) : [],
};

// Transperceuse (piercing-drill): contact moves go through protections, for a quarter of the damage.
const piercingDrill: AbilityHandler = {
  id: "piercing-drill",
  contactBypassesProtect: true,
  guardedDamageShare: 0.25,
};

// Méga-Soleil (mega-sol): the holder's own moves always find the sun (`weatherOfMoves`).
const megaSol: AbilityHandler = { id: "mega-sol", movesFeelSun: true };

// Souffle Delta (delta-stream): Vent mystérieux, for as long as a holder stands (`settleStrongWinds`).
const deltaStream: AbilityHandler = {
  id: "delta-stream",
  weatherAutoSetter: { weather: Weather.StrongWinds, turns: 0 },
};

// Saveur Spéciale (special-order): Sp. Atk +1 on entry, hence on Mega Evolving.
const specialOrder: AbilityHandler = {
  id: "special-order",
  onBattleStart: (context) => raiseOwnStat(context.self, StatName.SpAttack, 1, "special-order"),
};

// Markers: Aroma-Voile (`veil-system`, r2), Toison Herbue (`grass-pelt`), Symbiose
// (`spent-items`, r2).
const aromaVeil: AbilityHandler = { id: "aroma-veil" };
const grassPelt: AbilityHandler = { id: "grass-pelt" };
const symbiosis: AbilityHandler = { id: "symbiosis" };

// ===== Plan 263: Gen 7 base abilities (lot B) =====

// Aquabulle (water-bubble): Fire damage taken ×0.5, the holder's Water moves ×2, no burn.
const waterBubble: AbilityHandler = {
  id: "water-bubble",
  onDamageModify: (context) => {
    if (context.isAttacker) {
      return context.move.type === PokemonType.Water ? 2 : 1;
    }
    return context.move.type === PokemonType.Fire ? 0.5 : 1;
  },
  onStatusBlocked: blocksStatuses("water-bubble", [StatusType.Burned]),
};

// Boule de Poils (fluffy): contact damage taken ×0.5, Fire damage taken ×2.
const fluffy: AbilityHandler = {
  id: "fluffy",
  onDamageModify: (context) => {
    if (context.isAttacker) {
      return 1;
    }
    const contact = context.move.flags?.contact === true ? 0.5 : 1;
    const fire = context.move.type === PokemonType.Fire ? 2 : 1;
    return contact * fire;
  },
};

// Expert Acier (steelworker): Steel moves ×1.5.
const steelworker: AbilityHandler = {
  id: "steelworker",
  onDamageModify: (context) =>
    context.isAttacker && context.move.type === PokemonType.Steel ? 1.5 : 1,
};

// Prisme-Armure (prism-armor): super-effective damage taken ×0.75, like Filtre but unbreakable.
const prismArmor: AbilityHandler = {
  id: "prism-armor",
  onDamageModify: (context) => (!context.isAttacker && context.effectiveness > 1 ? 0.75 : 1),
};

// Spectro-Bouclier (shadow-shield): damage taken ×0.5 at full HP, like Multiécaille but unbreakable.
const shadowShield: AbilityHandler = {
  id: "shadow-shield",
  onDamageModify: (context) =>
    !context.isAttacker && context.self.currentHp === context.self.maxHp ? 0.5 : 1,
};

// Métallo-Garde (full-metal-body): opponents can't lower its stats, like Corps Sain but unbreakable.
const fullMetalBody = statDropBlocker("full-metal-body");

// Cruauté (merciless): always crits a poisoned target (`effectiveCritChance`).
const merciless: AbilityHandler = { id: "merciless", critsAgainstPoisoned: true };

// Corrosion: poisons Poison- and Steel-type Pokémon too (`handle-status`).
const corrosion: AbilityHandler = { id: "corrosion", poisonsAnyType: true };

// Créa-Élec, Créa-Psy, Créa-Herbe, Créa-Brume: post their terrain around the holder at battle
// start, the same zone as the terrain moves.
const electricSurge: AbilityHandler = {
  id: "electric-surge",
  terrainAutoSetter: FieldTerrain.Electric,
};
const psychicSurge: AbilityHandler = {
  id: "psychic-surge",
  terrainAutoSetter: FieldTerrain.Psychic,
};
const grassySurge: AbilityHandler = { id: "grassy-surge", terrainAutoSetter: FieldTerrain.Grassy };
const mistySurge: AbilityHandler = { id: "misty-surge", terrainAutoSetter: FieldTerrain.Misty };

// Boost Chimère (beast-boost): after a KO, the holder's highest stat (Speed excluded from ties
// order: Attack, Defense, Sp. Atk, Sp. Def, Speed) rises one stage.
const BEAST_BOOST_STATS = [
  StatName.Attack,
  StatName.Defense,
  StatName.SpAttack,
  StatName.SpDefense,
  StatName.Speed,
] as const;
const feastsOnKo = (abilityId: string): AbilityHandler => ({
  id: abilityId,
  onAfterKO: (context) => {
    const stats = effectiveCombatStats(context.self);
    let best: (typeof BEAST_BOOST_STATS)[number] = StatName.Attack;
    for (const stat of BEAST_BOOST_STATS) {
      if (stats[stat] > stats[best]) {
        best = stat;
      }
    }
    return raiseOwnStat(context.self, best, 1, abilityId);
  },
});
const beastBoost = feastsOnKo("beast-boost");

// Lévitaboost (eelevate): Lévitation and Boost Chimère in one.
const eelevate: AbilityHandler = { ...feastsOnKo("eelevate"), ...floats("eelevate") };

// Sable Humide (water-compaction): hit by a Water move, Defense +2.
const waterCompaction: AbilityHandler = {
  id: "water-compaction",
  onAfterDamageReceived: (context) => {
    if (
      context.self.currentHp <= 0 ||
      context.damageDealt <= 0 ||
      context.move.type !== PokemonType.Water
    ) {
      return [];
    }
    return raiseOwnStat(context.self, StatName.Defense, 2, "water-compaction");
  },
};

/** The move has just taken the holder from above half its HP to half or less. */
function hasFallenUnderHalf({ self, hpLost }: LastHitContext): boolean {
  const half = self.maxHp / 2;
  return self.currentHp <= half && self.currentHp + hpLost > half;
}

// Folle Furie (berserk): the move that takes the holder from above half HP to half or less raises
// its Sp. Atk one stage, once all its hits are in.
const berserk: AbilityHandler = {
  id: "berserk",
  isSilencedBySheerForce: true,
  onAfterLastHit: (context) =>
    hasFallenUnderHalf(context) ? raiseOwnStat(context.self, StatName.SpAttack, 1, "berserk") : [],
};

// Expuls'Organes (innards-out): knocked out by a hit, the holder deals the attacker the HP it had
// left before that hit.
const innardsOut: AbilityHandler = {
  id: "innards-out",
  onAfterDamageReceived: (context) => {
    const { self, attacker, hpLost } = context;
    if (
      self.currentHp > 0 ||
      attacker.id === self.id ||
      attacker.currentHp <= 0 ||
      context.attackerIgnoresIndirectDamage
    ) {
      return [];
    }
    const loss = Math.min(attacker.currentHp, hpLost);
    if (loss <= 0) {
      return [];
    }
    attacker.currentHp -= loss;
    const events: BattleEvent[] = [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: self.id,
        abilityId: "innards-out",
        targetIds: [attacker.id],
      },
      { type: BattleEventType.DamageDealt, targetId: attacker.id, amount: loss, effectiveness: 1 },
    ];
    if (attacker.currentHp <= 0) {
      events.push({ type: BattleEventType.PokemonKo, pokemonId: attacker.id, countdownStart: 0 });
    }
    return events;
  },
};

// Hypersommeil (comatose): the holder is always drowsing, so no major status can land on it.
const comatose: AbilityHandler = {
  id: "comatose",
  onStatusBlocked: blocksStatuses("comatose", [...MAJOR_STATUSES_FOR_CURE]),
};

// Bouclier-Carcan (shields-down): Meteor Form above half HP, whose shell blocks every major status; Core
// Form otherwise.
const METEOR_FORM = "minior-meteor";
const shieldsDownImmunity = blocksStatuses("shields-down", [...MAJOR_STATUSES_FOR_CURE]);
const shieldsDownForm = (self: PokemonInstance): string | undefined =>
  formOf(self, "shields-down", self.currentHp <= self.maxHp / 2);
const shieldsDown: AbilityHandler = {
  id: "shields-down",
  entryForm: shieldsDownForm,
  onEndTurn: ({ self }) => changeBattleForm(self, shieldsDownForm(self), "shields-down"),
  onStatusBlocked: (context) =>
    context.self.definitionId === METEOR_FORM && context.self.transformState === undefined
      ? shieldsDownImmunity(context)
      : { blocked: false, events: [] },
};

// Markers read by core systems: Batterie (`battery-system`, allies within r2), Animacœur
// (`soul-heart`), Fantômasque (`handle-damage`, one hit per battle).
const battery: AbilityHandler = { id: "battery" };
const soulHeart: AbilityHandler = { id: "soul-heart" };
const disguise: AbilityHandler = { id: "disguise" };

// Banc (schooling): School Form above a quarter of its HP, Solo Form otherwise; level 20 at least.
const SCHOOLING_LEVEL = 20;
const schoolingForm = (self: PokemonInstance): string | undefined =>
  formOf(self, "schooling", self.level < SCHOOLING_LEVEL || self.currentHp <= self.maxHp / 4);
const schooling: AbilityHandler = {
  id: "schooling",
  entryForm: schoolingForm,
  onEndTurn: ({ self }) => changeBattleForm(self, schoolingForm(self), "schooling"),
};
// Système Alpha (rks-system): marker, like Multi-Type. Silvallié takes its type from its ROM's form.
const rksSystem: AbilityHandler = { id: "rks-system" };
// Escampette, Repli Tactique: home as soon as the action leaves the holder at half its HP or less.
const wimpOut: AbilityHandler = { id: "wimp-out", withdrawsAtHalfHp: true };
const emergencyExit: AbilityHandler = { id: "emergency-exit", withdrawsAtHalfHp: true };
// Filature (stakeout): twice the damage on a foe that has just come back or withdrawn.
const stakeout: AbilityHandler = {
  id: "stakeout",
  onDamageModify: (context) =>
    context.isAttacker && context.opponent.arrival !== undefined ? 2 : 1,
};
// Danseuse, Receveur: markers read by `copied-talents`.
const dancer: AbilityHandler = { id: "dancer" };
const receiver: AbilityHandler = { id: "receiver" };
// Corps Coloré: foes' priority moves have no effect on its side.
const dazzling: AbilityHandler = { id: "dazzling", guardsSideFromPriority: true };

// ===== Plan 263: Gen 7 abilities from the other slots (lot D) =====

// Hydrata-Son (liquid-voice): sound moves turn Water-type (`resolveEffectiveMove`).
const liquidVoice: AbilityHandler = { id: "liquid-voice", convertsSoundMovesTo: PokemonType.Water };

// Longue Portée (long-reach): the holder's moves trigger no contact reaction (`handle-damage`).
const longReach: AbilityHandler = { id: "long-reach", movesAvoidContact: true };

// Endurance (stamina): each damaging hit raises the holder's Defense one stage.
const stamina: AbilityHandler = {
  id: "stamina",
  onAfterDamageReceived: (context) =>
    context.self.currentHp > 0 && context.hpLost > 0
      ? raiseOwnStat(context.self, StatName.Defense, 1, "stamina")
      : [],
};

// Prioguérison (triage): the canon +3 priority on healing moves becomes a ×0.5 Charge Time cost.
const TRIAGE_CT_MULTIPLIER = 0.5;
const triage: AbilityHandler = {
  id: "triage",
  moveCtMultiplierFor: (_holder, move) => (move.flags?.heal === true ? TRIAGE_CT_MULTIPLIER : 1),
  movePriorityBonusFor: (_holder, move) => (move.flags?.heal === true ? 3 : 0),
};

// Prestance Royale (queenly-majesty): same effect as Corps Coloré.
const queenlyMajesty: AbilityHandler = { id: "queenly-majesty", guardsSideFromPriority: true };

// ===== Plan 264: Gen 8 base abilities (lot B) =====

// Turbine (steam-engine): hit by a Fire or Water move, Speed +6.
const steamEngine: AbilityHandler = {
  id: "steam-engine",
  onAfterDamageReceived: (context) => {
    const { self, move, hpLost } = context;
    if (
      self.currentHp <= 0 ||
      hpLost <= 0 ||
      (move.type !== PokemonType.Fire && move.type !== PokemonType.Water)
    ) {
      return [];
    }
    return raiseOwnStat(self, StatName.Speed, 6, "steam-engine");
  },
};

// Effilochage (cotton-down): hit by an attack, the holder sheds cotton that lowers the Speed of every
// other Pokémon within 2 tiles (canon: every other Pokémon on the field), allies included, through
// the usual blockers (Corps Sain, Talisman Sain, Brume).
const COTTON_DOWN_RADIUS = 2;
const cottonDown: AbilityHandler = {
  id: "cotton-down",
  onAfterDamageReceived: (context) => {
    const { self, hpLost, state } = context;
    if (hpLost <= 0) {
      return [];
    }
    const events: BattleEvent[] = [];
    const targetIds: string[] = [];
    for (const target of fightersOf(state)) {
      if (
        target.id === self.id ||
        target.currentHp <= 0 ||
        manhattanDistance(target.position, self.position) > COTTON_DOWN_RADIUS
      ) {
        continue;
      }
      targetIds.push(target.id);
      events.push(
        ...applyOpponentStatDrop({
          state,
          abilityRegistry: context.abilityRegistry,
          itemRegistry: context.itemRegistry,
          target,
          targetTypes: context.typesOf?.(target) ?? [],
          source: self,
          sourceTypes: context.selfTypes,
          stat: StatName.Speed,
          stages: -1,
        }).events,
      );
    }
    if (targetIds.length === 0) {
      return [];
    }
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: self.id,
        abilityId: "cotton-down",
        targetIds,
      },
      ...events,
    ];
  },
};

// Expul'Sable (sand-spit): hit by an attack, the holder whips up a sandstorm.
const sandSpit: AbilityHandler = {
  id: "sand-spit",
  onAfterDamageReceived: (context) => {
    const { self, hpLost, state } = context;
    if (hpLost <= 0 || state.weather === Weather.Sandstorm) {
      return [];
    }
    const summoned = summonWeather(context, {
      setter: self,
      weather: Weather.Sandstorm,
      baseTurns: WEATHER_DEFAULT_DURATION,
    });
    if (summoned.length === 0) {
      return [];
    }
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: self.id,
        abilityId: "sand-spit",
        targetIds: [self.id],
      },
      ...summoned,
    ];
  },
};

// Âme Vagabonde (wandering-spirit): a contact hit swaps the holder's and the attacker's abilities.
const wanderingSpirit: AbilityHandler = {
  id: "wandering-spirit",
  onAfterDamageReceived: (context) => {
    const { self, attacker } = context;
    if (
      !context.move.flags?.contact ||
      context.contactNullified ||
      attacker.id === self.id ||
      attacker.currentHp <= 0
    ) {
      return [];
    }
    const attackerAbility = carriedAbilityId(attacker);
    if (
      attackerAbility === undefined ||
      attackerAbility === "wandering-spirit" ||
      isAbilityUntransferable(context.abilityRegistry, attackerAbility)
    ) {
      return [];
    }
    const shielded = [attacker, self].find(holdsAbilityShield);
    if (shielded !== undefined) {
      return abilityShieldBlock(shielded);
    }
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: self.id,
        abilityId: "wandering-spirit",
        targetIds: [attacker.id],
      },
      ...applyAbilityChange(attacker, "wandering-spirit", AbilityChangeReason.SkillSwap),
      ...applyAbilityChange(self, attackerAbility, AbilityChangeReason.SkillSwap),
    ];
  },
};

// Blanche Ruade, Sombre Ruade (chilling-neigh, grim-neigh): after a KO, Attack or Sp. Atk +1.
const chillingNeigh: AbilityHandler = {
  id: "chilling-neigh",
  onAfterKO: (context) => raiseOwnStat(context.self, StatName.Attack, 1, "chilling-neigh"),
};
const grimNeigh: AbilityHandler = {
  id: "grim-neigh",
  onAfterKO: (context) => raiseOwnStat(context.self, StatName.SpAttack, 1, "grim-neigh"),
};

// Dent de Dragon (dragons-maw) ×1.5 on Dragon moves; Transistor ×1.3 on Electric moves (Gen 9 value).
const dragonsMaw: AbilityHandler = {
  id: "dragons-maw",
  onDamageModify: (context) =>
    context.isAttacker && context.move.type === PokemonType.Dragon ? 1.5 : 1,
};
const transistor: AbilityHandler = {
  id: "transistor",
  onDamageModify: (context) =>
    context.isAttacker && context.move.type === PokemonType.Electric ? 1.3 : 1,
};

// Punk Rock (punk-rock): its sound moves ×1.3, sound moves taken ×0.5.
const punkRock: AbilityHandler = {
  id: "punk-rock",
  onDamageModify: (context) => {
    if (context.move.flags?.sound !== true) {
      return 1;
    }
    return context.isAttacker ? 1.3 : 0.5;
  },
};

// Lame Indomptable, Égide Inflexible (intrepid-sword, dauntless-shield): Attack or Defense +1 at the
// start of the battle (Gen 9: once per battle).
const intrepidSword: AbilityHandler = {
  id: "intrepid-sword",
  onBattleStart: (context) => raiseOwnStat(context.self, StatName.Attack, 1, "intrepid-sword"),
};
const dauntlessShield: AbilityHandler = {
  id: "dauntless-shield",
  onBattleStart: (context) => raiseOwnStat(context.self, StatName.Defense, 1, "dauntless-shield"),
};

// Poing Invisible (unseen-fist): the same, as Pokémon Champions has it.
const unseenFist: AbilityHandler = { ...piercingDrill, id: "unseen-fist" };

// Marker read by a core system: Cercle d'Énergie (`ally-move-boost`).
const powerSpot: AbilityHandler = { id: "power-spot" };

// Tête de Gel (ice-face): the ice head takes one physical hit (`first-hit-shell`), and comes back when
// snow starts to fall. Snow that already fell when it broke does nothing, nor does snow that Ciel Gris hid as
// it started.
const iceFace: AbilityHandler = {
  id: "ice-face",
  onAuraCheck: ({ self, state, readWeather }) => {
    if (self.iceFaceBroken !== true || self.transformState !== undefined) {
      return [];
    }
    if (state.weather !== Weather.Snow) {
      self.awaitsSnow = true;
      return [];
    }
    const startsToFall = self.awaitsSnow === true;
    self.awaitsSnow = undefined;
    if (!startsToFall || readWeather() !== Weather.Snow) {
      return [];
    }
    self.iceFaceBroken = undefined;
    return changeBattleForm(self, formOf(self, "ice-face", true), "ice-face");
  },
};

// Mûrissement (ripen): twice the effect of the berries it eats, read by `berryPotency`.
const ripen: AbilityHandler = { id: "ripen" };

// Déclic Fringale (hunger-switch): from one mode to the other at the end of each turn, without a word, as
// in the games. Only Roue Libre reads the mode (`typeByUserForm`).
const hungerSwitch: AbilityHandler = {
  id: "hunger-switch",
  unswappable: true,
  onEndTurn: ({ self }) => turnBattleForm(self, "hunger-switch"),
};

// Dégobage (gulp-missile): Surf that touches somebody, or Plongée as it dives, fills the holder's beak;
// the next hit it takes makes it spit. 1/4 of the attacker's max HP, then Defense -1 (Arrozard, above
// half HP) or paralysis (Pikachu).
const GULP_LOSS_FRACTION = 4;
function gulpForm(self: PokemonInstance): string | undefined {
  const [empty, gulping, gorging] = formsTurnedBy("gulp-missile", self);
  if (self.definitionId !== empty?.definitionId) {
    return undefined;
  }
  return (self.currentHp > self.maxHp / 2 ? gulping : gorging)?.definitionId;
}
const gulpMissile: AbilityHandler = {
  id: "gulp-missile",
  formForMove: (self, move) => (move.id === "dive" ? gulpForm(self) : undefined),
  onAfterAttack: ({ self, move, struck }) =>
    move.id === "surf" && struck.length > 0
      ? changeBattleForm(self, gulpForm(self), "gulp-missile")
      : [],
  onAfterDamageReceived: (context) => {
    const { self, attacker } = context;
    const [empty, gulping] = formsTurnedBy("gulp-missile", self);
    if (
      empty === undefined ||
      self.definitionId === empty.definitionId ||
      self.transformState !== undefined ||
      self.semiInvulnerableState !== undefined ||
      attacker.id === self.id ||
      attacker.currentHp <= 0
    ) {
      return [];
    }
    const lowersDefense = self.definitionId === gulping?.definitionId;
    const events = [
      abilityEvent(self, "gulp-missile", [attacker.id]),
      ...changeBattleForm(self, empty.definitionId),
    ];
    if (!context.attackerIgnoresIndirectDamage) {
      const loss = Math.min(
        attacker.currentHp,
        Math.max(1, Math.floor(attacker.maxHp / GULP_LOSS_FRACTION)),
      );
      attacker.currentHp -= loss;
      events.push({
        type: BattleEventType.DamageDealt,
        targetId: attacker.id,
        amount: loss,
        effectiveness: 1,
      });
      if (attacker.currentHp <= 0) {
        events.push({
          type: BattleEventType.PokemonKo,
          pokemonId: attacker.id,
          countdownStart: 0,
        });
        return events;
      }
    }
    if (lowersDefense) {
      events.push(
        ...applyOpponentStatDrop({
          state: context.state,
          abilityRegistry: context.abilityRegistry,
          itemRegistry: context.itemRegistry,
          target: attacker,
          targetTypes: context.attackerTypes,
          source: self,
          sourceTypes: context.selfTypes,
          stat: StatName.Defense,
          stages: -1,
        }).events,
      );
    } else {
      // The talent is already announced.
      events.push(...giveStatus(context, "gulp-missile", StatusType.Paralyzed).slice(1));
    }
    return events;
  },
};

// Synergie (battle-bond), Gen 9 rule: its first K.O. raises Attack, Special Attack and Speed one stage.
const battleBond: AbilityHandler = {
  id: "battle-bond",
  onAfterKO: ({ self }) => {
    if (self.abilityFirstTriggered === true || self.transformState !== undefined) {
      return [];
    }
    self.abilityFirstTriggered = true;
    return applyStatChanges(self, "battle-bond", [
      { stat: StatName.Attack, delta: 1 },
      { stat: StatName.SpAttack, delta: 1 },
      { stat: StatName.Speed, delta: 1 },
    ]);
  },
};

// No effect: there are no Poké Balls in a battle.
const ballFetch: AbilityHandler = { id: "ball-fetch" };

// ===== Plan 264: Gen 8 abilities from the other slots (lot D) =====

// Libéro (libero): the holder takes the type of the move it uses, like Protéen.
const libero: AbilityHandler = { id: "libero", adoptsMoveType: true };

// Écailles Glacées (ice-scales): special damage taken ×0.5.
const iceScales: AbilityHandler = {
  id: "ice-scales",
  onDamageModify: (context) =>
    !context.isAttacker && context.move.category === Category.Special ? 0.5 : 1,
};

// Armure Miroir (mirror-armor): an opponent's stat drop bounces back onto its source, which its own
// protections (Corps Sain, Brume…) still cover.
const mirrorArmor: AbilityHandler = {
  id: "mirror-armor",
  onStatChangeBlocked: ({ self, source, stat, stages, bounceBack }) => {
    if (
      stages >= 0 ||
      source === null ||
      source.id === self.id ||
      bounceBack === undefined ||
      self.statStages[stat] <= -6
    ) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events:
        source.currentHp > 0
          ? [abilityEvent(self, "mirror-armor", [source.id]), ...bounceBack()]
          : [],
    };
  },
};

// Corps Condamné (perish-body): a contact hit sets off a Requiem aura on the holder, 3 turns, radius 1:
// the attacker standing next to it falls with it unless it moves away (canon: unless it switches out).
const PERISH_BODY_TURNS = 3;
const PERISH_BODY_RADIUS = 1;
const perishBody: AbilityHandler = {
  id: "perish-body",
  onAfterDamageReceived: (context) => {
    const { self } = context;
    if (
      !context.move.flags?.contact ||
      context.contactNullified ||
      self.currentHp <= 0 ||
      self.perishAura !== undefined
    ) {
      return [];
    }
    self.perishAura = { turnsRemaining: PERISH_BODY_TURNS, radius: PERISH_BODY_RADIUS };
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: self.id,
        abilityId: "perish-body",
        targetIds: [context.attacker.id],
      },
      {
        type: BattleEventType.PerishAuraPosted,
        casterId: self.id,
        radius: PERISH_BODY_RADIUS,
        turns: PERISH_BODY_TURNS,
      },
    ];
  },
};

// Boost Acier (steely-spirit): marker read by `ally-move-boost`.
const steelySpirit: AbilityHandler = { id: "steely-spirit" };

// Propulseur, Nerfs d'Acier: Par Ici and Poudre Fureur, the grid's redirection, don't sway the holder.
const propellerTail: AbilityHandler = { id: "propeller-tail", ignoresRedirection: true };
// Nerfs d'Acier also strikes past a Clone (Champions), read by id in `shouldSubstituteBlock`.
const stalwart: AbilityHandler = { id: "stalwart", ignoresRedirection: true };

/**
 * The talents of arrival play once each time their holder comes home or withdraws, the grid's reading
 * of a switch-in (`PokemonInstance.arrival`). Nothing at battle start: nobody is hurt, boosted or
 * screened yet.
 */
function onArrival(
  act: (context: AuraCheckContext, arrival: Arrival) => BattleEvent[],
): NonNullable<AbilityHandler["onAuraCheck"]> {
  return (context) => {
    const { arrival } = context.self;
    if (arrival === undefined || arrival === Arrival.Settled) {
      return [];
    }
    context.self.arrival = Arrival.Settled;
    return act(context, arrival);
  };
}

/** Living teammates within 2 tiles, the nearest first. */
function teammatesNearby({ self, state }: AuraCheckContext): PokemonInstance[] {
  const distance = (mon: PokemonInstance) => manhattanDistance(mon.position, self.position);
  return fightersOf(state)
    .filter(
      (mon) =>
        mon.id !== self.id &&
        mon.playerId === self.playerId &&
        mon.currentHp > 0 &&
        distance(mon) <= 2,
    )
    .sort((a, b) => distance(a) - distance(b));
}

// Brise-Barrière (screen-cleaner): on arrival, no damage screen is left on either side.
const screenCleaner: AbilityHandler = {
  id: "screen-cleaner",
  onAuraCheck: onArrival(({ self, state }) => {
    const screens = removeDamageScreens(state);
    return screens.length === 0
      ? []
      : [
          abilityEvent(self, "screen-cleaner", [self.id]),
          ...screens.map((screen) => ({
            type: BattleEventType.AuraBroken,
            casterId: screen.casterPokemonId,
            kind: screen.kind,
            breakerId: self.id,
          })),
        ];
  }),
};

// ===== Plan 265: Gen 9 base abilities (lot B) =====

// Paléosynthèse, Charge Quantique: markers read by `paradox-boost` (sun, Electric Terrain, Énergie
// Booster).
const pickParadoxStat: AbilityHandler["onAuraCheck"] = ({ self, state, readWeather }) => {
  settleParadoxStat(state, self, readWeather());
  return [];
};
const protosynthesis: AbilityHandler = {
  id: "protosynthesis",
  unswappable: true,
  onAuraCheck: pickParadoxStat,
};
const quarkDrive: AbilityHandler = {
  id: "quark-drive",
  unswappable: true,
  onAuraCheck: pickParadoxStat,
};

// Fléaux: markers read by `ruin-system` (×0.75 on one stat of every Pokémon within 2 tiles).
const tabletsOfRuin: AbilityHandler = { id: "tablets-of-ruin" };
const swordOfRuin: AbilityHandler = { id: "sword-of-ruin" };
const vesselOfRuin: AbilityHandler = { id: "vessel-of-ruin" };
const beadsOfRuin: AbilityHandler = { id: "beads-of-ruin" };

// Chaîne Toxique (toxic-chain): any hit badly poisons the target three times out of ten.
const toxicChain: AbilityHandler = {
  id: "toxic-chain",
  onAfterDamageDealt: (context) =>
    !shrugsOffPoisonousTouch(context) && context.random() < 0.3
      ? giveStatus(context, "toxic-chain", StatusType.BadlyPoisoned)
      : [],
};

// Sel Purificateur (purifying-salt): no major status, Ghost damage taken ×0.5.
const purifyingSalt: AbilityHandler = {
  id: "purifying-salt",
  onStatusBlocked: blocksStatuses("purifying-salt", [...MAJOR_STATUSES_FOR_CURE]),
  onDamageModify: (context) =>
    !context.isAttacker && context.move.type === PokemonType.Ghost ? 0.5 : 1,
};

// Thermodynamique (thermal-exchange): hit by a Fire move, Attack +1; never burned.
const thermalExchange: AbilityHandler = {
  id: "thermal-exchange",
  onStatusBlocked: blocksStatuses("thermal-exchange", [StatusType.Burned]),
  onAfterDamageReceived: (context) =>
    context.self.currentHp > 0 && context.hpLost > 0 && context.move.type === PokemonType.Fire
      ? raiseOwnStat(context.self, StatName.Attack, 1, "thermal-exchange")
      : [],
};

// Dépôt Toxique (toxic-debris): hit by a physical move, the holder drops Pics Toxik under the
// attacker's feet (canon: on the opposing side).
const toxicDebris: AbilityHandler = {
  id: "toxic-debris",
  onAfterDamageReceived: (context) => {
    const { self, attacker, move, hpLost, state } = context;
    if (hpLost <= 0 || move.category !== Category.Physical || attacker.id === self.id) {
      return [];
    }
    const cell = postEntryHazard(state, EntryHazardKind.ToxicSpikes, attacker.position);
    if (cell === null) {
      return [];
    }
    return [
      abilityEvent(self, "toxic-debris", [attacker.id]),
      {
        type: BattleEventType.EntryHazardPosted,
        kind: cell.kind,
        tile: { ...cell.tile },
        layers: cell.layers,
      },
    ];
  },
};

// Nectar Mielleux (supersweet-syrup): once per battle, the first time foes stand next to the holder,
// their evasion drops one stage (canon: on entering the battle).
const supersweetSyrup: AbilityHandler = {
  id: "supersweet-syrup",
  onAuraCheck: (context) => {
    const { self, state } = context;
    if (self.abilityFirstTriggered === true || self.currentHp <= 0) {
      return [];
    }
    const foes = fightersOf(state).filter(
      (pokemon) =>
        pokemon.playerId !== self.playerId &&
        pokemon.currentHp > 0 &&
        chebyshev(self.position, pokemon.position) <= 1,
    );
    if (foes.length === 0) {
      return [];
    }
    self.abilityFirstTriggered = true;
    const events: BattleEvent[] = [];
    for (const foe of foes) {
      if (hasSubstitute(foe)) {
        events.push(stoppedBySubstitute(foe, StatName.Evasion));
        continue;
      }
      events.push(
        ...applyOpponentStatDrop({
          state,
          abilityRegistry: context.abilityRegistry,
          itemRegistry: context.itemRegistry,
          target: foe,
          targetTypes: resolveBaseTypes(foe, context.pokemonTypesMap),
          source: self,
          sourceTypes: resolveBaseTypes(self, context.pokemonTypesMap),
          stat: StatName.Evasion,
          stages: -1,
        }).events,
      );
    }
    return [
      abilityEvent(
        self,
        "supersweet-syrup",
        foes.map((foe) => foe.id),
      ),
      ...events,
    ];
  },
};

function chargeUp(self: PokemonInstance, abilityId: string): BattleEvent[] {
  if (self.currentHp <= 0 || self.volatileStatuses.some((v) => v.type === StatusType.Charged)) {
    return [];
  }
  self.volatileStatuses.push({ type: StatusType.Charged, remainingTurns: -1 });
  return [
    abilityEvent(self, abilityId, [self.id]),
    { type: BattleEventType.StatusApplied, targetId: self.id, status: StatusType.Charged },
  ];
}

// Turbine Éolienne (wind-power): hit by a wind move, the next Electric move is doubled (Chargeur).
const windPower: AbilityHandler = {
  id: "wind-power",
  onAfterDamageReceived: (context) =>
    context.hpLost > 0 && context.move.flags?.wind === true
      ? chargeUp(context.self, "wind-power")
      : [],
};

// Grecharge (electromorphosis): any damaging hit charges the next Electric move (Chargeur).
const electromorphosis: AbilityHandler = {
  id: "electromorphosis",
  onAfterDamageReceived: (context) =>
    context.hpLost > 0 ? chargeUp(context.self, "electromorphosis") : [],
};

// Absorbe-Terre (earth-eater): Ground moves heal a quarter of max HP instead, like Absorbe-Eau.
const earthEater: AbilityHandler = {
  id: "earth-eater",
  onTypeImmunity: (context) => {
    if (context.moveType !== PokemonType.Ground) {
      return { blocked: false, events: [] };
    }
    const events: BattleEvent[] = [abilityEvent(context.self, "earth-eater", [context.self.id])];
    events.push(...restoreHp(context.self, context.self.maxHp / 4));
    return { blocked: true, events };
  },
};

// Bien Cuit (well-baked-body): Fire moves have no effect and raise Defense two stages.
const wellBakedBody: AbilityHandler = {
  id: "well-baked-body",
  onMoveImmunity: (context) => {
    if (context.move.type !== PokemonType.Fire) {
      return { blocked: false, events: [] };
    }
    return {
      blocked: true,
      events: [
        abilityEvent(context.self, "well-baked-body", [context.self.id]),
        ...applyStatStage(context.self, StatName.Defense, 2).events,
      ],
    };
  },
};

// Corps en Or (good-as-gold): status moves aimed at the holder have no effect. What falls on the whole
// field ignores it (Change-Côté, Buée Noire), but for the tea of Thérémonie, served to each.
const goodAsGold: AbilityHandler = {
  id: "good-as-gold",
  onMoveImmunity: (context) =>
    context.move.category === Category.Status &&
    context.move.targeting.kind !== TargetingKind.Self &&
    (context.move.hitsWholeField !== true || context.move.id === "teatime")
      ? { blocked: true, events: [abilityEvent(context.self, "good-as-gold", [context.self.id])] }
      : { blocked: false, events: [] },
};

// Courroupace (anger-shell): the move that takes the holder under half HP lowers Defense and Sp. Def
// one stage and raises Attack, Sp. Atk and Speed one stage.
const angerShell: AbilityHandler = {
  id: "anger-shell",
  isSilencedBySheerForce: true,
  onAfterLastHit: (context) => {
    if (!hasFallenUnderHalf(context)) {
      return [];
    }
    return applyStatChanges(context.self, "anger-shell", [
      { stat: StatName.Defense, delta: -1 },
      { stat: StatName.SpDefense, delta: -1 },
      { stat: StatName.Attack, delta: 1 },
      { stat: StatName.SpAttack, delta: 1 },
      { stat: StatName.Speed, delta: 1 },
    ]);
  },
};

// Odeur Tenace (lingering-aroma): a contact hit passes the ability on to the attacker, like Momie.
const lingeringAroma: AbilityHandler = {
  id: "lingering-aroma",
  onAfterDamageReceived: (context) => {
    if (
      context.move.flags?.contact !== true ||
      context.contactNullified ||
      context.attacker.currentHp <= 0 ||
      // Suc Digestif keeps the attacker's ability suppressed, as with Momie.
      context.attacker.abilitySuppressed === true ||
      effectiveAbilityId(context.attacker) === "lingering-aroma" ||
      isUnsuppressable(context, context.attacker)
    ) {
      return [];
    }
    return [
      abilityEvent(context.self, "lingering-aroma", [context.attacker.id]),
      ...applyAbilityChange(context.attacker, "lingering-aroma", AbilityChangeReason.SetByMove),
    ];
  },
};

// Pouls Orichalque (orichalcum-pulse): sun at the start of the battle, physical moves ×4/3 under sun.
const orichalcumPulse: AbilityHandler = {
  id: "orichalcum-pulse",
  weatherAutoSetter: { weather: Weather.Sun, turns: WEATHER_DEFAULT_DURATION },
  onDamageModify: (context) =>
    context.isAttacker &&
    context.move.category === Category.Physical &&
    context.feltWeather === Weather.Sun
      ? 4 / 3
      : 1,
};

// Moteur à Hadrons (hadron-engine): Electric Terrain at the start of the battle. Its Sp. Atk boost on
// the terrain is read by `paradox-boost`.
const hadronEngine: AbilityHandler = {
  id: "hadron-engine",
  terrainAutoSetter: FieldTerrain.Electric,
};

// Semencier (seed-sower): hit by an attack, the holder posts Grassy Terrain around itself, unless it
// already stands in one.
const seedSower: AbilityHandler = {
  id: "seed-sower",
  onAfterDamageReceived: (context) => {
    const { self, hpLost, state } = context;
    if (hpLost <= 0 || getFieldTerrainAt(state, self.position) === FieldTerrain.Grassy) {
      return [];
    }
    const zone = postFieldTerrain(state, self, FieldTerrain.Grassy);
    return [
      abilityEvent(self, "seed-sower", [self.id]),
      {
        type: BattleEventType.FieldTerrainPosted,
        casterId: zone.casterId,
        kind: zone.kind,
        anchor: { ...zone.anchor },
        tiles: zone.tiles.map((tile) => ({ ...tile })),
        durationTurns: zone.remainingTurns,
      },
    ];
  },
};

// Aux Petits Soins (hospitality): on arrival, each teammate nearby gets a quarter of its HP back.
const hospitality: AbilityHandler = {
  id: "hospitality",
  onAuraCheck: onArrival((context) =>
    teammatesNearby(context).flatMap((ally) => {
      const healing = restoreHp(ally, ally.maxHp / 4);
      return healing.length === 0
        ? []
        : [abilityEvent(context.self, "hospitality", [ally.id]), ...healing];
    }),
  ),
};
/**
 * Supermutation (zero-to-hero): Hero Form for good once the holder has switched out. On the grid: it
 * withdrew (Eau Revoir), was sent home, or ends a turn on a starting tile of its team after a turn away.
 */
const becomeHero = (self: PokemonInstance): BattleEvent[] =>
  changeBattleForm(self, formOf(self, "zero-to-hero", false), "zero-to-hero");
const zeroToHero: AbilityHandler = {
  id: "zero-to-hero",
  // A mon raised from a K.O. arrives too, but it has not moved.
  onAuraCheck: onArrival(({ self }, arrival) =>
    self.movedThisTurn === true && arrival !== Arrival.OffTeammate ? becomeHero(self) : [],
  ),
  onEndTurn: ({ self, state }) => {
    if (!isHome(state, self)) {
      self.hasLeftHome = true;
      return [];
    }
    return self.hasLeftHome === true ? becomeHero(self) : [];
  },
};
// Commandant (commander): no effect yet, there is no Dondozo pairing.
const commander: AbilityHandler = { id: "commander", unswappable: true };
// Ruminant (cud-chew): marker read by `spent-items`.
const cudChew: AbilityHandler = { id: "cud-chew" };
// Opportuniste (opportunist): the stat rises of the foes nearby are its own too.
const opportunist: AbilityHandler = { id: "opportunist", copiesFoeStatRises: true };
// Force Fongique (mycelium-might): status moves cost 25% more CT, like Frein, and see through the
// abilities of their targets (`ignoresBreakableAbilities`).
const myceliumMight: AbilityHandler = {
  id: "mycelium-might",
  statusMoveCtMultiplier: STALL_CT_MULTIPLIER,
};
// Emprise Toxique (poison-puppeteer): marker read by `puppeteerConfusions`.
const poisonPuppeteer: AbilityHandler = { id: "poison-puppeteer", unswappable: true };

// ===== Plan 265: Gen 9 abilities of other slots (lot D) =====

// Chien de Garde (guard-dog): Intimidation raises its Attack instead, and it cannot be pushed.
const guardDog: AbilityHandler = {
  id: "guard-dog",
  resistsForcedDisplacement: true,
  onStatusBlocked: (context) =>
    context.status === StatusType.Intimidated
      ? {
          blocked: true,
          events: [
            abilityEvent(context.self, "guard-dog", [context.self.id]),
            ...applyStatStage(context.self, StatName.Attack, 1).events,
          ],
        }
      : { blocked: false, events: [] },
};

// Porte-Roche (rocky-payload): Rock moves ×1.5.
const rockyPayload: AbilityHandler = {
  id: "rocky-payload",
  onDamageModify: (context) =>
    context.isAttacker && context.move.type === PokemonType.Rock ? 1.5 : 1,
};

// Général Suprême (supreme-overlord): marker read by `supreme-overlord` in the core.
const supremeOverlord: AbilityHandler = { id: "supreme-overlord" };

// Armure Caudale (armor-tail): same effect as Corps Coloré.
const armorTail: AbilityHandler = { id: "armor-tail", guardsSideFromPriority: true };

// Collab (costar): on arrival, the holder takes the stat stages and the focus of its nearest teammate.
const costar: AbilityHandler = {
  id: "costar",
  onAuraCheck: onArrival((context) => {
    const { self } = context;
    const [ally] = teammatesNearby(context);
    if (ally === undefined) {
      return [];
    }
    const changes = Object.values(StatName).flatMap((stat) =>
      applyStageWrite(self, stat, ally.statStages[stat]),
    );
    const takesFocus = self.critStageBoost !== ally.critStageBoost;
    self.critStageBoost = ally.critStageBoost;
    return changes.length === 0 && !takesFocus
      ? []
      : [abilityEvent(self, "costar", [ally.id]), ...changes];
  }),
};

// Peau Électrique (galvanize): Normal moves turn Electric with ×1.2 power, like Peau Féérique.
const galvanize: AbilityHandler = { id: "galvanize", convertsNormalMovesTo: PokemonType.Electric };

// Surf Caudal (surge-surfer): twice as fast on Champ Électrifié, on the ground or not.
const surgeSurfer: AbilityHandler = {
  id: "surge-surfer",
  terrainSpeedBoost: { terrain: FieldTerrain.Electric, multiplier: 2 },
};

// Osmose (power-of-alchemy): marker, read by `receiveTalent` when a teammate faints.
const powerOfAlchemy: AbilityHandler = { id: "power-of-alchemy" };

const ALLY_CARE_RADIUS = 2;

// Voile Pastel (pastel-veil): the poison side of `veil-system` (r2). Poison already there goes away as
// soon as the veil covers it, where the games wait for its holder or the ally to come in.
const pastelVeil: AbilityHandler = {
  id: "pastel-veil",
  onAuraCheck: ({ self, state }) => {
    const events: BattleEvent[] = [];
    for (const mon of fightersOf(state)) {
      if (
        mon.playerId !== self.playerId ||
        mon.currentHp <= 0 ||
        manhattanDistance(self.position, mon.position) > ALLY_CARE_RADIUS
      ) {
        continue;
      }
      const poison = mon.statusEffects.find(
        ({ type }) => type === StatusType.Poisoned || type === StatusType.BadlyPoisoned,
      );
      if (poison === undefined) {
        continue;
      }
      mon.statusEffects = mon.statusEffects.filter((status) => status !== poison);
      events.push(abilityEvent(self, "pastel-veil", [mon.id]), {
        type: BattleEventType.StatusRemoved,
        targetId: mon.id,
        status: poison.type,
      });
    }
    return events;
  },
};

// Tir Vif (quick-draw): no priority on the grid, so Vive Griffe's half-priced turn at 30%.
const quickDraw: AbilityHandler = { id: "quick-draw", attackCtHalveChance: 0.3 };

// Breuvage Suspect (curious-medicine): on arrival, the teammates nearby lose their stat changes.
const curiousMedicine: AbilityHandler = {
  id: "curious-medicine",
  onAuraCheck: onArrival((context) => {
    const changed = teammatesNearby(context).filter((mon) =>
      Object.values(mon.statStages).some((stage) => stage !== 0),
    );
    return changed.length === 0
      ? []
      : [
          abilityEvent(
            context.self,
            "curious-medicine",
            changed.map(({ id }) => id),
          ),
          ...resetStatStages(changed),
        ];
  }),
};

// Entêtement (gorilla-tactics): Bandeau Choix as a talent, Attack ×1.5 and a single move.
const gorillaTactics: AbilityHandler = {
  id: "gorilla-tactics",
  locksMove: true,
  onDamageModify: (context) =>
    context.isAttacker && context.move.category === Category.Physical ? 1.5 : 1,
};

// Œil Révélateur (minds-eye): Regard Vif, blind to evasion, and Querelleur (`ghost-immunity-bypass`).
const mindsEye: AbilityHandler = { ...accuracyGuard("minds-eye"), ignoresEvasion: true };

export const abilityHandlers: AbilityHandler[] = [
  overgrow,
  blaze,
  torrent,
  keenEye,
  staticAbility,
  guts,
  synchronize,
  levitate,
  sturdy,
  intimidate,
  cuteCharm,
  thickFat,
  adaptability,
  clearBody,
  poisonPoint,
  technician,
  magnetPull,
  sandVeil,
  ownTempo,
  earlyBird,
  stickyHold,
  lightningRod,
  magicGuard,
  noGuard,
  moxie,
  multiscale,
  waterAbsorb,
  flashFire,
  voltAbsorb,
  vitalSpirit,
  insomnia,
  cursedBody,
  rockHead,
  limber,
  ironFist,
  naturalCure,
  battleArmor,
  effectSpore,
  cloudNine,
  shellArmor,
  hyperCutter,
  oblivious,
  flameBody,
  trace,
  swiftSwim,
  poisonTouch,
  filter,
  compoundEyes,
  swarm,
  waterVeil,
  pressure,
  shieldDust,
  innerFocus,
  chlorophyll,
  reckless,
  rivalry,
  tintedLens,
  regenerator,
  sniper,
  angerPoint,
  defiant,
  competitive,
  unaware,
  scrappy,
  skillLink,
  bigPecks,
  illuminate,
  immunity,
  sandRush,
  snowCloak,
  rattled,
  shedSkin,
  hydration,
  rainDish,
  iceBody,
  marvelScale,
  justified,
  drought,
  steadfast,
  solarPower,
  sandForce,
  drySkin,
  leafGuard,
  overcoat,
  weakArmor,
  tangledFeet,
  quickFeet,
  soundproof,
  download,
  wonderSkin,
  hustle,
  analytic,
  stench,
  liquidOoze,
  aftermath,
  infiltrator,
  sereneGrace,
  sheerForce,
  moldBreaker,
  gluttony,
  unnerve,
  damp,
  healer,
  friendGuard,
  imposter,
  runAway,
  pickup,
  harvest,
  unburden,
  arenaTrap,
  sandStream,
  magmaArmor,
  speedBoost,
  shadowTag,
  suctionCups,
  neutralizingGas,
  frisk,
  forewarn,
  anticipation,
  sapSipper,
  superLuck,
  moody,
  magicBounce,
  plus,
  hugePower,
  honeyGather,
  contrary,
  drizzle,
  prankster,
  lightMetal,
  pickpocket,
  telepathy,
  purePower,
  minus,
  airLock,
  whiteSmoke,
  roughSkin,
  truant,
  wonderGuard,
  colorChange,
  forecast,
  heavyMetal,
  stormDrain,
  normalize,
  poisonHeal,
  windRider,
  stall,
  protean,
  toxicBoost,
  simple,
  solidRock,
  snowWarning,
  motorDrive,
  badDreams,
  flowerGift,
  slowStart,
  multitype,
  heatproof,
  klutz,
  flareBoost,
  sharpness,
  ironBarbs,
  teravolt,
  turboblaze,
  defeatist,
  mummy,
  victoryStar,
  illusion,
  slushRush,
  zenMode,
  powerConstruct,
  toughClaws,
  parentalBond,
  megaLauncher,
  strongJaw,
  furCoat,
  refrigerate,
  magician,
  flowerVeil,
  sweetVeil,
  cheekPouch,
  fairyAura,
  darkAura,
  auraBreak,
  stanceChange,
  galeWings,
  bulletproof,
  gooey,
  pixilate,
  aerilate,
  dragonize,
  auraGuard,
  spicySpray,
  piercingDrill,
  megaSol,
  deltaStream,
  specialOrder,
  eelevate,
  aromaVeil,
  grassPelt,
  symbiosis,
  waterBubble,
  fluffy,
  steelworker,
  prismArmor,
  shadowShield,
  fullMetalBody,
  merciless,
  corrosion,
  electricSurge,
  psychicSurge,
  grassySurge,
  mistySurge,
  beastBoost,
  waterCompaction,
  berserk,
  innardsOut,
  comatose,
  shieldsDown,
  battery,
  soulHeart,
  disguise,
  schooling,
  rksSystem,
  wimpOut,
  emergencyExit,
  stakeout,
  dancer,
  receiver,
  dazzling,
  liquidVoice,
  longReach,
  stamina,
  triage,
  queenlyMajesty,
  steamEngine,
  cottonDown,
  sandSpit,
  wanderingSpirit,
  chillingNeigh,
  grimNeigh,
  dragonsMaw,
  transistor,
  punkRock,
  intrepidSword,
  dauntlessShield,
  unseenFist,
  powerSpot,
  iceFace,
  ripen,
  hungerSwitch,
  gulpMissile,
  battleBond,
  ballFetch,
  libero,
  iceScales,
  mirrorArmor,
  perishBody,
  steelySpirit,
  propellerTail,
  stalwart,
  screenCleaner,
  protosynthesis,
  quarkDrive,
  tabletsOfRuin,
  swordOfRuin,
  vesselOfRuin,
  beadsOfRuin,
  toxicChain,
  purifyingSalt,
  thermalExchange,
  toxicDebris,
  supersweetSyrup,
  windPower,
  electromorphosis,
  earthEater,
  wellBakedBody,
  goodAsGold,
  angerShell,
  lingeringAroma,
  orichalcumPulse,
  hadronEngine,
  seedSower,
  hospitality,
  zeroToHero,
  commander,
  cudChew,
  opportunist,
  myceliumMight,
  poisonPuppeteer,
  guardDog,
  rockyPayload,
  supremeOverlord,
  armorTail,
  costar,
  tanglingHair,
  galvanize,
  surgeSurfer,
  powerOfAlchemy,
  pastelVeil,
  quickDraw,
  curiousMedicine,
  gorillaTactics,
  mindsEye,
];
