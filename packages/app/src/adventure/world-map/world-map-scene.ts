import {
  findNeighbourInDirection,
  findWorldMapPath,
  type WorldMap,
  WorldMapGraph,
  WorldMapNodeKind,
  type WorldMapStep,
  type WorldMapUnlock,
} from "@pokemon-tactic/core";
import { ScreenDirection } from "../../input/input-router";
import type { SleepingSnorlax } from "../story/storyline";
import type { WildSighting } from "../story/wild-sightings";
import { WORLD_MAP_SIGHTING_HIT_SIZE } from "./constants";
import type { LoadedWorldMapAtlas } from "./load-world-map-atlas";
import { WorldMapCamera } from "./world-map-camera";
import { worldMapDaylight } from "./world-map-daylight";
import { pickNode, widenBox } from "./world-map-picking";
import { WorldMapRenderer } from "./world-map-renderer";
import { WorldMapScenery } from "./world-map-scenery";
import { WorldMapTraveller } from "./world-map-traveller";
import type { ZoneLook } from "./zone-map";

/** Temps compté au plus par image : au-delà, la scène ralentit au lieu de sauter. */
const MAX_STEP_SECONDS = 0.05;
/** Un vol garde sa vraie durée jusqu'à quatre images par seconde : on attend qu'il se pose. */
const MAX_FLIGHT_STEP_SECONDS = 0.25;

/**
 * Écart minimal entre deux images, sous les 16,7 ms d'un écran 60 Hz pour ne jamais en sauter une : un écran
 * 120 Hz rend une image sur deux (60 i/s), un 144 Hz aussi (72 i/s) au lieu de tout redessiner à chaque rappel.
 */
const MIN_FRAME_MS = 12;

const DIRECTION_VECTOR: Readonly<Record<ScreenDirection, readonly [number, number]>> = {
  [ScreenDirection.Up]: [0, -1],
  [ScreenDirection.Down]: [0, 1],
  [ScreenDirection.Left]: [-1, 0],
  [ScreenDirection.Right]: [1, 0],
};

/** Hauteur de Red au-dessus de son pied : la caméra vise son buste plutôt que ses pieds. */
const RED_CAMERA_LIFT = 20;

/**
 * La carte du monde en jeu : canvas, boucle `requestAnimationFrame`, caméra, Red, survol et curseur.
 * L'écran (`world-map-screen.ts`) lui passe les gestes et lit son état pour le cartouche du lieu.
 */
export class WorldMapScene {
  /** L'heure de la carte, gardée d'une scène à l'autre : un combat ne ramène pas le matin. */
  private static time = 0;
  readonly canvas: HTMLCanvasElement;
  readonly graph: WorldMapGraph;
  readonly traveller: WorldMapTraveller;
  readonly camera: WorldMapCamera;
  hovered: string | null = null;
  /** Curseur clavier / manette ; `null` tant que le joueur ne s'en sert pas. */
  cursor: string | null = null;
  private readonly scenery: WorldMapScenery;
  private readonly renderer: WorldMapRenderer;
  private readonly resizeObserver: ResizeObserver;
  private cameraOnCursor = false;
  private frameRequest = 0;
  private lastTime = 0;
  /** Vrai : Red ne quitte pas `from` vers `to` (verrou de la trame de l'Aventure, plan 255). */
  departureGuard: ((from: string, to: string) => boolean) | null = null;
  /** Faux : un verrou de la trame ferme ce passage, un trajet le contourne s'il peut. */
  isPassageOpen: (from: string, to: string) => boolean = () => true;
  /** Vrai : ce lieu est d'une autre région, un trajet n'y passe que s'il le faut. */
  isAbroad: (id: string) => boolean = () => false;
  /** Lieux encore fermés par la trame (Aventure) : assombris, et Red refuse d'y partir. */
  locked: ReadonlySet<string> = new Set();
  /** Le lieu de la prochaine étape de la trame : un « ! » au-dessus. */
  questNodes: readonly string[] = [];
  /** Les étapes où un dresseur attend qu'on le défie : une petite bulle « … » au-dessus. */
  challengerNodes: readonly string[] = [];
  /** Un dresseur a vu Red : un « ! » au-dessus de lui (plan 258). */
  alerted = false;
  /** Les Ronflex qui dorment : ils se dessinent sur leur étape. */
  sleepers: readonly SleepingSnorlax[] = [];
  /** Les rencontres sauvages visibles, chacune sur son étape (plan 310). */
  sightings: readonly WildSighting[] = [];
  /** L'espèce qui porte Red en vol. */
  private bearer: string | null = null;
  private onLanded: (() => void) | null = null;
  /** La carte vient d'être peinte pour la première fois. */
  onFirstPaint: (() => void) | null = null;
  /** Un clic sur un lieu fermé : l'écran dit pourquoi. */
  lockedGuard: ((target: string) => void) | null = null;
  /** Voisins de Red à l'arrêt par une liaison ouverte, recalculés quand il part ou s'arrête. */
  private reachable: ReadonlySet<string> = new Set();

