/** Un arbre du décor : pied du sprite (`x`, `y`), indice d'essence dans `WorldMap.treeSpecies`, échelle. */
export type WorldMapTree = readonly [x: number, y: number, species: number, scale: number];
