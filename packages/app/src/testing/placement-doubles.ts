import { Direction, type Position } from "@pokemon-tactic/core";
import type {
  CombatPokemonHandle,
  CombatScene,
  DirectionPickerCallbacks,
  DirectionPickerHandle,
} from "@pokemon-tactic/render-ports";
import type { PlacementRosterCallbacks, PlacementRosterState } from "@pokemon-tactic/ui-dom";

interface Billboard {
  pokemonId: string;
  position: Position;
}

/**
 * La part de `CombatScene` que la phase de placement appelle : les Pokémon affichés, le clic sur une
 * case et le choix d'orientation. Toute autre méthode lève.
 */
export function createPlacementSceneDouble(): {
  scene: CombatScene;
  billboards: () => Billboard[];
  /** Clique une case ; faux si aucune orientation n'est demandée derrière. */
  clickTile: (position: Position) => boolean;
  confirmFacing: (direction?: Direction) => void;
} {
  const shown = new Map<CombatPokemonHandle, Billboard>();
  let click: (position: Position) => void = () => undefined;
  let picker: DirectionPickerCallbacks | null = null;
  const closePicker = (): DirectionPickerCallbacks | null => {
    const open = picker;
    picker = null;
    return open;
  };
  const known: Partial<CombatScene> = {
    addPokemon: (entry) => {
      const handle = { setFacing: () => undefined } as unknown as CombatPokemonHandle;
      shown.set(handle, { pokemonId: entry.pokemonId, position: { ...entry.spawn } });
      return handle;
    },
    removePokemon: (handle) => {
      shown.delete(handle);
    },
    onTileClick: (handler) => {
      click = (position) => handler(position, "pointer");
    },
    showDirectionPicker: (_tile, _initial, callbacks) => {
      picker = callbacks;
      return { dispose: closePicker } as unknown as DirectionPickerHandle;
    },
    cancelDirectionPicker: () => {
      const open = closePicker();
      open?.onCancel();
      return open !== null;
    },
    setSpawnZoneHighlights: () => undefined,
    pinCursor: () => undefined,
    revealTiles: () => undefined,
  };
  const scene = new Proxy(known as CombatScene, {
    get(target, property) {
      const method: unknown = Reflect.get(target, property);
      if (method === undefined) {
        throw new Error(`PlacementSceneDouble ne connaît pas « ${String(property)} »`);
      }
      return method;
    },
  });
  return {
    scene,
    billboards: () => [...shown.values()],
    clickTile: (position) => {
      click(position);
      return picker !== null;
    },
    confirmFacing: (direction = Direction.North) => closePicker()?.onConfirm(direction),
  };
}

/** Le roster sans DOM : le dernier état affiché et ses boutons. */
export class PlacementRosterDouble {
  static state: PlacementRosterState | null = null;
  static callbacks: PlacementRosterCallbacks | null = null;
  readonly element = {};
  readonly coveredHeight = 0;

  show(state: PlacementRosterState, callbacks: PlacementRosterCallbacks): void {
    PlacementRosterDouble.state = state;
    PlacementRosterDouble.callbacks = callbacks;
  }

  hide(): void {
    PlacementRosterDouble.state = null;
    PlacementRosterDouble.callbacks = null;
  }
}
