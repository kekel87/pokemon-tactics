import {
  Direction,
  type HeldItemId,
  Nature,
  StatName,
  StatusType,
  Weather,
} from "@pokemon-tactic/core";
import {
  getBattleAbility,
  getLegalMoves,
  getMoveName,
  getPokemonAbilities,
  getPokemonName,
  loadData,
  localizedText,
  resolveHeldItemForm,
} from "@pokemon-tactic/data";
import {
  createButton,
  createLabeledCheckbox,
  createLabeledRange,
  createLabeledSelect,
  createPickerCard,
  createStepper,
  replaceSelectOptions,
  type SelectOption,
} from "@pokemon-tactic/ui-dom";
import type { ResolvedSpawn } from "../babylon/sandbox-studio";
import type { TranslationKey } from "../i18n";
import { getLanguage, t } from "../i18n";
import { ALL_MAPS } from "../maps/maps-registry";
import { getSandboxStudioDom } from "../sandbox-studio-dom";
import { getAbilityInfo } from "../team/team-builder-data";
import {
  type AiProfileKey,
  isSandboxTrainerId,
  normalizeSandboxConfig,
  parseSandboxConfig,
  SANDBOX_TRAINER_IDS,
  type SandboxConfig,
  type SandboxMemberConfig,
  type SandboxTeamConfig,
  type SandboxTrainerId,
  type TeamControl,
  TRAINER_ANIMATIONS,
  type TrainerAnimation,
} from "../types/SandboxConfig";
import { createMovesList, type MovesList } from "./dom/MovesList";
import { openItemPickerModal } from "./team/ItemPickerModal";
import { openNaturePickerModal } from "./team/NaturePickerModal";
import { openPokemonPickerModal } from "./team/PokemonPickerModal";

const MAX_TEAM_SIZE = 6;

const DEFENSIVE_MOVE_IDS = [
  "protect",
  "detect",
  "wide-guard",
  "quick-guard",
  "counter",
  "mirror-coat",
  "metal-burst",
  "endure",
];

const STAT_NAMES: StatName[] = [
  StatName.Attack,
  StatName.Defense,
  StatName.SpAttack,
  StatName.SpDefense,
  StatName.Speed,
  StatName.Accuracy,
  StatName.Evasion,
];

const STAT_TRANSLATION_KEYS: Record<StatName, TranslationKey> = {
  [StatName.Hp]: "sandbox.hpPercent",
  [StatName.Attack]: "stat.atk",
  [StatName.Defense]: "stat.def",
  [StatName.SpAttack]: "stat.spA",
  [StatName.SpDefense]: "stat.spD",
  [StatName.Speed]: "stat.spd",
  [StatName.Accuracy]: "stat.acc",
  [StatName.Evasion]: "stat.eva",
};

const STATUS_ENTRIES: [StatusType, TranslationKey][] = [
  [StatusType.Burned, "status.burned"],
  [StatusType.Poisoned, "status.poisoned"],
  [StatusType.BadlyPoisoned, "status.badlyPoisoned"],
  [StatusType.Paralyzed, "status.paralyzed"],
  [StatusType.Frozen, "status.frozen"],
  [StatusType.Asleep, "status.asleep"],
];

const VOLATILE_STATUS_ENTRIES: [StatusType, TranslationKey][] = [
  [StatusType.Confused, "status.confused"],
  [StatusType.Seeded, "status.seeded"],
  [StatusType.Trapped, "status.trapped"],
];

/** All 25 natures → their Team-Builder i18n label (name + affected stats). Nature is species-independent. */
const NATURE_ENTRIES: [Nature, TranslationKey][] = Object.values(Nature).map((nature) => [
  nature,
  `teamBuilder.nature.${nature}` as TranslationKey,
]);

const NATURE_KEY_BY_NATURE = Object.fromEntries(NATURE_ENTRIES) as Record<Nature, TranslationKey>;

const DIRECTION_ENTRIES: [Direction, TranslationKey][] = [
  [Direction.North, "direction.north"],
  [Direction.East, "direction.east"],
  [Direction.South, "direction.south"],
  [Direction.West, "direction.west"],
];

const TEST_MAPS: SelectOption[] = [
  { value: "assets/maps/dev/sandbox-flat.tmj", label: "Sandbox Flat" },
  { value: "assets/maps/dev/sandbox-slopes.tmj", label: "Sandbox Slopes" },
  { value: "assets/maps/dev/sandbox-melee-block.tmj", label: "Sandbox Melee Block (+2)" },
  { value: "assets/maps/dev/sandbox-fall-1.tmj", label: "Sandbox Fall 1" },
  { value: "assets/maps/dev/sandbox-fall-2.tmj", label: "Sandbox Fall 2 (33%)" },
  { value: "assets/maps/dev/sandbox-fall-3.tmj", label: "Sandbox Fall 3 (66%)" },
  { value: "assets/maps/dev/sandbox-fall-4.tmj", label: "Sandbox Fall 4 (lethal)" },
  { value: "assets/maps/dev/sandbox-los.tmj", label: "Sandbox LoS (2 pillars)" },
  { value: "assets/maps/dev/decorations-demo.tmj", label: "Decorations Demo (rocks/tree/grass)" },
];

/** The test maps, then the real battle maps (relief, terrain, hazards), straight from the registry. */
function mapOptions(): SelectOption[] {
  return [
    ...TEST_MAPS,
    { value: "__game_maps__", label: t("sandbox.gameMaps"), disabled: true },
    ...ALL_MAPS.map((entry) => ({
      value: entry.url,
      label: localizedText(entry.displayName, getLanguage()),
    })),
  ];
}

