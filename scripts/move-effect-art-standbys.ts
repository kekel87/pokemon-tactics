/**
 * Pictures of the twelfth lot of dedicated effects (plan 323), drawn here from scratch like those of
 * `move-effect-art.ts`: no picture of the games is copied.
 */
import {
  clamp,
  type DrawnStrip,
  drawStrip,
  noise,
  OUTLINE,
  type Rgb,
  shaded,
  solid,
  WHITE,
} from "./move-effect-art.js";
import { capsule, curve, nearestOn, type Point } from "./move-effect-art-familiars.js";

/** Regard Médusant: a snake's two slit eyes; they open, stare, flash, then narrow away. */
function drawSerpentEyes(): DrawnStrip {
  const width = 60;
  const height = 26;
  const opening = [0.25, 0.7, 1, 1, 1, 1, 1, 0.8, 0.45, 0.15];
  return drawStrip(width, height, opening.length, (frame) => {
    const open = opening[frame] ?? 0;
    const flashes = frame === 3 || frame === 5;
    return (x, y) => {
      // Both eyes slant down towards the nose.
      const fromNose = Math.abs(x - width / 2);
      const across = (fromNose - 16) / 12.5;
      const slant = y - height / 2 + (fromNose - 16) * 0.36;
      const lid = 8.2 * open * Math.sqrt(Math.max(0, 1 - across * across));
      if (Math.abs(across) > 1 || Math.abs(slant) > lid + 1.4) {
        return null;
      }
      if (Math.abs(slant) > lid - 0.6) {
        return solid([54, 24, 60]);
      }
      const slit = Math.abs(fromNose - 15) / (flashes ? 1.3 : 2.3) + Math.abs(slant) / 9;
      if (slit < 1) {
        return solid([40, 14, 34]);
      }
      return solid(
        flashes
          ? [255, 255, 214]
          : Math.hypot(fromNose - 15, slant) < 6
            ? [255, 232, 84]
            : [240, 158, 32],
      );
    };
  });
}

/** Tempête Florale: a cherry petal tumbling in the wind. */
function drawPetal(): DrawnStrip {
  const size = 14;
  const frames = 6;
  return drawStrip(size, size, frames, (frame) => {
    const spin = (frame / frames) * Math.PI * 2;
    const tilt = 0.45 + 0.55 * Math.abs(Math.cos(spin * 0.5 + 0.4));
    return (x, y) => {
      const [dx, dy] = [x - size / 2, y - size / 2];
      const along = dx * Math.cos(spin) + dy * Math.sin(spin);
      const across = (dy * Math.cos(spin) - dx * Math.sin(spin)) / tilt;
      const half = 4.4 * Math.sqrt(Math.max(0, 1 - (along / 6) ** 2)) * (1 + along / 16);
      const notch = along > 4 && Math.abs(across) < (along - 4) * 0.9;
      if (Math.abs(across) > half || notch) {
        return null;
      }
      return solid(
        Math.abs(across) > half - 1.1
          ? [214, 84, 140]
          : along < -1.5
            ? [255, 134, 178]
            : [255, 206, 224],
      );
    };
  });
}

/** Ébullilave: a pool of lava that wells up on a tile, its crust breaking, then goes dark. */
function drawLavaPool(): DrawnStrip {
  const size = 48;
  const frames = 9;
  return drawStrip(size, size, frames, (frame) => {
    const grown = clamp((frame + 1) / 4);
    const cooling = clamp((frame - 5) / 4);
    return (x, y) => {
      const [dx, dy] = [x - size / 2, y - size / 2];
      const angle = Math.atan2(dy, dx);
      const edge =
        (19 + 2.4 * Math.sin(angle * 3 + 0.7) + 1.8 * Math.sin(angle * 7 + 2)) *
        (0.35 + 0.65 * grown);
      const depth = edge - Math.hypot(dx, dy);
      if (depth < 0) {
        return null;
      }
      if (depth < 2) {
        return solid([120, 26, 14], 1 - cooling * 0.7);
      }
      const swirl =
        Math.sin(x * 0.42 + frame * 0.5) + Math.sin(y * 0.5 - frame * 0.4 + Math.sin(x * 0.25) * 2);
      const heat = clamp(depth / 14 + swirl * 0.22 - cooling * 0.8);
      const color: Rgb =
        heat > 0.72
          ? [255, 240, 150]
          : heat > 0.45
            ? [255, 172, 48]
            : heat > 0.18
              ? [240, 88, 24]
              : [172, 36, 16];
      return solid(color, 1 - cooling * 0.7);
    };
  });
}

