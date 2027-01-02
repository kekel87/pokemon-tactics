import { expect, test } from "../../fixtures";
import { connectPad, PadButton, tapPadButton, withFakeGamepad } from "../../pages/gamepad";

// Cahier §6.2 — l'Aventure jouable (plan 259), sur les sauvegardes de test `?sauvegarde=<nom>`.

test("§6.2 Aventure Carmin : le menu du lieu, Arène (arbre, sans combat) et Océane (combat)", async ({
  adventureMap,
  placement,
}) => {
  await adventureMap.openSave("carmin");
  await adventureMap.openPlaceMenu();

  for (const entry of ["Centre Pokémon", "Boutique", "Arène", "Monter à bord de l'Océane"]) {
    await expect(adventureMap.placeEntry(entry)).toBeVisible();
  }

  await adventureMap.placeEntry("Arène").click();
  await expect(adventureMap.dialogue).toContainText("Un petit arbre barre l'entrée de l'Arène");
  await adventureMap.advanceUntil("la CS Coupe");
  await adventureMap.closeDialogue();
  await expect(adventureMap.combatTimeline).toHaveCount(0);

  await adventureMap.openPlaceMenu();
  await adventureMap.placeEntry("Monter à bord de l'Océane").click();
  await expect(adventureMap.dialogue).toContainText("veut se battre");
  // Entrée tant que la boîte est ouverte, jusqu'au placement ; « Auto » lance le combat.
  await expect(async () => {
    await adventureMap.pressEnter();
    await expect(placement.auto).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 20_000 });
  await placement.auto.click();
  await expect(adventureMap.combatTimeline.first()).toBeAttached();
});

test("§6.2 Aventure Céladopole : la Boutique propose pierre, Fil de Liaison et Hyper Ball", async ({
  adventureMap,
}) => {
  await adventureMap.openSave("celadopole");
  await adventureMap.openPlaceMenu();
  await adventureMap.placeEntry("Boutique").click();

  await expect(adventureMap.panel).toContainText("Hyper Ball");
  await expect(adventureMap.panel).toContainText("Pierre Foudre");
  await expect(adventureMap.panel).toContainText("Fil de Liaison");
});

test("§6.2 Aventure Plateau Indigo : le menu du lieu propose la Ligue Pokémon", async ({
  adventureMap,
}) => {
  await adventureMap.openSave("ligue");
  await adventureMap.openPlaceMenu();

  await expect(adventureMap.placeEntry("Ligue Pokémon")).toBeVisible();
});

test("§6.2 Aventure après la Ligue : le menu ne propose plus la Ligue Pokémon", async ({
  adventureMap,
}) => {
  // La sauvegarde s'ouvre à Azuria : on prouve le menu du lieu, pas le trajet jusqu'à Cramois'Île.
  await adventureMap.openSave("apres-ligue");
  await adventureMap.openPlaceMenu();

  await expect(adventureMap.placeEntry("Centre Pokémon")).toBeVisible();
  await expect(adventureMap.placeEntry("Ligue Pokémon")).toHaveCount(0);
});

test("§6.2 Aventure troisième Ligue : le Méga-Anneau survit à une page fermée, puis une gemme se ramasse", async ({
  adventureMap,
}) => {
  await adventureMap.openSave("troisieme-ligue");
  await adventureMap.advanceUntil("serti d'une Gemme Sésame");

  // Page fermée avant le don : la scène reprend, là où Red se tient.
  await adventureMap.continueFrom("route-24-1");
  await adventureMap.advanceUntil("Tu obtiens le Méga-Anneau");
  await adventureMap.closeDialogue();

  await adventureMap.openPlaceMenu();
  await adventureMap.placeEntry("Ramasser la Méga-Gemme").click();
  await adventureMap.advanceUntil("Tu obtiens une Alakazamite");
  await adventureMap.closeDialogue();

  // La carte rouverte : ni second anneau, ni seconde gemme.
  await adventureMap.continueFrom("route-24-1");
  await adventureMap.openPlaceMenu();
  await expect(adventureMap.dialogue).toBeHidden();
  await expect(adventureMap.placeEntry("Chercher des Pokémon")).toBeVisible();
  await expect(adventureMap.placeEntry("Ramasser la Méga-Gemme")).toHaveCount(0);
});

