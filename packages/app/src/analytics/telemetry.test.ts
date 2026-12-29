import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../testing/local-storage-stub";
import { createTelemetryStub, type TelemetryStub } from "../testing/telemetry-stub";

vi.mock("../i18n", () => ({ getLanguage: () => "fr" }));

const ITCH_HOST = "html-classic.itch.zone";
const PAGES_HOST = "kekel87.github.io";

/**
 * `telemetry.ts` porte des compteurs et un drapeau `first` au niveau du module : chaque test doit
 * repartir d'un module neuf, sinon les visites se mélangent.
 */
async function loadTelemetry(stub: TelemetryStub, storage = createLocalStorageStub().storage) {
  vi.resetModules();
  vi.stubGlobal("window", stub.window);
  vi.stubGlobal("document", stub.document);
  vi.stubGlobal("navigator", stub.navigator);
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("__APP_VERSION__", "v2026.9.1");
  return import("./telemetry");
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("garde-fou local", () => {
  it.each(["localhost", "127.0.0.1", "example.test"])(
    "n'envoie RIEN depuis %s",
    async (hostname) => {
      const stub = createTelemetryStub({ hostname });
      const telemetry = await loadTelemetry(stub);

      telemetry.initTelemetry();
      telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);
      telemetry.flushSession();
      telemetry.trackBattleStarted({
        battleId: "abcd1234",
        mode: "local-vs-ai",
        map: "forest",
        format: "2v6",
        humans: 1,
        ai: 1,
        autoPlacement: true,
        damagePreview: true,
        aiDifficulties: "",
        teams: [],
      });

      expect(stub.beacon.envelopes).toEqual([]);
    },
  );
});

describe("enveloppe", () => {
  let stub: TelemetryStub;

  beforeEach(() => {
    stub = createTelemetryStub({ hostname: PAGES_HOST });
  });

  it("porte le type, le build et la plateforme", async () => {
    const telemetry = await loadTelemetry(stub);

    telemetry.flushSession();

    expect(stub.beacon.envelopes[0]).toMatchObject({
      kind: "session",
      build: "v2026.9.1",
      platform: "ghp",
    });
  });

  it("vise le chemin anodin `/e` et non un motif que les bloqueurs ciblent", async () => {
    const telemetry = await loadTelemetry(stub);

    telemetry.flushSession();

    expect(stub.beacon.urls[0]).toMatch(/\/e$/);
    expect(stub.beacon.urls[0]).not.toMatch(/analytics|track|collect|count/);
  });

  it("préfixe `itch` sous l'iframe itch.io", async () => {
    const itchStub = createTelemetryStub({ hostname: ITCH_HOST });
    const telemetry = await loadTelemetry(itchStub);

    telemetry.flushSession();

    expect(itchStub.beacon.envelopes[0]).toMatchObject({ platform: "itch" });
  });
});

