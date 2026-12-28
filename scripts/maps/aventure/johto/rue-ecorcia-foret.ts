import { grain } from "../../../voxel-props/kit.js";
import { type Ground, kit, type MapSheet } from "../../map-kit.js";
import { street } from "./rue-ecorcia.js";

/** The forest comes right up to the fronts: no open ground is seen behind them. */
function forest(x: number, y: number, distance: number): Ground {
  if (distance <= 1.5) {
    return { block: "packed-dirt", halves: 2 };
  }
  const isTree = (x + y) % 2 === 0 || grain(x, y, 9) > 0.72;
  const tree = grain(x, y, 5) > 0.7 ? "arbre-large" : "arbre-rond";
  return {
    block: "grass",
    halves: 2,
    object: { prop: kit(isTree ? tree : grain(x, y, 6) > 0.5 ? "buisson" : "arbre-petit") },
  };
}

const ID = "rue-ecorcia-foret";
export const sheet: MapSheet = {
  id: ID,
  name: "Rue d'Écorcia, essai forêt",
  region: "Johto",
  place: "Essai du 28/12 : le même village, la forêt juste derrière les maisons.",
  intent:
    "Ne plus voir de terrain vide derrière les façades : des arbres serrés ferment l'arrière.",
  ...street(ID, { margin: 5, around: forest }),
};