/** A trainer's name as the French games print it: the sandbox is a developer's tool. */
const TRAINER_LABELS: Readonly<Record<SandboxTrainerId, string>> = {
  red: "Red",
  blue: "Blue",
  pierre: "Pierre",
  ondine: "Ondine",
  erika: "Erika",
  koga: "Koga",
  morgane: "Morgane",
  auguste: "Auguste",
  giovanni: "Giovanni",
  olga: "Olga",
  aldo: "Aldo",
  agatha: "Agatha",
  peter: "Peter",
  gamin: "Gamin",
  fillette: "Fillette",
  scout: "Scout",
  montagnard: "Montagnard",
  campeur: "Campeur",
  intello: "Intello",
  nageur: "Nageur",
  motard: "Motard",
  joueur: "Joueur",
  ingenieur: "Ingénieur",
  pecheur: "Pêcheur",
  rockeur: "Rockeur",
  ornithologue: "Oiseleur",
  canon: "Canon",
  cogneur: "Cogneur",
  pokemaniaque: "Pokémaniaque",
  topdresseur: "Topdresseur",
  jongleur: "Jongleur",
  dompteur: "Dompteur",
  karateka: "Karatéka",
  gentleman: "Gentleman",
  marin: "Marin",
  medium: "Médium",
  kinesiste: "Psy",
  cambrioleur: "Cambrioleur",
  scientifique: "Scientifique",
  "major-bob": "Major Bob",
  "sbire-rocket": "Sbire de la Team Rocket",
  "pique-nique": "Pique-niqueuse",
  jumelle: "Jumelle",
  levy: "Lévy",
  tatia: "Tatia",
  "grande-soeur": "Grande sœur",
  "couple-elle": "Jeune Couple (elle)",
  "couple-lui": "Jeune Couple (lui)",
  senior: "Senior",
  junior: "Junior",
  "vieille-dame": "Vieux Couple (elle)",
  silver: "Silver",
  albert: "Albert",
  hector: "Hector",
  blanche: "Blanche",
  mortimer: "Mortimer",
  chuck: "Chuck",
  jasmine: "Jasmine",
  fredo: "Frédo",
  sandra: "Sandra",
  clement: "Clément",
  marion: "Marion",
  "lance-r": "Lance",
  lambda: "Lambda",
  ariane: "Ariane",
  amos: "Amos",
  policier: "Policier",
  pokefan: "Pokéfan",
  "crache-feu": "Crache-Feu",
  ecolier: "Élève",
  sage: "Sage",
  skieuse: "Skieuse",
  surfeur: "Surfer",
  kimono: "Kimono",
  flora: "Flora",
  bastien: "Bastien",
  timmy: "Timmy",
  roxanne: "Roxanne",
  voltere: "Voltère",
  adriane: "Adriane",
  norman: "Norman",
  alizee: "Alizée",
  juan: "Juan",
  damien: "Damien",
  spectra: "Spectra",
  glacia: "Glacia",
  aragon: "Aragon",
  "pierre-rochard": "Pierre Rochard",
  marc: "Marc",
  aqua: "Sbire de la Team Aqua",
  magma: "Sbire de la Team Magma",
  matt: "Matthieu",
  sarah: "Sarah",
  arthur: "Arthur",
  kelvin: "Kelvin",
  max: "Max",
  triathlete: "Triathlète",
  "battle-girl": "Combattante",
  tuber: "Garçon à la Bouée",
  kindler: "Saltimbanque",
  "ninja-boy": "Ninja Amateur",
  expert: "Expert",
  guitarist: "Guitariste",
  "bug-maniac": "Entomomaniac",
  "hex-maniac": "Mystimaniac",
  "ruin-maniac": "Ruinophile",
  "aroma-lady": "Aromathérapeute",
  "parasol-lady": "Sœur Parasol",
  "pokemon-breeder": "Éleveur",
  winstrate: "Famille Stratège",
  lady: "Mademoiselle",
  ranger: "Pokémon Ranger",
  collector: "Collectionneur",
  "rich-boy": "Richard",
  "dragon-tamer": "Dracologue",
  "pokefan-woman": "Pokéfan (femme)",
};

/** Single control-select value: three of them collapse `control:"scored"` + `aiProfile`. */
type ControlValue = "player" | "passive" | "easy" | "medium" | "hard";

function controlToValue(control: TeamControl, aiProfile: AiProfileKey | undefined): ControlValue {
  if (control === "scored") {
    return aiProfile ?? "hard";
  }
  return control;
}

function valueToControl(value: ControlValue): { control: TeamControl; aiProfile?: AiProfileKey } {
  if (value === "player" || value === "passive") {
    return { control: value };
  }
  return { control: "scored", aiProfile: value };
}

