import type { AdventureRegionId } from "@pokemon-tactic/data";
import { REGIONS } from "../story/regions";
import { story } from "../story/story-text";
import { flightPath } from "./flight-path";
import { type LoadedWorldMapAtlas, loadImage } from "./load-world-map-atlas";
import { PLANISPHERE, REGION_PLACES } from "./planisphere";
import { flyingSprite } from "./resting-sprite";

/**
 * Le voyage d'une région à l'autre : le planisphère défile sous le Pokémon qui porte Red. La couche couvre la page,
 * et la carte d'arrivée se charge dessous.
 */
export interface WorldFlight {
  readonly bearer: string;
  readonly isWestward: boolean;
  /** Le planisphère cache l'écran : la carte suivante peut se monter. */
  readonly covered: Promise<void>;
  /** Il est au-dessus de sa région. */
  readonly arrived: Promise<void>;
  /** Abrège le voyage. */
  skip(): void;
  /** Découvre la carte d'arrivée. */
  uncover(): void;
}

const FADE_MS = 450;
/** La hauteur d'écran, en pixels, où un zoom de `flightPath` vaut le sien. */
const REFERENCE_HEIGHT = 1080;
/** Ce qui se dessine au-dessus de la carte, en pixels d'écran de référence. */
const BEARER_SCALE = 4;
const HEIGHT_ABOVE_GROUND = 70;
const SEA_COLOR = "#2050a8";
const SHADOW_COLOR = "rgb(8 20 60 / 0.3)";

interface Cloud {
  readonly name: string;
  /** Sa place, en écrans ; il recule `speed` fois plus vite que le sol. */
  readonly x: number;
  readonly y: number;
  readonly speed: number;
  readonly scale: number;
}
const CLOUD_COUNT = 9;

let current: WorldFlight | null = null;

/** Le voyage en cours, que la carte d'arrivée attend ; `null` : elle s'ouvre sans lui. */
export const currentFlight = (): WorldFlight | null => current;

export const isWestward = (from: AdventureRegionId, to: AdventureRegionId): boolean =>
  flightPath(REGION_PLACES[from].pin, REGION_PLACES[to].pin).isWestward;

interface WorldTrip {
  readonly from: AdventureRegionId;
  readonly to: AdventureRegionId;
  readonly bearer: string;
  /** Pour ses nuages. */
  readonly atlas: LoadedWorldMapAtlas;
}

