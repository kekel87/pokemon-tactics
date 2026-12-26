import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../fixtures";
import { MainMenu } from "../../pages/MainMenu";
import { MyTeamsScreen, TeamEditScreen } from "../../pages/teamBuilder";

async function importTeam(page: Page, text: string): Promise<Locator> {
  const menu = new MainMenu(page);
  await menu.goto();
  await menu.openTeamBuilder();
  await new MyTeamsScreen(page).newTeam.click();
  await page.getByRole("button", { name: "⇄ Showdown" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Importer" }).click();
  await dialog.getByPlaceholder("Colle une équipe Showdown ici…").fill(text);
  await dialog.getByRole("button", { name: "Analyser et charger" }).click();
  return dialog;
}

test("import Showdown : l'erreur est en français et montre le texte collé tel quel", async ({
  page,
}) => {
  const dialog = await importTeam(page, "<b>Missingno</b>");
  await expect(dialog.getByRole("listitem")).toHaveText(["Pokémon inconnu : <b>Missingno</b>"]);
});

test("import Showdown : une équipe chargée en partie dit ce qui manque", async ({ page }) => {
  const dialog = await importTeam(page, "Pikachu @ Truc\n- Surf\n- Zorglub\n\nMissingno");
  await expect(dialog.getByRole("listitem")).toHaveText([
    "Objet inconnu : Truc",
    "Capacité inconnue : Zorglub",
    "Pokémon inconnu : Missingno",
  ]);
  await dialog.getByRole("button", { name: "Fermer" }).click();
  await expect(new TeamEditScreen(page).filledSlot("Pikachu")).toBeVisible();
});