  constructor(
    private readonly host: HTMLElement,
    map: WorldMap,
    atlas: LoadedWorldMapAtlas,
    look: ZoneLook,
    /** Liaisons ouvertes : trajets et anneaux des voisins joignables s'y limitent. */
    private readonly unlocked: ReadonlySet<WorldMapUnlock>,
    /** Red a atteint un nœud ou changé de trajet : le cartouche du lieu se met à jour. */
    private readonly onTravellerChanged: () => void,
    /** Nœud de départ (la sauvegarde de l'Aventure, plan 255) ; défaut : le départ de la carte. */
    start: string = map.start,
  ) {
    this.graph = new WorldMapGraph(map);
    this.traveller = new WorldMapTraveller(this.graph, start);
    this.camera = new WorldMapCamera(map.frame.width, map.frame.height);
    this.camera.x = this.traveller.x;
    this.camera.y = this.traveller.y - RED_CAMERA_LIFT;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "wm-canvas";
    this.canvas.dataset.testid = "world-map-canvas";
    host.append(this.canvas);
    // Fond toujours opaque (`WORLD_MAP_ABYSS_COLOR` peint à chaque image) : pas de canal alpha à composer.
    const context = this.canvas.getContext("2d", { alpha: false });
    if (!context) {
      throw new Error("2D canvas unavailable");
    }
    this.scenery = new WorldMapScenery(map, atlas, look.habitats);
    this.renderer = new WorldMapRenderer(context, map, this.graph, atlas, this.scenery, look);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.resize();
    this.refreshReachable();
  }

  start(): void {
    this.lastTime = performance.now();
    const loop = (now: number): void => {
      this.frameRequest = requestAnimationFrame(loop);
      // Trop tôt : on saute ce rappel, le temps écoulé s'ajoute au suivant.
      if (now - this.lastTime < MIN_FRAME_MS) {
        return;
      }
      const elapsed = (now - this.lastTime) / 1000;
      this.lastTime = now;
      this.update(Math.min(MAX_STEP_SECONDS, elapsed), Math.min(MAX_FLIGHT_STEP_SECONDS, elapsed));
      this.renderer.render({
        time: WorldMapScene.time,
        camera: this.camera,
        traveller: this.traveller,
        highlighted: this.highlighted,
        cursor: this.cursor,
        reachable: this.reachable,
        locked: this.locked,
        quests: this.questNodes,
        challengers: this.challengerNodes,
        alerted: this.alerted,
        sleepers: this.sleepers,
        sightings: this.sightings,
        bearer: this.bearer,
      });
      this.onFirstPaint?.();
      this.onFirstPaint = null;
    };
    this.frameRequest = requestAnimationFrame(loop);
  }

  dispose(): void {
    cancelAnimationFrame(this.frameRequest);
    this.resizeObserver.disconnect();
    this.canvas.remove();
  }

