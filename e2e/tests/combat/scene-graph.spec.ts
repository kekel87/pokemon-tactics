import { expect, test } from "../../fixtures";

// One boot, all the invariant facts of a freshly-loaded scene — sprites, hover cursor, terrain,
// and the loading overlay's teardown. Folding these into a single sandbox boot (instead of one
// per assertion) is deliberate: they share the same expensive load and never interfere.
test("sandbox boote : sprites occultables, curseur en overlay, terrain, overlay retiré", async ({
  page,
  bootSandbox,
}) => {
  const scene = await bootSandbox();

  // Player + dummy → 2 billboards, en groupe 2 = occultable par les Pokemon en avant (test-plan §2).
  // Les billboards sont montés au 1er rendu d'état après le signal de scène prête → on poll (sous
  // forte charge parallèle, le montage peut suivre `waitReady` d'un tick).
  await expect.poll(() => scene.countByName("pokemon_plane")).toBe(2);
  const sprite = await scene.meshInfo("pokemon_plane");
  expect(sprite?.renderingGroupId).toBe(2);

  // Curseur de survol : UN seul modèle voxel (`cursor.glb`), pas de variantes cyclables — le
  // compte exact garde contre toute régression réintroduisant plusieurs curseurs. Groupe overlay
  // 3 = jamais occulté. (Aspect voxel opaque + bob = 👁, non exposé par le hook scène.)
  expect(await scene.countByName("hover_cursor")).toBe(1);
  const cursor = await scene.meshInfo("hover_cursor");
  expect(cursor?.renderingGroupId).toBe(3);

  // Terrain : toutes les cases sont dessinées, par quelques mesh seulement (un par matériau). Une
  // case = un mesh coûtait des milliers d'appels de dessin.
  expect((await scene.terrainTiles()).length).toBe(36);
  expect((await scene.meshNamesStartingWith("terrain_")).length).toBeLessThan(30);

  // Pas de FOUC : l'overlay de chargement a fini son fade-out et quitté le DOM.
  await expect(page.getByTestId("loading-overlay")).toHaveCount(0);
});

// Le HUD-monde ancré et les couches d'occlusion par Pokemon (test-plan §2, §3.4, §3.6). Mêmes
// invariants, même boot — on assert les COMPTES (2 Pokemon → 2 de chaque) car `meshInfo` ne rend
// que la 1re instance d'un nom partagé (visibilité par-frame non fiable sur un nom dupliqué).
test("sandbox boote : barres PV, ombres, silhouettes (groupes d'occlusion)", async ({
  bootSandbox,
}) => {
  const scene = await bootSandbox();

  // Une barre PV ancrée par Pokemon (§3.4) + une ombre au sol (§3.6) + une silhouette X-ray.
  // Le HUD-monde (barres PV) est monté par le 1er rendu d'état APRÈS le signal de scène prête
  // (comme l'icône de statut) → on poll sa convergence plutôt que d'asserter dans la foulée.
  await expect.poll(() => scene.countByName("hud_hp_bar_plane")).toBe(2);
  expect(await scene.countByName("pokemon_shadow")).toBe(2);
  expect(await scene.countByName("pokemon_silhouette")).toBe(2);

  // Silhouette = groupe 1 (visible à travers la roche, sous les sprites) ; ombre = groupe 0
  // (terrain). Ces noms sont propres au 1er rendu mais le groupe est identique sur les 2 instances.
  expect((await scene.meshInfo("pokemon_silhouette"))?.renderingGroupId).toBe(1);
  expect((await scene.meshInfo("pokemon_shadow"))?.renderingGroupId).toBe(0);
});

// Le sol est un mesh par matériau (`terrain_<top|side|liquid>_<texture>`), en groupe 0 (sous tout le
// reste) sauf la surface des liquides ; `terrainTiles` dit quels mesh dessinent chaque case.
test("sandbox boote : sol en groupe terrain, liquides en groupe sprite, décorations", async ({
  bootSandbox,
}) => {
  const scene = await bootSandbox();

  const ground = await scene.meshInfo("terrain_top_herbe");
  expect(ground).not.toBeNull();
  expect(ground?.renderingGroupId).toBe(0);

  // Décor « herbe haute » : meshes voxel clonés (`decoration_tall_grass_<x>_<y>`, décision #690),
  // en groupe 2 (sprite) et NON terrain — l'herbe ne doit pas alimenter la passe silhouette X-ray
  // (une unité DANS l'herbe serait révélée à travers les brins). Les meshes voxel sont posés APRÈS
  // le chargement async du GLB template (contrairement aux anciens billboards synchrones) → on poll
  // leur apparition. On exclut le template désactivé (`decoration_template_tall_grass`, préfixe
  // distinct) et on vérifie qu'au moins une tuile d'herbe est montée par la map sandbox.
  const grassNames = async (): Promise<string[]> =>
    (await scene.meshNames()).filter((name) => name.startsWith("decoration_tall_grass_"));
  await expect
    .poll(async () => (await grassNames()).length, { timeout: 10_000 })
    .toBeGreaterThan(0);
  const decorations = await grassNames();
  expect((await scene.meshInfo(decorations[0]))?.renderingGroupId).toBe(2);

  const tiles = await scene.terrainTiles();
  const meshesAt = (x: number, y: number): readonly string[] =>
    tiles.find((tile) => tile.x === x && tile.y === y)?.meshes ?? [];

  // Liquides peu profonds (plan 166) — eau (4,2) et marais (2,2) de `sandbox-flat` : un fond de sable
  // opaque (groupe terrain) PLUS une nappe translucide, en groupe sprite (2) — dessinée APRÈS les
  // billboards pour passer devant un Pokemon immergé — et alpha-blend (on voit le fond au travers).
  for (const [x, y, liquid] of [
    [4, 2, "water"],
    [2, 2, "swamp"],
  ] as const) {
    expect(meshesAt(x, y)).toEqual(
      expect.arrayContaining(["terrain_top_sable", `terrain_liquid_${liquid}`]),
    );
    const surface = await scene.meshInfo(`terrain_liquid_${liquid}`);
    expect(surface?.renderingGroupId).toBe(2);
    expect(surface?.transparent).toBe(true);
  }

  // Liquides pleins — lave (0,5) et eau profonde (5,5) : UNE seule colonne 0→5/6, sans fond (un split
  // fond+surface montrerait une couture bicolore à 3/6). Le glow, le scintillement et l'ondulation
  // sont un effet shader continu = 👁, non exposé par le hook scène.
  for (const [x, y, liquid] of [
    [0, 5, "lava"],
    [5, 5, "deep_water"],
  ] as const) {
    expect(meshesAt(x, y)).toContain(`terrain_liquid_${liquid}`);
    expect(meshesAt(x, y)).not.toContain("terrain_top_sable");
  }
});