/** Ébullilave: a fountain of lava bursting out of the ground, gobs of it falling on both sides. */
function drawLavaGush(): DrawnStrip {
  const width = 48;
  const height = 56;
  const frames = 8;
  const gobs = 6;
  return drawStrip(width, height, frames, (frame) => {
    const top = Math.sin(((frame + 1) / (frames + 1)) * Math.PI) * (height - 6);
    return (x, y) => {
      const up = (height - y) / Math.max(1, top);
      const wobble = Math.sin(y * 0.35 + frame * 1.8) * 2 * up;
      const half = 11 * Math.max(0, 1 - up) ** 0.65 + Math.sin(y * 0.8 - frame * 2.2);
      let heat = up < 1 ? 1 - Math.abs(x - width / 2 - wobble) / Math.max(0.1, half) : -1;
      for (let gob = 0; gob < gobs; gob += 1) {
        // Thrown one after the other, each on its own arc.
        const flown = (frame - gob * 0.5) / 5;
        if (flown > 0 && flown < 1) {
          const side = gob % 2 === 0 ? 1 : -1;
          const gobX = width / 2 + side * flown * (13 + noise(gob) * 8);
          const gobY =
            height - 4 - Math.sin(flown * Math.PI * 0.85 + 0.25) * (32 + noise(gob + 9) * 16);
          heat = Math.max(heat, 1 - Math.hypot(x - gobX, y - gobY) / (4 - flown * 1.4));
        }
      }
      if (heat < 0) {
        return null;
      }
      const color: Rgb =
        heat > 0.6
          ? [255, 244, 170]
          : heat > 0.34
            ? [255, 184, 56]
            : heat > 0.14
              ? [244, 92, 24]
              : [150, 30, 14];
      return solid(color);
    };
  });
}

const BRASS_SHADES: readonly Rgb[] = [
  [150, 100, 34],
  [214, 156, 52],
  [250, 206, 92],
  [255, 242, 178],
];
const IRON_SHADES: readonly Rgb[] = [
  [96, 102, 124],
  [160, 168, 190],
  [222, 228, 240],
];

/** Entrave, Possessif: a brass padlock, its shackle up, then snapped shut. */
function drawPadlock(): DrawnStrip {
  const width = 28;
  const height = 36;
  const lifts = [7, 7, 0];
  return drawStrip(width, height, lifts.length, (frame) => {
    const lift = lifts[frame] ?? 0;
    const shackle: readonly Point[] = [
      [7.5, 21 - lift + (lift > 0 ? -3 : 0)],
      ...curve(10, (progress) => [
        14 - Math.cos(progress * Math.PI) * 6.5,
        14 - lift - Math.sin(progress * Math.PI) * 6.5,
      ]),
      [20.5, 21],
    ];
    return (x, y) => {
      const body = Math.max(Math.abs(x - 14) - 11.5, Math.abs(y - 26.5) - 8.5);
      if (body < 0) {
        const hole = Math.min(
          Math.hypot(x - 14, y - 24.5) - 2.6,
          Math.max(Math.abs(x - 14) - 1.3, Math.abs(y - 28) - 3.4),
        );
        return solid(
          body > -1.3 || hole < 0 ? OUTLINE : shaded(BRASS_SHADES, 0.95 - (x + y - 18) / 40),
        );
      }
      const outside = nearestOn(shackle, x, y).distance - 2.9;
      if (outside > 0) {
        return null;
      }
      return solid(outside > -1.1 ? OUTLINE : shaded(IRON_SHADES, 0.9 - x / 40));
    };
  });
}

/** Entrave, Lien du Destin: one link of a chain, seen flat then edge on; the tint gives its metal. */
function drawChainLink(): DrawnStrip {
  const width = 18;
  const height = 12;
  return drawStrip(width, height, 2, (frame) => (x, y) => {
    if (frame === 1) {
      const outside = capsule(x, y, [3, 6], [15, 6], 2.4);
      return outside > 0 ? null : solid(outside > -1 ? [70, 66, 84] : [236, 236, 244]);
    }
    const ring = Math.abs(capsule(x, y, [6, 6], [12, 6], 3.4)) - 1.9;
    return ring > 0 ? null : solid(ring > -0.9 ? [70, 66, 84] : y < 6 ? WHITE : [206, 206, 220]);
  });
}

