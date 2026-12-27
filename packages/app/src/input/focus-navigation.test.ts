import { describe, expect, it } from "vitest";
import { selectDouble, sliderDouble } from "../testing/focusable-control-doubles";
import { applyToControl, directionalScore, nearestInDirection } from "./focus-navigation.js";
import { LogicalAction } from "./logical-action.js";

describe("applyToControl — slider", () => {
  it("règle la valeur sur l'axe qu'un slider revendique, et émet `input`", () => {
    const control = sliderDouble(5);
    expect(applyToControl(control, LogicalAction.CursorRight)).toBe(true);
    expect(control.value).toBe("6");
    expect(control.events.map((event) => event.type)).toEqual(["input"]);

    expect(applyToControl(control, LogicalAction.CursorLeft)).toBe(true);
    expect(control.value).toBe("5");
  });

  it("ne revendique pas la verticale : ↑ ↓ doivent pouvoir sortir du slider", () => {
    const control = sliderDouble(5);
    expect(applyToControl(control, LogicalAction.CursorUp)).toBe(false);
    expect(applyToControl(control, LogicalAction.CursorDown)).toBe(false);
    expect(control.value).toBe("5");
    expect(control.events).toEqual([]);
  });

  it("rend l'appui au routeur en butée, plutôt que de l'avaler dans le vide", () => {
    const atMax = sliderDouble(10, { max: 10 });
    expect(applyToControl(atMax, LogicalAction.CursorRight)).toBe(false);
    expect(atMax.events).toEqual([]);

    const atMin = sliderDouble(0, { min: 0 });
    expect(applyToControl(atMin, LogicalAction.CursorLeft)).toBe(false);
    expect(atMin.events).toEqual([]);
  });

  it("laisse passer un slider désactivé", () => {
    const control = sliderDouble(5, { disabled: true });
    expect(applyToControl(control, LogicalAction.CursorRight)).toBe(false);
    expect(control.value).toBe("5");
  });
});

describe("applyToControl — select", () => {
  it("change l'option en place sur la verticale, et émet `change`", () => {
    const control = selectDouble(1);
    expect(applyToControl(control, LogicalAction.CursorDown)).toBe(true);
    expect(control.selectedIndex).toBe(2);
    expect(control.events.map((event) => event.type)).toEqual(["change"]);

    expect(applyToControl(control, LogicalAction.CursorUp)).toBe(true);
    expect(control.selectedIndex).toBe(1);
  });

  it("ne revendique pas l'horizontale : ← → sont la sortie du contrôle", () => {
    const control = selectDouble(1);
    expect(applyToControl(control, LogicalAction.CursorLeft)).toBe(false);
    expect(applyToControl(control, LogicalAction.CursorRight)).toBe(false);
    expect(control.selectedIndex).toBe(1);
    expect(control.events).toEqual([]);
  });

  it("rend l'appui au routeur sur la première et la dernière option", () => {
    const first = selectDouble(0);
    expect(applyToControl(first, LogicalAction.CursorUp)).toBe(false);

    const last = selectDouble(2, 3);
    expect(applyToControl(last, LogicalAction.CursorDown)).toBe(false);
  });

  it("laisse passer un select désactivé", () => {
    const control = selectDouble(1, 3, true);
    expect(applyToControl(control, LogicalAction.CursorDown)).toBe(false);
    expect(control.selectedIndex).toBe(1);
  });
});

describe("applyToControl — ce qui ne revendique rien", () => {
  it("ne revendique pas un champ texte : la manette ne saisit pas, elle doit pouvoir sortir", () => {
    for (const type of ["text", "search", "number"]) {
      const control = { tagName: "INPUT", type, dispatchEvent: () => undefined };
      expect(applyToControl(control, LogicalAction.CursorLeft)).toBe(false);
      expect(applyToControl(control, LogicalAction.CursorDown)).toBe(false);
    }
  });

  it("ne revendique pas une case à cocher ni un bouton", () => {
    for (const tag of [
      { tagName: "INPUT", type: "checkbox" },
      { tagName: "INPUT", type: "radio" },
      { tagName: "BUTTON" },
      { tagName: "TEXTAREA" },
    ]) {
      expect(applyToControl(tag, LogicalAction.CursorLeft)).toBe(false);
      expect(applyToControl(tag, LogicalAction.CursorUp)).toBe(false);
    }
  });

  it("ne revendique aucune action hors des quatre directions", () => {
    const control = sliderDouble(5);
    for (const action of [
      LogicalAction.Confirm,
      LogicalAction.Cancel,
      LogicalAction.ZoomIn,
      LogicalAction.OpenCombatMenu,
    ]) {
      expect(applyToControl(control, action)).toBe(false);
    }
    expect(control.value).toBe("5");
  });

  it("ne lève pas sur une cible absente ou sans `tagName`", () => {
    expect(applyToControl(null, LogicalAction.CursorLeft)).toBe(false);
    expect(applyToControl(undefined, LogicalAction.CursorLeft)).toBe(false);
    expect(applyToControl({}, LogicalAction.CursorLeft)).toBe(false);
    expect(applyToControl({ tagName: 42 }, LogicalAction.CursorLeft)).toBe(false);
  });
});

