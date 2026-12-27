import { expect, test } from "../../fixtures";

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
  await adventureMap.advanceUntil("Pierre Rochard");
  await adventureMap.closeDialogue();
  await adventureMap.openPlaceMenu();

  await expect(adventureMap.placeEntry("Centre Pokémon")).toBeVisible();
  await expect(adventureMap.placeEntry("Ligue Pokémon")).toHaveCount(0);
});

test("§6.2 Aventure première Ligue : le Méga-Anneau survit à une page fermée, puis une gemme se ramasse", async ({
  adventureMap,
}) => {
  await adventureMap.openSave("apres-ligue");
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

  test("les quatre fossiles de Galar tiennent dans l'écran, sans couvrir la question", async ({
    adventureMap,
  }) => {
    await adventureMap.openSave("galar-maitre");
    await adventureMap.continueFrom("galar-route-6-3");
    await adventureMap.advanceUntil("Pierre Rochard");
    await adventureMap.closeDialogue();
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
