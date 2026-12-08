interface SheetManifest {
  frames: Record<string, { x: number; y: number; w: number; h: number }>;
  credits?: Record<string, string>;
}

/**
 * Une planche empaquetée (`trainer-portraits.png`, `adventure-items.png`, plan 255) découpée en
 * images par id. Chargée à la demande, une fois ; chaque découpe est mise en cache en data URL.
 */
export class SpriteSheet {
  private loading: Promise<void> | null = null;
  private image: HTMLImageElement | null = null;
  private manifest: SheetManifest | null = null;
  private readonly urls = new Map<string, string>();

  constructor(
    private readonly imageUrl: string,
    private readonly manifestUrl: string,
  ) {}

  load(): Promise<void> {
    this.loading ??= Promise.all([
      fetch(this.manifestUrl).then((response) => response.json() as Promise<SheetManifest>),
      new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`sheet not found: ${this.imageUrl}`));
        image.src = this.imageUrl;
      }),
    ]).then(([manifest, image]) => {
      this.manifest = manifest;
      this.image = image;
    });
    return this.loading;
  }

  credit(id: string): string | undefined {
    return this.manifest?.credits?.[id];
  }

  /** Data URL de l'image `id` ; `null` tant que la planche n'est pas chargée ou si l'id manque. */
  url(id: string): string | null {
    return this.crop(id, null);
  }

  /**
   * Data URL d'une partie de l'image `id` : `area` en pixels, relatif au coin de l'image ; `null` pour
   * l'image entière.
   */
  crop(
    id: string,
    area: { x: number; y: number; w: number; h: number } | null,
    background: readonly BackgroundRow[] = [],
  ): string | null {
    const key =
      area === null ? id : `${id}@${area.x},${area.y},${area.w},${area.h}/${background.join("|")}`;
    const cached = this.urls.get(key);
    if (cached !== undefined) {
      return cached;
    }
    const frame = this.manifest?.frames[id];
    if (frame === undefined || this.image === null) {
      return null;
    }
    const part = area ?? { x: 0, y: 0, w: frame.w, h: frame.h };
    const canvas = document.createElement("canvas");
    canvas.width = part.w;
    canvas.height = part.h;
    const context = canvas.getContext("2d");
    // Fond rangée par rangée : une teinte pleine, ou deux en damier pour tramer le passage.
    background.forEach((colors, y) => {
      if (context === null) {
        return;
      }
      for (let x = 0; x < part.w; x++) {
        context.fillStyle = colors[(x + y + 1) % colors.length] ?? "";
        context.fillRect(x, y, 1, 1);
      }
    });
    context?.drawImage(
      this.image,
      frame.x + part.x,
      frame.y + part.y,
      part.w,
      part.h,
      0,
      0,
      part.w,
      part.h,
    );
    const url = canvas.toDataURL();
    this.urls.set(key, url);
    return url;
  }
}

/** Une rangée de fond : une teinte, ou deux alternées en damier. */
type BackgroundRow = readonly [string] | readonly [string, string];

export const trainerPortraits = new SpriteSheet(
  "assets/sprites/trainer-portraits.png",
  "assets/sprites/trainer-portraits.json",
);

export const adventureItemIcons = new SpriteSheet(
  "assets/sprites/adventure-items.png",
  "assets/sprites/adventure-items.json",
);

/** Taille d'un portrait de combat : celle des portraits de Pokémon (`portraits.png`). */
const BATTLE_PORTRAIT_SIZE = 40;

/**
 * Coin du buste dans chaque portrait de dialogue (80×80) : le portrait de combat en est un carré de
 * 40 px à l'échelle d'origine, sans agrandissement (choix de l'humain, plan 255). Cadré à la main
 * quand un bras levé ou un sac décentre la tête.
 */
const BATTLE_PORTRAIT_ORIGIN: Readonly<Record<string, readonly [number, number]>> = {
  blue: [19, 12],
  brock: [17, 6],
  "bug-catcher": [20, 12],
  camper: [22, 14],
  clerk: [19, 4],
  giovanni: [28, 6],
  hiker: [25, 6],
  lass: [20, 13],
  misty: [19, 7],
  mom: [20, 2],
  nurse: [13, 6],
  oak: [21, 6],
  picnicker: [21, 12],
  red: [20, 12],
  "rocket-grunt": [25, 7],
  "rocket-grunt-f": [12, 7],
  "super-nerd": [20, 8],
  youngster: [21, 14],
};

/**
 * Fond des bustes, relevé pixel par pixel sur les portraits de Pokémon (PMDCollab, `portraits.png`)
 * pour que les deux se lisent ensemble dans la frise : cinq teintes du ciel à l'herbe pâle, reliées
 * par deux ou trois rangées en damier. Une entrée par rangée, 40 en tout.
 */
const BATTLE_PORTRAIT_BACKGROUND: readonly BackgroundRow[] = (() => {
  const [sky, haze, mint, straw, grass] = ["#77c7d7", "#8fcfc7", "#afd7b7", "#dfe7bf", "#e7f7b7"];
  const bands: readonly (readonly [BackgroundRow, number])[] = [
    [[sky], 5],
    [[sky, haze], 2],
    [[haze], 4],
    [[haze, mint], 3],
    [[mint], 2],
    [[mint, straw], 2],
    [[straw], 2],
    [[straw, grass], 3],
    [[grass], 17],
  ];
  return bands.flatMap(([row, count]) => Array.from({ length: count }, () => row));
})();

/** Le buste d'un dresseur pour la fiche et la frise des tours du combat. */
export function trainerBattlePortraitUrl(portraitId: string): string | null {
  const [x, y] = BATTLE_PORTRAIT_ORIGIN[portraitId] ?? [20, 8];
  return trainerPortraits.crop(
    portraitId,
    { x, y, w: BATTLE_PORTRAIT_SIZE, h: BATTLE_PORTRAIT_SIZE },
    BATTLE_PORTRAIT_BACKGROUND,
  );
}
