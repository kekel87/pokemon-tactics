/**
 * La page du relevé (`GET /tableau`), d'après la maquette choisie par l'humain le 2026-12-29 : thème
 * sombre, deux onglets, les deux graphiques en haut, puis une question par bloc.
 *
 * Chaque chiffre se compare à la période d'avant, de même longueur.
 */

import {
  ABANDON_POSTURE_LABELS,
  ACTION_LABELS,
  countryLabel,
  END_REASON_LABELS,
  GRANULARITY_LABELS,
  INPUT_LABELS,
  label,
  languageLabel,
  MAP_NAMES,
  MODE_LABELS,
  PLATFORM_LABELS,
  type Report,
  SCREEN_LABELS,
  type SeriesPoint,
  SOURCE_LABELS,
  type Tally,
  TIME_ZONE,
  top,
} from "./report";

const RANGES: readonly number[] = [7, 30, 90, 365];

/** En dessous, un pourcentage raconte le hasard : on se tait ou on le dit. */
const MIN_SAMPLE = 10;

const RETURN_LABELS: Record<string, string> = {
  new: "première visite",
  "same-day": "revenu le même jour",
  week: "revenu dans la semaine",
  later: "revenu plus tard",
};
const LOAD_TIME_LABELS: Record<string, string> = {
  "<5": "moins de 5 s",
  "5-14": "5 à 15 s",
  "15-29": "15 à 30 s",
  ">=30": "plus de 30 s",
};
const FRAME_RATE_LABELS: Record<string, string> = {
  ">=50": "fluide",
  "30-49": "correct",
  "15-29": "saccadé",
  "<15": "injouable",
};
const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "Facile",
  medium: "Moyen",
  hard: "Difficile",
};
/** Avant ce jour, les deux joueurs d'une partie en ligne la déclaraient sans identifiant commun. */
const SHARED_BATTLE_ID_SINCE = Date.UTC(2026, 8, 10);

/** Le chemin jusqu'au combat, dans l'ordre. */
const PATH: readonly (readonly [screen: string, name: string])[] = [
  ["battle-mode", "Choisit un mode"],
  ["team-select", "Prépare une équipe"],
];

export interface FrenchNames {
  pokemon: Readonly<Record<string, string>>;
  moves: Readonly<Record<string, string>>;
}

export interface DashboardInput {
  current: Report;
  /** La période d'avant, de même longueur. */
  previous: Report;
  names: FrenchNames;
  generatedAt: Date;
}

const STAMP_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  timeZone: TIME_ZONE,
  dateStyle: "short",
  timeStyle: "short",
});
const DECIMAL = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

/* ------------------------------------------------------------------ calculs */

function total(tally: Tally): number {
  return [...tally.values()].reduce((sum, count) => sum + count, 0);
}

/** `null` sans dénominateur : jamais un 0 % qui voudrait dire « rien mesuré ». */
function ratio(part: number, whole: number): number | null {
  return whole > 0 ? part / whole : null;
}

function percent(value: number): string {
  return `${Math.round(value * 100)} %`;
}

/** Part des parties finies. `null` hors de 0 à 1 : une partie en ligne à cheval sur la borne y mène. */
function finishedShare(report: Report): number | null {
  const share = report.abandonRate === null ? null : 1 - report.abandonRate;
  return share === null || share < 0 || share > 1 ? null : share;
}

function reachedShare(report: Report, screen: string): number | null {
  const share = ratio(report.reached.get(screen) ?? 0, report.visits);
  return share === null ? null : Math.min(1, share);
}

/** L'intervalle de Wilson à 95 % : où se trouve sans doute la vraie part de victoires. */
export function winInterval(wins: number, played: number): [low: number, high: number] {
  const z = 1.96;
  const rate = wins / played;
  const spread = z * Math.sqrt((rate * (1 - rate)) / played + z ** 2 / (4 * played ** 2));
  const scale = 1 + z ** 2 / played;
  const center = rate + z ** 2 / (2 * played);
  return [(center - spread) / scale, (center + spread) / scale];
}

/* ------------------------------------------------------------------ morceaux */

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function badge(difference: number, text: string): string {
  if (difference === 0) {
    return `<span class="chg">= comme avant</span>`;
  }
  return difference > 0
    ? `<span class="chg up">▲ ${text} de plus</span>`
    : `<span class="chg down">▼ ${text} de moins</span>`;
}

