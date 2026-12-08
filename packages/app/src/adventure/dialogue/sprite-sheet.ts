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
    const cached = this.urls.get(id);
    if (cached !== undefined) {
      return cached;
    }
    const frame = this.manifest?.frames[id];
    if (frame === undefined || this.image === null) {
      return null;
    }
    const canvas = document.createElement("canvas");
    canvas.width = frame.w;
    canvas.height = frame.h;
    canvas
      .getContext("2d")
      ?.drawImage(this.image, frame.x, frame.y, frame.w, frame.h, 0, 0, frame.w, frame.h);
    const url = canvas.toDataURL();
    this.urls.set(id, url);
    return url;
  }
}

export const trainerPortraits = new SpriteSheet(
  "assets/sprites/trainer-portraits.png",
  "assets/sprites/trainer-portraits.json",
);

export const adventureItemIcons = new SpriteSheet(
  "assets/sprites/adventure-items.png",
  "assets/sprites/adventure-items.json",
);
