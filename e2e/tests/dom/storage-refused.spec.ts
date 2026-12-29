import { expect, test } from "../../fixtures";
import { CombatScene } from "../../pages/CombatScene";
import {
  connectPad,
  focusedTestId,
  PadButton,
  tapPadButton,
  withFakeGamepad,
} from "../../pages/gamepad";
import { MainMenu } from "../../pages/MainMenu";
import { BattleModeScreen, SettingsScreen, TeamSelectScreen } from "../../pages/screens";
import { MyTeamsScreen, TeamEditScreen } from "../../pages/teamBuilder";

// Un navigateur peut refuser le stockage dès le chargement (cookies bloqués) : le jeu s'ouvre quand
// même, garde tout en mémoire le temps de la page, et le menu dit que rien ne sera enregistré.

test("stockage refusé à l'accès : le jeu se joue, et ne dit jamais « sauvegardé »", async ({
  page,
}) => {
  await withFakeGamepad(page);
  await page.addInitScript(() => {
    for (const name of ["localStorage", "sessionStorage", "indexedDB"]) {
      Object.defineProperty(window, name, {
        get: () => {
          throw new DOMException("denied", "SecurityError");
        },
      });
    }
  });
  const menu = new MainMenu(page);
  const settings = new SettingsScreen(page);
  const mode = new BattleModeScreen(page);
  const myTeams = new MyTeamsScreen(page);
  const teamEdit = new TeamEditScreen(page);
  const teamSelect = new TeamSelectScreen(page);
  const scene = new CombatScene(page);
  const notice = page.getByTestId("storage-notice");

  await menu.goto();
  await expect(notice).toContainText("Ton navigateur refuse d'enregistrer.");

  // La manette atteint la croix, la ferme, et garde un point de départ dans le menu.
  await connectPad(page);
  await tapPadButton(page, PadButton.DpadDown);
  expect(await focusedTestId(page)).toBe("storage-notice-close");
  await tapPadButton(page, PadButton.A);
  await expect(notice).toHaveCount(0);
  await expect(menu.combat).toBeFocused();

  await menu.settings.click();
  await settings.combatTab.click();
  await settings.combatSpeedToggle.click();
  await expect(settings.combatSpeedToggle).toHaveText(/instantanée/i);
  await settings.back.click();
  await expect(menu.settings).toBeVisible();
  await expect(notice).toHaveCount(0);

  await menu.openTeamBuilder();
  await myTeams.newTeam.click();
  await teamEdit.nameInput.fill("Sans mémoire");
  await expect(page.getByTestId("team-save-state")).toHaveText("Pas enregistrée");
  await teamEdit.back.click();
  await expect(myTeams.card("Sans mémoire")).toBeVisible();

  await myTeams.back.click();
  await mode.local.click();
  await teamSelect.giveSlotToAi();
  await teamSelect.launch.click();
  await scene.waitReady();
  await expect
    .poll(() => scene.countByName("pokemon_plane"), { timeout: 15_000 })
    .toBeGreaterThanOrEqual(2);
});

test("stockage qui refuse seulement d'écrire : même avis, l'ancien se lit encore", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("pt-lang", "en");
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await new MainMenu(page).goto();

  await expect(page.getByTestId("storage-notice")).toContainText("Your browser refuses to save.");
});

test("stockage normal : aucun avis, aucune clé de plus", async ({ page }) => {
  const menu = new MainMenu(page);
  await menu.goto();

  await expect(menu.settings).toBeVisible();
  await expect(page.getByTestId("storage-notice")).toHaveCount(0);
  expect(await page.evaluate(() => Object.keys(localStorage).sort())).toEqual([
    "pt-last-screen",
    "pt-settings",
  ]);
});
