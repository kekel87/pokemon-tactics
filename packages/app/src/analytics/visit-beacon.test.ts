import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { createLocalStorageStub } from "../testing/local-storage-stub";
import { createTelemetryStub } from "../testing/telemetry-stub";
import { FIRST_VISIT_STORAGE_KEY, STATISTICS_REFUSED_STORAGE_KEY } from "./telemetry-contract";
import { visitBeaconScript } from "./visit-beacon";

const DAY_MS = 86_400_000;

function dayBefore(days: number): string {
  return new Date(Date.now() - days * DAY_MS).toISOString().slice(0, 10);
}

/** Exécute la balise telle que le navigateur la reçoit, chez un joueur déjà venu à `firstVisit`. */
function visit(options: { hostname?: string; firstVisit?: string; isRefused?: boolean } = {}) {
  const hostname = options.hostname ?? "kekel87.github.io";
  const stub = createTelemetryStub({ hostname });
  const { storage, entries } = createLocalStorageStub();
  if (options.firstVisit !== undefined) {
    entries.set(FIRST_VISIT_STORAGE_KEY, options.firstVisit);
  }
  if (options.isRefused === true) {
    entries.set(STATISTICS_REFUSED_STORAGE_KEY, "1");
  }
  runInNewContext(visitBeaconScript("v2026.9.1"), {
    location: { hostname },
    localStorage: storage,
    navigator: stub.navigator,
    document: stub.document,
    screen: { width: 1920 },
    window: {},
  });
  return { sent: stub.beacon.envelopes, kept: entries.get(FIRST_VISIT_STORAGE_KEY) };
}

describe("balise de visite", () => {
  it.each([
    [undefined, "new"],
    [dayBefore(0), "same-day"],
    [dayBefore(1), "week"],
    [dayBefore(7), "week"],
    [dayBefore(8), "later"],
    [dayBefore(395), "later"],
    [dayBefore(396), "new"],
    ["n'importe quoi", "new"],
  ])("première visite %s : envoie le palier %s", (firstVisit, returning) => {
    expect(visit({ firstVisit }).sent).toMatchObject([{ payload: { first: true, returning } }]);
  });

  it("🔴 ne prolonge jamais la date d'une nouvelle visite, et la renouvelle après treize mois", () => {
    expect(visit().kept).toBe(dayBefore(0));
    expect(visit({ firstVisit: dayBefore(200) }).kept).toBe(dayBefore(200));
    expect(visit({ firstVisit: dayBefore(396) }).kept).toBe(dayBefore(0));
  });

  it("🔴 n'envoie jamais la date elle-même", () => {
    const firstVisit = dayBefore(40);
    expect(JSON.stringify(visit({ firstVisit }).sent)).not.toContain(firstVisit);
  });

  it("🔴 n'envoie rien et ne garde rien quand le joueur a refusé", () => {
    expect(visit({ isRefused: true })).toEqual({ sent: [], kept: undefined });
  });

  it("n'envoie rien et ne garde rien hors des hôtes de publication", () => {
    expect(visit({ hostname: "localhost" })).toEqual({ sent: [], kept: undefined });
  });
});