interface MemberUiState {
  pokemonId: string;
  pokemonButton: HTMLButtonElement;
  summaryLabel: HTMLElement;
  heldItemId: string;
  heldItemButton: HTMLButtonElement;
  hpInput: HTMLInputElement;
  statusSelect: HTMLSelectElement;
  volatileStatusSelect: HTMLSelectElement;
  directionSelect: HTMLSelectElement;
  abilitySelect: HTMLSelectElement;
  /** `null` = tirée au hasard. Portée par l'état depuis que la nature se choisit en modale. */
  nature: Nature | null;
  /**
   * Niveau du Pokemon, porté sans être éditable : aucun contrôle du studio ne l'expose, il vient du
   * JSON de boot. `readMember()` reconstruit le membre champ par champ et le combat est remonté
   * dessus à chaque changement — un champ non porté ici serait donc silencieusement perdu au
   * premier réglage touché. Absent → niveau par défaut.
   */
  level: number | undefined;
  statStageGetters: Map<StatName, () => number>;
  position: { x: number; y: number };
  positionSetters: { x: (v: number) => void; y: (v: number) => void };
  moves: string[];
  movesList: MovesList | null;
  defensiveMoveSelect: HTMLSelectElement | null;
  details: HTMLDetailsElement;
}

interface TeamUiState {
  control: TeamControl;
  aiProfile: AiProfileKey | undefined;
  trainer: SandboxTrainerId | undefined;
  members: MemberUiState[];
  section: HTMLElement;
}

export class SandboxPanel {
  private readonly onConfigChanged: (config: SandboxConfig) => void;
  private readonly onTrainerAnimation: (teamIndex: number, animation: TrainerAnimation) => void;
  private readonly abort = new AbortController();
  private readonly gameData = loadData();

  private mapSelect!: HTMLSelectElement;
  private weatherSelect!: HTMLSelectElement;
  private weatherTurns = 5;
  private rngMode: "random" | "deterministic" = "random";
  /** Fog ennemi (plan 176) — off by default: the studio exists to read exact figures. */
  private fogOfWar = false;
  /** Only set in the link: carried from one mount to the next. */
  private readonly moment: SandboxConfig["moment"];
  private seed = 0;
  private seedInput!: HTMLInputElement;
  private seedRow!: HTMLDivElement;

  private readonly teams: [TeamUiState, TeamUiState];

  constructor(
    initialConfig: SandboxConfig,
    onConfigChanged: (config: SandboxConfig) => void,
    onTrainerAnimation: (teamIndex: number, animation: TrainerAnimation) => void,
  ) {
    this.onConfigChanged = onConfigChanged;
    this.onTrainerAnimation = onTrainerAnimation;
    this.weatherTurns = initialConfig.weatherTurns ?? 5;
    // Prefer the explicit mode (survives the studio's rebuild-on-every-change); else
    // infer: seed present → deterministic (reproducible), absent → random.
    this.rngMode =
      initialConfig.rngMode ?? (initialConfig.seed === undefined ? "random" : "deterministic");
    this.fogOfWar = initialConfig.fogOfWar === true;
    this.moment = initialConfig.moment;
    this.seed = initialConfig.seed ?? 0;

    const dom = getSandboxStudioDom();
    this.teams = [
      this.buildTeamPanel(initialConfig.teams[0], 0, dom.playerColumn),
      this.buildTeamPanel(initialConfig.teams[1], 1, dom.dummyColumn),
    ];
    dom.battleStrip.replaceChildren(this.buildBattleStrip(initialConfig));
  }

  destroy(): void {
    this.abort.abort();
    const dom = getSandboxStudioDom();
    dom.playerColumn.replaceChildren();
    dom.dummyColumn.replaceChildren();
    dom.battleStrip.replaceChildren();
  }

  setResolvedPositions(resolved: readonly ResolvedSpawn[]): void {
    for (const { teamIndex, memberIndex, position } of resolved) {
      const member = this.teams[teamIndex]?.members[memberIndex];
      if (member) {
        member.positionSetters.x(position.x);
        member.positionSetters.y(position.y);
      }
    }
  }

  private emit(): void {
    this.onConfigChanged(this.readConfig());
  }

  private buildTeamPanel(
    teamConfig: SandboxTeamConfig,
    teamIndex: number,
    container: HTMLElement,
  ): TeamUiState {
    const control = teamConfig.control;
    const aiProfile = control === "scored" ? (teamConfig.aiProfile ?? "hard") : undefined;

    const section = document.createElement("div");
    section.className = "sb-section";
    section.dataset.controlMode = control;

    const headerRow = document.createElement("div");
    headerRow.className = "sb-team-header";
    const title = document.createElement("h2");
    title.className = "sb-section-title";
    title.textContent = t(teamIndex === 0 ? "sandbox.team1" : "sandbox.team2");
    headerRow.appendChild(title);

    const controlField = createLabeledSelect({
      label: t("sandbox.dummyControl"),
      options: [
        { value: "player", label: t("sandbox.dummyControl.player") },
        { value: "passive", label: t("sandbox.control.passive") },
        { value: "easy", label: t("sandbox.control.easy") },
        { value: "medium", label: t("sandbox.control.medium") },
        { value: "hard", label: t("sandbox.control.hard") },
      ],
      selected: controlToValue(control, aiProfile),
      layout: "inline",
      onChange: () => {
        const next = valueToControl(controlField.select.value as ControlValue);
        const config = this.readConfig();
        const team = config.teams[teamIndex];
        if (!team) {
          return;
        }
        team.control = next.control;
        if (next.control === "scored") {
          team.aiProfile = next.aiProfile ?? "hard";
        } else {
          team.aiProfile = undefined;
        }
        this.onConfigChanged(config);
      },
      signal: this.abort.signal,
    });
    headerRow.appendChild(controlField.row);
    section.appendChild(headerRow);
    section.appendChild(this.buildTrainerRow(teamConfig.trainer, teamIndex));

    const membersList = document.createElement("div");
    membersList.className = "sb-members";
    section.appendChild(membersList);

    const teamState: TeamUiState = {
      control,
      aiProfile,
      trainer: teamConfig.trainer,
      members: [],
      section,
    };

    teamConfig.members.forEach((member, memberIndex) => {
      const memberState = this.buildMemberDetails(
        member,
        teamIndex,
        memberIndex,
        control,
        memberIndex === 0,
        membersList,
      );
      teamState.members.push(memberState);
      membersList.appendChild(memberState.details);
    });

    const addButton = createButton({
      label: t("sandbox.addPokemon"),
      variant: "ghost",
      onClick: () => this.addMember(teamIndex),
      signal: this.abort.signal,
    });
    addButton.classList.add("sb-add-member");
    addButton.disabled = teamConfig.members.length >= MAX_TEAM_SIZE;
    section.appendChild(addButton);

    container.replaceChildren(section);
    return teamState;
  }

