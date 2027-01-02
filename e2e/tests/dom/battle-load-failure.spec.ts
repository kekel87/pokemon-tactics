import { expect, test } from "../../fixtures";
import { AppShell } from "../../pages/app-shell";
import { BattleResumeStore } from "../../pages/battle-resume";
import { MainMenu } from "../../pages/MainMenu";
import { BattleModeScreen, TeamSelectScreen } from "../../pages/screens";

// Un combat dont les sprites n'arrivent pas rend la main au menu avec la raison, au lieu de rester sous
// le voile. À la reprise, la sauvegarde survit : c'est le réseau qui a lâché, pas elle.

const SPRITE_FILES = "**/sprites-dex-*.bin?v=*";

test("sprites injoignables : retour au menu avec un message, puis combat et reprise une fois le réseau revenu", async ({
  page,
}) => {
  const menu = new MainMenu(page);
  const mode = new BattleModeScreen(page);
  const teams = new TeamSelectScreen(page);
  const store = new BattleResumeStore(page);
  const veil = page.getByTestId("loading-overlay");
  const loadError = page.getByTestId("load-error");
  const resume = page.getByRole("button", { name: /^Reprendre le combat/ });

  const launchBattle = async (): Promise<void> => {
    await menu.combat.click();
    await mode.local.click();
    await expect(teams.title).toBeVisible();
    await teams.pickRandomTeam();
    await expect(teams.launch).toBeEnabled();
    await teams.launch.click();
  };

  await menu.goto();
  await page.route(SPRITE_FILES, (route) => route.abort());
  await launchBattle();
  await expect(loadError).toHaveText(
    "Le combat n'a pas pu se charger. Vérifie ta connexion et réessaie.",
  );
  await expect(veil).toHaveCount(0);

  await page.unroute(SPRITE_FILES);
  await launchBattle();
  await expect.poll(() => store.actionCount(), { timeout: 30_000 }).toBeGreaterThanOrEqual(0);

  await new AppShell(page).reload();
  await page.route(SPRITE_FILES, (route) => route.abort());
  // Ce que le navigateur a gardé du premier combat suffirait à reprendre : ici, il ne reste rien.
  await page.evaluate(() => caches.delete("file-parts"));
  const saved = await store.raw();
  await resume.click();
  await expect(loadError).toBeVisible();
  await expect(veil).toHaveCount(0);
  expect(await store.raw()).toBe(saved);

  await page.unroute(SPRITE_FILES);
  await resume.click();
  await expect(page.getByTestId("combat-turn")).toBeVisible({ timeout: 30_000 });
  await expect(veil).toHaveCount(0);
});

test("sprites injoignables, mais déjà vus : le combat reprend avec ce que le navigateur a gardé", async ({
  page,
}) => {
  const menu = new MainMenu(page);
  const teams = new TeamSelectScreen(page);
  const store = new BattleResumeStore(page);

  await menu.goto();
  await menu.combat.click();
  await new BattleModeScreen(page).local.click();
  await teams.pickRandomTeam();
  await expect(teams.launch).toBeEnabled();
  await teams.launch.click();
  await expect.poll(() => store.actionCount(), { timeout: 30_000 }).toBeGreaterThanOrEqual(0);

  await new AppShell(page).reload();
  await page.route(SPRITE_FILES, (route) => route.abort());
  await page.getByRole("button", { name: /^Reprendre le combat/ }).click();

  await expect(page.getByTestId("combat-turn")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("load-error")).toHaveCount(0);
});