const NO_COMPARISON = `<span class="chg">trop peu de données avant pour comparer</span>`;

/** Un nombre face à celui d'avant. */
function growth(current: number, previous: number, sample: number): string {
  if (sample < MIN_SAMPLE || previous === 0) {
    return NO_COMPARISON;
  }
  const change = Math.round((current / previous - 1) * 100);
  return badge(change, `${Math.abs(change)} %`);
}

/** Une part face à celle d'avant : des points, jamais un pourcentage de pourcentage. */
function points(current: number | null, previous: number | null, sample: number): string {
  if (current === null || previous === null || sample < MIN_SAMPLE) {
    return NO_COMPARISON;
  }
  const change = Math.round(current * 100) - Math.round(previous * 100);
  return badge(change, `${Math.abs(change)} point${Math.abs(change) > 1 ? "s" : ""}`);
}

interface Bar {
  name: string;
  /** Longueur de la barre, de 0 à 1. */
  fill: number;
  value: string;
  /** Le nombre de parties derrière un taux, quand il est trop petit pour s'y fier. */
  note?: string;
}

function barList(bars: readonly Bar[], emptyText = "Rien sur la période."): string {
  if (bars.length === 0) {
    return `<p class="muted">${escapeHtml(emptyText)}</p>`;
  }
  const rows = bars.map(({ name, fill, value, note }) => {
    const noteHtml = note === undefined ? "" : ` <em>${escapeHtml(note)}</em>`;
    return `<li><span class="k">${escapeHtml(name)}${noteHtml}</span><span class="bar"><i style="inline-size:${(fill * 100).toFixed(1)}%"></i></span><span class="v">${escapeHtml(value)}</span></li>`;
  });
  return `<ul class="bars">${rows.join("")}</ul>`;
}

const NOT_MEASURED = "Pas encore mesuré : arrive avec la prochaine version du jeu.";

/** La part de chaque valeur, la plus grande remplissant la barre. */
function shareBars(
  tally: Tally,
  translate: (key: string) => string,
  options: { limit?: number; order?: readonly string[]; emptyText?: string } = {},
): string {
  const whole = total(tally);
  const entries =
    options.order === undefined
      ? top(tally, options.limit)
      : options.order.map((key): [string, number] => [key, tally.get(key) ?? 0]);
  const tallest = Math.max(1, ...entries.map(([, count]) => count));
  return barList(
    whole === 0
      ? []
      : entries.map(([key, count]) => ({
          name: translate(key),
          fill: count / tallest,
          value: percent(count / whole),
        })),
    options.emptyText,
  );
}

function rateBar(name: string, part: number, whole: number): Bar {
  return {
    name,
    fill: Math.min(1, part / whole),
    value: percent(part / whole),
    note: whole < MIN_SAMPLE ? `(sur ${whole} seulement)` : undefined,
  };
}

function countBars(tally: Tally, translate: (key: string) => string = (key) => key): string {
  const entries = top(tally);
  const tallest = Math.max(1, ...entries.map(([, count]) => count));
  return barList(
    entries.map(([key, count]) => ({
      name: translate(key),
      fill: count / tallest,
      value: String(count),
    })),
  );
}

function panel(question: string, body: string): string {
  return `<section class="panel"><h2>${escapeHtml(question)}</h2>${body}</section>`;
}

function headline(value: string, caption: string, comparison = ""): string {
  return `<span class="big">${escapeHtml(value)}</span>${escapeHtml(caption)} ${comparison}`;
}

/* -------------------------------------------------------------- graphiques */

const PLOT = { width: 640, height: 148, padLeft: 38, padRight: 10, padTop: 12, padBottom: 34 };

/**
 * Une mesure par cadre, chacune avec son échelle : deux mesures d'ampleur différente sur le même axe
 * écrasent la plus petite.
 */
