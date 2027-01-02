import { expect, type Locator, type Page } from "@playwright/test";
import { MainMenu } from "./MainMenu";

/**
 * La carte du monde de l'Aventure, ouverte sur une sauvegarde de test (`?aventure=1&sauvegarde=`,
 * plan 259). Le menu du lieu de Red s'ouvre à la touche Tab ; le dialogue avance à Entrée.
 */
export class AdventureMap {
  readonly worldMap: Locator;
  readonly placeMenu: Locator;
  /** Le voyage au-dessus du planisphère ; un clic l'abrège. */
  readonly worldFlight: Locator;
  readonly dialogue: Locator;
  readonly nameInput: Locator;
  readonly panel: Locator;
  /** Les « Acheter » de la Boutique que l'argent de la partie permet. */
  readonly purchases: Locator;
  readonly focusedPurchase: Locator;
  readonly closePanel: Locator;
  /** Les places de l'équipe ; celle du Pokémon affiché porte `data-state="active"`. */
  readonly teamSlots: Locator;
  /** Le nom du Pokémon affiché : un clic l'échange contre `nicknameField`. */
  readonly shownName: Locator;
  readonly nicknameField: Locator;
  readonly favorite: Locator;
  /** Les cartes d'un choix entre Pokémon : starters, fossiles. */
  readonly choiceCards: Locator;
  /** Le nom du lieu où est Red. */
  readonly place: Locator;
  /** Le bouton du vélo ou de la monture, nommé par ce qu'il fera. */
  readonly ride: Locator;
  /** Les Repousses, Miel et Flûtes en cours d'effet, affichés sur la carte. */
  readonly activeLures: Locator;
  /** La fiche de l'objet choisi dans le Sac. */
  readonly bagSheet: Locator;
  /** Un combat monté : la file des tours n'existe que dans l'écran de combat. */
  readonly combatTimeline: Locator;

  constructor(private readonly page: Page) {
    this.worldMap = page.getByTestId("world-map-screen");
    this.worldFlight = page.getByTestId("world-flight");
    this.placeMenu = page.getByRole("menu");
    this.dialogue = page.getByTestId("adventure-dialogue");
    this.nameInput = this.dialogue.getByRole("textbox");
    this.panel = page.getByTestId("adventure-panel");
    this.purchases = page.locator('[data-testid="adv-shop-buy"]:enabled');
    this.focusedPurchase = page.locator('[data-testid="adv-shop-buy"]:focus');
    this.closePanel = page.getByTestId("adv-panel-close");
    this.teamSlots = page.getByTestId("adv-team-slot");
    this.shownName = page.getByTestId("adv-rename");
    this.nicknameField = page.getByTestId("adv-rename-field");
    this.favorite = page.getByTestId("adv-favorite");
    this.choiceCards = page.locator(".adv-choice-card");
    this.place = page.getByTestId("world-map-place");
    this.ride = page.getByTestId("world-map-ride");
    this.activeLures = page.getByTestId("adventure-lures");
    this.bagSheet = page.getByTestId("adventure-bag-sheet");
    this.combatTimeline = page.getByTestId("timeline");
  }

  /** Menu principal → « Aventure » sur la sauvegarde de test `save` → carte du monde prête. */
  async openSave(save: string): Promise<void> {
    const menu = new MainMenu(this.page);
    await menu.goto(`?aventure=1&sauvegarde=${save}`);
    await menu.adventure.click();
    await this.worldMap.waitFor();
  }

  /** Rouvre l'écran « Aventure » sur la partie en cours et rend son bouton « Nouvelle partie ». */
  async openNewGame(): Promise<Locator> {
    const menu = new MainMenu(this.page);
    await menu.goto("?aventure=1");
    await menu.adventure.click();
    return this.page.getByRole("button", { name: /^Nouvelle partie/ });
  }

  savedBadges(): Promise<number> {
    return this.page.evaluate(
      () => JSON.parse(localStorage.getItem("pt-adventure-save") ?? "{}").badges?.length ?? 0,
    );
  }

  /** Pose Red à l'étape `node` de la partie ouverte, puis la rouvre par « Continuer ». */
  async continueFrom(node: string): Promise<void> {
    await this.continueWith({ position: node });
  }

