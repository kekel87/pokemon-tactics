import { VoxelPart } from "../../packages/view-core/src/voxel-parts.js";
import { type VoxelColor, VoxelModel } from "../voxel-model.js";
import { mark } from "../voxel-parts.js";
import { blob, boulder, grain, type Prop, type Ramp, randomOf, shade, upwardness } from "./kit.js";

const GREY: Ramp = ["#5b6a80", "#8291a0", "#b9c5c4"];
const SLATE: Ramp = ["#454a68", "#666d8c", "#959fb8"];
const ICE: Ramp = ["#6fa9dc", "#a5d6f2", "#e6faff"];
const OCHRE: Ramp = ["#8a4d3c", "#bd7a50", "#e8b577"];

function rock(draw: (model: VoxelModel) => void): VoxelModel {
  const model = new VoxelModel();
  draw(model);
  return model;
}

/** Moss lies on whatever looks up, and runs down here and there. */
function moss(model: VoxelModel, seed: number): void {
  const green = model.positions().filter(([x, y, z]) => {
    const up = upwardness(model, x, y, z);
    return up !== null && up > 0.35 + grain(x >> 2, y >> 2, seed) * 0.45;
  });
  for (const [x, y, z] of green) {
    model.set(x, y, z, grain(x >> 1, y >> 1, seed + 1) > 0.6 ? "#8ac04c" : "#5b9c42");
  }
}

/** Six-sided posts of uneven height, set side by side. */
function columns(): VoxelModel {
  const model = new VoxelModel();
  for (let row = -2; row <= 2; row++) {
    for (let column = -2; column <= 2; column++) {
      const [cx, cy] = [column * 6 + (row % 2 === 0 ? 0 : 3), row * 5.2];
      const far = Math.hypot(cx, cy);
      if (far > 11) {
        continue;
      }
      const height = Math.round(43 - far * 2.1 - grain(row, column, 4) * 13);
      const base = grain(column, row, 9) > 0.5 ? SLATE[1] : "#5a6080";
      for (let x = Math.floor(cx - 4); x <= cx + 4; x++) {
        for (let y = Math.floor(cy - 4); y <= cy + 4; y++) {
          const [u, v] = [Math.abs(x + 0.5 - cx), Math.abs(y + 0.5 - cy)];
          if (u > 3 || u * 0.5 + v * 0.87 > 3) {
            continue;
          }
          for (let z = 0; z < height; z++) {
            const isJoint = (z + row * 5 + column * 3 + 60) % 13 === 0;
            model.set(x, y, z, z >= height - 1 ? SLATE[2] : isJoint ? SLATE[0] : base);
          }
        }
      }
    }
  }
  return model;
}

/** A pointed, faceted needle; one side catches the light. */
function needle(
  model: VoxelModel,
  foot: readonly [number, number],
  tip: readonly [number, number, number],
  radius: number,
  ramp: Ramp,
): void {
  const body = tip[2] * 0.72;
  for (let z = 0; z < tip[2]; z++) {
    const along = z / tip[2];
    const [cx, cy] = [foot[0] + (tip[0] - foot[0]) * along, foot[1] + (tip[1] - foot[1]) * along];
    const reach = z < body ? radius : radius * (1 - (z - body) / (tip[2] - body));
    for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
      for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
        const [u, v] = [x + 0.5 - cx, y + 0.5 - cy];
        if (Math.max(Math.abs(u), Math.abs(u) * 0.5 + Math.abs(v) * 0.87) <= reach) {
          const facet = Math.floor(((Math.atan2(v, u) + Math.PI) * 3) / Math.PI) % 3;
          model.set(x, y, z, z > body && facet === 0 ? ramp[2] : ramp[facet as 0 | 1 | 2]);
        }
      }
    }
  }
}

