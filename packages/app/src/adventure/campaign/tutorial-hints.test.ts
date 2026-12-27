import { BattleEventType, PlayerId } from "@pokemon-tactic/core";
import { MockBattle, MockPokemon } from "@pokemon-tactic/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLanguage, Language, setLanguage, translateIn } from "../../i18n";
import { createDocumentStub, ElementStub } from "../../testing/dom-stub";
import { mountTutorialHints } from "./tutorial-hints";

describe("mountTutorialHints, the language changed while a hint is shown", () => {
  const before = getLanguage();

  beforeEach(() => {
    vi.stubGlobal("document", createDocumentStub());
  });

  afterEach(() => {
    setLanguage(before);
    vi.unstubAllGlobals();
  });

  it("says the same hint in the new language", () => {
    setLanguage(Language.French);
    const state = MockBattle.stateFrom([{ ...MockPokemon.base, playerId: PlayerId.Player1 }]);
    const host = new ElementStub("div", { activeElement: null });
    const onEvent = mountTutorialHints(
      host as unknown as HTMLElement,
      state,
      new AbortController().signal,
    );
    onEvent({ type: BattleEventType.TurnStarted, pokemonId: MockPokemon.base.id });

    setLanguage(Language.English);

    expect(host.children[0]?.textContent).toBe(
      translateIn(Language.English, "adventure.tutorial.move"),
    );
  });
});