function dailyChart(
  series: readonly SeriesPoint[],
  key: "visits" | "started",
  title: string,
): string {
  const highest = Math.max(1, ...series.map((point) => point[key]));
  // Des entiers seulement : un compte d'événements n'a pas de demi-valeur.
  const ticks =
    highest <= 4 ? [...Array(highest + 1).keys()] : [0, Math.round(highest / 2), highest];
  const plotHeight = PLOT.height - PLOT.padTop - PLOT.padBottom;
  const baseline = PLOT.padTop + plotHeight;
  const slot = (PLOT.width - PLOT.padLeft - PLOT.padRight) / Math.max(1, series.length);
  const barWidth = Math.max(1.5, slot - 2);
  const labelEvery = Math.max(1, Math.ceil(series.length / 6));

  const grid = ticks.map((tick) => {
    const y = baseline - (tick / highest) * plotHeight;
    return `<line x1="${PLOT.padLeft}" x2="${PLOT.width - PLOT.padRight}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" class="grid"/><text x="${PLOT.padLeft - 7}" y="${(y + 4).toFixed(1)}" class="tick" text-anchor="end">${tick}</text>`;
  });
  const columns = series.map((point, index) => {
    const x = PLOT.padLeft + index * slot;
    const height = point[key] === 0 ? 1 : Math.max(3, (point[key] / highest) * plotHeight);
    const isLast = index === series.length - 1;
    const isLabelled =
      isLast || (index % labelEvery === 0 && series.length - 1 - index >= labelEvery / 2);
    const dateLabel = isLabelled
      ? `<text x="${(x + slot / 2).toFixed(1)}" y="${PLOT.height - 6}" class="tick" text-anchor="middle">${escapeHtml(point.label)}</text>`
      : "";
    return `${dateLabel}<rect x="${(x + (slot - barWidth) / 2).toFixed(1)}" y="${(baseline - height).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${height.toFixed(1)}" rx="${Math.min(3, barWidth / 2, height / 2).toFixed(1)}" class="${point[key] === 0 ? "zero" : key}"/><rect x="${x.toFixed(1)}" y="${PLOT.padTop}" width="${slot.toFixed(1)}" height="${plotHeight}" class="hot" data-tip="${escapeHtml(`${point.label} · ${point[key]}`)}"/>`;
  });
  return `<div class="panel chart"><h2><i class="sw ${key}"></i>${escapeHtml(title)}</h2><div class="plot"><svg viewBox="0 0 ${PLOT.width} ${PLOT.height}" role="img" aria-label="${escapeHtml(title)}">${grid.join("")}${columns.join("")}</svg><div class="tip" hidden></div></div></div>`;
}

const DOTS = { width: 480, left: 160, right: 455, row: 27, top: 20 };

function winChart(report: Report, names: FrenchNames): string {
  const rows = top(report.speciesAppearances)
    .filter(([, played]) => played >= MIN_SAMPLE)
    .map(([species, played]) => ({
      name: label(names.pokemon, species),
      played,
      wins: report.speciesWins.get(species) ?? 0,
    }))
    .sort((left, right) => right.wins / right.played - left.wins / left.played);
  if (rows.length === 0) {
    return `<p class="muted">Aucun Pokémon n'a encore joué ${MIN_SAMPLE} parties jusqu'au bout sur la période.</p>`;
  }
  const x = (rate: number): string => (DOTS.left + rate * (DOTS.right - DOTS.left)).toFixed(1);
  const bottom = DOTS.top + rows.length * DOTS.row - 8;
  const axis = [0, 0.5, 1].map(
    (rate) =>
      `<line x1="${x(rate)}" x2="${x(rate)}" y1="4" y2="${bottom}" class="grid${rate === 0.5 ? " mid" : ""}"/><text x="${x(rate)}" y="${bottom + 18}" text-anchor="middle" class="tick">${percent(rate)}</text>`,
  );
  const dots = rows.map(({ name, played, wins }, index) => {
    const y = DOTS.top + index * DOTS.row;
    const [low, high] = winInterval(wins, played);
    return `<text x="${DOTS.left - 12}" y="${y + 5}" text-anchor="end" class="name">${escapeHtml(name)}</text><line x1="${x(low)}" x2="${x(high)}" y1="${y}" y2="${y}" class="range"/><circle cx="${x(wins / played)}" cy="${y}" r="5" class="dot"/><rect x="${DOTS.left}" y="${y - DOTS.row / 2}" width="${DOTS.right - DOTS.left}" height="${DOTS.row}" class="hot" data-tip="${escapeHtml(`${name} : ${percent(wins / played)} sur ${played} parties`)}"/>`;
  });
  return `<div class="plot"><svg viewBox="0 0 ${DOTS.width} ${bottom + 26}" role="img" aria-label="Part de victoires par Pokémon">${axis.join("")}${dots.join("")}</svg><div class="tip" hidden></div></div>`;
}

