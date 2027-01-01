import { expect, test } from "../../fixtures";

// Cahier §8.1 / §8.3 / §8.6 — chaque carte du jeu monte sa scène Babylon sans crash (régression de
// chargement = risque #1 de la migration), avec des tuiles de terrain. Le RENDU exact (couleurs de
// terrain, tileset sans tuile rose, occlusion) reste 👁. On boote chaque carte par config sandbox.
const MAPS = [
  "archipel-pontons.json",
  "arene-acier.json",
  "arene-combat.json",
  "arene-dragon.json",
  "arene-eau.json",
  "arene-electrik.json",
  "arene-feu.json",
  "arene-glace.json",
  "arene-insecte.json",
  "arene-officielle.json",
  "arene-plante.json",
  "arene-psy.json",
  "arene-roche.json",
  "arene-simple.json",
  "arene-spectre.json",
  "arene-vol.json",
  "bois-aux-chenes.json",
  "centre-pokemon.json",
  "dunes-ruines.json",
  "foret-dense.json",
  "grand-hall.json",
  "grotte-exigue.json",
  "grotte-miroitante.json",
  "lac-savoir.json",
  "le-mur.json",
  "place-de-ville.json",
  "plage-hano-hano.json",
  "port-poivressel.json",
  "repaire-rocket.json",
  "route-de-campagne.json",
  "rue-ecorcia.json",
  "toundra.json",
  "tourbiere.json",
  "volcan-actif.json",
];

for (const map of MAPS) {
  test(`§8.1 carte « ${map} » monte sa scène avec des tuiles`, async ({ bootSandbox }) => {
    const scene = await bootSandbox({
      pokemon: "venusaur",
      moves: ["tackle"],
      mapUrl: `assets/maps/${map}`,
    });
    expect((await scene.terrainTiles()).length).toBeGreaterThan(0);
  });
}

// §8.3 — « Le Mur » est multi-niveaux : plusieurs élévations de tuiles distinctes (falaises/plateaux).
test("§8.3 hauteur : « Le Mur » a des tuiles à plusieurs élévations", async ({ bootSandbox }) => {
  const scene = await bootSandbox({
    pokemon: "venusaur",
    moves: ["tackle"],
    mapUrl: "assets/maps/le-mur.json",
  });
  const elevations = new Set((await scene.terrainTiles()).map(({ top }) => top.toFixed(2)));
  expect(elevations.size).toBeGreaterThan(1);
});
