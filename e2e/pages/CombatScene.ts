import { expect, type Locator, type Page } from "@playwright/test";

interface MeshInfo {
  isVisible: boolean;
  isEnabled: boolean;
  renderingGroupId: number;
  position: { x: number; y: number; z: number };
  transparent: boolean;
}

interface MeshBounds {
  min: { x: number; y: number; z: number };
  max: { x: number; y: number; z: number };
}

/** On-screen box of a mesh (CSS px) — the only frame in which a screen-pinned HUD mesh (compass,
 *  rotation glyph) can be located or pressed. */
export interface MeshScreenBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Per-sprite animation/terrain snapshot from the read-only scene hook (§11 flying resting anim):
 *  the animation playing now, the resting pose it reverts to, its occupied tile and that terrain. */
interface SpriteState {
  pokemonId: string;
  animation: string;
  restingAnimation: string;
  tile: { x: number; y: number };
  terrain: string | undefined;
}

/** A battle-log line, paired with the animation a given sprite was playing the instant it was written. */
export interface LogLineAnimation {
  text: string;
  animation: string | null;
}

export interface TerrainTile {
  readonly x: number;
  readonly y: number;
  /** Hauteur monde du point le plus haut dessiné sur la case. */
  readonly top: number;
  /** Les mesh qui la dessinent : `terrain_<top|side|liquid>_<texture>`. */
  readonly meshes: readonly string[];
}

/** Page Object for the Babylon combat scene — queries the read-only `__ptE2e__` scene-graph
 *  hook (semantic assertions: mesh count / group / position), never pixels. */
export class CombatScene {
  constructor(private readonly page: Page) {}

  /** Boot straight into a seeded sandbox battle (deterministic, replayable). Seed defaults to 1:
   *  pass an explicit seed ONLY when the test depends on the RNG outcome (e.g. driving a hit). */
  async gotoSandbox(seed = 1): Promise<void> {
    await this.page.goto(`/?sandbox=1&seed=${seed}`);
  }

  /** Boot a sandbox from a full config (status, hp, moves, positions…) — dev/test only. */
  async gotoSandboxConfig(config: Record<string, unknown>): Promise<void> {
    await this.page.goto(`/?config=${encodeURIComponent(JSON.stringify(config))}`);
  }

  /** Block on the scene's own readiness signal (map + initial sprite atlases loaded) before
   *  asserting — the deterministic gate the loader exposes. Replaces polling a count until the
   *  Playwright timeout: after this resolves, mesh asserts are instant and a failure here means
   *  "boot never completed" (clear) rather than "count never reached N" (ambiguous). Also covers
   *  the menu → combat transition: it waits for the NEW scene to install the hook AND go ready. */
  async waitReady(timeout = 20_000): Promise<void> {
    await this.page.waitForFunction(
      () => (globalThis as { __ptE2e__?: { isReady(): boolean } }).__ptE2e__?.isReady() === true,
      undefined,
      { timeout },
    );
  }

  /**
   * Le hook `__ptE2e__` est-il installé ? Distinct de {@link isReady}, qui répond `false` aussi bien
   * pour « pas de hook » que pour « scène pas encore prête ».
   *
   * Le hook EST le harnais : il doit désigner la scène VIVANTE. L'écran de choix de carte monte son
   * aperçu avec `createCombatScene` (`map-preview-stage.ts`), donc il en installe un ; s'il y
   * survivait, `waitReady()` répondrait « prête » sur une scène détruite et attendrait dans le vide.
   */
  hookInstalled(): Promise<boolean> {
    return this.page.evaluate(
      () => (globalThis as { __ptE2e__?: unknown }).__ptE2e__ !== undefined,
    );
  }

  /** Drive a tile click (pilot a turn) — same path as a real canvas pick. */
  clickTile(x: number, y: number): Promise<void> {
    return this.page.evaluate(
      (tile) =>
        (
          globalThis as { __ptE2e__?: { clickTile(x: number, y: number): void } }
        ).__ptE2e__?.clickTile(tile.x, tile.y),
      { x, y },
    );
  }

  /** Drive a tile hover — same path as a real canvas pointer-move (info panel ; les auras ne dépendent plus du survol depuis le plan 182). */
  hoverTile(x: number, y: number): Promise<void> {
    return this.page.evaluate(
      (tile) =>
        (
          globalThis as { __ptE2e__?: { hoverTile(x: number, y: number): void } }
        ).__ptE2e__?.hoverTile(tile.x, tile.y),
      { x, y },
    );
  }