  /** Part de nuit sur la carte : 0 le jour, 1 en pleine nuit. */
  get night(): number {
    return worldMapDaylight(WorldMapScene.time).night;
  }

  /** Le nœud mis en avant : celui du curseur s'il est actif, sinon celui sous la souris. */
  get highlighted(): string | null {
    return this.cursor ?? this.hovered;
  }

  private update(deltaSeconds: number, flightSeconds: number): void {
    WorldMapScene.time += deltaSeconds;
    if (this.traveller.update(this.traveller.altitude === null ? deltaSeconds : flightSeconds)) {
      this.refreshReachable();
      this.onTravellerChanged();
      this.onLanded?.();
      this.onLanded = null;
    }
    this.scenery.update(deltaSeconds, this.traveller, this.camera.view(), this.night);
    if (this.camera.follow) {
      if (this.cameraOnCursor && this.cursor !== null) {
        const node = this.graph.node(this.cursor);
        this.camera.approach(node.x, node.y, deltaSeconds);
      } else {
        // À vélo, elle rattrape Red deux fois plus vite : il reste au même endroit de l'écran qu'à pied.
        this.camera.approach(
          this.traveller.x,
          this.traveller.y - RED_CAMERA_LIFT,
          deltaSeconds * this.traveller.pace,
        );
      }
    }
  }

  private resize(): void {
    const devicePixelRatio = Math.max(1, Math.round(window.devicePixelRatio || 1));
    const width = Math.max(1, this.host.clientWidth);
    const height = Math.max(1, this.host.clientHeight);
    if (
      devicePixelRatio === this.camera.devicePixelRatio &&
      width * devicePixelRatio === this.canvas.width &&
      height * devicePixelRatio === this.canvas.height
    ) {
      return;
    }
    this.camera.devicePixelRatio = devicePixelRatio;
    this.camera.width = width * devicePixelRatio;
    this.camera.height = height * devicePixelRatio;
    this.canvas.width = width * devicePixelRatio;
    this.canvas.height = height * devicePixelRatio;
    // Taille CSS calculée à l'exécution : le tampon est en pixels de l'appareil, l'affichage en CSS.
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.camera.clamp();
  }

  /** Voisins de Red à l'arrêt : joignables d'un clic, entourés d'un anneau. */
  private refreshReachable(): void {
    this.reachable = this.traveller.moving
      ? new Set()
      : new Set(
          this.graph
            .neighbours(this.traveller.node)
            .filter((step) => this.unlocked.has(step.edge.unlock))
            .map((step) => step.to),
        );
  }

  /**
   * Le nœud sous un point CSS du canvas : le nom dessiné là, sinon le rond visé en plein cœur, sinon la ville ou
   * le lieu dont l'icône est dessinée là (le premier plan gagne), sinon le nœud le plus proche dans son rayon de
   * saisie (les étapes), sinon le sauvage visible.
   */
  nodeAt(x: number, y: number): string | null {
    const devicePixelRatio = this.camera.devicePixelRatio;
    const [mapX, mapY] = this.camera.toMap(x, y);
    return pickNode({
      nodes: this.camera.isOverview
        ? this.graph.map.nodes.filter((node) => node.kind === WorldMapNodeKind.Town)
        : this.graph.map.nodes,
      canvas: { x: x * devicePixelRatio, y: y * devicePixelRatio },
      map: { x: mapX, y: mapY },
      zoom: this.camera.zoom,
      sites: this.renderer.siteHits,
      sightings: this.renderer.sightingHits.map((hit) =>
        widenBox(hit, WORLD_MAP_SIGHTING_HIT_SIZE * devicePixelRatio),
      ),
    });
  }

  /** Position CSS d'un nœud, relative au canvas. */
  nodePosition(id: string): { x: number; y: number } {
    const node = this.graph.node(id);
    const [x, y] = this.camera.toCss(node.x, node.y);
    return { x, y };
  }