/** Beds of stone laid one on the other, the hard ones sticking out: a chimney the wind carved. */
function strata(): VoxelModel {
  const model = new VoxelModel();
  const beds = [
    [5, 11, 0],
    [6, 9.6, 1],
    [3, 10.6, 2],
    [7, 8.2, 1],
    [4, 6.8, 0],
    [3, 8.2, 2],
    [7, 6, 1],
    [4, 5, 0],
    [6, 8.4, 2],
    [3, 6, 1],
  ] as const;
  let bottom = 0;
  for (const [bed, [thickness, radius, tone]] of beds.entries()) {
    const [cx, cy] = [(grain(bed, 1, 7) - 0.5) * 2.4, (grain(bed, 2, 7) - 0.5) * 2.4];
    for (let x = -14; x < 14; x++) {
      for (let y = -14; y < 14; y++) {
        const [u, v] = [x + 0.5 - cx, y + 0.5 - cy];
        const side = Math.floor(((Math.atan2(v, u) + Math.PI) * 4) / Math.PI);
        const reach = radius + (grain(side % 8, bed >> 1, 3) - 0.5) * 2.4;
        if (Math.max(Math.abs(u), Math.abs(v), (Math.abs(u) + Math.abs(v)) * 0.74) > reach) {
          continue;
        }
        for (let z = bottom; z < bottom + thickness; z++) {
          const isTop = z === bottom + thickness - 1;
          model.set(x, y, z, isTop ? OCHRE[Math.min(2, tone + 1) as 1 | 2] : OCHRE[tone]);
        }
      }
    }
    bottom += thickness;
  }
  boulder(model, [9, -7], [4.5, 4.5, 8], OCHRE, { seed: 27, sides: 5 });
  boulder(model, [-9, -8], [3.5, 3.5, 5], OCHRE, { seed: 29, sides: 5 });
  return model;
}

function crystals(ramp: Ramp): VoxelModel {
  const model = new VoxelModel();
  boulder(model, [0, 0], [11, 11, 7], SLATE, { seed: 41 });
  needle(model, [0, 1], [2, 3, 34], 4.6, ramp);
  needle(model, [-5, -3], [-11, -5, 22], 3.4, ramp);
  needle(model, [6, -3], [10, -8, 18], 3.2, ramp);
  needle(model, [4, 6], [8, 11, 14], 2.6, ramp);
  needle(model, [-4, 6], [-8, 10, 11], 2.2, ramp);
  return mark(model, VoxelPart.Shining, ramp);
}

/** Wet cones grown drop by drop, ringed. */
function stalagmites(): VoxelModel {
  const model = new VoxelModel();
  const cones = [
    [0, 2, 40, 7],
    [-7, -4, 23, 5],
    [6, -6, 29, 5],
    [8, 5, 14, 4],
  ] as const;
  for (const [cx, cy, height, radius] of cones) {
    for (let z = 0; z < height; z++) {
      const ring = z % 6 < 2 ? 0.7 : 0;
      const reach = radius * (1 - z / height) ** 0.75 + ring;
      blob(
        model,
        [cx, cy, z + 0.5],
        [reach, reach, 0.6],
        z % 6 === 0 ? "#7a5a5e" : z % 6 === 1 ? "#d8b79c" : "#ac8577",
      );
    }
  }
  return model;
}

/** The round stone one pushes in the caves, too regular to be natural. */
function pushedBoulder(): VoxelModel {
  const model = new VoxelModel();
  const stone: VoxelColor = "#ff00ff";
  blob(model, [0, 0, 11], [11.5, 11.5, 11.5], stone, 2.5);
  shade(model, stone, ["#7d6a62", "#a8917f", "#d6c3a4"], {
    light: 0.55,
    shade: -0.15,
    rough: 0.12,
  });
  const random = randomOf(51);
  for (let i = 0; i < 7; i++) {
    const angle = random() * 6.28;
    const height = 5 + random() * 13;
    const flat = Math.sqrt(Math.max(0, 1 - ((height - 11) / 11.5) ** 2)) * 11.6;
    blob(
      model,
      [Math.cos(angle) * flat, Math.sin(angle) * flat, height],
      [1.8, 1.8, 1.4],
      "#6b5953",
    );
  }
  return model;
}