/** Possessif: the seal drawn on the ground, a star of two squares in its circles, turning. */
function drawSeal(): DrawnStrip {
  const size = 96;
  const frames = 8;
  return drawStrip(size, size, frames, (frame) => (x, y) => {
    const [dx, dy] = [x - size / 2, y - size / 2];
    const distance = Math.hypot(dx, dy);
    const shown = clamp((frame + 1) / 4) * 47;
    if (distance > shown) {
      return null;
    }
    const alpha = 1 - clamp((frame - 5) / 3) * 0.75;
    const circle = Math.min(Math.abs(distance - 44), Math.abs(distance - 36));
    let line = circle;
    for (let side = 0; side < 8; side += 1) {
      // The sides of both squares, each 25 px from the middle.
      const normal = (side / 8) * Math.PI * 2 + (frame / frames) * 0.5;
      const along = Math.abs(dy * Math.cos(normal) - dx * Math.sin(normal));
      const away = dx * Math.cos(normal) + dy * Math.sin(normal);
      if (along < 25.5) {
        line = Math.min(line, Math.abs(away - 25));
      }
    }
    if (line < 1.3) {
      return solid([255, 236, 255], alpha);
    }
    if (line < 2.8) {
      return solid([204, 74, 232], alpha);
    }
    return distance < 44 ? solid([92, 30, 140], 0.32 * alpha) : null;
  });
}

const STONE_SHADES: readonly Rgb[] = [
  [84, 66, 54],
  [128, 104, 82],
  [172, 146, 114],
  [212, 188, 150],
];

/** An angular stone, its facets lit from the top left; `seed` picks its outline. */
function facetedStone(
  size: number,
  corners: number,
  seed: number,
): (x: number, y: number, turn: number) => Rgb | null {
  return (x, y, turn) => {
    const [dx, dy] = [x - size / 2, y - size / 2];
    const distance = Math.hypot(dx, dy);
    const place = ((((Math.atan2(dy, dx) - turn) / (Math.PI * 2)) % 1) + 1) * corners;
    const corner = Math.floor(place) % corners;
    const reachAt = (index: number): number =>
      (size / 2 - 0.8) * (0.8 + 0.2 * noise((index % corners) + seed));
    const reach =
      reachAt(corner) + (reachAt(corner + 1) - reachAt(corner)) * (place - Math.floor(place));
    if (distance > reach) {
      return null;
    }
    if (distance > reach - 1.3) {
      return OUTLINE;
    }
    const facing = ((corner + 0.5) / corners) * Math.PI * 2 + turn;
    const isTop = distance < reach * 0.5;
    const light = isTop ? 0.8 : 0.5 - 0.4 * Math.sin(facing + 0.7);
    return shaded(STONE_SHADES, light);
  };
}

/** Tomberoche: the great blocks that fall around the target and wall it in, three of them. */
function drawTombRock(): DrawnStrip {
  const size = 34;
  const variants = 3;
  return drawStrip(size, size, variants, (variant) => {
    const stone = facetedStone(size, 7, variant * 11 + 3);
    return (x, y) => {
      const color = stone(x, y, variant * 0.5);
      return color && solid(color);
    };
  });
}

/** Boule Roc: a round stone rolling through the air. */
function drawRollingStone(): DrawnStrip {
  const size = 22;
  const frames = 6;
  const stone = facetedStone(size, 9, 40);
  return drawStrip(size, size, frames, (frame) => (x, y) => {
    const color = stone(x, y, (frame / frames) * Math.PI * 2);
    return color && solid(color);
  });
}

const CLOUD_SHADES: readonly Rgb[] = [
  [58, 66, 96],
  [92, 104, 140],
  [140, 154, 188],
  [196, 208, 230],
];