/* ------------------------------------------------- à regarder en premier */

const LARGE_SAMPLE = 20;
const QUICK_LEAVE_GAP = 0.05;
const SLOW_BATTLES = 0.2;
/** Un joueur devrait gagner souvent en Facile, moins en Difficile : ce qui sort de là se regarde. */
const EXPECTED_WINS: Record<string, readonly [low: number, high: number]> = {
  easy: [0.6, 1],
  medium: [0.35, 0.75],
  hard: [0, 0.6],
};

function slowShare(report: Report): number | null {
  const slow = (report.frameRates.get("15-29") ?? 0) + (report.frameRates.get("<15") ?? 0);
  return ratio(slow, total(report.frameRates));
}

/** Les phrases du haut de page, la plus pressée d'abord. Trois au plus. */
export function alertsOf(report: Report): string[] {
  const alerts: string[] = [];
  const allErrors = [...report.errorsByBuild].map(([build, errors]) => ({
    build,
    count: total(errors),
  }));
  const worst = allErrors.sort((left, right) => right.count - left.count)[0];
  if (worst !== undefined) {
    alerts.push(
      `${worst.count} erreur${worst.count > 1 ? "s" : ""} du jeu chez des joueurs en ${worst.build} : le détail est dans « Est-ce que ça tourne bien ? ».`,
    );
  }
  const slow = slowShare(report);
  if (slow !== null && slow >= SLOW_BATTLES && total(report.frameRates) >= LARGE_SAMPLE) {
    alerts.push(`${percent(slow)} des combats saccadent.`);
  }
  const touch = report.quickAbandonByInput.get("touch");
  const mouse = report.quickAbandonByInput.get("pointer");
  if (touch && mouse && touch.started >= LARGE_SAMPLE && mouse.started >= LARGE_SAMPLE) {
    const byTouch = touch.quick / touch.started;
    const byMouse = mouse.quick / mouse.started;
    if (byTouch - byMouse >= QUICK_LEAVE_GAP) {
      alerts.push(
        `Au doigt, ${percent(byTouch)} des parties sont quittées dès le début, contre ${percent(byMouse)} à la souris.`,
      );
    }
  }
  for (const [difficulty, [low, high]] of Object.entries(EXPECTED_WINS)) {
    const result = report.aiResults.get(difficulty);
    if (result === undefined || result.played < LARGE_SAMPLE) {
      continue;
    }
    const wins = result.won / result.played;
    if (wins < low || wins > high) {
      alerts.push(
        `En ${label(DIFFICULTY_LABELS, difficulty)}, les joueurs gagnent ${percent(wins)} de leurs parties : l'IA y semble trop ${wins < low ? "forte" : "faible"}.`,
      );
    }
  }
  return alerts.slice(0, 3);
}

/* ------------------------------------------------------------------ onglets */

