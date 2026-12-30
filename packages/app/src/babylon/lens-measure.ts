import {
  type DaylightLook,
  HAZY_DAY_LOOK,
  HAZY_NIGHT_LOOK,
  NIGHT_LOOK,
} from "@pokemon-tactic/render-ports";

/** Essai TACHE-62 : `?mesure=1` compare la fluidité avec et sans effets, puis affiche les chiffres. */

const SETTLE_MS = 3000;
const MEASURE_MS = 8000;
const CALM_MS = 2000;
const HITCH_MS = 100;
const READY_TIMEOUT_MS = 60_000;

/** « Sans effets » passe deux fois : si la seconde est plus lente, le téléphone a chauffé. */
const PASSES: readonly { name: string; look: DaylightLook | null }[] = [
  { name: "Sans effets", look: null },
  { name: "Jour et brume", look: HAZY_DAY_LOOK },
  { name: "Nuit", look: NIGHT_LOOK },
  { name: "Nuit et brume", look: HAZY_NIGHT_LOOK },
  { name: "Sans effets (2)", look: null },
];

interface MeasuredScene {
  setDaylightLook(look: DaylightLook | null): void;
}

/** La durée de chaque image jusqu'à ce que `isDone` le dise. */
function recordFrames(isDone: (frames: readonly number[], elapsed: number) => boolean) {
  return new Promise<number[]>((resolve) => {
    const frames: number[] = [];
    const start = performance.now();
    let last = start;
    const next = () => {
      const now = performance.now();
      frames.push(now - last);
      last = now;
      if (isDone(frames, now - start)) {
        resolve(frames);
      } else {
        requestAnimationFrame(next);
      }
    };
    requestAnimationFrame(next);
  });
}

const during = (duration: number) => recordFrames((_, elapsed) => elapsed >= duration);

/** Le chargement est fini quand plus aucune image ne traîne depuis un moment. */
function calm() {
  let sinceHitch = 0;
  return recordFrames((frames, elapsed) => {
    const frame = frames.at(-1) ?? 0;
    sinceHitch = frame > HITCH_MS ? 0 : sinceHitch + frame;
    return (sinceHitch >= CALM_MS && elapsed >= SETTLE_MS) || elapsed >= READY_TIMEOUT_MS;
  });
}

function summary(frames: readonly number[]): string {
  const sorted = [...frames].sort((a, b) => a - b);
  const total = frames.reduce((sum, frame) => sum + frame, 0);
  const slow = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  return `${Math.round((frames.length * 1000) / total)} images/s, creux à ${Math.round(1000 / slow)}`;
}

function graphicsName(): string {
  const context = document.createElement("canvas").getContext("webgl2");
  const info = context?.getExtension("WEBGL_debug_renderer_info");
  return info ? String(context?.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "inconnue";
}

export async function measureLooks(scene: MeasuredScene): Promise<void> {
  if (!new URLSearchParams(window.location.search).has("mesure")) {
    return;
  }
  const panel = document.createElement("pre");
  panel.dataset.testid = "lens-measure";
  panel.style.cssText =
    "position:fixed;inset:auto 8px 8px 8px;z-index:9999;margin:0;padding:12px;background:#000c;color:#fff;font:14px/1.5 monospace;white-space:pre-wrap;pointer-events:none";
  document.body.append(panel);
  const lines = [
    `Puce : ${graphicsName()}`,
    `Écran : ${window.innerWidth} × ${window.innerHeight}, densité ${window.devicePixelRatio}`,
  ];
  const show = (status: string) => {
    panel.textContent = [...lines, status].join("\n");
  };
  show("Chargement… ne touche à rien.");
  if (!document.body.classList.contains("sb-panel-hidden")) {
    document.querySelector<HTMLElement>("[data-testid=sandbox-panel-toggle]")?.click();
  }
  await calm();
  for (const [index, { name, look }] of PASSES.entries()) {
    show(`Mesure ${index + 1} sur ${PASSES.length}… ne touche à rien.`);
    scene.setDaylightLook(look);
    await during(SETTLE_MS);
    lines.push(`${name} : ${summary(await during(MEASURE_MS))}`);
  }
  show("Fini. Fais une capture d'écran.");
}