describe("compteurs de visite", () => {
  let stub: TelemetryStub;

  beforeEach(() => {
    stub = createTelemetryStub({ hostname: PAGES_HOST, inputSource: "gamepad", screenWidth: 1440 });
  });

  it("envoie la première ligne MÊME sans aucun compteur, sinon les visites seraient incomptables", async () => {
    const telemetry = await loadTelemetry(stub);

    telemetry.flushSession();

    expect(stub.beacon.envelopes).toHaveLength(1);
    expect(stub.beacon.envelopes[0]?.payload).toMatchObject({ first: true });
  });

  it("ne marque `first` que sur la première ligne de la visite", async () => {
    const telemetry = await loadTelemetry(stub);

    telemetry.flushSession();
    telemetry.countScreen(telemetry.TelemetryScreen.Credits);
    telemetry.flushSession();

    expect(stub.beacon.envelopes).toHaveLength(2);
    expect(stub.beacon.envelopes[1]?.payload).not.toMatchObject({ first: true });
  });

  it("n'envoie rien de plus quand il n'y a plus rien à dire", async () => {
    const telemetry = await loadTelemetry(stub);

    telemetry.flushSession();
    telemetry.flushSession();
    telemetry.flushSession();

    expect(stub.beacon.envelopes).toHaveLength(1);
  });

  it("envoie des DELTAS et non un cumul, pour que les lignes s'additionnent à la lecture", async () => {
    const telemetry = await loadTelemetry(stub);

    telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);
    telemetry.flushSession();
    telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);
    telemetry.flushSession();

    const first = stub.beacon.envelopes[0]?.payload as { screens: Record<string, number> };
    const second = stub.beacon.envelopes[1]?.payload as { screens: Record<string, number> };
    expect(first.screens).toEqual({ "main-menu": 1 });
    expect(second.screens).toEqual({ "main-menu": 1 });
  });

  it("agrège les écrans et les actions de la visite", async () => {
    const telemetry = await loadTelemetry(stub);

    telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);
    telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);
    telemetry.countScreen(telemetry.TelemetryScreen.TeamSelect);
    telemetry.countAction(telemetry.TelemetryAction.ShowdownImportFail);
    telemetry.flushSession();

    expect(stub.beacon.envelopes[0]?.payload).toMatchObject({
      screens: { "main-menu": 2, "team-select": 1 },
      actions: { "showdown-import-fail": 1 },
    });
  });

  it("joint le contexte de visite, l'écran en PALIER et jamais au pixel", async () => {
    const telemetry = await loadTelemetry(stub);

    telemetry.flushSession();

    expect(stub.beacon.envelopes[0]?.payload).toMatchObject({
      uiLanguage: "fr",
      inputSource: "gamepad",
      screen: "1280-1919",
      referrer: null,
    });
  });

  it.each([
    [2560, ">=1920"],
    [1920, ">=1920"],
    [1600, "1280-1919"],
    [1024, "768-1279"],
    [420, "<768"],
  ])("classe une largeur de %s px en palier %s", async (width, expected) => {
    const scoped = createTelemetryStub({ hostname: PAGES_HOST, screenWidth: width });
    const telemetry = await loadTelemetry(scoped);

    telemetry.flushSession();

    expect(scoped.beacon.envelopes[0]?.payload).toMatchObject({ screen: expected });
  });
});

describe("envoi de la visite à l'init", () => {
  let stub: TelemetryStub;

  beforeEach(() => {
    stub = createTelemetryStub({ hostname: PAGES_HOST });
  });

  it("🔴 envoie la ligne de visite à l'init, sans dépendre d'un beacon de fin de page", async () => {
    const telemetry = await loadTelemetry(stub);

    telemetry.initTelemetry();

    expect(stub.beacon.envelopes).toHaveLength(1);
    expect(stub.beacon.envelopes[0]).toMatchObject({
      kind: "session",
      payload: expect.objectContaining({ first: true }),
    });
  });

  it("🔴 ne recompte PAS la visite quand la balise inline l'a déjà envoyée", async () => {
    const beaconed = createTelemetryStub({ hostname: PAGES_HOST, visitAlreadySent: true });
    const telemetry = await loadTelemetry(beaconed);

    telemetry.initTelemetry();

    expect(beaconed.beacon.envelopes).toEqual([]);
  });

  it("envoie les compteurs sans `first` quand la balise inline a déjà porté la visite", async () => {
    const beaconed = createTelemetryStub({ hostname: PAGES_HOST, visitAlreadySent: true });
    const telemetry = await loadTelemetry(beaconed);
    telemetry.initTelemetry();

    telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);
    beaconed.emitPageHide();

    expect(beaconed.beacon.envelopes).toHaveLength(1);
    expect(beaconed.beacon.envelopes[0]?.payload).not.toHaveProperty("first");
  });

  it("reprend la ligne de visite quand la balise inline a échoué ou n'a pas tourné", async () => {
    const telemetry = await loadTelemetry(stub);

    telemetry.initTelemetry();

    expect(stub.beacon.envelopes[0]?.payload).toMatchObject({ first: true });
  });

  it("ne renvoie pas de ligne à la fermeture quand aucun compteur n'a bougé depuis l'init", async () => {
    const telemetry = await loadTelemetry(stub);
    telemetry.initTelemetry();

    stub.emitPageHide();

    expect(stub.beacon.envelopes).toHaveLength(1);
  });

  it("envoie une deuxième ligne, SANS `first`, quand des compteurs ont bougé pendant la visite", async () => {
    const telemetry = await loadTelemetry(stub);
    telemetry.initTelemetry();

    telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);
    stub.emitPageHide();

    expect(stub.beacon.envelopes).toHaveLength(2);
    expect(stub.beacon.envelopes[1]).toMatchObject({
      payload: expect.objectContaining({ screens: { "main-menu": 1 } }),
    });
    expect(stub.beacon.envelopes[1]?.payload).not.toHaveProperty("first");
  });
});

