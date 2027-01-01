import type { Weather } from "@pokemon-tactic/core";

/**
 * View-model DTOs handed by the presentation layer to a render backend / DOM
 * chrome. Pure data, zero engine/renderer dependency — the contract that keeps
 * any backend a "humble object" (plan 125).
 */

/* ── Weather HUD ──────────────────────────────────────────────────────────── */

/** Active-weather kinds, derived from the core enum (stays in sync if it grows). */
export type WeatherKind = Exclude<Weather, typeof Weather.None>;

export interface WeatherView {
  readonly kind: WeatherKind;
  readonly turnsRemaining: number;
}

/**
 * Ce que le joueur doit savoir de l'état du réseau (plan 202, Lot B3).
 *
 * Trois états, par gravité croissante, qui est aussi l'ordre de priorité d'affichage. Le module
 * réseau les compose ; ce modèle ne parle ni de places ni de canaux, seulement de ce qui se lit.
 */
export const ConnectionNoticeKind = {
  /** Le pair répond, mais il laisse expirer ses tours. */
  MissedTurns: "missed-turns",
  /** ICE ne reçoit plus de réponse, souvent passager (~5 s). */
  ConnectionUncertain: "connection-uncertain",
  /** Le canal est tombé, le délai de grâce court. Le seul état qui porte un décompte. */
  AwaitingReconnect: "awaiting-reconnect",
} as const;

export type ConnectionNoticeKind = (typeof ConnectionNoticeKind)[keyof typeof ConnectionNoticeKind];

export interface ConnectionNoticeView {
  readonly kind: ConnectionNoticeKind;
  /** Le camp concerné, tel qu'on le nomme à l'écran (« Joueur 2 »). */
  readonly playerNumber: number;
  /**
   * Budget de grâce accordé, en ms. Le rendu en fait un décompte, qui repart de cette valeur à
   * chaque publication — d'où l'importance de ne pas republier un bandeau inchangé.
   * `awaiting-reconnect` seulement.
   */
  readonly graceMs?: number;
  /** Tours manqués d'affilée, et le total du barème. `missed-turns` seulement. */
  readonly missedTurns?: number;
  readonly limit?: number;
}

/** Active Vent Arrière (tailwind) readout: the direction the wind blows toward + turns left. */
export interface TailwindView {
  readonly direction: "north" | "south" | "east" | "west";
  readonly turnsRemaining: number;
}

/* ── Turn timeline ────────────────────────────────────────────────────────── */

/** One portrait slot in the turn timeline (active first, then upcoming order). */
export interface TimelineEntryView {
  definitionId: string;
  /** Portrait propre à l'unité (dresseur de l'Aventure) ; absent, celui de `definitionId`. */
  portraitId?: string;
  /** 1-based team index → `--team-N` color token. */
  team: number;
  isActive: boolean;
  /** Move-cost preview: this is where the deciding mon ("you") will slot back in after acting. */
  isSelf: boolean;
  /** CT fill ratio 0..1 (Charge Time), or null when no bar is shown. */
  ctRatio: number | null;
  /** Upcoming (not-yet-acting) entries are rendered faded. */
  dimmed: boolean;
  /** Mega Evolved: its portrait carries the Mega sign. */
  isMega: boolean;
}

export interface TimelineView {
  /** Charge Time shows a CT bar per entry. */
  showCtBars: boolean;
  entries: readonly TimelineEntryView[];
}

/* ── Info panel ───────────────────────────────────────────────────────────── */

export type InfoPanelBadgeVariant = "buff" | "debuff" | "volatile";

export interface InfoPanelBadge {
  readonly label: string;
  readonly variant: InfoPanelBadgeVariant;
  /** What the effect does, shown in the info tooltip (plan 225); omitted = no tooltip. */
  readonly description?: string;
}

/** A type chip: `id` drives the `--type-<id>` color token, `label` is the localised name. */
export interface InfoPanelType {
  readonly id: string;
  readonly label: string;
  /** Type-icon sprite URL (plan 178) — resolved here because the panel is a dumb renderer. */
  readonly iconUrl: string;
}