  /**
   * Trainer picker (plan 252) and, once one stands on the grid, a debug list that plays any of its
   * nine animations once. The list resets to its placeholder so the same animation can replay.
   */
  private buildTrainerRow(trainer: SandboxTrainerId | undefined, teamIndex: number): HTMLElement {
    const row = document.createElement("div");
    row.className = "sb-team-header";
    const trainerField = createLabeledSelect({
      label: t("sandbox.trainer"),
      options: [
        { value: "", label: t("sandbox.trainer.none") },
        ...SANDBOX_TRAINER_IDS.map((id) => ({ value: id, label: TRAINER_LABELS[id] })),
      ],
      selected: trainer ?? "",
      layout: "inline",
      testId: `sandbox-trainer-${teamIndex}`,
      onChange: () => {
        const config = this.readConfig();
        const team = config.teams[teamIndex];
        if (!team) {
          return;
        }
        const value = trainerField.select.value;
        team.trainer = isSandboxTrainerId(value) ? value : undefined;
        this.onConfigChanged(config);
      },
      signal: this.abort.signal,
    });
    row.appendChild(trainerField.row);
    if (trainer) {
      const animationField = createLabeledSelect({
        label: t("sandbox.trainerAnimation"),
        options: [
          { value: "", label: "…" },
          ...TRAINER_ANIMATIONS.map((animation) => ({ value: animation, label: animation })),
        ],
        selected: "",
        layout: "inline",
        testId: `sandbox-trainer-animation-${teamIndex}`,
        onChange: () => {
          const animation = TRAINER_ANIMATIONS.find((name) => name === animationField.select.value);
          animationField.select.value = "";
          if (animation) {
            this.onTrainerAnimation(teamIndex, animation);
          }
        },
        signal: this.abort.signal,
      });
      row.appendChild(animationField.row);
    }
    return row;
  }

  private buildMemberDetails(
    member: SandboxMemberConfig,
    teamIndex: number,
    memberIndex: number,
    control: TeamControl,
    open: boolean,
    membersList: HTMLDivElement,
  ): MemberUiState {
    const details = document.createElement("details");
    details.className = "sb-member";
    details.open = open;
    // Accordion: opening one member collapses its siblings in the same team.
    details.addEventListener(
      "toggle",
      () => {
        if (!details.open) {
          return;
        }
        for (const sibling of membersList.querySelectorAll<HTMLDetailsElement>(
          "details.sb-member",
        )) {
          if (sibling !== details) {
            sibling.open = false;
          }
        }
      },
      { signal: this.abort.signal },
    );

    const summary = document.createElement("summary");
    summary.className = "sb-member-summary";
    const summaryLabel = document.createElement("span");
    summaryLabel.className = "sb-member-summary-label";
    summaryLabel.textContent = this.pokemonName(member.pokemon);
    summary.appendChild(summaryLabel);

    const trash = createButton({
      label: "🗑",
      variant: "ghost",
      onClick: () => this.removeMember(teamIndex, memberIndex),
      signal: this.abort.signal,
    });
    trash.classList.add("sb-member-trash");
    trash.setAttribute("aria-label", t("sandbox.removePokemon"));
    // The trash button lives inside <summary>; suppress the default toggle so a delete
    // click never also expands/collapses the member.
    trash.addEventListener(
      "click",
      (event) => {
        event.preventDefault();
        event.stopPropagation();
      },
      { signal: this.abort.signal },
    );
    summary.appendChild(trash);
    details.appendChild(summary);

    const body = document.createElement("div");
    body.className = "sb-member-body";
    details.appendChild(body);

    const state = this.buildMemberEditor(member, control, body, summaryLabel);
    state.details = details;
    return state;
  }

