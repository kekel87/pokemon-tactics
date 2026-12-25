import type { Page } from "@playwright/test";
import { expect, test } from "../../fixtures";
import { MEGA_EVOLUTION } from "../../fixtures/sandbox-configs";
import { InfoPanel } from "../../pages/combatHud";
import { connectPad, PadButton, tapPadButton, withFakeGamepad } from "../../pages/gamepad";

// Méga-Évolution (plan 318), pilotée à travers le renderer. Les règles sont couvertes par le core ;
// ici, ce que le joueur voit : l'entrée, l'aperçu, la fiche, la frise, le journal, la raison du refus.

/** Plancher tactile du projet (`--target-min` sous `pointer: coarse`). */
const TOUCH_FLOOR = 30;

const megaEntry = (page: Page) => page.getByTestId("action-mega");
const megaLog = (page: Page) =>
  page.getByTestId("battle-log-entry").filter({ hasText: "méga-évolue en" });
const attack = (page: Page) => page.getByRole("button", { name: "Attaque", exact: true });

/** Le studio entoure la scène de ses réglages : la fenêtre grandit d'autant, pour que ce soit la scène
 *  qui ait la taille de l'écran visé, comme en vraie partie. */
async function growStageTo(page: Page, screen: { width: number; height: number }): Promise<void> {
  await expect(async () => {
    const stage = await page.locator("#game-stage").boundingBox();
    const viewport = page.viewportSize();
    if (!stage || !viewport) {
      throw new Error("scène absente");
    }
    await page.setViewportSize({
      width: Math.round(viewport.width + screen.width - stage.width),
      height: Math.round(viewport.height + screen.height - stage.height),
    });
    const grown = await page.locator("#game-stage").boundingBox();
    expect(Math.abs((grown?.width ?? 0) - screen.width)).toBeLessThanOrEqual(2);
    expect(Math.abs((grown?.height ?? 0) - screen.height)).toBeLessThanOrEqual(2);
  }).toPass({ timeout: 10_000 });
}

test("Méga-Dracaufeu Y : aperçu, transformation, tour gardé, puis refus expliqué au coéquipier", async ({
  page,
  bootSandbox,
}) => {
  const scene = await bootSandbox(MEGA_EVOLUTION);
  const info = new InfoPanel(page);
  const hpBefore = await info.hpText.textContent();

  await megaEntry(page).click();
  await expect(page.getByTestId("mega-preview-name")).toHaveText("Méga-Dracaufeu Y");
  await expect(page.getByTestId("mega-preview-ability")).toContainText("Sécheresse");
  await page.getByTestId("mega-cancel").click();
  await expect(attack(page)).toBeVisible();
  await expect(megaLog(page)).toHaveCount(0);

  await megaEntry(page).click();
  await page.getByTestId("mega-confirm").click();
  await expect(megaLog(page)).toHaveText(/^Dracaufeu méga-évolue en Méga-Dracaufeu Y/);

  // Le tour est intact, la fiche et la frise portent la Méga, les PV n'ont pas bougé.
  await expect(attack(page)).toBeEnabled();
  await expect(info.name).toHaveText("Méga-Dracaufeu Y");
  await expect(info.panel.getByTestId("info-panel-mega")).toBeVisible();
  await expect(info.hpText).toHaveText(hpBefore ?? "");
  await expect(page.getByTestId("timeline-mega").first()).toBeAttached();

  // Le journal la nomme comme la fiche.
  await scene.castMoveNamed("Lance-Flammes", 1, 2);
  await expect(
    page.getByTestId("battle-log-entry").filter({ hasText: "utilise Lance-Flammes" }),
  ).toHaveText(/^Méga-Dracaufeu Y utilise/);

  await scene.endTurn();
  await expect(info.name).toHaveText("Mysdibule");
  await expect(megaEntry(page)).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByTestId("action-mega-reason")).toHaveText("Déjà utilisée par l'équipe");
  await megaEntry(page).click({ force: true });
  await expect(page.getByTestId("mega-preview")).toHaveCount(0);
});

test("au clavier : les flèches mènent à la Méga, Échap recule, Entrée confirme", async ({
  page,
  bootSandbox,
}) => {
  await bootSandbox(MEGA_EVOLUTION);
  await expect(attack(page)).toBeEnabled();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("button", { name: "Déplacement", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(attack(page)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(megaEntry(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("mega-confirm")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(attack(page)).toBeVisible();

  await megaEntry(page).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(megaLog(page)).toHaveCount(1);
});

test("à la manette : croix, A pour ouvrir, B pour reculer, A pour confirmer", async ({
  page,
  bootSandbox,
}) => {
  await withFakeGamepad(page);
  await bootSandbox(MEGA_EVOLUTION);
  await expect(attack(page)).toBeEnabled();
  await connectPad(page);
  const reachMega = async () => {
    await expect(async () => {
      await tapPadButton(page, PadButton.DpadDown);
      await expect(megaEntry(page)).toBeFocused({ timeout: 200 });
    }).toPass();
  };
  await reachMega();
  await tapPadButton(page, PadButton.A);
  await expect(page.getByTestId("mega-preview")).toBeVisible();
  await tapPadButton(page, PadButton.B);
  await expect(page.getByTestId("mega-preview")).toHaveCount(0);
  await reachMega();
  await tapPadButton(page, PadButton.A);
  await expect(page.getByTestId("mega-confirm")).toBeFocused();
  await tapPadButton(page, PadButton.A);
  await expect(megaLog(page)).toHaveCount(1);
});

test.describe("au doigt", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 851, height: 393 } });

  test("l'aperçu tient dans la scène et ses boutons se tapent, du petit téléphone à la 4K", async ({
    page,
    bootSandbox,
  }) => {
    await bootSandbox(MEGA_EVOLUTION);
    await megaEntry(page).tap();
    for (const viewport of [
      { width: 568, height: 320 },
      { width: 667, height: 375 },
      { width: 1024, height: 768 },
      { width: 1920, height: 1080 },
      { width: 2560, height: 1440 },
    ]) {
      await growStageTo(page, viewport);
      await expect(async () => {
        const stage = await page.locator("#game-stage").boundingBox();
        const preview = await page.getByTestId("mega-preview").boundingBox();
        const confirm = await page.getByTestId("mega-confirm").boundingBox();
        const cancel = await page.getByTestId("mega-cancel").boundingBox();
        if (!stage || !preview || !confirm || !cancel) {
          throw new Error("aperçu ou scène absents");
        }
        const label = `${viewport.width}x${viewport.height}`;
        expect(preview.y, label).toBeGreaterThanOrEqual(stage.y);
        expect(cancel.y + cancel.height, label).toBeLessThanOrEqual(stage.y + stage.height);
        expect(confirm.height, label).toBeGreaterThanOrEqual(TOUCH_FLOOR);
        expect(cancel.height, label).toBeGreaterThanOrEqual(TOUCH_FLOOR);
      }).toPass({ timeout: 5000 });
    }
    await page.getByTestId("mega-confirm").tap();
    await expect(megaLog(page)).toHaveCount(1);
  });
});