/** One battle-stat row (plan 174): value after EV/nature, crans, status → effective value. */
export interface InfoPanelStat {
  /** Localised short label (Atk/Déf/…). */
  readonly label: string;
  /** Combat stat after EV/nature, before crans/status. */
  readonly value: number;
  /** Stat-stage crans (−6..+6); 0 = no arrow indicator. */
  readonly stage: number;
  /** Effective value after crans + stat-modifying statuses (burn/paralysis…); `→` shown when ≠ value. */
  readonly modified: number;
  /** This nature boosts/lowers this stat → colour the label (omitted = neutral for this stat). */
  readonly natureEffect?: "boost" | "lower";
}

export interface InfoPanelData {
  /** Species name; what sets a form apart goes in `form`, on a line of its own. */
  readonly name: string;
  /** `de Paldea, Race Combative`, `Lune Vermeille`…; omitted for a species in its base form. */
  readonly form?: string;
  /** What the Mega sign beside the name says; omitted for a Pokémon that has not Mega Evolved. */
  readonly megaLabel?: string;
  readonly level: number;
  /** Omit for genderless species. */
  readonly gender?: "male" | "female";
  readonly hpCurrent: number;
  readonly hpMax: number;
  /**
   * Fog (plan 176): print the HP percentage alone, never the `current / max` figures. The bar itself
   * is unaffected — it only ever expressed a ratio.
   */
  readonly hideExactHp?: boolean;
  /**
   * Dresseur de l'Aventure (plan 255) : ses « PV » sont des coups, affichés en pastilles (●●○), sans
   * niveau ni pourcentage.
   */
  readonly trainerHits?: boolean;
  /** 1-based team index → `--team-N` color token. */
  readonly team: number;
  /** Portrait image URL; omitted = no portrait shown. */
  readonly portraitUrl?: string;
  /**
   * Perspective flag (plan 174): the panel belongs to the VIEWER's team. Informational — what the
   * panel withholds is driven by the fog (plan 176), not by this flag: a fogged enemy loses its exact
   * HP, its stats block and the names of its item/ability; an unfogged one reads like an ally.
   */
  readonly isAlly: boolean;
  /** Effective types (species, override or transform), localised chips. */
  readonly types: readonly InfoPanelType[];
  /**
   * Localised ability name — or the `???` placeholder when the fog hides it (plan 176). Omitted only
   * when the Pokémon has no ability to show.
   */
  readonly ability?: string;
  /** Fog (plan 176): `ability` holds a placeholder, not a name → render it as unknown. */
  readonly abilityUnknown?: boolean;
  /** What the ability does, or why it is not shown under fog (plan 225); omitted = no tooltip. */
  readonly abilityDescription?: string;
  /** Battle stats (Atk/Déf/Atk Spé/Déf Spé/Vit) in that order; omitted for a fogged enemy. */
  readonly stats?: readonly InfoPanelStat[];
  /** Status changes / volatiles / statuses, rendered as chips. */
  readonly badges: readonly InfoPanelBadge[];
  /**
   * Localised held-item name — or the `???` placeholder when the fog hides it (plan 176). Omitted
   * only when the Pokémon is known to hold nothing.
   */
  readonly heldItem?: string;
  /** Held-item icon URL (plan 168); omitted when the item is unknown or absent. */
  readonly itemIconUrl?: string;
  /**
   * Fog (plan 176): `heldItem` holds a placeholder → render a generic icon instead of the official
   * one. Set even when the Pokémon holds nothing: whether it carries an item is hidden too.
   */
  readonly itemUnknown?: boolean;
  /** What the held item does, or why it is not shown under fog (plan 225); omitted = no tooltip. */
  readonly heldItemDescription?: string;
  /**
   * Confirm-phase overlay (plan 175): present only on the cursor/target card while an attack is
   * being confirmed. The card is the SAME component as the active-Pokémon panel — the human asked
   * the two to share their base — so the forecast rides on top of the usual readout instead of
   * living in a card of its own.
   */
  readonly preview?: InfoPanelPreview;
  /**
   * Confirm-phase attack block (plan 175): present only on the ATTACKER's panel while an attack is
   * locked in. Rendered as a section inside this card rather than a separate arrow card.
   */
  readonly attack?: InfoPanelAttack;
}

