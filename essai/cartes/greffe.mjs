/**
 * Prête les objets de l'essai au jeu, le temps de cette page : le code servi connaît leurs modèles et
 * leur emprise, le code du dépôt ne change pas.
 */
export function greffeObjets(objets) {
  const lignes = (de) => objets.map(de).join("\n");
  const vents = Object.fromEntries(
    objets.filter(({ wind }) => wind).map(({ id, wind }) => [id, wind]),
  );
  const retouches = {
    "tiled/parse-decorations-layer.ts": [
      ['  Crate: "crate",\n', (ancien) => ancien + lignes(({ id }) => `  "${id}": "${id}",`)],
    ],
    "custom-map/decoration-catalog.ts": [
      [
        "export function findDecoration(",
        (ancien) =>
          `DECORATION_CATALOG.push(...${JSON.stringify(
            objets.map(({ id, name, footprint: [largeur, profondeur], height }) => ({
              kind: id,
              name: { fr: name, en: name, es: name },
              footprintWidth: largeur,
              footprintHeight: profondeur,
              heightUnits: height,
            })),
          )});\n${ancien}`,
      ],
    ],
    "render-babylon/src/babylon-decorations.ts": [
      [
        '  [DecorationKind.Crate]: "crate",\n',
        (ancien) => ancien + lignes(({ id }) => `  "${id}": "${id}",`),
      ],
      [
        "const TREE_WIND_AMPLITUDE",
        (ancien) => `const VENTS = ${JSON.stringify(vents)};\n${ancien}`,
      ],
      [
        "if (kind === DecorationKind.Tree ||",
        () => "if (VENTS[kind] || kind === DecorationKind.Tree ||",
      ],
      [
        "kind === DecorationKind.TallGrass ? GRASS_WIND_AMPLITUDE",
        (ancien) => `VENTS[kind] ? VENTS[kind] : ${ancien}`,
      ],
      // Sans quoi un objet renvoie le soleil en tache blanche sous un des quatre angles.
      [
        "  mesh.material = standard;",
        (ancien) => `  standard.specularColor.set(0, 0, 0);\n${ancien}`,
      ],
    ],
    "app/src/babylon-boot.ts": [
      [
        '  } else if (query.has("combat")) {',
        (ancien) => `  } else if (query.has("carte")) {
    const { mapTrialParams } = await import("./map-editor/map-trial.js");
    const { parseCustomMap } = await import("@pokemon-tactic/data");
    const lue = parseCustomMap(await (await fetch("/cartes/" + query.get("carte") + ".json")).text());
    if (!lue.ok) throw new Error(lue.error + " " + lue.detail);
    manager.start("combat", mapTrialParams(lue.map, 2)).catch(reportScreenError);
${ancien}`,
      ],
      // « Retour à l'éditeur » ramène à la page des cartes.
      [
        '"map-editor": async () =>',
        (ancien) =>
          `${ancien} query.has("carte") ? (location.assign("/#" + query.get("carte")), new Promise(() => {})) :`,
      ],
    ],
  };
  return {
    name: "objets-de-l-essai",
    enforce: "pre",
    transform(code, id) {
      const [, voulues] =
        Object.entries(retouches).find(([fin]) => id.split("?")[0].endsWith(fin)) ?? [];
      if (voulues === undefined) {
        return null;
      }
      return voulues.reduce((texte, [repere, change]) => {
        if (!texte.includes(repere)) {
          throw new Error(`Repère perdu dans ${id} : ${repere}`);
        }
        return texte.replace(repere, () => change(repere));
      }, code);
    },
  };
}