export function startWorldFlight({ from, to, bearer, atlas }: WorldTrip): WorldFlight {
  const overlay = document.createElement("div");
  overlay.className = "wm-flight";
  overlay.dataset.testid = "world-flight";
  const canvas = document.createElement("canvas");
  const title = document.createElement("p");
  title.className = "wm-flight-title";
  title.textContent = `${story(REGIONS[from].name)} → ${story(REGIONS[to].name)}`;
  overlay.append(canvas, title);
  document.body.append(overlay);
  const fadeIn = overlay.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: FADE_MS,
    fill: "forwards",
  });

  const path = flightPath(REGION_PLACES[from].pin, REGION_PLACES[to].pin);
  const names = atlas.names("cloud-");
  const clouds = Array.from({ length: CLOUD_COUNT }, (_, index): Cloud => {
    const spread = (index * 0.618) % 1;
    return {
      name: names[index % names.length] ?? "",
      x: spread * 1.6,
      y: (index * 0.377) % 1,
      speed: 1.3 + spread * 0.5,
      scale: 3 + (index % 3),
    };
  });
  const context = canvas.getContext("2d", { alpha: false });
  let image: HTMLImageElement | null = null;
  loadImage(PLANISPHERE.url)
    .then((loaded) => {
      image = loaded;
    })
    // biome-ignore lint/suspicious/noConsole: seule trace d'un téléchargement raté, le vol se fait au-dessus de la mer
    .catch((error: unknown) => console.warn("planisphere failed to load", error));

  let elapsed = 0;
  let last = performance.now();
  let request = 0;
  let arrive: () => void = () => undefined;
  const arrived = new Promise<void>((resolve) => {
    arrive = resolve;
  });

  const draw = (): void => {
    if (context === null) {
      return;
    }
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(overlay.clientWidth * ratio));
    const height = Math.max(1, Math.round(overlay.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.imageSmoothingEnabled = false;
    const unit = height / REFERENCE_HEIGHT;
    const scale = Math.max(1, Math.round(path.zoom * unit));
    const [x, y] = path.at(Math.min(1, elapsed / path.seconds));
    context.fillStyle = SEA_COLOR;
    context.fillRect(0, 0, width, height);
    const centerX = Math.round(width / 2);
    const centerY = Math.round(height / 2);
    if (image !== null) {
      // Le monde se répète à l'est et à l'ouest : le Pacifique se traverse.
      for (const turn of [-1, 0, 1]) {
        context.drawImage(
          image,
          Math.round(centerX - x * scale) + turn * PLANISPHERE.width * scale,
          Math.round(centerY - y * scale),
          PLANISPHERE.width * scale,
          PLANISPHERE.height * scale,
        );
      }
    }
    const sprite = flyingSprite(bearer);
    const size = Math.max(1, Math.round(BEARER_SCALE * unit));
    context.fillStyle = SHADOW_COLOR;
    context.beginPath();
    context.ellipse(centerX, centerY + 10 * size, 11 * size, 4 * size, 0, 0, Math.PI * 2);
    context.fill();
    const [startX, startY] = path.at(0);
    for (const cloud of clouds) {
      const rect = cloud.name === "" ? null : atlas.rect(cloud.name);
      if (rect === null) {
        continue;
      }
      const cloudScale = Math.max(1, Math.round(cloud.scale * unit));
      const span = width + rect.w * cloudScale;
      const shift = (x - startX) * scale * cloud.speed;
      const left = (((cloud.x * width - shift) % span) + span) % span;
      const top = cloud.y * height - (y - startY) * scale * cloud.speed;
      context.globalAlpha = 0.85;
      context.drawImage(
        atlas.image,
        rect.x,
        rect.y,
        rect.w,
        rect.h,
        Math.round(left - rect.w * cloudScale),
        Math.round(top),
        rect.w * cloudScale,
        rect.h * cloudScale,
      );
      context.globalAlpha = 1;
    }
    if (sprite !== null) {
      const bob = Math.round(Math.sin(elapsed * 3) * 3) * size;
      context.save();
      context.translate(centerX, Math.round(centerY - HEIGHT_ABOVE_GROUND * unit) + bob);
      if (path.isWestward) {
        context.scale(-1, 1);
      }
      context.drawImage(
        sprite.strip,
        sprite.frameAt(elapsed) * sprite.width,
        0,
        sprite.width,
        sprite.height,
        Math.round((-sprite.width * size) / 2),
        Math.round((-sprite.height * size) / 2),
        sprite.width * size,
        sprite.height * size,
      );
      context.restore();
    }
  };
  const loop = (now: number): void => {
    request = requestAnimationFrame(loop);
    // Un à-coup, quand la carte d'arrivée se monte dessous, ralentit le vol au lieu de le faire sauter.
    elapsed += Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    draw();
    if (elapsed >= path.seconds) {
      arrive();
    }
  };
  request = requestAnimationFrame(loop);

  const flight: WorldFlight = {
    bearer,
    isWestward: path.isWestward,
    covered: fadeIn.finished.then(() => undefined),
    arrived,
    skip: () => {
      elapsed = path.seconds;
    },
    uncover: () => {
      if (current === flight) {
        current = null;
      }
      window.removeEventListener("keydown", skipOnKey, true);
      arrive();
      void overlay
        .animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, fill: "forwards" })
        .finished.finally(() => {
          cancelAnimationFrame(request);
          overlay.remove();
        });
    },
  };
  const skipOnKey = (event: KeyboardEvent): void => {
    event.stopPropagation();
    if (!event.repeat && ["Enter", " ", "Escape"].includes(event.key)) {
      event.preventDefault();
      flight.skip();
    }
  };
  window.addEventListener("keydown", skipOnKey, true);
  overlay.addEventListener("click", () => flight.skip());
  current = flight;
  return flight;
}