/** Danse Pluie: a heavy cloud that gathers, hangs, then thins out. */
function drawRainCloud(): DrawnStrip {
  const width = 76;
  const height = 34;
  const frames = 10;
  const lumps: readonly (readonly [number, number, number])[] = [
    [14, 22, 9],
    [26, 15, 11],
    [40, 12, 12],
    [54, 16, 10],
    [64, 23, 8],
    [38, 23, 11],
  ];
  return drawStrip(width, height, frames, (frame) => {
    const gathered = clamp((frame + 1.5) / 3.5);
    const thinning = clamp((frame - 7) / 3);
    return (x, y) => {
      let outside = Number.POSITIVE_INFINITY;
      for (const [index, [lumpX, lumpY, reach]] of lumps.entries()) {
        const drift = Math.sin(frame * 0.6 + index * 2) * 0.9;
        const fromMiddle = width / 2 + (lumpX - width / 2) * (0.5 + gathered * 0.5) + drift;
        outside = Math.min(outside, Math.hypot(x - fromMiddle, y - lumpY) - reach * gathered);
      }
      outside = Math.max(outside, y - 30);
      if (outside > 0) {
        return null;
      }
      const light = 0.95 - y / 32 + (outside > -2.4 && y < 18 ? 0.2 : 0);
      return solid(shaded(CLOUD_SHADES, light), 1 - thinning * 0.8);
    };
  });
}

/** Danse Pluie: a drop of rain, long from its fall. */
function drawRainDrop(): DrawnStrip {
  const width = 5;
  const height = 16;
  return drawStrip(width, height, 1, () => (x, y) => {
    const half = 0.5 + (y / height) * 1.6;
    if (Math.abs(x - width / 2) > half) {
      return null;
    }
    return solid(y > height - 4 ? [224, 244, 255] : [96, 168, 246], 0.45 + (y / height) * 0.55);
  });
}

/** Force Ajoutée: a bead of stored power, a white star turning inside it. */
function drawPowerMote(): DrawnStrip {
  const size = 18;
  const frames = 4;
  return drawStrip(size, size, frames, (frame) => (x, y) => {
    const [dx, dy] = [x - size / 2, y - size / 2];
    const distance = Math.hypot(dx, dy);
    if (distance > 8.4) {
      return null;
    }
    const spin = Math.atan2(dy, dx) + (frame / frames) * (Math.PI / 2);
    if (distance < 2.4 + 4.4 * Math.abs(Math.cos(spin * 2)) ** 4) {
      return solid(WHITE);
    }
    return solid(distance > 7 ? [140, 40, 150] : distance > 5 ? [232, 88, 190] : [255, 158, 214]);
  });
}

/** Psycho-Boost: a sphere of mind, two arms of light winding into its white heart. */
function drawPsychoSphere(): DrawnStrip {
  const size = 56;
  const frames = 8;
  return drawStrip(size, size, frames, (frame) => (x, y) => {
    const [dx, dy] = [x - size / 2, y - size / 2];
    const distance = Math.hypot(dx, dy);
    const flare = Math.atan2(dy, dx) * 5 + (frame / frames) * Math.PI * 2;
    const edge = 24.5 + 2.2 * Math.sin(flare);
    if (distance > edge) {
      return null;
    }
    if (distance < 6.5) {
      return solid(WHITE);
    }
    if (distance > edge - 1.6) {
      return solid([255, 176, 240]);
    }
    const wind = Math.sin(
      Math.atan2(dy, dx) * 2 + distance * 0.36 - (frame / frames) * Math.PI * 2,
    );
    if (wind > 0.72) {
      return solid([255, 226, 255]);
    }
    return solid(wind > 0.05 ? [246, 92, 208] : wind > -0.6 ? [150, 48, 214] : [74, 26, 148]);
  });
}

const EARTH_SHADES: readonly Rgb[] = [
  [92, 56, 32],
  [140, 92, 50],
  [188, 134, 78],
  [230, 186, 124],
];

/** Assaut Frontal, Trépignement: a slab of ground that heaves up, then sinks back. */
function drawEarthSpike(): DrawnStrip {
  const width = 30;
  const height = 36;
  const heights = [0.45, 0.85, 1, 1, 0.92, 0.7, 0.4, 0.15];
  return drawStrip(width, height, heights.length, (frame) => {
    const top = (heights[frame] ?? 0) * (height - 2);
    return (x, y) => {
      const up = (height - y) / Math.max(1, top);
      if (up > 1) {
        return null;
      }
      const middle = width / 2 + up * 3;
      const across = x - middle;
      const half = 12.5 * (1 - up) ** 0.7 + 1.2 + (noise(Math.floor(up * 5) + 9) - 0.5) * 2;
      if (Math.abs(across) > half) {
        return null;
      }
      if (Math.abs(across) > half - 1.3) {
        return solid(OUTLINE);
      }
      // A ridge parts its lit face from its dark one.
      const isLit = across < half * 0.15 + Math.sin(up * 9);
      return solid(shaded(EARTH_SHADES, (isLit ? 0.66 : 0.24) + up * 0.3));
    };
  });
}