describe("directionalScore", () => {
  // La carte de camp du plan 228 : un bouton d'équipe large, l'icône ✏️ collée à sa droite, et un
  // bouton de difficulté sur la rangée du dessus dont le centre tombe à droite de celui de l'équipe.
  const teamButton = { left: 0, right: 300, top: 100, bottom: 140 };
  const editIcon = { left: 304, right: 344, top: 100, bottom: 140 };
  const rowAboveButton = { left: 160, right: 240, top: 40, bottom: 80 };

  it("préfère le voisin collé à droite d'un contrôle large au bouton de la rangée du dessus", () => {
    const toEditIcon = directionalScore(teamButton, editIcon, "right");
    const toRowAbove = directionalScore(teamButton, rowAboveButton, "right");
    expect(toEditIcon).toBe(4);
    expect(toRowAbove).toBe(20 * 2 + 60 * 1.5);
  });

  it("revient sur le contrôle large par ←, et non sur la rangée du dessus", () => {
    expect(directionalScore(editIcon, teamButton, "left")).toBe(4);
    expect(directionalScore(editIcon, rowAboveButton, "left")).toBe(64 + 20 * 2 + 60 * 1.5);
  });

  it("écarte un candidat dont le centre n'est pas dans la direction pressée", () => {
    expect(directionalScore(editIcon, teamButton, "right")).toBeNull();
    expect(directionalScore(teamButton, editIcon, "left")).toBeNull();
    expect(directionalScore(rowAboveButton, teamButton, "up")).toBeNull();
    expect(directionalScore(teamButton, rowAboveButton, "down")).toBeNull();
  });

  it("écarte un candidat aligné sur le centre, ni d'un côté ni de l'autre", () => {
    const sameCentre = { left: 100, right: 200, top: 0, bottom: 240 };
    expect(directionalScore(teamButton, sameCentre, "right")).toBeNull();
    expect(directionalScore(teamButton, sameCentre, "left")).toBeNull();
  });

  it("compte une distance nulle entre deux contrôles qui se chevauchent sur l'axe", () => {
    const overlapping = { left: 250, right: 350, top: 100, bottom: 140 };
    expect(directionalScore(teamButton, overlapping, "right")).toBe(0);
  });

  it("mesure la verticale bord à bord, le décalage des centres pesant ×1,5", () => {
    expect(directionalScore(teamButton, rowAboveButton, "up")).toBe(20 + 50 * 1.5);
    expect(directionalScore(rowAboveButton, teamButton, "down")).toBe(20 + 50 * 1.5);
  });

  it("préfère, parmi deux contrôles qui recouvrent celui qu'on quitte, le plus en face", () => {
    const facing = { left: 120, right: 180, top: 160, bottom: 200 };
    const atTheEdge = { left: 0, right: 60, top: 150, bottom: 200 };
    const toFacing = directionalScore(teamButton, facing, "down");
    const toEdge = directionalScore(teamButton, atTheEdge, "down");
    expect(toFacing).toBe(20);
    expect(toEdge).toBe(10 + 120 * 1.5);
  });

  it("pénalise ×2 l'écart transverse entre deux colonnes disjointes", () => {
    const sideColumn = { left: 400, right: 480, top: 40, bottom: 80 };
    expect(directionalScore(teamButton, sideColumn, "up")).toBe(20 + 100 * 2 + 290 * 1.5);
  });

  describe("un contrôle posé dans un autre", () => {
    const card = { left: 0, right: 180, top: 100, bottom: 250 };
    const cross = { left: 148, right: 176, top: 104, bottom: 132 };
    const nextCard = { left: 196, right: 376, top: 100, bottom: 250 };
    const topBar = { left: 40, right: 140, top: 50, bottom: 90 };

    it("s'atteint par ↑ avant la rangée du dessus, et ↓ ramène sur la carte", () => {
      expect(directionalScore(card, cross, "up")).toBe(0);
      expect(directionalScore(card, topBar, "up")).toBeGreaterThan(0);
      expect(directionalScore(cross, card, "down")).toBe(0);
      expect(directionalScore(cross, card, "up")).toBeNull();
    });

    it("ne s'interpose pas entre deux cartes voisines", () => {
      expect(directionalScore(card, cross, "right")).toBeGreaterThan(
        directionalScore(card, nextCard, "right") ?? Number.POSITIVE_INFINITY,
      );
    });
  });
});