function playersTab(input: DashboardInput): string {
  const { current, previous } = input;
  const alerts = alertsOf(current);
  const reachesTeam = reachedShare(current, "team-select");
  const finished = finishedShare(current);
  const perVisit = ratio(current.battlesStarted, current.visits);
  const perVisitBefore = ratio(previous.battlesStarted, previous.visits);
  const known = total(current.returning);
  const isBack = ratio(known - (current.returning.get("new") ?? 0), known);
  const knownBefore = total(previous.returning);
  const wasBack = ratio(knownBefore - (previous.returning.get("new") ?? 0), knownBefore);
  const slow = slowShare(current);
  const slowBefore = slowShare(previous);

  const quickLeaves = [...current.quickAbandonByInput]
    .filter(([, { started }]) => started > 0)
    .sort((left, right) => right[1].started - left[1].started)
    .map(([input, { quick, started }]) => rateBar(label(INPUT_LABELS, input), quick, started));
  const aiBars = Object.keys(DIFFICULTY_LABELS).flatMap((difficulty) => {
    const result = current.aiResults.get(difficulty);
    return result === undefined
      ? []
      : [rateBar(label(DIFFICULTY_LABELS, difficulty), result.won, result.played)];
  });

  return `<section class="panel todo"><h2>À regarder en premier</h2>${
    alerts.length === 0
      ? "<p>Rien d'anormal dans ce qui est mesuré.</p>"
      : alerts.map((alert) => `<p>${escapeHtml(alert)}</p>`).join("")
  }</section>
<div class="two">
${panel(
  "Est-ce que des gens viennent ?",
  `${headline(String(current.visits), "visites", growth(current.visits, previous.visits, previous.visits))}<h3>Avec quoi ils jouent</h3>${shareBars(current.inputSources, (key) => label(INPUT_LABELS, key))}`,
)}
${panel(
  "Est-ce qu'ils reviennent ?",
  known === 0
    ? `<p class="muted">${NOT_MEASURED}</p>`
    : `${headline(isBack === null ? "—" : percent(isBack), "des visites viennent d'un joueur déjà venu", points(isBack, wasBack, knownBefore))}<h3>Depuis leur première visite</h3>${shareBars(current.returning, (key) => label(RETURN_LABELS, key), { order: Object.keys(RETURN_LABELS) })}<p class="muted">Sur iPhone, Safari oublie au bout de sept jours : un joueur revenu plus tard peut y compter comme nouveau.</p>`,
)}
${panel(
  "Arrivent-ils jusqu'au combat ?",
  `${headline(reachesTeam === null ? "—" : percent(reachesTeam), "préparent une équipe", current.isReachedEstimated || previous.isReachedEstimated ? "" : points(reachesTeam, reachedShare(previous, "team-select"), previous.visits))}${current.isReachedEstimated ? `<p class="muted">Un peu surestimé : la période contient des versions du jeu d'avant la mesure exacte.</p>` : ""}<h3>Où on les perd</h3>${barList(
    current.visits === 0
      ? []
      : [
          rateBar("Ouvre le jeu", current.visits, current.visits),
          ...PATH.map(([screen, name]) =>
            rateBar(
              name,
              Math.min(current.visits, current.reached.get(screen) ?? 0),
              current.visits,
            ),
          ),
        ],
  )}`,
)}
${panel(
  "Vont-ils au bout ?",
  `${headline(finished === null ? "—" : percent(finished), "des parties finies", points(finished, finishedShare(previous), previous.battlesStarted))}<h3>Parties quittées dès le début, selon la commande</h3>${barList(quickLeaves)}<h3>Dans quel état ils partent</h3>${shareBars(current.abandonByPosture, (key) => label(ABANDON_POSTURE_LABELS, key).replace(/ \(.*\)/, ""))}`,
)}
${panel(
  "À quoi jouent-ils ?",
  `${headline(perVisit === null ? "—" : DECIMAL.format(perVisit), "partie par visite", growth(perVisit ?? 0, perVisitBefore ?? 0, previous.battlesStarted))}<h3>Cartes</h3>${shareBars(current.battlesByMap, (key) => label(MAP_NAMES, key), { limit: 6 })}<h3>Modes</h3>${shareBars(current.battlesByMode, (key) => label(MODE_LABELS, key))}`,
)}
${panel(
  "L'IA est-elle au bon niveau ?",
  `<p class="muted">Part des parties gagnées par le joueur, seul contre l'IA et jouées jusqu'au bout.</p>${barList(aiBars, "Aucune partie finie contre l'IA sur la période.")}`,
)}
</div>
${panel(
  "Est-ce que ça tourne bien ?",
  `${
    slow === null
      ? `<p class="muted">${NOT_MEASURED}</p>`
      : headline(
          percent(1 - slow),
          "des combats sont fluides ou corrects",
          points(1 - slow, slowBefore === null ? null : 1 - slowBefore, total(previous.frameRates)),
        )
  }<div class="two"><div><h3>En combat</h3>${shareBars(current.frameRates, (key) => label(FRAME_RATE_LABELS, key), { order: Object.keys(FRAME_RATE_LABELS), emptyText: NOT_MEASURED })}<h3>Carte graphique utilisée</h3>${shareBars(current.graphicsCards, (key) => (key === "with" ? "oui" : "non, le processeur dessine"), { order: ["with", "without"], emptyText: NOT_MEASURED })}</div><div><h3>Temps avant de pouvoir jouer</h3>${shareBars(current.loadTimes, (key) => label(LOAD_TIME_LABELS, key), { order: Object.keys(LOAD_TIME_LABELS), emptyText: NOT_MEASURED })}<h3>Erreurs du jeu, par version</h3>${errorList(current)}</div></div>`,
)}
${details(input)}`;
}

