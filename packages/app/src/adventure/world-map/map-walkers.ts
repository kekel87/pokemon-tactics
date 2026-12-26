import {
  findWorldMapPath,
  type WorldMapGraph,
  type WorldMapStep,
  type WorldMapUnlock,
} from "@pokemon-tactic/core";
import { ScreenDirection } from "../../input/input-router";
import { trainerSpriteId } from "../campaign/adventure-combat";
import type { MapCharacter } from "../story/map-characters";
import { pokemonName } from "../story/story-lines";
import { trainerName } from "../story/trainer-text";
import { WORLD_MAP_CHARACTER_FADE_SECONDS, WORLD_MAP_CHARACTER_SPEED } from "./constants";
import { directionOf, pointAlong } from "./world-map-traveller";

/** Quelqu'un à dessiner sur la carte (plan 337), à côté du rond de son étape. */
export interface CharacterMark {
  readonly id: string;
  readonly node: string;
  /** Les sprites de combat, côte à côte. */
  readonly sprites: readonly string[];
  /** Ce que dit le nom de l'étape au survol. */
  readonly name: string;
}

/** Au-delà, un groupe déborderait sur l'étape voisine : son nom dit combien ils sont. */
const LARGEST_GROUP = 3;

export function characterMark(character: MapCharacter): CharacterMark {
  const { id, node } = character;
  if (character.kind === "legend") {
    const { species } = character.foe;
    return { id, node, sprites: [species], name: pokemonName(species) };
  }
  const { trainers } = character;
  const names = [...new Set(trainers.map(trainerName))].join(", ");
  return {
    id,
    node,
    sprites: trainers.slice(0, LARGEST_GROUP).map(trainerSpriteId),
    name: trainers.length > 1 ? `${names} ×${trainers.length}` : names,
  };
}

/** Où il en est à l'écran : sur son étape, ou en chemin vers elle. */
export interface MapWalker {
  readonly mark: CharacterMark;
  x: number;
  y: number;
  direction: ScreenDirection;
  moving: boolean;
  /** De 0 à 1 : il apparaît en fondu. */
  opacity: number;
  /** De 0 sur la route à 1 à côté du rond, où il laisse la place à Red. */
  aside: number;
}

/** Au-delà de ce nombre d'étapes, il ne traverse pas la carte : il reparaît là-bas. */
const LONGEST_WALK = 8;

interface Walk {
  readonly path: readonly WorldMapStep[];
  readonly length: number;
  progress: number;
}

/**
 * Ce que l'écran montre des personnages de la carte : la sauvegarde les pose d'un coup, ils y vont à pied le long des
 * routes.
 */
export class MapWalkers {
  private readonly walkers = new Map<string, MapWalker>();
  private readonly walks = new Map<string, Walk>();

  constructor(
    private readonly graph: WorldMapGraph,
    private readonly unlocked: ReadonlySet<WorldMapUnlock>,
  ) {}

  get all(): readonly MapWalker[] {
    return [...this.walkers.values()];
  }

  /** Ceux de la partie ; `settled` : tous à leur place, sans marche ni fondu (la carte s'ouvre). */
  show(marks: readonly CharacterMark[], settled = false): void {
    for (const id of this.walkers.keys()) {
      if (!marks.some((mark) => mark.id === id)) {
        this.walkers.delete(id);
        this.walks.delete(id);
      }
    }
    for (const mark of marks) {
      const known = this.walkers.get(mark.id);
      if (known !== undefined && known.mark.node === mark.node) {
        this.walkers.set(mark.id, { ...known, mark });
        continue;
      }
      const { x, y } = this.graph.node(mark.node);
      const path =
        known === undefined || settled
          ? null
          : findWorldMapPath(this.graph, known.mark.node, mark.node, this.unlocked);
      if (known === undefined || path === null || path.length > LONGEST_WALK) {
        this.walks.delete(mark.id);
        this.walkers.set(mark.id, {
          mark,
          x,
          y,
          direction: ScreenDirection.Down,
          moving: false,
          opacity: settled ? 1 : 0,
          aside: 1,
        });
        continue;
      }
      // Encore en chemin : il finit d'abord son trajet.
      const { path: started = [], progress = 0 } = this.walks.get(mark.id) ?? {};
      const whole = [...started, ...path];
      this.walks.set(mark.id, {
        path: whole,
        length: whole.reduce((sum, { edge }) => sum + edge.length, 0),
        progress,
      });
      this.walkers.set(mark.id, { ...known, mark, moving: true });
    }
  }

  update(deltaSeconds: number): void {
    for (const [id, walker] of this.walkers) {
      walker.opacity = Math.min(
        1,
        walker.opacity + deltaSeconds / WORLD_MAP_CHARACTER_FADE_SECONDS,
      );
      const turn = deltaSeconds / WORLD_MAP_CHARACTER_FADE_SECONDS;
      walker.aside = Math.min(1, Math.max(0, walker.aside + (walker.moving ? -turn : turn)));
      const walk = this.walks.get(id);
      if (walk === undefined) {
        continue;
      }
      walk.progress += WORLD_MAP_CHARACTER_SPEED * deltaSeconds;
      if (walk.progress >= walk.length) {
        const { x, y } = this.graph.node(walker.mark.node);
        this.walks.delete(id);
        walker.x = x;
        walker.y = y;
        walker.moving = false;
        continue;
      }
      let rest = walk.progress;
      const step = walk.path.find(({ edge }) => {
        rest -= edge.length;
        return rest < 0;
      });
      if (step !== undefined) {
        const point = pointAlong(step.points, rest + step.edge.length);
        walker.x = point.x;
        walker.y = point.y;
        walker.direction = directionOf(point, walker.direction);
      }
    }
  }
}