/** The forecast layered onto the cursor card while an attack is locked in (plan 175). */
export interface InfoPanelPreview {
  /** Predicted damage range, painted onto the HP bar; null when the move deals none. */
  readonly damage: { readonly min: number; readonly max: number } | null;
  /** Predicted HP left, as a localised range or `0 %` on a lethal hit. */
  readonly remainingLabel: string;
  /** Lethality — colours the HP-left figure. */
  readonly outcome: CombatPreviewOutcome;
  /** Immunity or known survive-at-1-HP caveat; empty when nothing needs spelling out. */
  readonly verdictLabel: string;
  /** 0-based index of this target within the footprint (for the `n/N` counter). */
  readonly focusIndex: number;
  /** Living targets under the footprint; chevrons stay hidden when this is 1. */
  readonly totalTargets: number;
}

/* ── Tile info panel (plan 177) ───────────────────────────────────────────── */

/** Visual tone of a tile-effect chip → CSS colour cue (danger = red malus, buff = green bonus). */
export type TileInfoTone = "danger" | "buff" | "info";

/**
 * One effect "chip" of the tile-info panel, icon-first (design 2026-07-25: near-zero text). Composed
 * of resolved image icons (type/status sprites), an emoji **placeholder** for glyphs with no asset yet
 * (height/boot/wall/skull/trigger/no-effect — swapped for a real icon pack at a dedicated point), and a
 * short text/number (`×1.15`, `−2`, a hazard/field/zone name). `title` is the localised accessible
 * label (tooltip/aria). Several chips can share one line (`TileInfoData.lines` is a list of chip rows).
 */
export interface TileInfoChip {
  /** Resolved image-icon URLs (type sprites for the bonus/immunity, status sprite for burn/poison). */
  readonly iconUrls?: readonly string[];
  /** Emoji placeholder for a still-missing glyph (icon-pack point). Omitted once a sprite exists. */
  readonly emoji?: string;
  /** Short text/number shown after the icons (`×1.15`, `−2`, `−1/16`, hazard/field/zone name). */
  readonly text?: string;
  /** Remaining turns of a field/global zone → shown as a leading count badge (replaces the ✦/◈ glyph). */
  readonly duration?: number;
  /** Render `text` in a smaller size (the DoT fraction reads as secondary). */
  readonly small?: boolean;
  /** Localised accessible label (aria-label / title) describing the effect. */
  readonly title?: string;
  readonly tone?: TileInfoTone;
  /**
   * Status chip art (plan 178): `label-<status>.png`, name + colour baked in. When set, the renderer
   * draws it via `createStatusChip` instead of the bare `iconUrls` glyph — a self-describing badge
   * rather than a pictogram to decode. `statusLabelAlt` carries the localised name for a11y, since
   * the name lives inside the image.
   */
  readonly statusLabelUrl?: string;
  readonly statusLabelAlt?: string;
  /**
   * What the effect does, shown in the info tooltip (plan 225) — set on field / hazard / zone lines,
   * whose name alone does not say it. Omitted = the native `title` stays the only hint.
   */
  readonly description?: string;
}

/**
 * Tile-info panel view-model (plan 177): the terrain + active modifiers of the tile under the
 * cursor (or the active Pokémon's tile by default). Pure data; the view-core builder resolves every
 * icon URL + label so the DOM component stays a dumb renderer (mirror of `InfoPanelData`). Each line
 * is a row of chips (grouping decision 2026-07-25: traversal/status/DoT/hazards/field/zones share one
 * line; the damage bonus and the immunity list get their own lines).
 */
export interface TileInfoData {
  /** Localised terrain name (ex. "Magma"). */
  readonly terrainLabel: string;
  /** Tile height level (shown with a height glyph). */
  readonly height: number;
  /** Ordered rows, each a list of chips; may be empty. */
  readonly lines: readonly (readonly TileInfoChip[])[];
}

/** How lethal the focused hit is — drives both the verdict wording and its colour. */
/** How lethal the focused hit is — drives the verdict colour and the `data-outcome` DOM hook. */
export const CombatPreviewOutcome = {
  /** Even the lowest roll kills. */
  GuaranteedKo: "guaranteed-ko",
  /** Only the high rolls kill. */
  PossibleKo: "possible-ko",
  Survives: "survives",
  /** Type immunity on a damaging move. */
  NoEffect: "no-effect",
} as const;

export type CombatPreviewOutcome = (typeof CombatPreviewOutcome)[keyof typeof CombatPreviewOutcome];