describe("déclencheurs de fin de vie de page", () => {
  it("envoie au passage en arrière-plan", async () => {
    const stub = createTelemetryStub({ hostname: PAGES_HOST });
    const telemetry = await loadTelemetry(stub);
    telemetry.initTelemetry();
    telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);

    stub.emitVisibilityChange("hidden");

    expect(stub.beacon.envelopes).toHaveLength(2);
  });

  it("n'envoie pas quand l'onglet redevient visible", async () => {
    const stub = createTelemetryStub({ hostname: PAGES_HOST });
    const telemetry = await loadTelemetry(stub);
    telemetry.initTelemetry();
    telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);

    stub.emitVisibilityChange("visible");

    expect(stub.beacon.envelopes).toHaveLength(1);
  });

  it("🔴 envoie à `pagehide` — le cas de la fermeture d'onglet, raté en production le 2026-09-02", async () => {
    const stub = createTelemetryStub({ hostname: PAGES_HOST });
    const telemetry = await loadTelemetry(stub);
    telemetry.initTelemetry();
    telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);

    stub.emitPageHide();

    expect(stub.beacon.envelopes).toHaveLength(2);
  });

  it("ne double PAS l'envoi quand les deux événements partent, les deltas rendant l'opération idempotente", async () => {
    const stub = createTelemetryStub({ hostname: PAGES_HOST });
    const telemetry = await loadTelemetry(stub);
    telemetry.initTelemetry();
    telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);

    stub.emitVisibilityChange("hidden");
    stub.emitPageHide();

    expect(stub.beacon.envelopes).toHaveLength(2);
  });

  it("n'installe ses écouteurs qu'une fois", async () => {
    const stub = createTelemetryStub({ hostname: PAGES_HOST });
    const telemetry = await loadTelemetry(stub);

    telemetry.initTelemetry();
    telemetry.initTelemetry();

    expect(stub.listenerCount("pagehide")).toBe(1);
    expect(stub.listenerCount("visibilitychange")).toBe(1);
  });

  it("n'envoie qu'une seule ligne de visite même appelée deux fois", async () => {
    const stub = createTelemetryStub({ hostname: PAGES_HOST });
    const telemetry = await loadTelemetry(stub);

    telemetry.initTelemetry();
    telemetry.initTelemetry();

    expect(stub.beacon.envelopes).toHaveLength(1);
  });
});

describe("événements de partie", () => {
  let stub: TelemetryStub;

  beforeEach(() => {
    stub = createTelemetryStub({ hostname: PAGES_HOST });
  });

  it("envoie `battle_started` immédiatement, sans attendre un envoi groupé", async () => {
    const telemetry = await loadTelemetry(stub);

    telemetry.trackBattleStarted({
      battleId: "abcd1234",
      mode: "local-vs-ai",
      map: "the-wall",
      format: "2v6",
      humans: 1,
      ai: 1,
      autoPlacement: false,
      damagePreview: false,
      aiDifficulties: "",
      teams: [{ side: 0, source: telemetry.TeamSource.HumanBuilt, members: [] }],
    });

    expect(stub.beacon.envelopes).toHaveLength(1);
    expect(stub.beacon.envelopes[0]).toMatchObject({ kind: "battle_started" });
    expect(stub.beacon.envelopes[0]?.payload).toMatchObject({ map: "the-wall", humans: 1 });
  });

  it("envoie `battle_ended` avec l'issue et le détail par Pokemon", async () => {
    const telemetry = await loadTelemetry(stub);

    telemetry.trackBattleEnded(
      {
        battleId: "abcd1234",
        winnerSide: 0,
        draw: false,
        endReason: "combat",
        durationMs: 90_000,
        turns: 14,
        outcomes: [
          {
            species: "venusaur",
            source: "human-built",
            side: 0,
            moves: { "giga-drain": 3 },
            knockedOutTurn: null,
            knockedOutCause: null,
          },
        ],
        aiTeams: [],
      },
      { frameRate: "30-49", graphicsCard: true },
    );

    expect(stub.beacon.envelopes[0]).toMatchObject({ kind: "battle_ended" });
    expect(stub.beacon.envelopes[0]?.payload).toMatchObject({
      winnerSide: 0,
      turns: 14,
      frameRate: "30-49",
      graphicsCard: true,
    });
  });
});

