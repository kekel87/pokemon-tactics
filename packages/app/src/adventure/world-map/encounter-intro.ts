/** Un sauvage surgit : trois flashs blancs. */
const FLASH_MS = 600;
/** Un dresseur a vu Red : le « ! » reste ce temps au-dessus de sa tête. */
const ALERT_MS = 700;
/** Le volet noir qui se referme sur la carte. */
const WIPE_MS = 450;

/**
 * L'entrée en combat sur la carte (plan 258) : flashs contre un sauvage, « ! » au-dessus de Red
 * contre un dresseur, puis un volet noir qui se referme. Rend la main une fois l'écran noir. La
 * couche bloque les clics pendant ce temps.
 */
export async function playEncounterIntro(
  host: HTMLElement,
  kind: "wild" | "trainer",
  setAlerted: (alerted: boolean) => void,
): Promise<void> {
  const overlay = document.createElement("div");
  overlay.className = "adv-encounter";
  overlay.dataset.testid = "adventure-encounter";
  overlay.dataset.kind = kind;
  const flash = document.createElement("div");
  flash.className = "adv-encounter-flash";
  const bars = (["top", "bottom"] as const).map((side) => {
    const bar = document.createElement("div");
    bar.className = "adv-encounter-bar";
    bar.dataset.side = side;
    return bar;
  });
  overlay.append(flash, ...bars);
  host.append(overlay);

  if (kind === "wild") {
    await flash.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], {
      duration: FLASH_MS / 3,
      iterations: 3,
    }).finished;
  } else {
    setAlerted(true);
    await new Promise((resolve) => window.setTimeout(resolve, ALERT_MS));
    setAlerted(false);
  }
  await Promise.all(
    bars.map(
      (bar) =>
        bar.animate([{ scale: "1 0" }, { scale: "1 1" }], {
          duration: WIPE_MS,
          easing: "ease-in",
          fill: "forwards",
        }).finished,
    ),
  );
}