describe("nearestInDirection — une grille dont des cases sont grisées", () => {
  // Le choix d'un Pokemon : une rangée de cases, les filtres juste au-dessus. Les cases grisées ne
  // sont pas candidates, d'où un trou de deux cases entre `first` et `afterGap`.
  const cell = (column: number, row = 0) => ({
    left: column * 104,
    right: column * 104 + 96,
    top: 100 + row * 124,
    bottom: 216 + row * 124,
  });
  const inGrid = (name: string, column: number, row = 0) => ({
    name,
    box: cell(column, row),
    sharesGrid: true,
    comesLast: false,
  });
  const filter = (name: string, left: number) => ({
    name,
    box: { left, right: left + 60, top: 60, bottom: 92 },
    sharesGrid: false,
    comesLast: false,
  });
  const first = inGrid("first", 0);
  const afterGap = inGrid("afterGap", 3);
  const last = inGrid("last", 4);
  const nextRow = inGrid("nextRow", 1, 1);
  const filters = [
    filter("filterLeft", 68),
    filter("filterMiddle", 200),
    filter("filterRight", 480),
  ];
  const everything = [first, afterGap, last, nextRow, ...filters];
  const target = (from: (typeof everything)[number], direction: "up" | "down" | "left" | "right") =>
    nearestInDirection(
      from.box,
      everything.filter((candidate) => candidate !== from),
      direction,
    )?.name;

  it("passe par-dessus les cases grisées, à gauche comme à droite", () => {
    expect(target(afterGap, "left")).toBe("first");
    expect(target(first, "right")).toBe("afterGap");
  });

  it("va de proche en proche quand la case voisine est libre", () => {
    expect(target(afterGap, "right")).toBe("last");
    expect(target(last, "left")).toBe("afterGap");
  });

  it("quitte la grille quand la rangée n'a plus de case libre de ce côté", () => {
    expect(target(last, "right")).toBe("filterRight");
  });

  it("laisse la verticale et les contrôles hors grille au plus proche", () => {
    expect(target(afterGap, "up")).toBe("filterMiddle");
    const outside = everything.map((candidate) => ({ ...candidate, sharesGrid: false }));
    expect(nearestInDirection(afterGap.box, outside.slice(2), "left")?.name).toBe("filterMiddle");
  });
});

describe("nearestInDirection, un bouton collé au bas d'une liste qui défile", () => {
  // « Fermer » couvre le bas du panneau : le reste de la liste est derrière lui, ou plus bas encore.
  const row = (name: string, top: number) => ({
    name,
    box: { left: 10, right: 500, top, bottom: top + 45 },
    sharesGrid: false,
    comesLast: false,
  });
  const close = {
    name: "close",
    box: { left: 10, right: 500, top: 210, bottom: 240 },
    sharesGrid: false,
    comesLast: true,
  };
  const visible = row("visible", 160);
  const below = row("below", 260);

  it("finit la liste avant de s'arrêter sur lui", () => {
    expect(nearestInDirection(visible.box, [close, below], "down")?.name).toBe("below");
    expect(
      nearestInDirection(below.box, [visible, { ...close, box: row("", 310).box }], "down")?.name,
    ).toBe("close");
  });

  it("remonte de lui vers la ligne la plus proche", () => {
    expect(nearestInDirection(close.box, [visible, row("top", 20)], "up")?.name).toBe("visible");
  });
});