  /**
   * Tap a tile as a FINGER would (plan 183): synthesises a real `pointerdown`/`pointerup` on the
   * canvas, so the press travels the actual input layer instead of short-circuiting to the
   * orchestrator the way `clickTile` does.
   *
   * On touch the first tap only INSPECTS — call it twice on the same tile to act, like a player.
   * Resolves to false when the map has no geometry yet.
   */
  tapTile(x: number, y: number): Promise<boolean> {
    return this.page.evaluate(
      (tile) =>
        (
          globalThis as { __ptE2e__?: { tapTile(x: number, y: number): boolean } }
        ).__ptE2e__?.tapTile(tile.x, tile.y) ?? false,
      { x, y },
    );
  }

  /**
   * Tile the cursor rests on (plan 184), or null. The keyboard/gamepad cursor has no other stable
   * signal — it is a mesh whose position is only meaningful through the projection.
   */
  cursorTile(): Promise<{ x: number; y: number } | null> {
    return this.page.evaluate(
      () =>
        (
          globalThis as { __ptE2e__?: { cursorTile(): { x: number; y: number } | null } }
        ).__ptE2e__?.cursorTile() ?? null,
    );
  }

  /** Cast the active Pokemon's first move at (x,y) and confirm: Attaque → 1er move → cible → confirme.
   *  Target = dummy tile for offensive/status moves, own tile for self/team moves. */
  async castFirstMove(x: number, y: number): Promise<void> {
    await this.castMove(this.page.getByTestId("move-item").first(), x, y);
  }

  /** Comme {@link castFirstMove} mais en choisissant le move par son NOM FR affiché — nécessaire dès
   *  qu'un test enchaîne DEUX moves du même mon (empiler deux auras), où « le premier » ne suffit plus. */
  async castMoveNamed(name: string, x: number, y: number): Promise<void> {
    await this.castMove(this.page.getByTestId("move-item").filter({ hasText: name }), x, y);
  }

  /**
   * Shared cast flow: Attaque → le move désigné → cible → confirme.
   *
   * 🔴 Les deux attentes d'état vivent ICI et non chez l'appelant (plan 213, lot B). Un clic sur un
   * bouton grisé ne rate pas : Playwright attend qu'il devienne actionnable, puis **expire sans rien
   * dire d'utile**. Un spec qui pend une minute sur « timeout » au lieu de dire « l'attaque était
   * indisponible », c'est une demi-heure perdue à chercher au mauvais endroit.
   *
   * Elles étaient jusqu'ici dans un CLONE de cette méthode, côté duel en ligne — et le clone avait
   * divergé sur `skippedTargeting`. Les remonter ici sert donc deux fois : tous les specs y gagnent
   * le diagnostic, et le clone disparaît.
   */
  private async castMove(move: Locator, x: number, y: number): Promise<void> {
    await this.pickMove(move);
    if (!(await this.skippedTargeting())) {
      await this.clickTile(x, y);
    }
    await this.clickTile(x, y);
  }

  private async pickMove(move: Locator): Promise<void> {
    const attack = this.page.getByRole("button", { name: "Attaque", exact: true });
    await expect(attack).toBeEnabled();
    await attack.click();
    await expect(move).toHaveAttribute("data-enabled", "true");
    await move.click();
  }

  /**
   * Lance un move sur la première case que le jeu accepte. `terrainTiles` lit le sol dessiné, sans
   * les obstacles posés dessus : une case refusée laisse la visée en place, et on passe à la suivante.
   */
  async castMoveOnFirstAccepted(
    name: string,
    tiles: readonly { x: number; y: number }[],
  ): Promise<void> {
    await this.pickMove(this.page.getByTestId("move-item").filter({ hasText: name }));
    for (const { x, y } of tiles) {
      await this.clickTile(x, y);
      const isAccepted = await expect
        .poll(() => this.skippedTargeting(), { timeout: 1_000 })
        .toBe(true)
        .then(
          () => true,
          () => false,
        );
      if (isAccepted) {
        await this.clickTile(x, y);
        return;
      }
    }
    throw new Error(`${name} : aucune des ${tiles.length} cases proposées n'est acceptée`);
  }

  /**
   * True when selecting the move landed straight on the confirmation step, i.e. the targeting phase
   * was skipped (plan 183). A static pattern — soi-même, croix, zone — is centred on the caster and
   * ignores the aimed tile entirely (`resolveTargeting` reads `caster.position`), so asking for a
   * target was asking to choose between one option. Helpers must therefore not spend a click aiming,
   * or it would confirm the attack a step early.
   */
  private async skippedTargeting(): Promise<boolean> {
    const instruction = this.page.getByTestId("combat-instruction");
    return (await instruction.textContent())?.trim() === "Confirmer ?";
  }