function errorList(report: Report): string {
  if (report.errorsByBuild.size === 0) {
    return `<p class="muted">Aucune erreur reçue. Les versions d'avant la mesure n'en envoient pas.</p>`;
  }
  return [...report.errorsByBuild]
    .sort(([left], [right]) => right.localeCompare(left, "fr", { numeric: true }))
    .map(
      ([build, errors]) =>
        `<p class="build">${escapeHtml(build)}</p><ul class="errors">${top(errors, 5)
          .map(
            ([error, count]) =>
              `<li><b>${escapeHtml(String(count))} fois</b> <code>${escapeHtml(error)}</code></li>`,
          )
          .join("")}</ul>`,
    )
    .join("");
}

/** Ce qui ne répond à aucune question du haut, mais qu'on vient chercher de temps en temps. */
function details({ current: report, generatedAt }: DashboardInput): string {
  const blocks: [string, string][] = [
    ["Plateformes", countBars(report.visitsByPlatform, (key) => label(PLATFORM_LABELS, key))],
    ["Pays", countBars(report.countries, countryLabel)],
    ["Langues", countBars(report.languages, languageLabel)],
    ["Sites d'où ils arrivent", countBars(report.referrers)],
    ["Navigateurs", countBars(report.browsers)],
    ["Systèmes", countBars(report.systems)],
    ["Largeur d'écran", countBars(report.screenSizes)],
    ["Écrans ouverts", countBars(report.screens, (key) => label(SCREEN_LABELS, key))],
    ["Boutons utilisés", countBars(report.actions, (key) => label(ACTION_LABELS, key))],
    ["Formats", countBars(report.battlesByFormat)],
    ["Tablées", countBars(report.battlesByParticipants)],
    [
      "Fins de partie",
      countBars(report.battlesByEndReason, (key) => label(END_REASON_LABELS, key)),
    ],
    ["Équipes", countBars(report.teamSources, (key) => label(SOURCE_LABELS, key))],
  ];
  const facts = [
    report.visitorsPerDay === null
      ? null
      : `${DECIMAL.format(report.visitorsPerDay)} visiteurs par jour en moyenne`,
    report.averageTurns === null
      ? null
      : `${DECIMAL.format(report.averageTurns)} tours par partie finie`,
    report.averageDurationMs === null
      ? null
      : `${DECIMAL.format(report.averageDurationMs / 60_000)} minutes par partie finie`,
    generatedAt.getTime() - report.days * 86_400_000 < SHARED_BATTLE_ID_SINCE
      ? "les parties en ligne d'avant le 10/09/2026 comptent double"
      : null,
  ].filter((fact) => fact !== null);
  return `<details class="panel"><summary>Le détail</summary><p class="muted">${escapeHtml(facts.join(" · "))}</p><div class="two">${blocks
    .map(([title, body]) => `<div><h3>${escapeHtml(title)}</h3>${body}</div>`)
    .join("")}</div></details>`;
}

const RARELY_CAST = 0.25;

function forgottenMoves(report: Report, names: FrenchNames): string {
  const rows = [...report.movesInEndedBattles]
    .filter(([, carried]) => carried >= MIN_SAMPLE)
    .map(([move, carried]) => ({
      move,
      carried,
      casts: (report.movesCast.get(move) ?? 0) / carried,
    }))
    .filter(({ casts }) => casts <= RARELY_CAST)
    .sort((left, right) => left.casts - right.casts || right.carried - left.carried)
    .slice(0, 8);
  if (rows.length === 0) {
    return `<p class="muted">Aucune attaque prise ${MIN_SAMPLE} fois ou plus n'est oubliée en combat.</p>`;
  }
  return `<table><thead><tr><th>Attaque</th><th>Emportée</th><th>Lancée, par partie</th></tr></thead><tbody>${rows
    .map(
      ({ move, carried, casts }) =>
        `<tr><td>${escapeHtml(label(names.moves, move))}</td><td>${carried} fois</td><td>${DECIMAL.format(casts)} fois</td></tr>`,
    )
    .join("")}</tbody></table>`;
}