/**
 * L'appareil du joueur sur les événements de partie (plan 224) : relevé une fois au démarrage, rejoué
 * tel quel au départ, pour qu'un joueur passé de la souris au tactile ne tombe pas dans deux cases.
 */
describe("appareil du joueur sur les événements de partie", () => {
  const STARTED = {
    battleId: "abcd1234",
    mode: "local-vs-ai",
    map: "the-wall",
    format: "2v6",
    humans: 1,
    ai: 1,
    autoPlacement: false,
    damagePreview: false,
    aiDifficulties: "",
    teams: [],
  } as const;

  const ABANDONED = {
    battleId: "abcd1234",
    turns: 1,
    durationMs: 30_000,
    side: 0,
    healthRatios: { "0": 1, "1": 1 },
  } as const;

  it("joint à `battle_started` la source d'entrée et l'écran en palier, et rend ce relevé", async () => {
    const stub = createTelemetryStub({
      hostname: PAGES_HOST,
      inputSource: "touch",
      screenWidth: 420,
    });
    const telemetry = await loadTelemetry(stub);

    const device = telemetry.trackBattleStarted(STARTED);

    expect(device).toEqual({ inputSource: "touch", screen: "<768" });
    expect(stub.beacon.envelopes[0]?.payload).toMatchObject(device);
  });

  it("relève une source `null` quand l'input-system n'a encore rien publié", async () => {
    const stub = createTelemetryStub({ hostname: PAGES_HOST });
    const telemetry = await loadTelemetry(stub);

    const device = telemetry.trackBattleStarted(STARTED);

    expect(device.inputSource).toBeNull();
    expect(stub.beacon.envelopes[0]?.payload).toMatchObject({ inputSource: null });
  });

  it("🔴 envoie à `battle_abandoned` le relevé reçu, SANS relire l'appareil courant", async () => {
    const stub = createTelemetryStub({
      hostname: PAGES_HOST,
      inputSource: "touch",
      screenWidth: 420,
    });
    const telemetry = await loadTelemetry(stub);

    telemetry.trackBattleAbandoned(
      { ...ABANDONED, from: telemetry.AbandonSource.Menu },
      { inputSource: "pointer", screen: ">=1920" },
      { frameRate: "<15", graphicsCard: false },
    );

    expect(stub.beacon.envelopes[0]).toMatchObject({ kind: "battle_abandoned" });
    expect(stub.beacon.envelopes[0]?.payload).toMatchObject({
      battleId: "abcd1234",
      inputSource: "pointer",
      screen: ">=1920",
    });
  });
});