  /** Aim the active Pokemon's first move at (x,y) and STOP on the confirmation step: Attaque → 1er
   *  move → survol de la cible → cible. One click short of {@link castFirstMove}, so the confirm-phase
   *  overlays (preview flash, damage labels, combat-preview panel — plan 175) stay on screen to be
   *  asserted. Target = the victim's tile for a targeted move, the caster's own tile for a self-centred
   *  zone. The hover is NOT decoration: a directional/single footprint is computed by the cursor-follow
   *  preview, so a real pointer always moves over the tile before pressing — skipping it would lock in
   *  an empty footprint and no forecast. */
  async aimFirstMove(x: number, y: number): Promise<void> {
    await this.page.getByRole("button", { name: "Attaque", exact: true }).click();
    await this.page.getByTestId("move-item").first().click();
    // A static pattern is already ON the confirmation step (see `skippedTargeting`): aiming would
    // spend the click that confirms, and the overlays this helper exists to expose would vanish.
    if (await this.skippedTargeting()) {
      return;
    }
    await this.hoverTile(x, y);
    await this.clickTile(x, y);
  }

  /** Drive a one-tile move end to end via the real DOM+canvas path: select the mover, open the move
   *  sub-flow (« Déplacement »), pick the destination tile, then confirm the landing facing so the
   *  glide tween runs. The landing resting animation is only applied once the tween settles — poll
   *  {@link spriteStates} on `tile === destination` to read it (see §11 flying resting anim). */
  async moveTo(fromX: number, fromY: number, toX: number, toY: number): Promise<void> {
    await this.clickTile(fromX, fromY); // select the active mover
    await this.page.getByRole("button", { name: "Déplacement", exact: true }).click();
    await this.clickTile(toX, toY); // pick destination → opens the landing-facing picker
    await this.confirmDirection(); // confirm facing → runs the glide tween
  }

  /** Read-only per-sprite animation/terrain state (`__ptE2e__.spriteStates`). Serializable primitives
   *  only — the resting pose settles at the END of a move tween, so drive a move then poll this. */
  spriteStates(): Promise<SpriteState[]> {
    return this.page.evaluate(
      () =>
        (
          globalThis as { __ptE2e__?: { spriteStates(): SpriteState[] } }
        ).__ptE2e__?.spriteStates() ?? [],
    );
  }

  /**
   * Plan 233 — start pairing every battle-log line with the animation `pokemonId`'s sprite plays at
   * the very moment the line is written. The log row is appended synchronously by the same
   * orchestrator beat that drains the HP bar, and a MutationObserver callback runs before the next
   * rendered frame: the pairing is exact, no timing guess. Read back with {@link logLineAnimations}.
   */
  async recordAnimationAtLogLines(pokemonId: string): Promise<void> {
    await this.page.evaluate((watchedId) => {
      const host = globalThis as {
        __ptE2e__?: { spriteStates(): SpriteState[] };
        __ptLogAnimations__?: LogLineAnimation[];
      };
      const recorded: LogLineAnimation[] = [];
      host.__ptLogAnimations__ = recorded;
      const selector = '[data-testid="battle-log-entry"]';
      new MutationObserver((mutations) => {
        const entries = mutations
          .flatMap((mutation) => [...mutation.addedNodes])
          .filter((node): node is HTMLElement => node instanceof HTMLElement)
          .flatMap((node) =>
            node.matches(selector) ? [node] : [...node.querySelectorAll(selector)],
          );
        if (entries.length === 0) {
          return;
        }
        const animation =
          host.__ptE2e__?.spriteStates().find((state) => state.pokemonId === watchedId)
            ?.animation ?? null;
        for (const entry of entries) {
          recorded.push({ text: entry.textContent ?? "", animation });
        }
      }).observe(document.body, { childList: true, subtree: true });
    }, pokemonId);
  }

  /** The lines recorded since {@link recordAnimationAtLogLines}. */
  logLineAnimations(): Promise<LogLineAnimation[]> {
    return this.page.evaluate(
      () => (globalThis as { __ptLogAnimations__?: LogLineAnimation[] }).__ptLogAnimations__ ?? [],
    );
  }

  /** End the active turn without acting: « Attendre » → confirm facing. Drives end-of-turn effects
   *  (status ticks, charge T2, aura/field expiry). */
  async endTurn(): Promise<void> {
    await this.page.getByRole("button", { name: "Attendre", exact: true }).click();
    await this.confirmDirection();
  }

