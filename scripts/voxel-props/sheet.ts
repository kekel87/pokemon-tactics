import type { VoxelColor, VoxelModel } from "../voxel-model.js";

/** A letter-box of pixels: one string a row, one character a pixel. */
type Drawing = readonly string[];

/**
 * One wall drawn as a sheet of paper: `u` goes right and `z` up, seen from the room. The wall's face
 * is at `y = front`, what sticks out of it comes towards the room.
 */
export class WallSheet {
  constructor(
    private readonly model: VoxelModel,
    private readonly front: number,
  ) {}

  rect(
    u: number,
    z: number,
    width: number,
    height: number,
    color: VoxelColor | ((across: number, up: number) => VoxelColor | null),
    out = 0,
  ): void {
    for (let across = 0; across < width; across++) {
      for (let up = 0; up < height; up++) {
        const tone = typeof color === "string" ? color : color(across, up);
        if (tone !== null) {
          this.model.box(
            [u + across, this.front - out, z + up],
            [u + across, this.front, z + up],
            tone,
          );
        }
      }
    }
  }

  /** Glass in a frame, a sill under it, the light falling from the upper left. */
  window(
    u: number,
    z: number,
    width: number,
    height: number,
    frame: VoxelColor,
    [glass, shine, deep]: readonly [VoxelColor, VoxelColor, VoxelColor],
  ): void {
    this.rect(u - 2, z - 2, width + 4, height + 4, frame, 1);
    this.rect(
      u,
      z,
      width,
      height,
      (across, up) => {
        if (across === Math.floor(width / 2) || up === Math.floor(height * 0.6)) {
          return frame;
        }
        const slant = across + (height - up);
        return slant % 17 > 11 ? shine : up < 3 ? deep : glass;
      },
      1,
    );
    this.rect(u - 3, z - 3, width + 6, 2, frame, 3);
  }

  /** A capture ball seen flat. */
  ball(u: number, z: number, radius: number, color: VoxelColor, out: number): void {
    const ink = "#3b4252";
    this.rect(
      u - radius,
      z - radius,
      radius * 2,
      radius * 2,
      (across, up) => {
        const [x, y] = [across - radius + 0.5, up - radius + 0.5];
        const far = Math.hypot(x, y);
        if (far > radius) {
          return null;
        }
        if (far < radius * 0.22) {
          return "#ffffff";
        }
        const isInk = far < radius * 0.4 || Math.abs(y) < radius * 0.12 || far > radius - 1.2;
        return isInk ? ink : y > 0 ? color : "#f7f3ea";
      },
      out,
    );
  }

  drawing(
    u: number,
    z: number,
    rows: Drawing,
    colors: Readonly<Record<string, VoxelColor>>,
    { out = 1, scale = 1 } = {},
  ): void {
    for (const [row, line] of rows.entries()) {
      for (const [column, mark] of [...line].entries()) {
        const color = colors[mark];
        if (color !== undefined) {
          this.rect(
            u + column * scale,
            z + (rows.length - 1 - row) * scale,
            scale,
            scale,
            color,
            out,
          );
        }
      }
    }
  }
}
