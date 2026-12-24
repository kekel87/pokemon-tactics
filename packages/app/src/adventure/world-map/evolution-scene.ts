import { getPortraitUrl } from "../../team/portrait-sheet";
import { pokemonStills } from "./pokemon-stills";

/** Agrandissement des sprites de combat, en pixels nets. */
const STILL_SCALE = 4;

/** L'ancienne forme, seule, avant que la lumière la gagne. */
const INTRO_MS = 700;
/** Battements entre les deux silhouettes, du plus lent au plus rapide. */
const BEAT_FIRST_MS = 420;
const BEAT_LAST_MS = 50;
const BEAT_FACTOR = 0.82;
/** L'éclair blanc qui révèle la nouvelle forme. */
const FLASH_MS = 500;

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => window.setTimeout(resolve, ms));

/**
 * La séquence d'évolution (décision de l'humain du 2026-12-08) : l'ancienne forme, puis sa silhouette
 * blanche qui bat avec celle de la nouvelle de plus en plus vite, un éclair, la nouvelle forme en
 * couleurs. Rend une fonction qui retire la scène, à appeler une fois le texte de félicitations lu.
 */
export async function playEvolution(
  host: HTMLElement,
  from: string,
  to: string,
): Promise<() => void> {
  const overlay = document.createElement("div");
  overlay.className = "adv-evolution";
  overlay.dataset.testid = "adventure-evolution";
  // Repli sur les portraits (fond opaque, la silhouette est alors un carré) si un sprite manque.
  const [fromUrl, toUrl] = (await pokemonStills([from, to])) ?? [
    getPortraitUrl(from),
    getPortraitUrl(to),
  ];
  const portrait = document.createElement("img");
  portrait.className = "adv-evolution-portrait";
  portrait.alt = "";
  portrait.src = fromUrl ?? getPortraitUrl(from);
  await portrait.decode().catch(() => undefined);
  // Taille d'affichage = taille du sprite × l'agrandissement : connue seulement à l'exécution.
  portrait.width = portrait.naturalWidth * STILL_SCALE;
  portrait.height = portrait.naturalHeight * STILL_SCALE;
  const flash = document.createElement("div");
  flash.className = "adv-evolution-flash";
  overlay.append(portrait, flash);
  host.append(overlay);

  await overlay.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: "forwards" })
    .finished;
  await wait(INTRO_MS);
  overlay.dataset.phase = "glow";
  let showingNew = false;
  for (let beat = BEAT_FIRST_MS; beat > BEAT_LAST_MS; beat *= BEAT_FACTOR) {
    await wait(beat);
    showingNew = !showingNew;
    portrait.src = (showingNew ? toUrl : fromUrl) ?? "";
  }
  portrait.src = toUrl ?? getPortraitUrl(to);
  await flash.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: FLASH_MS / 2,
    fill: "forwards",
  }).finished;
  overlay.dataset.phase = "done";
  await flash.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: FLASH_MS / 2,
    fill: "forwards",
  }).finished;
  return () => overlay.remove();
}