  private buildMemberEditor(
    member: SandboxMemberConfig,
    control: TeamControl,
    container: HTMLDivElement,
    summaryLabel: HTMLElement,
  ): MemberUiState {
    const grid = document.createElement("div");
    grid.className = "sb-grid";
    container.appendChild(grid);

    const colLeft = document.createElement("div");
    colLeft.className = "sb-col";
    const colRight = document.createElement("div");
    colRight.className = "sb-col";
    grid.appendChild(colLeft);
    grid.appendChild(colRight);

    const initialPokemonId = member.pokemon;
    const initialHeldItem = member.heldItem ?? "";
    const initialFormId = resolveHeldItemForm(initialPokemonId, member.heldItem);
    const initialAbility = getBattleAbility(
      initialPokemonId,
      member.heldItem,
      member.ability ?? this.getFirstAbility(initialFormId),
    );

    // Forward-declared so the picker/HP callbacks can refresh the summary + dependents.
    const state: MemberUiState = {
      pokemonId: initialPokemonId,
      pokemonButton: undefined as unknown as HTMLButtonElement,
      summaryLabel,
      heldItemId: initialHeldItem,
      heldItemButton: undefined as unknown as HTMLButtonElement,
      hpInput: undefined as unknown as HTMLInputElement,
      statusSelect: undefined as unknown as HTMLSelectElement,
      volatileStatusSelect: undefined as unknown as HTMLSelectElement,
      directionSelect: undefined as unknown as HTMLSelectElement,
      abilitySelect: undefined as unknown as HTMLSelectElement,
      nature: member.nature ?? null,
      level: member.level,
      statStageGetters: new Map(),
      position: { x: member.position?.x ?? 0, y: member.position?.y ?? 0 },
      // Real setters are wired below once the position row is built.
      positionSetters: {
        x: () => {
          /* replaced below */
        },
        y: () => {
          /* replaced below */
        },
      },
      moves: [],
      movesList: null,
      defensiveMoveSelect: null,
      details: undefined as unknown as HTMLDetailsElement,
    };

    const pokemonCard = createPickerCard({
      label: t("sandbox.pokemon"),
      text: this.pokemonName(initialPokemonId),
      onClick: () => {
        openPokemonPickerModal({
          onSelect: (pk) => {
            state.pokemonId = pk.id;
            state.pokemonButton.textContent = this.pokemonName(pk.id);
            this.refreshSummary(state);
            this.rebuildAbilityOptions(state);
            if (state.movesList) {
              this.resetMemberMoves(state);
            }
            this.emit();
          },
        });
      },
      signal: this.abort.signal,
    });
    colLeft.appendChild(pokemonCard.row);
    state.pokemonButton = pokemonCard.button;

    const ability = createLabeledSelect({
      label: t("sandbox.ability"),
      options: this.buildAbilityOptions(initialFormId, initialAbility),
      selected: initialAbility,
      onChange: () => this.emit(),
      signal: this.abort.signal,
    });
    colLeft.appendChild(ability.row);
    state.abilitySelect = ability.select;

    // La MÊME modale que le Team Builder (plan 188, demande humaine 2026-08-26) : le `<select>`
    // capturait la manette sans jamais s'ouvrir, et deux façons de choisir une nature dans le même
    // jeu n'avaient pas de raison d'être.
    const natureLabel = (nature: Nature | null): string =>
      nature === null ? t("sandbox.natureRandom") : t(NATURE_KEY_BY_NATURE[nature]);
    const natureCard = createPickerCard({
      label: t("sandbox.nature"),
      text: natureLabel(state.nature),
      onClick: () => {
        openNaturePickerModal({
          natures: NATURE_ENTRIES.map(([nature]) => nature),
          nameKeys: NATURE_KEY_BY_NATURE,
          current: state.nature,
          randomLabel: t("sandbox.natureRandom"),
          onSelect: (nature) => {
            state.nature = nature;
            natureCard.button.textContent = natureLabel(nature);
            this.emit();
          },
        });
      },
      signal: this.abort.signal,
    });
    colLeft.appendChild(natureCard.row);

    const itemCard = createPickerCard({
      label: t("sandbox.item"),
      text: this.itemName(initialHeldItem),
      onClick: () => {
        openItemPickerModal({
          pokemonId: state.pokemonId,
          onSelect: (item) => {
            const id = item?.id ?? "";
            const previousFormId = this.battleFormId(state);
            state.heldItemId = id;
            if (this.battleFormId(state) !== previousFormId) {
              this.rebuildAbilityOptions(state);
            }
            state.heldItemButton.textContent = this.itemName(id);
            this.emit();
          },
        });
      },
      signal: this.abort.signal,
    });
    colLeft.appendChild(itemCard.row);
    state.heldItemButton = itemCard.button;

    const hpField = createLabeledRange({
      label: t("sandbox.hpPercent"),
      min: 0,
      max: 100,
      value: member.hp ?? 100,
      onChange: () => this.emit(),
      signal: this.abort.signal,
    });
    colLeft.appendChild(hpField.row);
    state.hpInput = hpField.input;

    const statusField = createLabeledSelect({
      label: t("sandbox.status"),
      options: [
        { value: "", label: t("sandbox.none") },
        ...STATUS_ENTRIES.map(([s, key]) => ({ value: s, label: t(key) })),
      ],
      selected: member.status ?? "",
      onChange: () => this.emit(),
      signal: this.abort.signal,
    });
    colRight.appendChild(statusField.row);
    state.statusSelect = statusField.select;

    const volatileField = createLabeledSelect({
      label: t("sandbox.volatile"),
      options: [
        { value: "", label: t("sandbox.none") },
        ...VOLATILE_STATUS_ENTRIES.map(([s, key]) => ({ value: s, label: t(key) })),
      ],
      selected: member.volatileStatus ?? "",
      onChange: () => this.emit(),
      signal: this.abort.signal,
    });
    colRight.appendChild(volatileField.row);
    state.volatileStatusSelect = volatileField.select;

    colRight.appendChild(this.buildStatStagesRow(member.statStages ?? {}, state.statStageGetters));

    const positionRow = this.buildPositionRow(state.position, member.direction);
    colRight.appendChild(positionRow.row);
    state.directionSelect = positionRow.directionSelect;
    state.positionSetters = positionRow.setters;

    // Control-dependent move UI: passive teams script a single defensive move; player and
    // scored teams edit a 4-move set. The CSS hides whichever row is inactive via
    // `[data-control-mode]`, but we build the relevant one so `readConfig` has a source.
    if (control === "passive") {
      const defensiveMoves = this.gameData.moves.filter((m) => DEFENSIVE_MOVE_IDS.includes(m.id));
      const defensiveField = createLabeledSelect({
        label: t("sandbox.move"),
        options: [
          { value: "", label: t("sandbox.passive") },
          ...defensiveMoves.map((m) => ({ value: m.id, label: this.moveName(m.id) })),
        ],
        selected: member.defensiveMove ?? "",
        onChange: () => this.emit(),
        signal: this.abort.signal,
      });
      defensiveField.row.classList.add("sb-defensive-row");
      grid.appendChild(defensiveField.row);
      state.defensiveMoveSelect = defensiveField.select;
    } else {
      const defaults = this.getDefaultMoveset(initialPokemonId);
      state.moves = [0, 1, 2, 3].map((i) => member.moves?.[i] ?? defaults[i] ?? "");
      const movesList = createMovesList({
        pokemonId: initialPokemonId,
        moves: state.moves,
        allMoves: getLegalMoves(initialPokemonId).size === 0,
        onChange: (slotIndex, moveId) => {
          state.moves[slotIndex] = moveId;
          this.emit();
        },
        signal: this.abort.signal,
      });
      movesList.element.classList.add("sb-moves-grid");
      grid.appendChild(movesList.element);
      state.movesList = movesList;
    }

    return state;
  }