  /** Ajoute `count` objets `item` au Sac de la partie ouverte, puis la rouvre par « Continuer ». */
  async continueWithItem(item: string, count: number): Promise<void> {
    await this.continueWith({ bag: { [item]: count } });
  }

  private async continueWith(changes: Record<string, unknown>): Promise<void> {
    const menu = new MainMenu(this.page);
    // Carte refermée d'abord : à son ouverture, elle réécrit la partie par-dessus la retouche.
    await menu.goto("?aventure=1");
    await this.page.evaluate((patch) => {
      const key = "pt-adventure-save";
      const save = JSON.parse(localStorage.getItem(key) ?? "{}");
      localStorage.setItem(key, JSON.stringify({ ...save, ...patch }));
    }, changes);
    await menu.goto("?aventure=1");
    await menu.adventure.click();
    await this.page.getByRole("button", { name: /^Continuer/ }).click();
    await this.worldMap.waitFor();
  }

  /**
   * Ouvre le menu du lieu de Red (Tab). La scène Babylon se monte après l'écran : une touche pressée
   * trop tôt se perd, donc on la rejoue jusqu'à voir le menu (jamais un menu déjà ouvert refermé).
   */
  async openPlaceMenu(): Promise<void> {
    await expect(async () => {
      if (!(await this.placeMenu.isVisible())) {
        await this.page.keyboard.press("Tab");
      }
      await expect(this.placeMenu).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 20_000 });
  }

  /** Ouvre le menu du lieu distant `name`, le curseur mené jusqu'à lui par la flèche `key`. */
  async openDistantMenu(name: string, key: "ArrowLeft" | "ArrowRight"): Promise<void> {
    await expect(async () => {
      await this.page.keyboard.press(key);
      await this.openPlaceMenu();
      if (!(await this.placeMenu.innerText()).includes(name)) {
        await this.page.keyboard.press("Escape");
        await expect(this.placeMenu).toBeHidden({ timeout: 500 });
        throw new Error(`cursor not on ${name} yet`);
      }
    }).toPass({ timeout: 20_000, intervals: [0] });
  }

  async pressDown(): Promise<void> {
    await this.page.keyboard.press("ArrowDown");
  }

  placeEntry(name: string): Locator {
    return this.placeMenu.getByRole("menuitem", { name, exact: true });
  }

  /**
   * Entrée jusqu'à voir `text` dans le dialogue. Un bouton fraîchement posé n'accepte un appui
   * qu'après un court délai : on rejoue donc Entrée, sans jamais en presser un de plus une fois le
   * texte voulu affiché (ce qui sauterait la ligne).
   */
  async advanceUntil(text: string): Promise<void> {
    await expect(async () => {
      if (!(await this.dialogue.innerText()).includes(text)) {
        await this.page.keyboard.press("Enter");
      }
      await expect(this.dialogue).toContainText(text, { timeout: 500 });
    }).toPass({ timeout: 20_000 });
  }

  /** Un appui sur Entrée (passer une ligne). */
  async pressEnter(): Promise<void> {
    await this.page.keyboard.press("Enter");
  }

  /** Entrée jusqu'à la fermeture de la boîte de dialogue. */
  async closeDialogue(): Promise<void> {
    await expect(async () => {
      await this.page.keyboard.press("Enter");
      await expect(this.dialogue).toBeHidden({ timeout: 500 });
    }).toPass({ timeout: 20_000 });
  }

  /** La réglette d'une stat, dans l'éditeur d'un Pokémon. */
  statSlider(stat: string): Locator {
    return this.panel.locator(`[data-testid="pokemon-edit-sp-slider"][data-stat="${stat}"]`);
  }

  /** Écran `name` (Équipe, Sac…) par son bouton sur la carte. */
  async openMenuPanel(name: string): Promise<void> {
    await this.worldMap.getByRole("button", { name, exact: true }).click();
  }

  /** L'étiquette d'une région sur le planisphère. */
  regionOnWorldMap(name: string): Locator {
    return this.panel.getByRole("button", { name });
  }
}