test("§6.2 Aventure Permis de Vol : Red vole vers une ville, puis vers une autre région par le planisphère", async ({
  adventureMap,
}) => {
  await adventureMap.openSave("kanto-fini");
  await adventureMap.continueFrom("saffron-city");
  await adventureMap.openDistantMenu("Céladopole", "ArrowLeft");
  await adventureMap.placeEntry("Voler jusqu'ici").click();
  await expect(adventureMap.place).toHaveText("Céladopole");

  await adventureMap.openMenuPanel("Monde");
  await expect(adventureMap.panel).toContainText("Ligue gagnée");
  await adventureMap.regionOnWorldMap("Paldea").click();
  // Ni question au départ, ni scène à l'arrivée : l'accueil attend dans le menu de la ville.
  await adventureMap.worldFlight.click();
  await expect(adventureMap.place).toHaveText("Cuchalaga");
  await adventureMap.openPlaceMenu();
  await expect(adventureMap.dialogue).toBeHidden();
  await expect(adventureMap.placeEntry("Rendez-vous : Menzi")).toBeVisible();
});

test("§6.2 Aventure Permis de Vol : on ne s'envole pas d'une grotte vers une autre région", async ({
  adventureMap,
}) => {
  await adventureMap.openSave("kanto-fini");
  await adventureMap.continueFrom("victory-road-south");
  await adventureMap.openMenuPanel("Monde");
  await adventureMap.regionOnWorldMap("Johto").click();

  await expect(adventureMap.dialogue).toContainText("à ciel ouvert");
  await expect(adventureMap.worldFlight).toHaveCount(0);
});

test("§6.2 Aventure Permis de Vol : rien à voler avant le badge, ni planisphère avant la Ligue", async ({
  adventureMap,
}) => {
  await adventureMap.openSave("carmin");
  await adventureMap.openPlaceMenu();
  await expect(adventureMap.placeEntry("Centre Pokémon")).toBeVisible();
  await expect(adventureMap.worldMap.getByRole("button", { name: "Monde" })).toHaveCount(0);
});

test("§6.2 Aventure : le bouton de la monture dit ce qu'il fera, et la partie s'en souvient", async ({
  adventureMap,
}) => {
  await adventureMap.openSave("kanto-fini");
  await expect(adventureMap.ride).toHaveAccessibleName("Prendre le vélo");
  await adventureMap.ride.click();
  await expect(adventureMap.ride).toHaveAccessibleName("Descendre du vélo");

  await adventureMap.continueFrom("saffron-city");
  await expect(adventureMap.ride).toHaveAccessibleName("Descendre du vélo");
  await adventureMap.ride.click();
  await expect(adventureMap.ride).toHaveAccessibleName("Prendre le vélo");
});

test("§6.2 Aventure Sac : une Repousse utilisée quitte le Sac et s'affiche sur la carte", async ({
  adventureMap,
}) => {
  await adventureMap.openSave("kanto-fini");
  await adventureMap.continueWithItem("repel", 1);
  await expect(adventureMap.activeLures).toBeEmpty();

  await adventureMap.openMenuPanel("Sac");
  await adventureMap.panel.getByRole("button", { name: "Objets", exact: true }).click();
  await adventureMap.panel.getByRole("button", { name: /^Repousse/ }).click();
  await expect(adventureMap.bagSheet).toContainText("Tu en as 1.");
  await adventureMap.bagSheet.getByRole("button", { name: "Utiliser" }).click();
  await expect(adventureMap.bagSheet).not.toContainText("Tu en as 1.");
  await adventureMap.closePanel.click();

  await expect(adventureMap.activeLures).toContainText(/\d/);
});

test("§6.2 Aventure Pokédex : le panneau compte sur 151", async ({ adventureMap }) => {
  await adventureMap.openSave("azuria");
  await adventureMap.openMenuPanel("Pokédex");

  await expect(adventureMap.panel).toContainText(/\d+ vus, \d+ capturés sur 151/);
});

test("§6.2 Aventure Céladopole : le Manoir Céladon donne Évoli puis disparaît du menu", async ({
  adventureMap,
}) => {
  await adventureMap.openSave("celadopole");
  await adventureMap.openPlaceMenu();
  await adventureMap.placeEntry("Manoir Céladon").click();

  await expect(adventureMap.dialogue).toContainText("une Poké Ball attend sur une table");
  await adventureMap.advanceUntil("Évoli rejoint ton équipe");
  await adventureMap.closeDialogue();

  await adventureMap.openPlaceMenu();
  await expect(adventureMap.placeEntry("Boutique")).toBeVisible();
  await expect(adventureMap.placeEntry("Manoir Céladon")).toHaveCount(0);
});