/** The sword's lean at each picture, from upright, in degrees. */
const SWORD_SWING = [-30, -38, 6, 74, 104, 110, 110, 110] as const;

/** Lame Sainte: a great sword of light, swung down to the right; the arc it cut stays lit. */
function drawHolySword(): DrawnStrip {
  const size = 104;
  const grip: Point = [38, 62];
  const length = 58;
  return drawStrip(size, size, SWORD_SWING.length, (frame) => {
    const lean = ((SWORD_SWING[frame] ?? 0) * Math.PI) / 180;
    const fading = clamp((frame - 4) / 4);
    const first = (-30 * Math.PI) / 180 + fading * 1.6;
    return (x, y) => {
      const [dx, dy] = [x - grip[0], y - grip[1]];
      const along = dx * Math.sin(lean) - dy * Math.cos(lean);
      const across = Math.abs(dx * Math.cos(lean) + dy * Math.sin(lean));
      const alpha = 1 - fading * 0.85;
      if (along > -11 && along < 0 && across < 2) {
        return solid(across < 1 ? [150, 112, 60] : OUTLINE, alpha);
      }
      if (Math.abs(along - 1.5) < 2.2 && across < 8.5) {
        return solid(across > 7.4 || Math.abs(along - 1.5) > 1.3 ? OUTLINE : [255, 206, 88], alpha);
      }
      const half = 4.6 * Math.min(1, (length - along) / 12);
      if (along > 3 && along < length && across < half) {
        const color: Rgb =
          across < 0.9 ? [150, 214, 255] : across < half - 1.3 ? WHITE : [92, 158, 236];
        return solid(color, alpha);
      }
      // The arc: brightest just behind the blade, thin where the swing began.
      const angle = Math.atan2(dx, -dy);
      const swept = (angle - first) / Math.max(0.01, lean - first);
      const reach = Math.hypot(dx, dy);
      if (frame < 2 || swept < 0 || swept > 1 || reach > length || reach < length - 17 * swept) {
        return null;
      }
      const rim = (length - reach) / (17 * swept);
      return solid(
        rim < 0.25 ? WHITE : rim < 0.6 ? [255, 236, 150] : [120, 198, 255],
        (0.4 + 0.55 * swept) * (1 - fading),
      );
    };
  });
}

/** Zénith: a whole sun, its two crowns of rays turning against each other. */
function drawBlazingSun(): DrawnStrip {
  const size = 80;
  const frames = 8;
  const rays = 10;
  return drawStrip(size, size, frames, (frame) => (x, y) => {
    const [dx, dy] = [x - size / 2, y - size / 2];
    const distance = Math.hypot(dx, dy);
    if (distance < 17) {
      return solid(
        distance < 10 ? [255, 254, 226] : distance < 14 ? [255, 234, 128] : [255, 190, 58],
      );
    }
    const turn = (Math.atan2(dy, dx) / (Math.PI * 2)) * rays;
    const ray = (drift: number, reach: number, wide: number): boolean => {
      const place = turn + drift;
      const beside = Math.abs(place - Math.floor(place) - 0.5) * 2;
      return distance < reach && beside < wide * (1 - (distance - 17) / (reach - 17));
    };
    if (ray(frame / frames, 37, 0.62)) {
      return solid([255, 206, 72]);
    }
    if (ray(0.5 - frame / frames, 29, 0.9)) {
      return solid([255, 142, 40]);
    }
    return distance < 19.5 ? solid([240, 120, 32]) : null;
  });
}

/** Bulles d'O: a soap-clear bubble, quivering. */
function drawBubble(): DrawnStrip {
  const size = 22;
  const frames = 4;
  return drawStrip(size, size, frames, (frame) => (x, y) => {
    const quiver = 0.7 * Math.sin((frame / frames) * Math.PI * 2);
    const [dx, dy] = [(x - size / 2) / (9.4 + quiver), (y - size / 2) / (9.4 - quiver)];
    const distance = Math.hypot(dx, dy);
    if (distance > 1) {
      return null;
    }
    if (distance > 0.84) {
      return solid([52, 122, 214]);
    }
    if (Math.hypot(dx + 0.36, dy + 0.38) < 0.24 || Math.hypot(dx - 0.42, dy - 0.4) < 0.12) {
      return solid(WHITE);
    }
    return distance > 0.62 ? solid([150, 216, 255], 0.85) : solid([176, 230, 255], 0.35);
  });
}