  private resetMemberMoves(state: MemberUiState): void {
    const defaults = this.getDefaultMoveset(state.pokemonId);
    state.moves = [0, 1, 2, 3].map((i) => defaults[i] ?? "");
    state.movesList?.refresh(state.pokemonId, state.moves);
  }

  private addMember(teamIndex: number): void {
    const config = this.readConfig();
    const team = config.teams[teamIndex];
    if (!team || team.members.length >= MAX_TEAM_SIZE) {
      return;
    }
    team.members.push({ pokemon: this.defaultNewMemberSpecies(teamIndex) });
    this.onConfigChanged(config);
  }

  private removeMember(teamIndex: number, memberIndex: number): void {
    const config = this.readConfig();
    const team = config.teams[teamIndex];
    if (!team || team.members.length <= 1) {
      return;
    }
    team.members.splice(memberIndex, 1);
    this.onConfigChanged(config);
  }

  private defaultNewMemberSpecies(teamIndex: number): string {
    return teamIndex === 0 ? "venusaur" : "dummy";
  }

  private refreshSummary(state: MemberUiState): void {
    state.summaryLabel.textContent = this.pokemonName(state.pokemonId);
  }

  private buildBattleStrip(config: SandboxConfig): HTMLDivElement {
    const strip = document.createElement("div");
    strip.className = "sb-battle-strip-content";

    const left = document.createElement("div");
    left.className = "sb-strip-left";
    strip.appendChild(left);

    const mapField = createLabeledSelect({
      label: t("sandbox.map"),
      options: mapOptions(),
      selected: config.mapUrl ?? "",
      layout: "inline",
      onChange: () => this.emit(),
      signal: this.abort.signal,
    });
    left.appendChild(mapField.row);
    this.mapSelect = mapField.select;

    const weatherField = createLabeledSelect({
      label: t("sandbox.weather"),
      options: [
        { value: Weather.None, label: t("weather.none") },
        { value: Weather.Sun, label: t("weather.sun") },
        { value: Weather.Rain, label: t("weather.rain") },
        { value: Weather.Sandstorm, label: t("weather.sandstorm") },
        { value: Weather.Snow, label: t("weather.snow") },
      ],
      selected: config.weather ?? Weather.None,
      layout: "inline",
      onChange: () => this.emit(),
      signal: this.abort.signal,
    });
    left.appendChild(weatherField.row);
    this.weatherSelect = weatherField.select;

    for (const row of this.buildRngRows()) {
      left.appendChild(row);
    }

    // Fog ennemi (plan 176): a real battle always has it on, so the studio needs the switch to
    // reproduce what the player sees — and to turn it off when debugging needs exact figures.
    const fogField = createLabeledCheckbox({
      label: t("sandbox.fog"),
      checked: this.fogOfWar,
      onChange: (checked) => {
        this.fogOfWar = checked;
        this.emit();
      },
      signal: this.abort.signal,
    });
    left.appendChild(fogField.row);

    const right = document.createElement("div");
    right.className = "sb-strip-right";
    strip.appendChild(right);

    right.appendChild(
      createButton({
        label: t("sandbox.reset"),
        variant: "ghost",
        onClick: () => this.onConfigChanged(normalizeSandboxConfig({})),
        signal: this.abort.signal,
      }),
    );

    right.appendChild(
      createButton({
        label: t("sandbox.exportJson"),
        variant: "primary",
        onClick: () => this.copyJson(),
        signal: this.abort.signal,
      }),
    );

    right.appendChild(
      createButton({
        label: t("sandbox.importJson"),
        variant: "primary",
        onClick: () => void this.importJson(),
        signal: this.abort.signal,
      }),
    );

    return strip;
  }

