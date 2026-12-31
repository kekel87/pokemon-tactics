import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Page Object de la modale du menu de combat (plan 187) et de son bouton tactile `☰`.
 *
 * Ce n'est **pas** une pause : le combat continue de tourner derrière la surcouche. Rien n'est donc à
 * « reprendre » côté moteur, et le seul état qu'un test peut juger est celui du DOM — d'où un POM
 * réduit à ses locators et à ses deux façons d'ouvrir.
 *
 * `dialog` est ciblé par `data-testid` parce que la modale n'a pas de rôle accessible propre : c'est
 * un `<dialog>` sans `aria-label`, dont le seul texte est celui de son niveau courant. Les entrées,
 * elles, sont des `<button>` — mais visées par testid plutôt que par leur libellé FR, pour que le
 * contrat de test survive à une reformulation i18n (« Abandonner » a déjà changé de sens en cours de
 * plan).
 */
export class CombatMenuOverlay {
  /** La modale elle-même. Détachée à la fermeture → `toHaveCount(0)` est l'assertion « fermé ». */
  readonly dialog: Locator;
  /** Entrée tactile de la rangée haut-droite, entre le plein écran et le journal. */
  readonly openButton: Locator;
  /** Titre du niveau racine (`combatMenu.title`). Absent des niveaux Paramètres / Contrôles, qui
   *  portent déjà le leur. */
  readonly title: Locator;
  readonly resume: Locator;
  readonly settings: Locator;
  readonly restart: Locator;
  readonly abandon: Locator;
  /**
   * « Quitter » — présent **seulement là où une sauvegarde de reprise existe**, donc jamais dans le
   * studio sandbox. `toHaveCount(0)` y est une assertion, pas un raté.
   */
  readonly quit: Locator;
  readonly confirm: Locator;
  readonly confirmCancel: Locator;
  /**
   * Pastille « le temps continue » (plan 202) — en tête de liste, **seulement en ligne** : le menu
   * n'est pas une pause (#819) et il grignote désormais du temps mesuré. `toHaveCount(0)` est donc
   * l'assertion d'une partie locale, où aucun chronomètre ne tourne.
   */
  readonly clockWarning: Locator;
  /** Titre du panneau des Paramètres, monté tel quel dans la modale (extraction du plan 187). */
  readonly settingsTitle: Locator;
  /** Titre du panneau des Contrôles, un niveau plus profond. */
  readonly controlsTitle: Locator;
  /** Bascule FR / EN du panneau des Paramètres — proposée en combat depuis le plan 221. */
  readonly languageToggle: Locator;

  constructor(private readonly page: Page) {
    this.dialog = page.getByTestId("combat-menu");
    this.openButton = page.getByTestId("combat-menu-button");
    this.title = page.getByRole("heading", { name: "Menu de combat" });
    this.resume = page.getByTestId("combat-menu-resume");
    this.settings = page.getByTestId("combat-menu-settings");
    this.restart = page.getByTestId("combat-menu-restart");
    this.abandon = page.getByTestId("combat-menu-abandon");
    this.quit = page.getByTestId("combat-menu-quit");
    this.confirm = page.getByTestId("combat-menu-confirm");
    this.confirmCancel = page.getByTestId("combat-menu-confirm-cancel");
    this.clockWarning = page.getByTestId("combat-menu-clock-warning");
    this.settingsTitle = page.getByRole("heading", { name: "Paramètres" });
    this.controlsTitle = page.getByRole("heading", { name: "Contrôles" });
    this.languageToggle = page.getByTestId("setting-language");
  }

  /**
   * Passe de FR à EN par le menu (plan 221) puis le referme : `Échap` dépile les Paramètres,
   * « Reprendre » ferme. Les libellés visés ensuite sont donc anglais.
   */
  async switchLanguage(): Promise<void> {
    await this.openByButton();
    await this.settings.click();
    await expect(this.settingsTitle).toBeVisible();
    await this.page.getByTestId("settings-tab-general").click();
    await this.languageToggle.click();
    await expect(this.languageToggle).toHaveText("EN");
    await this.page.keyboard.press("Escape");
    await this.resume.click();
    await expect(this.dialog).toHaveCount(0);
  }

  /**
   * « Confirmer » n'accepte pas un appui dans l'instant où il s'affiche : on le rejoue jusqu'à la fermeture.
   * `force` : sinon Playwright attend deux images de suite, plus de 500 ms à trois joueurs sans carte graphique.
   */
  async confirmChoice(): Promise<void> {
    await expect(async () => {
      if ((await this.confirm.count()) > 0) {
        await this.confirm.click({ timeout: 500, force: true });
      }
      await expect(this.dialog).toHaveCount(0, { timeout: 200 });
    }).toPass({ timeout: 10_000 });
  }

  /** Le reste d'un double toucher sur « Abandonner », là où « Confirmer » apparaît sous le doigt. */
  async hammerAbandon(): Promise<void> {
    await this.page.evaluate(() => {
      const press = (testId: string): void =>
        document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)?.click();
      press("combat-menu-abandon");
      press("combat-menu-confirm");
      press("combat-menu-confirm");
    });
  }

  /** Ouvrir au doigt / à la souris. La seule entrée qui n'annule jamais rien du tour en cours. */
  async openByButton(): Promise<void> {
    await this.openButton.click();
  }

  /**
   * Ouvrir par `Échap`. Ne marche **qu'au menu d'actions racine** (ou plateau au repos) : ailleurs la
   * touche remonte d'un cran dans le flux du tour, et c'est exactement ce que les tests de
   * non-régression vérifient.
   */
  async openByEscape(): Promise<void> {
    await this.page.keyboard.press("Escape");
  }
}