/**
 * Combat-preview panel view-model (plan 175): what the locked-in attack would do to ONE focused
 * target. Same contract as `TileInfoData` — every label is localised and every icon resolved by the
 * view-core builder, so the DOM component stays a dumb renderer with no core dependency.
 *
 * Values are exact (no fog): the enemy-information gating lands with plan 176, which must revisit
 * this panel — several fields here would otherwise leak what that plan hides.
 */
/**
 * The attack block (plan 175), rendered as a section INSIDE the attacker's own InfoPanel — a
 * separate fused arrow card was tried first and rejected as ugly (human 2026-07-25).
 *
 * The victim's side of the forecast is not here: it rides on the cursor card as
 * `InfoPanelData.preview`.
 */
export interface InfoPanelAttack {
  readonly moveName: string;
  /** Null for a called move whose identity is masked. */
  readonly moveTypeIconUrl: string | null;
  /** Pre-formatted accuracy (`Préc. 75 %`, or a guaranteed-hit wording). */
  readonly accuracyText: string;
  /** Pre-formatted crit odds (`Crit. 4 %`, `Crit. garanti`, `Crit. impossible`). */
  readonly critText: string;
  /** The headline number (`95–112`), or an em dash when the move deals no damage. */
  readonly damageValue: string;
  /** Localised caption under it ("points de dégâts"); empty when there is no damage. */
  readonly damageUnitLabel: string;
  /** Lethality — colours the headline number instead of spelling out a verdict. */
  readonly outcome: CombatPreviewOutcome;
  /**
   * Pre-formatted Charge Time cost of this strike (`CT: 720`). Plan 178 — exact here, unlike the
   * submenu tooltip's base-only figure.
   */
  readonly ctText: string;
  /**
   * The Pression surcharge alone (`+100`), empty when no target taxes the move. Kept apart from
   * `ctText` so the renderer can colour it as the penalty it is — folded into one string it was
   * invisible among the other figures (human 2026-08-03).
   */
  readonly ctSurchargeText: string;
  /** What the move takes from its own user (`−64 PV`), null when it costs nothing. */
  readonly userLoss: { readonly text: string; readonly outcome: CombatPreviewOutcome } | null;
  /** Modifier chips (type effectiveness, back attack, height, terrain) — only those ≠ 1. */
  readonly modifierChips: readonly TileInfoChip[];
  /** Secondary-effect chip (icon + affected stat + chance), when the move carries one. */
  readonly effectChip: TileInfoChip | null;
}

/**
 * Un membre du camp vainqueur, dans le récapitulatif de fin de partie (plan 197).
 *
 * `definitionId` et non l'id d'instance : la dialog n'a besoin que de résoudre un portrait, et
 * `I18nContext.getPortraitUrl` prend déjà une definition id.
 */
export interface BattleOutcomeMember {
  readonly definitionId: string;
  /**
   * K.O. **ou éliminé** — le portrait est grisé dans les deux cas. La sortie d'arène (« Le Mur »,
   * projection hors grille) compte ici : elle n'émet pas de `PokemonKo` mais retire bel et bien le
   * Pokémon du combat.
   */
  readonly ko: boolean;
}

/**
 * Comment la partie s'est terminée — le VERDICT, distinct du vainqueur (2026-09-15).
 *
 * `winnerId === null` ne suffisait plus à décrire la fin : il couvrait le seul match nul, et on a
 * désormais deux façons de finir sans vainqueur qui ne se racontent pas pareil. Un double K.O. est
 * une partie CONCLUE dont le résultat est nul ; une divergence est une partie qui n'a pas de
 * résultat du tout. Les confondre ferait annoncer « Match nul » à deux joueurs dont les parties ont
 * cessé de décrire le même combat — un verdict faux sur une partie qui n'en a pas.
 */
export const BattleOutcomeKind = {
  /** Un camp l'emporte. `winnerId` le nomme. */
  Decided: "decided",
  /** Double K.O. : la partie est allée à son terme, personne ne l'emporte (plan 191). */
  Draw: "draw",
  /**
   * La partie s'est ARRÊTÉE sans conclure — aujourd'hui la seule divergence d'état en 1v1, où aucun
   * des deux pairs ne peut savoir lequel s'est écarté (#943). Ni vainqueur ni perdant : le jeu ne
   * sait plus ce qui s'est passé, et le dire est la seule chose honnête qu'il lui reste à faire.
   */
  Interrupted: "interrupted",
} as const;