  /**
   * RNG controls: a mode toggle (random = fresh seed each launch, respects Pokémon
   * RNG; deterministic = fixed seed for reproducible/probability-controlled runs)
   * plus the seed field, shown only in deterministic mode.
   */
  private buildRngRows(): HTMLDivElement[] {
    const modeField = createLabeledSelect({
      label: t("sandbox.rng"),
      options: [
        { value: "random", label: t("sandbox.rng.random") },
        { value: "deterministic", label: t("sandbox.rng.deterministic") },
      ],
      selected: this.rngMode,
      layout: "inline",
      onChange: () => {
        this.rngMode = modeField.select.value as "random" | "deterministic";
        if (this.rngMode === "deterministic" && this.seed === 0) {
          this.seed = SandboxPanel.randomSeed();
          this.seedInput.value = String(this.seed);
        }
        this.seedRow.hidden = this.rngMode !== "deterministic";
        this.emit();
      },
      signal: this.abort.signal,
    });

    const seedRow = document.createElement("div");
    seedRow.className = "sb-form-row";
    seedRow.hidden = this.rngMode !== "deterministic";
    this.seedRow = seedRow;

    const seedLabel = document.createElement("span");
    seedLabel.className = "sb-form-label";
    seedLabel.textContent = t("sandbox.seed");
    seedRow.appendChild(seedLabel);

    const input = document.createElement("input");
    input.type = "number";
    input.className = "sb-form-input sb-seed-input";
    input.value = String(this.seed);
    input.addEventListener(
      "change",
      () => {
        this.seed = Number(input.value) || 0;
        this.emit();
      },
      { signal: this.abort.signal },
    );
    seedRow.appendChild(input);
    this.seedInput = input;

    seedRow.appendChild(
      createButton({
        label: "🎲",
        variant: "ghost",
        onClick: () => {
          this.seed = SandboxPanel.randomSeed();
          this.seedInput.value = String(this.seed);
          this.emit();
        },
        signal: this.abort.signal,
      }),
    );

    return [modeField.row, seedRow];
  }

  private async importJson(): Promise<void> {
    try {
      const text = await navigator.clipboard.readText();
      const knownPokemonIds = new Set(this.gameData.pokemon.map((entry) => entry.id));
      this.onConfigChanged(parseSandboxConfig(text, knownPokemonIds));
    } catch (_err) {
      window.alert(t("sandbox.importJsonError"));
    }
  }

  private buildStatStagesRow(
    initial: Partial<Record<StatName, number>>,
    getters: Map<StatName, () => number>,
  ): HTMLDivElement {
    const row = document.createElement("div");
    row.className = "sb-stat-stages";
    for (const stat of STAT_NAMES) {
      const cell = document.createElement("div");
      cell.className = "sb-stat-cell";
      const label = document.createElement("span");
      label.className = "sb-form-label";
      label.textContent = t(STAT_TRANSLATION_KEYS[stat]);
      cell.appendChild(label);
      const stepper = createStepper({
        value: initial[stat] ?? 0,
        min: -6,
        max: 6,
        format: (v) => (v >= 0 ? `+${v}` : `${v}`),
        onChange: () => this.emit(),
        signal: this.abort.signal,
      });
      cell.appendChild(stepper.element);
      row.appendChild(cell);
      getters.set(stat, stepper.getValue);
    }
    return row;
  }

  private buildPositionRow(
    position: { x: number; y: number },
    direction: Direction | undefined,
  ): {
    row: HTMLDivElement;
    directionSelect: HTMLSelectElement;
    setters: { x: (v: number) => void; y: (v: number) => void };
  } {
    const row = document.createElement("div");
    row.className = "sb-form-row";

    const xLabel = document.createElement("span");
    xLabel.className = "sb-form-label";
    xLabel.textContent = "X";
    row.appendChild(xLabel);
    const xStepper = createStepper({
      value: position.x,
      min: 0,
      max: 99,
      onChange: (v) => {
        position.x = v;
        this.emit();
      },
      signal: this.abort.signal,
    });
    row.appendChild(xStepper.element);

    const yLabel = document.createElement("span");
    yLabel.className = "sb-form-label";
    yLabel.textContent = "Y";
    row.appendChild(yLabel);
    const yStepper = createStepper({
      value: position.y,
      min: 0,
      max: 99,
      onChange: (v) => {
        position.y = v;
        this.emit();
      },
      signal: this.abort.signal,
    });
    row.appendChild(yStepper.element);

    const dirField = createLabeledSelect({
      label: t("sandbox.direction"),
      options: DIRECTION_ENTRIES.map(([d, key]) => ({ value: d, label: t(key) })),
      selected: direction ?? Direction.North,
      layout: "inline",
      labelWidth: "narrow",
      onChange: () => this.emit(),
      signal: this.abort.signal,
    });
    row.appendChild(dirField.row);

    return {
      row,
      directionSelect: dirField.select,
      setters: {
        x: (v: number) => {
          position.x = v;
          xStepper.setValue(v);
        },
        y: (v: number) => {
          position.y = v;
          yStepper.setValue(v);
        },
      },
    };
  }

  private readConfig(): SandboxConfig {
    return {
      rngMode: this.rngMode,
      // Deterministic seed value; in random mode the battle setup rolls a fresh seed
      // each launch (this value is carried but ignored). rngMode survives remount.
      seed: this.seed,
      mapUrl: this.mapSelect.value || undefined,
      weather: (this.weatherSelect.value as Weather) || Weather.None,
      weatherTurns: this.weatherTurns,
      fogOfWar: this.fogOfWar,
      ...(this.moment ? { moment: this.moment } : {}),
      teams: [this.readTeam(this.teams[0]), this.readTeam(this.teams[1])],
    };
  }

