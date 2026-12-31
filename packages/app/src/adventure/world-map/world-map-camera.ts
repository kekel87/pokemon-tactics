import {
  WORLD_MAP_CAMERA_DECAY,
  WORLD_MAP_DEFAULT_ZOOM_INDEX,
  WORLD_MAP_NEAR_ZOOM_INDEX,
  WORLD_MAP_OVERVIEW_MIN_SHARE,
  WORLD_MAP_ZOOMS,
} from "./constants";

/** Le rectangle de carte visible, en pixels de carte. */
export interface WorldMapView {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * Passage carte → écran : origine entière en pixels de canvas, pour que toutes les images tombent
 * sur la même grille sans flou.
 */
export interface WorldMapOrigin {
  readonly offsetX: number;
  readonly offsetY: number;
  /** Pixels de canvas par pixel de carte (zoom × devicePixelRatio). */
  readonly scale: number;
}

/**
 * Caméra de la carte du monde : un centre en pixels de carte, un cran de `WORLD_MAP_ZOOMS`. Elle suit une
 * cible (Red, ou le curseur clavier) tant que `follow` vaut vrai ; un glissé la libère. Elle ne montre
 * jamais le bord du cadre (les crans trop petits pour l'écran sont sautés), sauf celui du Japon vu de loin.
 */
export class WorldMapCamera {
  x = 0;
  y = 0;
  zoomIndex = WORLD_MAP_DEFAULT_ZOOM_INDEX;
  follow = true;
  /** Taille du canvas en pixels de canvas, et rapport pixels de canvas / pixels CSS. */
  width = 1;
  height = 1;
  devicePixelRatio = 1;

  constructor(
    private readonly frameWidth: number,
    private readonly frameHeight: number,
    /** Le Japon entier se voit de loin, bords compris. */
    private readonly hasOverview: boolean,
  ) {}

  /** Vue de loin : villes en points, sans icônes ni décor. */
  get isOverview(): boolean {
    return this.zoomIndex < WORLD_MAP_NEAR_ZOOM_INDEX;
  }

  get zoom(): number {
    return WORLD_MAP_ZOOMS[this.zoomIndex] ?? 1;
  }

  get scale(): number {
    return this.zoom * this.devicePixelRatio;
  }

  view(): WorldMapView {
    const viewWidth = this.width / this.scale;
    const viewHeight = this.height / this.scale;
    return {
      left: this.x - viewWidth / 2,
      top: this.y - viewHeight / 2,
      right: this.x + viewWidth / 2,
      bottom: this.y + viewHeight / 2,
    };
  }

  /** `view` : le rectangle déjà calculé pour cette image, pour ne pas le refaire. */
  origin(view: WorldMapView = this.view()): WorldMapOrigin {
    const scale = this.scale;
    return {
      offsetX: Math.round(-view.left * scale),
      offsetY: Math.round(-view.top * scale),
      scale,
    };
  }

  /**
   * Le plus petit cran dont la vue tient dans le cadre, à la taille actuelle de l'écran ; pour une carte qui se
   * voit de loin, le premier, sauf sur un écran si large qu'elle s'y perdrait dans la mer.
   */
  minZoomIndex(): number {
    if (this.hasOverview) {
      const drawnWidth = this.frameWidth * (WORLD_MAP_ZOOMS[0] ?? 1) * this.devicePixelRatio;
      return drawnWidth >= this.width * WORLD_MAP_OVERVIEW_MIN_SHARE
        ? 0
        : WORLD_MAP_NEAR_ZOOM_INDEX;
    }
    const index = WORLD_MAP_ZOOMS.findIndex(
      (zoom, zoomIndex) =>
        zoomIndex >= WORLD_MAP_NEAR_ZOOM_INDEX &&
        this.frameWidth * zoom * this.devicePixelRatio >= this.width &&
        this.frameHeight * zoom * this.devicePixelRatio >= this.height,
    );
    return index < 0 ? WORLD_MAP_ZOOMS.length - 1 : index;
  }

  /** Garde la vue dans le cadre : remonte au plus petit cran permis, puis borne le centre. */
  clamp(): void {
    this.zoomIndex = Math.max(this.zoomIndex, this.minZoomIndex());
    const viewWidth = this.width / this.scale;
    const viewHeight = this.height / this.scale;
    this.x =
      viewWidth >= this.frameWidth
        ? this.frameWidth / 2
        : Math.min(Math.max(this.x, viewWidth / 2), this.frameWidth - viewWidth / 2);
    this.y =
      viewHeight >= this.frameHeight
        ? this.frameHeight / 2
        : Math.min(Math.max(this.y, viewHeight / 2), this.frameHeight - viewHeight / 2);
  }

  /** Point de carte sous un point CSS relatif au canvas. */
  toMap(cssX: number, cssY: number): [number, number] {
    const origin = this.origin();
    return [
      (cssX * this.devicePixelRatio - origin.offsetX) / origin.scale,
      (cssY * this.devicePixelRatio - origin.offsetY) / origin.scale,
    ];
  }

  /** Point CSS relatif au canvas d'un point de carte. */
  toCss(x: number, y: number): [number, number] {
    const origin = this.origin();
    return [
      (origin.offsetX + x * origin.scale) / this.devicePixelRatio,
      (origin.offsetY + y * origin.scale) / this.devicePixelRatio,
    ];
  }

  /** Rapproche la caméra de sa cible, en douceur. */
  approach(targetX: number, targetY: number, deltaSeconds: number): void {
    const share = 1 - WORLD_MAP_CAMERA_DECAY ** deltaSeconds;
    this.x += (targetX - this.x) * share;
    this.y += (targetY - this.y) * share;
  }

  /** Déplace la carte comme un glissé de `dx`, `dy` pixels CSS (la carte suit le doigt). */
  panBy(dx: number, dy: number): void {
    const cssScale = this.zoom;
    this.x -= dx / cssScale;
    this.y -= dy / cssScale;
    this.follow = false;
    this.clamp();
  }

  /**
   * Change de cran de zoom en gardant fixe le point sous `anchor` (CSS, relatif au canvas), ou le
   * centre. Rend faux quand le zoom est déjà en butée.
   */
  zoomBy(step: number, anchor?: { x: number; y: number }): boolean {
    return this.setZoomIndex(this.zoomIndex + step, anchor);
  }

  setZoomIndex(
    index: number,
    anchor = {
      x: this.width / this.devicePixelRatio / 2,
      y: this.height / this.devicePixelRatio / 2,
    },
  ): boolean {
    const next = Math.min(WORLD_MAP_ZOOMS.length - 1, Math.max(this.minZoomIndex(), index));
    if (next === this.zoomIndex) {
      return false;
    }
    const before = this.toMap(anchor.x, anchor.y);
    this.zoomIndex = next;
    const after = this.toMap(anchor.x, anchor.y);
    this.x += before[0] - after[0];
    this.y += before[1] - after[1];
    this.clamp();
    return true;
  }
}