export const ROCKS: readonly Prop[] = [
  {
    id: "rocher-taille",
    name: "Rocher",
    family: "Rochers",
    note: "Trapu, plus large que haut, une épaule plus basse sur le côté.",
    footprint: [1, 1],
    height: 1,
    redone: "Le premier ressemblait à un morceau de sucre cassé.",
    build: () =>
      rock((model) => {
        boulder(model, [-1, 1], [12, 11.5, 19], GREY, { seed: 33, sides: 7, slope: 0.5 });
        boulder(model, [6, -5], [6.5, 6.5, 11], GREY, { seed: 11, slope: 0.5 });
        boulder(model, [-8, -8], [4, 4, 5], GREY, { seed: 19, sides: 5 });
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
    note: "Une cheminée de pierre rongée par le vent, pour les déserts et les canyons de Hoenn. Coupe la vue.",
    footprint: [1, 1],
    height: 2,
    redone: "Des couches de roche empilées au lieu d'une pointe lisse.",
    build: strata,
  },
  {
    id: "rocher-mousse",
    name: "Roche moussue",
    family: "Rochers",
    note: "Plate, on peut se tenir derrière sans être caché. Pour les forêts.",
    footprint: [1, 1],
    height: 0.5,
    build: () =>
      rock((model) => {
        boulder(model, [0, 0], [12, 11, 14], GREY, { seed: 33, sides: 7 });
        moss(model, 3);
      }),
  },
  {
    id: "gros-rocher",
    name: "Gros rocher",
    family: "Rochers",
    note: "Deux cases sur deux, trois masses emboîtées : un vrai mur.",
    footprint: [2, 2],
    height: 2,
    build: () =>
      rock((model) => {
        boulder(model, [-5, 5], [18, 17, 45], GREY, { seed: 61, sides: 7, slope: 0.3 });
        boulder(model, [10, -7], [13, 15, 30], GREY, { seed: 65, slope: 0.3 });
        boulder(model, [-12, -14], [10, 9, 16], GREY, { seed: 68 });
      }),
  },
  {
    id: "rocher-rond",
    name: "Rocher à pousser",
    family: "Rochers",
    note: "Presque trop rond : celui qu'on déplace avec Force.",
    footprint: [1, 1],
    height: 1,
    build: pushedBoulder,
  },
  {
    id: "orgues",
    name: "Orgues de pierre",
    family: "Rochers",
    note: "Des colonnes à six pans, serrées, de hauteurs inégales.",
    footprint: [1, 1],
    height: 2,
    build: columns,
  },
  {
    id: "stalagmites",
    name: "Stalagmites",
    family: "Rochers",
    note: "Le sol des grottes, quatre pointes cerclées.",
    footprint: [1, 1],
    height: 1.5,
    build: stalagmites,
  },
  {
    id: "cristaux",
    name: "Cristaux",
    family: "Rochers",
    note: "Des aiguilles violettes sorties de la roche.",
    footprint: [1, 1],
    height: 1.5,
    build: () => crystals(["#7a4fc0", "#a97be6", "#e3c6ff"]),
  },
  {
    id: "glace",
    name: "Pointes de glace",
    family: "Rochers",
    note: "Bleu pâle, pour la neige et les grottes gelées.",
    footprint: [1, 1],
    height: 1.5,
    build: () =>
      rock((model) => {
        needle(model, [-2, 1], [-4, 2, 37], 5.5, ICE);
        needle(model, [5, -4], [8, -6, 24], 4.6, ICE);
        needle(model, [4, 6], [7, 9, 15], 3.8, ICE);
        needle(model, [-7, -5], [-10, -7, 13], 3.6, ICE);
      }),
  },
];