export type BattleOutcomeKind = (typeof BattleOutcomeKind)[keyof typeof BattleOutcomeKind];

export interface BattleOutcomeTrainer {
  readonly portraitId: string;
  readonly name: string;
}

/** Un camp au récapitulatif de l'Aventure : ses dresseurs sur la grille et ses Pokémon. */
export interface BattleOutcomeSide {
  readonly playerId: string;
  /** Vide chez des sauvages ; plusieurs dans un combat groupé (plan 313). */
  readonly trainers: readonly BattleOutcomeTrainer[];
  readonly members: readonly BattleOutcomeMember[];
}

/**
 * Récapitulatif de fin de partie affiché sous le verdict (plan 197, Lot C de la Phase 7).
 *
 * Volontairement pauvre : ce que l'écran montre est ce qui se dérive de l'état de fin de partie sans
 * rien collecter en plus. Pas de MVP — aucun événement du core ne nomme l'attaquant d'un K.O.
 */
export interface BattleOutcomeSummary {
  /**
   * Le verdict. C'est LUI qui décide du titre affiché, jamais `winnerId === null` — voir
   * `BattleOutcomeKind`.
   */
  readonly kind: BattleOutcomeKind;
  /**
   * Effectif du camp vainqueur, ordre d'itération de l'état. **Vide sans vainqueur** (match nul ou
   * partie interrompue) : il n'y a pas d'équipe à mettre en avant, et la dialog n'affiche alors
   * aucune rangée de portraits.
   */
  readonly winnerTeam: readonly BattleOutcomeMember[];
  /** Les camps, seulement quand un dresseur est sur la grille (Aventure, plan 255). */
  readonly sides?: readonly BattleOutcomeSide[];
  /** Tours joués — l'horloge d'actions du moteur, immunisée à la reprise (elle est réincrémentée par le rejeu). */
  readonly turns: number;
  /**
   * Temps de jeu **cumulé**, hors temps passé la partie fermée : une partie commencée le soir et
   * reprise le lendemain compte les minutes jouées, pas les heures écoulées.
   *
   * Compté à partir du premier tour, **placement exclu** — c'est une durée de COMBAT. La télémétrie
   * mesure de son côté une durée de SESSION, placement compris (plan 196) : les deux chiffres
   * décrivent la même partie sans coïncider, et c'est délibéré.
   *
   * Absente quand rien ne s'est joué en temps réel — un replay (plan 242) : la dialog n'affiche
   * alors que les tours.
   */
  readonly durationMs?: number;
  /** Aventure (plan 258) : ce que le combat rapporte au joueur, montré sous le récapitulatif. */
  readonly rewards?: BattleOutcomeRewards;
}

/** Les gains et la perte d'un combat de l'Aventure (plan 258), noms déjà traduits par l'hôte. */
export interface BattleOutcomeRewards {
  /** XP gagnée par chaque Pokémon debout de l'équipe. */
  readonly experience: number;
  /** Argent gagné contre un dresseur ; 0 sinon. */
  readonly money: number;
  /** Argent perdu à la défaite, 0 compris ; absent si le combat n'est pas perdu. */
  readonly moneyLost?: number;
  /** Argent du joueur une fois le combat compté. */
  readonly balance: number;
  /** Nom du camp adverse sans dresseur, quand il en a un : un Pokémon Dominant. */
  readonly wildSide?: string;
  readonly pokemon: readonly BattleOutcomeGrowth[];
}

/** Un Pokémon de l'équipe qui gagne de l'XP : sa barre, ses niveaux pris, ses capacités. */
export interface BattleOutcomeGrowth {
  /** L'espèce avant une évolution éventuelle, que la carte raconte ensuite. */
  readonly definitionId: string;
  readonly levelBefore: number;
  readonly levelAfter: number;
  /** Part de la barre d'XP remplie dans son niveau, de 0 à 1. */
  readonly progressBefore: number;
  readonly progressAfter: number;
  /** En retard sur l'équipe, il a reçu tant de fois l'expérience annoncée. */
  readonly catchUp?: number;
  readonly learnedMoves: readonly string[];
  /** Capacités à placer sur quatre déjà connues : le choix se fait en quittant le panneau. */
  readonly wantsToLearn: readonly string[];
}