/** Bulles d'O: what is left of a bubble, a ring of droplets flying apart. */
function drawBubblePop(): DrawnStrip {
  const size = 32;
  const frames = 4;
  return drawStrip(size, size, frames, (frame) => (x, y) => {
    const drops = 8;
    for (let drop = 0; drop < drops; drop += 1) {
      const angle = (drop / drops) * Math.PI * 2 + 0.2;
      const reach = 6 + frame * 2.8;
      const bead = Math.hypot(
        x - size / 2 - Math.cos(angle) * reach,
        y - size / 2 - Math.sin(angle) * reach,
      );
      const half = 2.7 - frame * 0.45;
      if (bead < half) {
        return solid(bead < half - 1.1 ? WHITE : [84, 158, 238]);
      }
    }
    return null;
  });
}

/** Électacle: a cage of lightning round a body, its bolts jumping at every picture. */
function drawVoltCage(): DrawnStrip {
  const size = 64;
  const frames = 6;
  return drawStrip(size, size, frames, (frame) => {
    const bolts = Array.from({ length: 5 }, (_, bolt) => {
      const start = (bolt / 5) * Math.PI * 2 + noise(frame * 5 + bolt) * 0.9;
      return curve(6, (progress) => {
        const jag = noise(frame * 31 + bolt * 7 + Math.round(progress * 6)) - 0.5;
        const angle = start + progress * 1.35;
        const reach = 24 + jag * 11;
        return [size / 2 + Math.cos(angle) * reach, size / 2 + Math.sin(angle) * reach];
      });
    });
    return (x, y) => {
      let distance = Number.POSITIVE_INFINITY;
      for (const bolt of bolts) {
        distance = Math.min(distance, nearestOn(bolt, x, y).distance);
      }
      if (distance < 1.1) {
        return solid(WHITE);
      }
      if (distance < 2.3) {
        return solid([255, 232, 66]);
      }
      if (distance < 3.3) {
        return solid([232, 146, 24]);
      }
      return Math.hypot(x - size / 2, y - size / 2) < 23 ? solid([255, 240, 120], 0.22) : null;
    };
  });
}

/** Tranche-Nuit: a crescent cut out of the night, black at heart, a violet and red edge to it. */
function drawNightCut(): DrawnStrip {
  const size = 60;
  const frames = 7;
  const course = curve(20, (progress) => {
    const angle = -0.42 * Math.PI + progress * 1.12 * Math.PI;
    return [size / 2 - 9 + Math.cos(angle) * 30, size / 2 - 2 + Math.sin(angle) * 25];
  });
  return drawStrip(size, size, frames, (frame) => {
    const head = clamp((frame + 1) / 3);
    const tail = clamp((frame - 3) / 4);
    return (x, y) => {
      const { distance, at } = nearestOn(course, x, y);
      if (at > head || at < tail) {
        return null;
      }
      const half =
        7.4 * Math.sin(clamp((at - tail) / Math.max(0.01, head - tail)) * Math.PI) ** 0.7;
      if (distance > half) {
        return null;
      }
      const depth = distance / Math.max(0.1, half);
      return solid(depth < 0.5 ? [22, 10, 34] : depth < 0.78 ? [122, 40, 178] : [255, 92, 128]);
    };
  });
}

/** Sheet entry key → its pictures, among the strips of `build-move-effects.ts`. */
export const DRAWN_STANDBY_STRIPS: Readonly<Record<string, () => DrawnStrip>> = {
  "blazing-sun": drawBlazingSun,
  bubble: drawBubble,
  "bubble-pop": drawBubblePop,
  "chain-link": drawChainLink,
  "earth-spike": drawEarthSpike,
  "holy-sword": drawHolySword,
  "lava-gush": drawLavaGush,
  "lava-pool": drawLavaPool,
  "night-cut": drawNightCut,
  padlock: drawPadlock,
  petal: drawPetal,
  "power-mote": drawPowerMote,
  "psycho-sphere": drawPsychoSphere,
  "rain-cloud": drawRainCloud,
  "rain-drop": drawRainDrop,
  "rolling-stone": drawRollingStone,
  seal: drawSeal,
  "serpent-eyes": drawSerpentEyes,
  "tomb-rock": drawTombRock,
  "volt-cage": drawVoltCage,
};
