import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { firstSighting } from "../../testing/adventure-outcome";
import { createDocumentStub, ElementStub } from "../../testing/dom-stub";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import type { AdventureEncounter } from "../campaign/adventure-combat";
import { requireAdventure, startAdventure } from "../campaign/adventure-store";
import { buildTestSave } from "../campaign/test-saves";
import { AdventureDirector } from "../story/adventure-director";
import { DialogueBox } from "./dialogue-box";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  vi.stubGlobal("document", createDocumentStub());
  vi.stubGlobal("requestAnimationFrame", (run: (now: number) => void) =>
    setTimeout(() => run(performance.now()), 16),
  );
  vi.stubGlobal("cancelAnimationFrame", clearTimeout);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("shields the box of a wild Pokémon in sight from hammered presses and a held key", async () => {
  startAdventure(buildTestSave("azuria"));
  const host = new ElementStub("div", { activeElement: null });
  const fights: AdventureEncounter[] = [];
  const director = new AdventureDirector({
    dialogue: new DialogueBox(host as unknown as HTMLElement),
    evolve: async () => () => undefined,
    fight: (encounter) => {
      fights.push(encounter);
    },
    alert: async () => undefined,
    openRegion: () => undefined,
  });
  const { node, foes, encounter } = firstSighting(requireAdventure());

  director.play({ kind: "wild", foes }, node);
  while (host.byTestId("adventure-dialogue-choice").length === 0) {
    await vi.advanceTimersByTimeAsync(16);
  }
  const [fight] = host.byTestId("adventure-dialogue-choice");
  fight?.click();
  await vi.advanceTimersByTimeAsync(500);
  fight?.click();
  await vi.advanceTimersByTimeAsync(0);

  expect(fights).toEqual([]);
  expect(fight?.dispatch("keydown", { key: "Enter", repeat: true }).defaultPrevented).toBe(true);
  expect(fight?.dispatch("keydown", { key: "Enter", repeat: false }).defaultPrevented).toBe(false);

  await vi.advanceTimersByTimeAsync(400);
  fight?.click();
  await vi.advanceTimersByTimeAsync(0);
  expect(fights).toEqual([encounter]);
});
