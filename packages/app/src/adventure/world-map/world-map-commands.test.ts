import { describe, expect, it, vi } from "vitest";
import { ScreenDirection } from "../../input/input-router";
import { createWorldMapCommands, type WorldMapCommandsOptions } from "./world-map-commands";

function harness(state: { busy?: boolean; menu?: boolean; panels?: boolean } = {}) {
  const options = {
    menu: { isOpen: state.menu ?? false, focusMove: vi.fn() },
    panels: { isOpen: state.panels ?? false, focusMove: vi.fn() },
    busy: () => state.busy ?? false,
    openMainMenu: vi.fn(),
    openPlaceActions: vi.fn(() => true),
    toggleRide: vi.fn(() => true),
  } satisfies WorldMapCommandsOptions;
  return { options, commands: createWorldMapCommands(options) };
}

describe("world map commands", () => {
  it("opens the main menu with the menu command, and keeps the place actions on next target", () => {
    const { options, commands } = harness();

    expect(commands.openCombatMenu()).toBe(true);
    expect(options.openMainMenu).toHaveBeenCalledOnce();
    expect(options.openPlaceActions).not.toHaveBeenCalled();

    expect(commands.cycleTarget(1)).toBe(true);
    expect(options.openPlaceActions).toHaveBeenCalledOnce();
  });

  it.each([{ busy: true }, { menu: true }, { panels: true }])(
    "leaves the main menu closed when %o",
    (state) => {
      const { options, commands } = harness(state);

      expect(commands.openCombatMenu()).toBe(false);
      expect(options.openMainMenu).not.toHaveBeenCalled();
    },
  );

  it("gets on and off the bike with the previous target, unless something covers the map", () => {
    const { options, commands } = harness();

    expect(commands.cycleTarget(-1)).toBe(true);
    expect(options.toggleRide).toHaveBeenCalledOnce();
    expect(options.openPlaceActions).not.toHaveBeenCalled();

    const covered = harness({ panels: true });
    expect(covered.commands.cycleTarget(-1)).toBe(false);
    expect(covered.options.toggleRide).not.toHaveBeenCalled();
  });

  it("hands the directions to the open panel", () => {
    const { options, commands } = harness({ panels: true });

    commands.focusMove(ScreenDirection.Left);

    expect(options.panels.focusMove).toHaveBeenCalledWith(ScreenDirection.Left);
  });
});