  /** Confirm the open direction picker with its current facing (end the turn / placement). */
  confirmDirection(): Promise<void> {
    return this.page.evaluate(() =>
      (globalThis as { __ptE2e__?: { confirmDirection(): void } }).__ptE2e__?.confirmDirection(),
    );
  }

  isReady(): Promise<boolean> {
    return this.page.evaluate(
      () => (globalThis as { __ptE2e__?: { isReady(): boolean } }).__ptE2e__?.isReady() ?? false,
    );
  }

  meshNames(): Promise<string[]> {
    return this.page.evaluate(
      () => (globalThis as { __ptE2e__?: { meshNames(): string[] } }).__ptE2e__?.meshNames() ?? [],
    );
  }

  countByName(name: string): Promise<number> {
    return this.page.evaluate(
      (meshName) =>
        (globalThis as { __ptE2e__?: { countByName(n: string): number } }).__ptE2e__?.countByName(
          meshName,
        ) ?? -1,
      name,
    );
  }

  /** Les cases du plateau telles que dessinées : le sol est un mesh par matériau, pas un par case. */
  terrainTiles(): Promise<TerrainTile[]> {
    return this.page.evaluate(
      () =>
        (
          globalThis as { __ptE2e__?: { terrainTiles(): TerrainTile[] } }
        ).__ptE2e__?.terrainTiles() ?? [],
    );
  }

  /** Noms de mesh commençant par `prefix` (familles nommées `<famille>_<clé>` : anneaux d'aura,
   *  highlights, hazards…) — `countByName` demande un nom EXACT, or la clé d'un anneau d'aura porte
   *  l'id d'instance du lanceur. */
  async meshNamesStartingWith(prefix: string): Promise<string[]> {
    return (await this.meshNames()).filter((name) => name.startsWith(prefix));
  }

  /** Boîte englobante MONDE d'un mesh (`__ptE2e__.meshBounds`). Seul signal géométrique des anneaux
   *  d'aura : ce sont des GreasedLine bâtis sur des points absolus, donc leur `position` reste à
   *  l'origine et c'est l'étendue qui dit où passe l'anneau et sur quel plan Y il est empilé. */
  meshBounds(name: string): Promise<MeshBounds | null> {
    return this.page.evaluate(
      (meshName) =>
        (
          globalThis as { __ptE2e__?: { meshBounds(n: string): MeshBounds | null } }
        ).__ptE2e__?.meshBounds(meshName) ?? null,
      name,
    );
  }

  /**
   * Projected on-screen box of a mesh (`__ptE2e__.meshScreenBox`), converted to **viewport** CSS px
   * so it composes with `boundingBox()` of a DOM locator and with `page.mouse`.
   *
   * The only frame in which the compass and its rotation glyph can be located: both are pinned to a
   * screen corner, so their world position is recomputed from the camera basis every frame and says
   * nothing about where they are drawn.
   */
  async meshViewportBox(name: string): Promise<MeshScreenBox | null> {
    const [box, rect] = await Promise.all([
      this.page.evaluate(
        (meshName) =>
          (
            globalThis as { __ptE2e__?: { meshScreenBox(n: string): MeshScreenBox | null } }
          ).__ptE2e__?.meshScreenBox(meshName) ?? null,
        name,
      ),
      this.canvasRect(),
    ]);
    return box === null
      ? null
      : {
          left: box.left + rect.left,
          right: box.right + rect.left,
          top: box.top + rect.top,
          bottom: box.bottom + rect.top,
        };
  }

  /**
   * Click a raw viewport point with the real mouse — the only way to reach a scene control that is
   * NOT a tile: the compass rotates the view on a click, so no DOM locator reaches it and
   * `clickTile` (which short-circuits to the orchestrator) never runs its handler.
   */
  async clickViewportPoint(x: number, y: number): Promise<void> {
    await this.page.mouse.click(x, y);
  }

  /** Viewport position of the render canvas (the scene hook reports canvas-relative pixels). */
  private canvasRect(): Promise<{ left: number; top: number }> {
    return this.page.evaluate(() => {
      const box = document.getElementById("game-canvas")?.getBoundingClientRect();
      return { left: box?.left ?? 0, top: box?.top ?? 0 };
    });
  }

  meshInfo(name: string): Promise<MeshInfo | null> {
    return this.page.evaluate(
      (meshName) =>
        (
          globalThis as { __ptE2e__?: { meshInfo(n: string): MeshInfo | null } }
        ).__ptE2e__?.meshInfo(meshName) ?? null,
      name,
    );
  }
}
