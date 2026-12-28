import { expect, test } from "../../fixtures";
import { MapEditor } from "../../pages/map-editor";

/**
 * L'éditeur de cartes (plan 344), du premier cube au combat d'essai. Un seul parcours : chaque étape
 * a besoin de la carte que la précédente a laissée.
 */
test("éditeur : bâtir une carte, l'enregistrer, la rouvrir et l'essayer", async ({
  page,
  combatMenu,
  placement,
}) => {
  const editor = new MapEditor(page);
  await editor.open();

  await test.step("poser, supprimer, annuler", async () => {
    await editor.choose("map-block-rock");
    await editor.drag({ x: 3, y: 5 }, { x: 5, y: 5 });
    // Glisser pose une rangée, jamais une tour.
    for (const x of [3, 4, 5]) {
      expect(await editor.pile({ x, y: 5 })).toEqual(["grass", "rock"]);
    }
    await editor.drag({ x: 5, y: 5 }, { x: 5, y: 5 }, "right");
    expect(await editor.pile({ x: 5, y: 5 })).toEqual(["grass"]);
    await editor.undo.click();
    expect(await editor.pile({ x: 5, y: 5 })).toEqual(["grass", "rock"]);
    await page.keyboard.press("Control+y");
    expect(await editor.pile({ x: 5, y: 5 })).toEqual(["grass"]);
    await page.keyboard.press("Control+z");
    expect(await editor.pile({ x: 5, y: 5 })).toEqual(["grass", "rock"]);
  });

  await test.step("varier les sols : allumé sur une carte neuve, un geste comme un autre", async () => {
    const vary = page.getByTestId("map-vary-ground");
    await expect(vary).toHaveAttribute("aria-pressed", "true");
    await vary.press("Enter");
    await expect(vary).toHaveAttribute("aria-pressed", "false");
    await expect(vary).toBeFocused();
    await editor.undo.click();
    await expect(vary).toHaveAttribute("aria-pressed", "true");
  });

  await test.step("chercher un bloc, puis tirer une zone d'un seul geste", async () => {
    await page.getByTestId("map-search").fill("PAVE");
    await expect(page.getByTestId("map-block-paving")).toBeVisible();
    await expect(page.getByTestId("map-block-rock")).toBeHidden();
    await editor.choose("map-block-paving");
    await editor.choose("map-area-square");
    await editor.drag({ x: 7, y: 6 }, { x: 9, y: 8 });
    for (const y of [6, 7, 8]) {
      expect(await editor.pile({ x: 8, y })).toEqual(["grass", "paving"]);
    }
    await editor.undo.click();
    expect(await editor.pile({ x: 7, y: 6 })).toEqual(["grass"]);
    expect(await editor.pile({ x: 9, y: 8 })).toEqual(["grass"]);
    await editor.choose("map-area-cell");
  });

  await test.step("le vérificateur retient l'essai jusqu'aux deux départs", async () => {
    await expect(editor.tryMap).toBeDisabled();
    await editor.choose("map-mode-spawns");
    await editor.drag({ x: 3, y: 0 }, { x: 8, y: 0 });
    await expect(editor.errors).toContainText("2");
    await expect(editor.tryMap).toBeDisabled();
    await editor.choose("map-team-2");
    await editor.drag({ x: 3, y: 11 }, { x: 8, y: 11 });
    await expect(editor.errors).toHaveCount(0);
    await expect(editor.tryMap).toBeEnabled();
  });

  await test.step("enregistrer, recharger la page, retrouver la carte", async () => {
    await editor.name.fill("Falaise");
    await editor.save.click();
    await expect(editor.saveState).toHaveText("Enregistrée");
    await editor.open();
    await expect(editor.name).toHaveValue("Falaise");
    await expect(page.getByTestId("map-vary-ground")).toHaveAttribute("aria-pressed", "true");
    expect(await editor.pile({ x: 4, y: 5 })).toEqual(["grass", "rock"]);
  });

  await test.step("essayer, puis revenir à la même carte", async () => {
    await editor.tryMap.click();
    await expect(placement.instruction).toBeVisible({ timeout: 30_000 });
    await combatMenu.openByButton();
    await combatMenu.quit.click();
    await combatMenu.confirmChoice();
    await expect(editor.name).toHaveValue("Falaise");
    await expect(editor.saveState).toHaveText("Enregistrée");
  });
});

test.describe("sur un petit téléphone", () => {
  test.use({ viewport: { width: 568, height: 320 }, hasTouch: true });

  test("éditeur : le nom, « Essayer » et la rotation restent à portée", async ({ page }) => {
    const editor = new MapEditor(page);
    await editor.open();
    await expect(editor.tryMap).toBeInViewport({ ratio: 1 });
    expect((await editor.name.boundingBox())?.width).toBeGreaterThan(60);
    await expect(editor.hint).toBeHidden();
    await expect(editor.turnLeft).toBeInViewport({ ratio: 1 });
  });
});

test("éditeur : changer la taille, prévenu d'une perte, d'une seule étape", async ({ page }) => {
  const editor = new MapEditor(page);
  await editor.open();
  await editor.choose("map-block-rock");
  await editor.drag({ x: 0, y: 3 }, { x: 0, y: 3 });

  await editor.choose("map-resize");
  await editor.choose("map-resize-add-west");
  await editor.choose("map-resize-add-north");
  await expect(page.getByTestId("map-resize-loss")).toBeHidden();
  await editor.choose("map-resize-apply");
  expect(await editor.size()).toBe("13x13");
  expect(await editor.pile({ x: 1, y: 4 })).toEqual(["grass", "rock"]);
  await page.keyboard.press("Control+z");
  expect(await editor.size()).toBe("12x12");

  await editor.choose("map-resize");
  await editor.choose("map-resize-cut-west");
  await expect(page.getByTestId("map-resize-loss")).toContainText("12");
  await editor.choose("map-resize-apply");
  expect(await editor.size()).toBe("11x12");
});

test("éditeur : la grille ne clignote pas quand on pose un bloc", async ({ page }) => {
  const editor = new MapEditor(page);
  await editor.open();
  await editor.choose("map-block-rock");
  // Le fantôme s'efface pendant l'appui, une case ; la grille entière en couvre plusieurs fois plus.
  expect(await editor.strayShareWhileClicking({ x: 3, y: 5 })).toBeLessThan(0.007);
});

test("éditeur : couper la musique garde le réglage", async ({ page }) => {
  const editor = new MapEditor(page);
  await editor.open();
  await editor.mute.click();
  await expect(editor.mute).toHaveAccessibleName(/^Remettre/);
  await editor.open();
  await expect(editor.mute).toHaveAccessibleName(/^Remettre/);
});