  private readTeam(team: TeamUiState): SandboxTeamConfig {
    const result: SandboxTeamConfig = {
      control: team.control,
      members: team.members.map((member) => this.readMember(member)),
    };
    if (team.control === "scored") {
      result.aiProfile = team.aiProfile ?? "hard";
    }
    if (team.trainer) {
      result.trainer = team.trainer;
    }
    return result;
  }

  private readMember(member: MemberUiState): SandboxMemberConfig {
    const moves = member.movesList ? member.moves.filter((id) => id !== "") : undefined;
    const result: SandboxMemberConfig = {
      pokemon: member.pokemonId || "dummy",
      hp: Number(member.hpInput.value),
      status: member.statusSelect.value ? (member.statusSelect.value as StatusType) : null,
      volatileStatus: member.volatileStatusSelect.value
        ? (member.volatileStatusSelect.value as StatusType)
        : null,
      statStages: this.collectStatStages(member.statStageGetters),
      direction: member.directionSelect.value as Direction,
      position: { ...member.position },
    };
    if (moves && moves.length > 0) {
      result.moves = moves;
    }
    if (member.heldItemId) {
      result.heldItem = member.heldItemId as HeldItemId;
    }
    if (member.abilitySelect.value) {
      result.ability = member.abilitySelect.value;
    }
    if (member.nature !== null) {
      result.nature = member.nature;
    }
    if (member.level !== undefined) {
      result.level = member.level;
    }
    if (member.defensiveMoveSelect) {
      result.defensiveMove = member.defensiveMoveSelect.value || null;
    }
    return result;
  }

  private collectStatStages(
    getters: Map<StatName, () => number>,
  ): Partial<Record<StatName, number>> {
    const stages: Partial<Record<StatName, number>> = {};
    for (const stat of STAT_NAMES) {
      const getter = getters.get(stat);
      if (getter === undefined) {
        continue;
      }
      const value = getter();
      if (value !== 0) {
        stages[stat] = value;
      }
    }
    return stages;
  }

  private copyJson(): void {
    const config = this.readConfig();
    const json = JSON.stringify(config, null, 2);
    navigator.clipboard.writeText(json);
  }

  /**
   * @param selectedAbilityId talent réellement porté par le membre. La liste ne contient que les
   * talents *légaux de l'espèce* ; un override de config (`dummyAbility`, ex. Pression sur un
   * Ronflex) n'en fait pas partie, l'`<option>` n'existait donc pas et le `<select>` retombait
   * silencieusement sur le premier talent — le panneau affichait « Vaccin » pendant que le moteur
   * appliquait Pression. On ajoute l'override à la liste pour que l'UI dise la vérité.
   */
  private buildAbilityOptions(pokemonId: string, selectedAbilityId?: string): SelectOption[] {
    const abilities = getPokemonAbilities(pokemonId).all;
    const options: SelectOption[] = [];
    for (const id of abilities) {
      const info = getAbilityInfo(id);
      options.push({
        value: id,
        label: info?.name ?? id,
        disabled: info ? !info.implemented : false,
      });
    }
    if (
      selectedAbilityId !== undefined &&
      selectedAbilityId !== "" &&
      !abilities.includes(selectedAbilityId)
    ) {
      const info = getAbilityInfo(selectedAbilityId);
      options.push({
        value: selectedAbilityId,
        label: `${info?.name ?? selectedAbilityId} ${t("sandbox.custom")}`,
      });
    }
    return options;
  }

  private rebuildAbilityOptions(state: MemberUiState): void {
    const formId = this.battleFormId(state);
    replaceSelectOptions(
      state.abilitySelect,
      this.buildAbilityOptions(formId),
      this.getFirstAbility(formId),
    );
  }

  /** The definition the member fights as: the form its item imposes, whose abilities are the ones shown. */
  private battleFormId(state: MemberUiState): string {
    const heldItemId = state.heldItemId === "" ? undefined : (state.heldItemId as HeldItemId);
    return resolveHeldItemForm(state.pokemonId, heldItemId);
  }

  private static randomSeed(): number {
    return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
  }

  private getFirstAbility(pokemonId: string): string {
    const abilities = getPokemonAbilities(pokemonId).all;
    for (const id of abilities) {
      const info = getAbilityInfo(id);
      if (info?.implemented) {
        return id;
      }
    }
    return abilities[0] ?? "";
  }

  private itemName(id: string): string {
    if (!id) {
      return t("sandbox.none");
    }
    const lang = getLanguage();
    return this.gameData.itemRegistry.get(id as HeldItemId)?.name[lang] ?? id;
  }

  /**
   * The 4 default moves the battle assigns when no override is given
   * (`definition.movepool.slice(0, 4)` in BattleSetup). Mirrors combat so the panel
   * never shows a different starting moveset than what actually fights.
   */
  private getDefaultMoveset(pokemonId: string): string[] {
    const definition = this.gameData.pokemon.find((entry) => entry.id === pokemonId);
    return definition ? definition.movepool.slice(0, 4) : [];
  }

  private pokemonName(id: string): string {
    return getPokemonName(id, getLanguage());
  }

  private moveName(id: string): string {
    return getMoveName(id, getLanguage());
  }
}