  /**
   * Le plus court chemin ouvert depuis là où Red repartira, dans sa région si elle y suffit. Sans aucun, celui qui bute sur un verrou, dont
   * l'écran dit la raison ; `null` si le nœud est injoignable.
   */
  pathTo(target: string): WorldMapStep[] | null {
    const { origin } = this.traveller;
    const staysHome = (from: string, to: string): boolean =>
      !this.isAbroad(to) && this.isPassageOpen(from, to);
    return (
      findWorldMapPath(this.graph, origin, target, this.unlocked, staysHome) ??
      findWorldMapPath(this.graph, origin, target, this.unlocked, this.isPassageOpen) ??
      findWorldMapPath(this.graph, origin, target, this.unlocked)
    );
  }

  /** Red est-il arrêté sur ce nœud ? */
  isHere(id: string): boolean {
    return !this.traveller.moving && this.traveller.node === id;
  }

  /**
   * Part vers `target` par le plus court chemin ; en marche vers elle, s'y arrête. Rien ne se passe si Red y est
   * déjà ou ne peut l'atteindre.
   */
  travelTo(target: string): void {
    if (this.locked.has(target)) {
      this.lockedGuard?.(target);
      return;
    }
    const path = this.pathTo(target);
    const first = path?.[0];
    if (
      first !== undefined &&
      !this.traveller.moving &&
      this.departureGuard?.(this.traveller.node, first.to) === true
    ) {
      return;
    }
    if (!this.traveller.redirect(path)) {
      return;
    }
    this.followRed();
    this.refreshReachable();
    this.onTravellerChanged();
  }

  /** Red part pour une autre région : il sort de l'écran, que la caméra ne quitte pas. Rend quand c'est fini. */
  flyAway(bearer: string, isWestward: boolean): Promise<void> {
    this.bearer = bearer;
    this.clearCursor();
    const { left, right } = this.camera.view();
    const seconds = this.traveller.flyAway((right - left) * (isWestward ? -1 : 1));
    this.camera.follow = false;
    this.refreshReachable();
    return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
  }

  /** Red arrive d'une autre région et se pose ; la caméra l'attend. Rend quand il est à terre. */
  land(bearer: string, isWestward: boolean): Promise<void> {
    this.bearer = bearer;
    this.traveller.land(isWestward);
    this.camera.follow = false;
    this.refreshReachable();
    return new Promise((resolve) => {
      this.onLanded = resolve;
    });
  }

  /** S'envole pour une ville, porté par `bearer` ; rien si Red est déjà en route. */
  flyTo(town: string, bearer: string): void {
    if (this.traveller.moving) {
      return;
    }
    this.bearer = bearer;
    this.traveller.flyTo(town);
    this.clearCursor();
    this.followRed();
    this.refreshReachable();
    this.onTravellerChanged();
  }

  /** Le curseur saute au voisin dans la direction poussée ; il part de Red à sa première pression. */
  moveCursor(direction: ScreenDirection): void {
    const from = this.cursor ?? this.traveller.origin;
    if (this.cursor === null) {
      this.cursor = from;
    } else {
      const [dx, dy] = DIRECTION_VECTOR[direction];
      this.cursor = findNeighbourInDirection(this.graph, from, dx, dy) ?? from;
    }
    this.cameraOnCursor = true;
    this.camera.follow = true;
  }

  clearCursor(): void {
    this.cursor = null;
    this.cameraOnCursor = false;
  }

  followRed(): void {
    this.cameraOnCursor = false;
    this.camera.follow = true;
  }

  panBy(dx: number, dy: number): void {
    this.camera.panBy(dx, dy);
  }

  /** Un cran de zoom ; autour du point CSS donné (souris, doigts) ou du centre (touches). */
  zoomBy(step: 1 | -1, anchor?: { x: number; y: number }): void {
    if (this.camera.zoomBy(step, anchor) && anchor !== undefined) {
      this.camera.follow = false;
    }
  }

  setZoomIndex(index: number): void {
    this.camera.setZoomIndex(index);
  }
}