function pokemonTab({ current, names }: DashboardInput): string {
  const builtTeams = current.teamSources.get("human-built") ?? 0;
  const chosen = top(current.speciesUsage, 10);
  const mostChosen = chosen[0]?.[1] ?? 1;
  return `<div class="two">
${panel("Qui gagne", `<p class="muted">Part de victoires, chez les joueurs. Le trait clair montre l'incertitude : tant qu'il touche 50 %, on ne peut rien conclure.</p>${winChart(current, names)}`)}
${panel(
  "Qui est choisi",
  `<p class="muted">Part des ${builtTeams} équipes faites à la main qui l'emportent.</p>${barList(
    chosen.map(([species, count]) => ({
      name: label(names.pokemon, species),
      fill: count / mostChosen,
      value: percent(Math.min(1, count / Math.max(1, builtTeams))),
    })),
  )}`,
)}
${panel("Emportées, presque jamais lancées", `<p class="muted">Des attaques prises dans l'équipe mais oubliées en combat.</p>${forgottenMoves(current, names)}`)}
${panel("Cartes jouées", `<p class="muted">Part des parties lancées.</p>${shareBars(current.battlesByMap, (key) => label(MAP_NAMES, key))}`)}
</div>`;
}

/* --------------------------------------------------------------------- page */

const STYLES = `
:root{color-scheme:dark;--ground:#0e1316;--panel:#151c20;--ink:#e8eeee;--muted:#9aa8aa;--line:#2a363d;--soft:#222d33;--accent:#4db6a4;--visits:#3987e5;--battles:#e0662f}
*{box-sizing:border-box}
body{margin:0;background:var(--ground);color:var(--ink);font:16px/1.5 Archivo,system-ui,sans-serif;padding-bottom:30px}
main{max-width:1040px;margin:0 auto;padding:20px}
header{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;justify-content:space-between;margin:8px 0 14px}
h1{font-size:24px;line-height:1.2;margin:0}
h2{font-size:20px;line-height:1.25;margin:0 0 6px}
h3{font-size:14px;margin:18px 0 8px;color:var(--muted);font-weight:600}
p{margin:0 0 10px}
.muted{color:var(--muted);font-size:14px}.bars+.muted{margin-top:12px}
.ranges{display:flex;gap:4px}
.ranges a,.ranges b{padding:6px 12px;border-radius:4px;color:var(--muted);text-decoration:none;font-weight:600}
.ranges b{background:var(--accent);color:var(--ground)}
.ranges a:hover{background:var(--soft);color:var(--ink)}
.tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin-bottom:18px}
.tabs button{font:inherit;font-weight:600;color:var(--muted);background:none;border:0;border-bottom:3px solid transparent;padding:12px 16px;cursor:pointer}
.tabs button[aria-selected=true]{color:var(--ink);border-color:var(--accent)}
a:focus-visible,button:focus-visible,summary:focus-visible{outline:2px solid var(--visits);outline-offset:2px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:18px;margin-bottom:14px;min-width:0}
.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:14px;margin-bottom:14px}
.two>*{margin:0;min-width:0}.panel .two{column-gap:32px;margin:0}
.todo{background:#2a1d15;border-color:#6b3d22}.todo h2{font-size:16px;color:#f3a37c}.todo p{margin:6px 0 0}
.big{font-size:44px;font-weight:600;line-height:1.05;display:block}
.chg{display:block;font-size:14px;color:var(--muted);font-weight:500}.up{color:#63c98a}.down{color:#f0876c}
.bars{list-style:none;margin:0;padding:0;display:grid;gap:9px}
.bars li{display:grid;grid-template-columns:minmax(0,170px) 1fr 48px;gap:10px;align-items:center;font-size:15px}
.bar{height:10px;background:var(--soft);border-radius:0 4px 4px 0}
.bar i{display:block;height:100%;background:var(--accent);border-radius:0 4px 4px 0}
.k{overflow-wrap:anywhere}.k em{color:var(--muted);font-style:normal;font-size:13px}
.v{text-align:end;font-variant-numeric:tabular-nums}
.chart h2{font-size:16px}.sw{display:inline-block;width:11px;height:11px;border-radius:2px;margin-inline-end:8px}
.plot{position:relative}.plot svg{width:100%;display:block;overflow:visible}
.grid{stroke:var(--line)}.mid{stroke:var(--muted);stroke-dasharray:3 3}
.tick{font-size:12px;fill:var(--muted)}.name{font-size:14px;fill:var(--ink)}
.visits{fill:var(--visits);background:var(--visits)}.started{fill:var(--battles);background:var(--battles)}.zero{fill:var(--line)}
.range{stroke:var(--visits);stroke-opacity:.4;stroke-width:4;stroke-linecap:round}
.dot{fill:var(--visits);stroke:var(--panel);stroke-width:2}
.hot{fill:transparent}.hot:hover{fill:#fff;fill-opacity:.08}
.tip{position:absolute;top:0;pointer-events:none;background:var(--ink);color:var(--panel);font-size:13px;padding:3px 7px;border-radius:3px;white-space:nowrap;transform:translate(-50%,-110%)}
.build{margin:10px 0 4px;font-weight:600}
.errors{margin:0;padding:0;list-style:none;font-size:14px}.errors li{margin-bottom:6px}.errors code{overflow-wrap:anywhere;color:var(--muted)}
table{width:100%;border-collapse:collapse;font-size:15px}
th{text-align:start;color:var(--muted);font-size:13px}td,th{padding:7px 8px 7px 0;border-bottom:1px solid var(--soft)}
summary{cursor:pointer;font-weight:600;padding:4px 0}
[hidden]{display:none!important}
@media (width < 600px){main{padding:12px}.panel{padding:14px}.chart .tick{font-size:21px}.name{font-size:17px}.plot .tick{font-size:19px}.bars li{grid-template-columns:minmax(0,130px) 1fr 44px}}
`;

const SCRIPT = `
const tabs=[...document.querySelectorAll('.tabs button')];
const show=(index)=>tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));document.getElementById(tab.dataset.panel).hidden=i!==index});
tabs.forEach((tab,i)=>tab.addEventListener('click',()=>{history.replaceState(null,'','#'+tab.dataset.panel);for(const link of document.querySelectorAll('.ranges a'))link.hash=tab.dataset.panel;show(i)}));
show(Math.max(0,tabs.findIndex((tab)=>'#'+tab.dataset.panel===location.hash)));
for(const link of document.querySelectorAll('.ranges a'))link.hash=location.hash;
for(const plot of document.querySelectorAll('.plot')){
const tip=plot.querySelector('.tip');
const point=(event)=>{const text=event.target.dataset?.tip;tip.hidden=!text;if(!text)return;
tip.textContent=text;const box=plot.getBoundingClientRect(),mark=event.target.getBoundingClientRect(),half=tip.offsetWidth/2;
tip.style.left=Math.min(box.width-half,Math.max(half,mark.left+mark.width/2-box.left))+'px';tip.style.top=(mark.top-box.top)+'px'};
plot.addEventListener('pointermove',point);plot.addEventListener('pointerdown',point);
plot.addEventListener('pointerleave',()=>{tip.hidden=true});}
`;

export function renderDashboard(input: DashboardInput): string {
  const { current, generatedAt } = input;
  const every = GRANULARITY_LABELS[current.granularity];
  const ranges = RANGES.map((range) =>
    range === current.days ? `<b>${range} j</b>` : `<a href="?jours=${range}">${range} j</a>`,
  ).join("");
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Pokemon Tactics · Télémétrie</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>${STYLES}</style></head><body><main>
<header><h1>Pokemon Tactics</h1><nav class="ranges" aria-label="Période">${ranges}</nav><span class="muted">${current.days} derniers jours, comparés aux ${current.days} d'avant · relevé le ${escapeHtml(STAMP_FORMAT.format(generatedAt))}</span></header>
<div class="tabs" role="tablist"><button type="button" role="tab" data-panel="joueurs">Les joueurs</button><button type="button" role="tab" data-panel="pokemon">Les Pokémon</button></div>
<div id="joueurs" role="tabpanel"><div class="two">${dailyChart(current.series, "visits", `Visites ${every}`)}${dailyChart(current.series, "started", `Parties lancées ${every}`)}</div>
${playersTab(input)}</div>
<div id="pokemon" role="tabpanel">${pokemonTab(input)}</div>
</main><script>${SCRIPT}</script></body></html>`;
}