test("§6.2 Aventure : marteler « Nouvelle partie » n'efface pas la partie en cours", async ({
  page,
  adventureMap,
}) => {
  await adventureMap.openSave("celadopole");
  const badges = await adventureMap.savedBadges();
  expect(badges).toBeGreaterThan(0);

  const newGame = await adventureMap.openNewGame();
  const box = await newGame.boundingBox();
  const [x, y] = [(box?.x ?? 0) + 20, (box?.y ?? 0) + (box?.height ?? 0) / 2];
  await page.mouse.click(x, y, { clickCount: 4 });
  // Le choix de la région, ouvert par un clic voulu : le double clic ne choisit pas ce qui apparaît dessous.
  const kanto = page.getByRole("button", { name: "Kanto", exact: true });
  await expect(async () => {
    await page.mouse.dblclick(x, y);
    await expect(kanto).toBeVisible({ timeout: 100 });
  }).toPass({ timeout: 5000 });
  await expect(adventureMap.worldMap).toHaveCount(0);
  expect(await adventureMap.savedBadges()).toBe(badges);

  await (await adventureMap.openNewGame()).focus();
  for (let repeat = 0; repeat < 30; repeat++) {
    await page.keyboard.down("Enter");
    await page.waitForTimeout(40);
  }
  await page.keyboard.up("Enter");
  await expect(adventureMap.worldMap).toHaveCount(0);
  expect(await adventureMap.savedBadges()).toBe(badges);
});

test.describe("§6.2 Aventure sur un petit téléphone", () => {
  test.use({ viewport: { width: 568, height: 320 }, hasTouch: true });

  test("la Boutique se descend aux flèches sans qu'un achat passe sous « Fermer »", async ({
    adventureMap,
  }) => {
    await adventureMap.openSave("celadopole");
    await adventureMap.openPlaceMenu();
    await adventureMap.placeEntry("Boutique").click();

    const purchases = await adventureMap.purchases.count();
    expect(purchases).toBeGreaterThan(5);
    for (let step = 1; step < purchases; step++) {
      await adventureMap.pressDown();
      const [focused, close] = [
        await adventureMap.focusedPurchase.boundingBox(),
        await adventureMap.closePanel.boundingBox(),
      ];
      expect((focused?.y ?? Number.NaN) + (focused?.height ?? 0)).toBeLessThanOrEqual(
        close?.y ?? 0,
      );
    }
  });

  test("à la manette, bas traverse les réglettes et B revient à l'Équipe sur le même Pokémon", async ({
    page,
    adventureMap,
  }) => {
    await withFakeGamepad(page);
    await adventureMap.openSave("kanto-fini");
    await connectPad(page);
    await adventureMap.openMenuPanel("Équipe");
    const third = adventureMap.teamSlots.nth(2);
    await third.click();
    const edit = adventureMap.panel.getByRole("button", { name: "Entraîner" });
    await edit.click();

    await adventureMap.statSlider("hp").focus();
    for (const stat of ["attack", "defense", "spAttack"]) {
      await tapPadButton(page, PadButton.DpadDown);
      await expect(adventureMap.statSlider(stat)).toBeFocused();
    }

    await tapPadButton(page, PadButton.B);
    await expect(edit).toBeFocused();
    await expect(third).toHaveAttribute("data-state", "active");
    await tapPadButton(page, PadButton.B);
    await expect(adventureMap.panel).toBeHidden();
  });

  test("les quatre fossiles de Galar tiennent dans l'écran, sans couvrir la question", async ({
    adventureMap,
  }) => {
    await adventureMap.openSave("galar-maitre");
    await adventureMap.continueFrom("galar-route-6-3");
    await adventureMap.openPlaceMenu();
    await adventureMap.placeEntry("Parler à la chercheuse").click();

    const cards = adventureMap.choiceCards;
    await expect(cards).toHaveCount(4);
    for (const card of await cards.all()) {
      await expect(card).toBeInViewport({ ratio: 1 });
      const [cardBox, dialogueBox] = [
        await card.boundingBox(),
        await adventureMap.dialogue.boundingBox(),
      ];
      expect((cardBox?.y ?? 0) + (cardBox?.height ?? 0)).toBeLessThanOrEqual(dialogueBox?.y ?? 0);
    }
  });
});

test("un surnom se donne depuis le nom du Pokémon, et s'efface en le vidant", async ({
  adventureMap,
}) => {
  await adventureMap.openSave("japon-fini");
  await adventureMap.openMenuPanel("Équipe");
  const { shownName, nicknameField, favorite, teamSlots } = adventureMap;

  await shownName.click();
  await nicknameField.fill("Brasier");
  await nicknameField.press("Enter");
  await expect(shownName).toHaveText("Brasier");
  await expect(teamSlots.first()).toContainText("Brasier");

  await shownName.click();
  await nicknameField.fill("Autre");
  await nicknameField.press("Escape");
  await expect(shownName).toHaveText("Brasier");

  await shownName.click();
  await nicknameField.fill("");
  await favorite.click();
  await expect(shownName).toHaveText("Dracaufeu");
  await expect(favorite).toHaveAttribute("aria-pressed", "true");
});