describe("ce que la visite dit en plus", () => {
  it("compte un écran atteint une seule fois par visite, malgré plusieurs envois", async () => {
    const stub = createTelemetryStub({ hostname: PAGES_HOST });
    const telemetry = await loadTelemetry(stub);

    telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);
    telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);
    telemetry.flushSession();
    telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);
    telemetry.countScreen(telemetry.TelemetryScreen.BattleMode);
    telemetry.flushSession();

    expect(stub.beacon.envelopes).toMatchObject([
      { payload: { reached: ["main-menu"], screens: { "main-menu": 2 } } },
      { payload: { reached: ["battle-mode"] } },
    ]);
  });

  it("envoie le temps de chargement une fois, en palier", async () => {
    const stub = createTelemetryStub({ hostname: PAGES_HOST });
    const telemetry = await loadTelemetry(stub);
    vi.stubGlobal("performance", { now: () => 17_400 });

    telemetry.recordLoadTime();
    telemetry.flushSession();
    telemetry.flushSession();

    expect(stub.beacon.envelopes).toMatchObject([{ payload: { loadTime: "15-29" } }]);
  });

  it("compte les erreurs du jeu, cinq textes différents au plus", async () => {
    const stub = createTelemetryStub({ hostname: PAGES_HOST });
    const telemetry = await loadTelemetry(stub);
    telemetry.initTelemetry();

    for (const text of ["a", "a", "b", "c", "d", "e", "f"]) {
      stub.emitError(text);
    }
    telemetry.flushSession();

    expect(stub.beacon.envelopes[1]?.payload).toMatchObject({
      errors: { "Error: a": 2, "Error: b": 1, "Error: c": 1, "Error: d": 1, "Error: e": 1 },
    });
    expect(JSON.stringify(stub.beacon.envelopes[1])).not.toContain("Error: f");
  });

  it("🔴 n'envoie rien, partie comprise, quand le joueur a refusé les statistiques", async () => {
    const stub = createTelemetryStub({ hostname: PAGES_HOST });
    const { storage, entries } = createLocalStorageStub();
    entries.set("pt-first-visit", "2026-12-01");
    const telemetry = await loadTelemetry(stub, storage);

    telemetry.countScreen(telemetry.TelemetryScreen.Credits);
    telemetry.chooseStatistics(false);
    telemetry.countScreen(telemetry.TelemetryScreen.Lobby);
    telemetry.countError("pendant le refus");
    telemetry.initTelemetry();
    telemetry.trackBattleAbandoned(
      {
        battleId: "abcd1234",
        turns: 1,
        durationMs: 1,
        from: telemetry.AbandonSource.Menu,
        side: 0,
        healthRatios: {},
      },
      { inputSource: null, screen: ">=1920" },
      { frameRate: null, graphicsCard: null },
    );
    expect(stub.beacon.envelopes).toEqual([]);
    expect(entries.has("pt-first-visit")).toBe(false);

    telemetry.chooseStatistics(true);
    telemetry.countScreen(telemetry.TelemetryScreen.MainMenu);
    telemetry.flushSession();
    // Rien de ce qui a précédé ou suivi le refus ne ressort.
    expect(stub.beacon.envelopes).toMatchObject([
      { payload: { screens: { "main-menu": 1 }, reached: ["main-menu"], errors: {} } },
    ]);
    expect(JSON.stringify(stub.beacon.envelopes)).not.toMatch(/credits|lobby/);
  });
});

describe("createBattleId", () => {
  it("rend un identifiant court, et un différent à chaque partie", async () => {
    const telemetry = await loadTelemetry(createTelemetryStub({ hostname: PAGES_HOST }));

    const first = telemetry.createBattleId();
    const second = telemetry.createBattleId();

    expect(first).toMatch(/^[0-9a-f]{8}$/);
    expect(first).not.toBe(second);
  });
});

describe("robustesse", () => {
  it("ne laisse JAMAIS remonter une exception d'envoi dans l'appelant", async () => {
    const stub = createTelemetryStub({ hostname: PAGES_HOST });
    const telemetry = await loadTelemetry(stub);
    vi.stubGlobal("navigator", {
      sendBeacon: () => {
        throw new Error("beacon indisponible");
      },
    });

    expect(() => telemetry.flushSession()).not.toThrow();
  });

  it("bascule sur le repli `fetch` quand `sendBeacon` refuse la mise en file", async () => {
    const stub = createTelemetryStub({ hostname: PAGES_HOST, beaconQueued: false });
    const telemetry = await loadTelemetry(stub);
    const fetchSpy = vi.fn((_url: string, _init?: RequestInit) =>
      Promise.resolve(new Response(null, { status: 204 })),
    );
    vi.stubGlobal("fetch", fetchSpy);

    telemetry.flushSession();

    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/e$/),
      expect.objectContaining({ method: "POST", keepalive: true }),
    );
    expect(fetchSpy.mock.calls[0]?.[1]).not.toHaveProperty("headers");
  });
});
