import { bucketOf, FRAME_RATE_BUCKETS, LOWEST_FRAME_RATE_BUCKET } from "./telemetry-contract";

/** En dessous, la moyenne ne dit que le démarrage du combat. */
const MIN_MEASURED_MS = 5000;
/** Un onglet caché ne dessine plus : ce trou n'est pas une lenteur. */
const MAX_GAP_MS = 1000;

export interface FrameRateMeter {
  /** Le palier d'images par seconde depuis le départ, `null` quand on n'a pas assez regardé. */
  stop(): string | null;
}

export function startFrameRateMeter(): FrameRateMeter {
  let frames = 0;
  let measuredMs = 0;
  let previous: number | null = null;
  let request = 0;

  const tick = (now: number): void => {
    if (previous !== null && now - previous <= MAX_GAP_MS) {
      frames += 1;
      measuredMs += now - previous;
    }
    previous = now;
    request = requestAnimationFrame(tick);
  };
  request = requestAnimationFrame(tick);

  return {
    stop() {
      cancelAnimationFrame(request);
      return measuredMs < MIN_MEASURED_MS
        ? null
        : bucketOf(
            Math.round((frames * 1000) / measuredMs),
            FRAME_RATE_BUCKETS,
            LOWEST_FRAME_RATE_BUCKET,
          );
    },
  };
}
