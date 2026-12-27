import { VoxelModel } from "../voxel-model.js";
import { boulder, type Prop, type Ramp } from "./kit.js";

const GREY: Ramp = ["#5b6a80", "#8291a0", "#b9c5c4"];
const OCHRE: Ramp = ["#8a4d3c", "#bd7a50", "#e8b577"];

function rock(draw: (model: VoxelModel) => void): VoxelModel {
  const model = new VoxelModel();
  draw(model);
  return model;
}

export const ROCKS: readonly Prop[] = [
  {
    id: "rocher-taille",
    name: "Rocher",
    family: "Rochers",
    note: "Un bloc cassé net, avec sa pierre tombée au pied.",
    footprint: [1, 1],
    height: 1,
    build: () =>
      rock((model) => {
        boulder(model, [-1, 1], [12, 12, 23], GREY, { seed: 3 });
        boulder(model, [7, -7], [5.5, 5.5, 9], GREY, { seed: 8, sides: 5 });
      }),
  },
  {
    id: "rochers-tas",
    name: "Tas de pierres",
    family: "Rochers",
    note: "Trois pierres basses : on voit par-dessus.",
    footprint: [1, 1],
    height: 0.5,
    build: () =>
      rock((model) => {
        boulder(model, [-5, -3], [7.5, 8.5, 13], GREY, { seed: 11 });
        boulder(model, [5, 4], [7.5, 7, 10], GREY, { seed: 14, sides: 5 });
        boulder(model, [5, -7], [5, 5, 7], GREY, { seed: 19, sides: 5 });
      }),
  },
  {
    id: "pic-ocre",
    name: "Pic rocheux",
    family: "Rochers",
    note: "Pierre chaude de Hoenn, haute de deux blocs : elle coupe la vue.",
    footprint: [1, 1],
    height: 2,
    build: () =>
      rock((model) => {
        boulder(model, [-2, 1], [9.5, 9.5, 47], OCHRE, { seed: 23, slope: 0.25 });
        boulder(model, [3, -4], [9, 8, 28], OCHRE, { seed: 21, slope: 0.25 });
        boulder(model, [-5, -6], [7, 6, 15], OCHRE, { seed: 27, sides: 5 });
      }),
  },
];
