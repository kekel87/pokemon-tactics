/** Un sauvage surgit : trois flashs blancs. */
const FLASH_MS = 600;
/** Un dresseur a vu Red : le « ! » reste ce temps au-dessus de sa tête. */
const ALERT_MS = 700;
/** Le volet noir qui se referme sur la carte. */
const WIPE_MS = 450;
/** Le volet s'efface sur le combat, ou sur ce qui lui reste à charger. */
const REVEAL_MS = 200;

export interface EncounterIntroOptions {
  /** La racine de l'écran de la carte, figée en copie sous les flashs et le volet. */
  readonly screen: HTMLElement;
  readonly kind: "wild" | "trainer";
  readonly setAlerted: (alerted: boolean) => void;
  /** La carte est figée et couverte : le combat peut se monter dessous. */
  readonly onCovered: () => void;
}

/**
 * L'entrée en combat sur la carte (plan 258) : « ! » au-dessus de Red contre un dresseur, puis la
 * carte est figée dans une couche posée sur la page, et le combat se charge dessous pendant les
 * flashs (contre un sauvage) et le volet noir (retour de recette du 2026-12-10). Les animations ne
 * touchent qu'à l'opacité et à l'échelle : elles restent fluides pendant que Babylon se monte.
 * La couche bloque les clics jusqu'à ce qu'elle s'efface.
 */
export async function playEncounterIntro(options: EncounterIntroOptions): Promise<void> {
  if (options.kind === "trainer") {
    options.setAlerted(true);
    await new Promise((resolve) => window.setTimeout(resolve, ALERT_MS));
    options.setAlerted(false);
  }
  const overlay = document.createElement("div");
  overlay.className = "adv-encounter";
  overlay.dataset.testid = "adventure-encounter";
  const flash = document.createElement("div");
  flash.className = "adv-encounter-flash";
  const bars = (["top", "bottom"] as const).map((side) => {
    const bar = document.createElement("div");
    bar.className = "adv-encounter-bar";
    bar.dataset.side = side;
    return bar;
  });
  overlay.append(freezeScreen(options.screen), flash, ...bars);
  document.body.append(overlay);

  // Tout est programmé d'un coup, délais compris : le compositeur joue la suite à l'heure même
  // quand Babylon occupe le fil principal (enchaîner sur `finished` l'allongeait de près d'une seconde).
  const wipeDelay = options.kind === "wild" ? FLASH_MS : 0;
  const animations: Animation[] = [];
  if (options.kind === "wild") {
    animations.push(
      flash.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], {
        duration: FLASH_MS / 3,
        iterations: 3,
      }),
    );
  }
  for (const bar of bars) {
    animations.push(
      bar.animate([{ scale: "1 0" }, { scale: "1 1" }], {
        delay: wipeDelay,
        duration: WIPE_MS,
        easing: "ease-in",
        fill: "forwards",
      }),
    );
  }
  const reveal = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
    delay: wipeDelay + WIPE_MS,
    duration: REVEAL_MS,
    fill: "forwards",
  });
  // Le combat se monte une fois les animations parties, pas avant : sa première tâche longue
  // retarderait leur départ.
  await Promise.all([...animations, reveal].map((animation) => animation.ready));
  options.onCovered();
  await reveal.finished;
  overlay.remove();
}

/**
 * Une copie inerte de l'écran : le DOM cloné, chaque canvas recopié (un clone de canvas naît vide).
 * Les `data-testid` sont retirés pour qu'aucun localisateur ne voie deux cartes.
 */
function freezeScreen(screen: HTMLElement): HTMLElement {
  const frozen = screen.cloneNode(true);
  if (!(frozen instanceof HTMLElement)) {
    return document.createElement("div");
  }
  const sources = screen.querySelectorAll("canvas");
  frozen.querySelectorAll("canvas").forEach((copy, index) => {
    const source = sources[index];
    if (source !== undefined) {
      copy.width = source.width;
      copy.height = source.height;
      copy.getContext("2d")?.drawImage(source, 0, 0);
    }
  });
  frozen.removeAttribute("data-testid");
  for (const element of frozen.querySelectorAll("[data-testid]")) {
    element.removeAttribute("data-testid");
  }
  frozen.classList.add("adv-encounter-frozen");
  frozen.inert = true;
  return frozen;
}
