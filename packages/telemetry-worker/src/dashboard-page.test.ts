import { describe, expect, it } from "vitest";
import { alertsOf, renderDashboard, winInterval } from "./dashboard-page";
import { buildReport, type Report } from "./report";

function reportOf(overrides: Partial<Report> = {}): Report {
  return { ...buildReport([], overrides.days ?? 30), ...overrides };
}

function render(current: Partial<Report> = {}, previous: Partial<Report> = {}): string {
  return renderDashboard({
    current: reportOf(current),
    previous: reportOf(previous),
    names: { pokemon: { venusaur: "Florizarre" }, moves: { protect: "Abri" } },
    generatedAt: new Date("2026-12-29T12:00:00Z"),
  });
}

describe("page du relevé", () => {
  it("se tient sans aucune donnée : rien d'inventé, rien de cassé", () => {
    const html = render();

    expect(html).not.toMatch(/NaN|undefined|Infinity/);
    expect(html).toContain("Pas encore mesuré");
    expect(html).toContain("Rien d'anormal");
  });

  it("🔴 refuse d'afficher une part de parties finies au-dessus de 100 %", () => {
    // Possible dès qu'une partie en ligne a ses départs hors fenêtre et ses fins dedans.
    expect(render({ abandonRate: -0.12 })).toContain(
      '<span class="big">—</span>des parties finies',
    );
  });

  it("compare à la période d'avant, sauf quand elle est trop maigre", () => {
    expect(render({ visits: 130 }, { visits: 100 })).toContain("▲ 30 % de plus");
    expect(render({ visits: 70 }, { visits: 100 })).toContain("▼ 30 % de moins");
    expect(render({ visits: 130 }, { visits: 3 })).not.toContain("▲");
  });

  it("nomme en français, et tait un Pokémon trop peu vu", () => {
    const seen = (count: number) =>
      render({
        speciesAppearances: new Map([["venusaur", count]]),
        speciesWins: new Map([["venusaur", 6]]),
      });

    expect(seen(12)).toContain("Florizarre : 50 % sur 12 parties");
    expect(seen(9)).not.toContain("Florizarre");
  });

  it("montre les attaques emportées et oubliées, pas celles qu'on lance", () => {
    const forgotten = (casts: number) =>
      render({
        movesInEndedBattles: new Map([["protect", 40]]),
        movesCast: new Map([["protect", casts]]),
      });

    expect(forgotten(4)).toContain("<td>Abri</td><td>40 fois</td><td>0,1 fois</td>");
    expect(forgotten(40)).not.toContain("<td>Abri</td>");
  });

  it("🔴 échappe le texte d'une erreur, qui vient du navigateur d'un inconnu", () => {
    const html = render({
      errorsByBuild: new Map([["v1", new Map([["<img src=x onerror=alert(1)>", 1]])]]),
    });

    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
  });
});

describe("à regarder en premier", () => {
  it("signale le tactile, une IA hors de son niveau et des combats qui saccadent", () => {
    const alerts = alertsOf(
      reportOf({
        quickAbandonByInput: new Map([
          ["touch", { started: 100, quick: 26 }],
          ["pointer", { started: 100, quick: 18 }],
        ]),
        aiResults: new Map([["easy", { played: 50, won: 20 }]]),
        frameRates: new Map([
          [">=50", 60],
          ["<15", 40],
        ]),
      }),
    );

    expect(alerts).toEqual([
      "40 % des combats saccadent.",
      "Au doigt, 26 % des parties sont quittées dès le début, contre 18 % à la souris.",
      "En Facile, les joueurs gagnent 40 % de leurs parties : l'IA y semble trop forte.",
    ]);
  });

  it("se tait sur trop peu de parties", () => {
    expect(alertsOf(reportOf({ aiResults: new Map([["easy", { played: 5, won: 0 }]]) }))).toEqual(
      [],
    );
  });
});

describe("winInterval", () => {
  it("se resserre avec le nombre de parties et reste entre 0 et 1", () => {
    const [low, high] = winInterval(10, 10);
    expect(low).toBeCloseTo(0.72, 2);
    expect(high).toBeCloseTo(1);
    const [manyLow, manyHigh] = winInterval(500, 1000);
    expect(manyHigh - manyLow).toBeLessThan(0.07);
  });
});
