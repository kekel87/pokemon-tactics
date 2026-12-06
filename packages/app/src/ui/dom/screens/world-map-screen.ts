import {
  type WorldMap,
  type WorldMapNode,
  WorldMapNodeKind,
  WorldMapUnlock,
} from "@pokemon-tactic/core";
import { loadKantoWorldMap } from "@pokemon-tactic/data";
import {
  type LoadedWorldMapAtlas,
  loadWorldMapAtlas,
} from "../../../adventure/world-map/load-world-map-atlas";
import {
  type WorldMapActionItem,
  WorldMapActionMenu,
} from "../../../adventure/world-map/world-map-action-menu";
import {
  exploreLabel,
  linkLabel,
  nodeKindLabel,
  nodeLabel,
  siteLabel,
} from "../../../adventure/world-map/world-map-labels";
import { createWorldMapLegend } from "../../../adventure/world-map/world-map-legend";
import { attachWorldMapPointer } from "../../../adventure/world-map/world-map-pointer";
import { WorldMapScene } from "../../../adventure/world-map/world-map-scene";
import type { Navigate, Screen } from "../../../app/screen-manager";
import { t } from "../../../i18n";
import { activateFocusedControl } from "../../../input/focus-navigation";
import { InputSource } from "../../../input/input-source";
import { getInputSystem } from "../../../input/input-system";
import { el, screenHeader, screenHeaderTitle } from "./elements";

/** Toutes les liaisons sont ouvertes dans ce lot ; le verrou du Surf arrive au lot 6. */
const UNLOCKED: ReadonlySet<WorldMapUnlock> = new Set(Object.values(WorldMapUnlock));

/**
 * La carte du monde de Kanto (plan 253), ouverte par « Nouvelle aventure ». Un canvas 2D plein écran
 * sous un en-tête ; cartouche du lieu, menu d'actions et légende en DOM par-dessus. Pas de sauvegarde : chaque
 * ouverture repart de Bourg Palette.
 */
export function createWorldMapScreen(navigate: Navigate): Screen<"world-map"> {
  let root: HTMLElement | null = null;
  let disposed = false;
  const cleanups: (() => void)[] = [];

  const goBack = (): void => navigate("adventure", undefined);

  return {
    async mount(host) {
      root = el("div", "scr-root wm-screen", "world-map-screen");
      const header = screenHeader(goBack);
      header.append(screenHeaderTitle(t("worldMap.title")));
      const stage = el("div", "wm-stage");
      const status = el("p", "wm-status", "world-map-status");
      status.textContent = t("worldMap.loading");
      stage.append(status);
      root.append(header, stage);
      host.append(root);

      // L'atlas et la carte se chargent ensemble à l'ouverture, jamais au démarrage du jeu.
      let atlas: LoadedWorldMapAtlas;
      let map: WorldMap;
      try {
        [atlas, map] = await Promise.all([loadWorldMapAtlas(), loadKantoWorldMap()]);
      } catch (error) {
        status.textContent = t("worldMap.loadError");
        // biome-ignore lint/suspicious/noConsole: un atlas manquant doit laisser une trace, l'écran ne dit que « pas pu se charger »
        console.error(error);
        return;
      }
      if (disposed) {
        return;
      }
      status.remove();

      const place = el("div", "wm-place", "world-map-place");
      const zoomBadge = el("div", "wm-zoom", "world-map-zoom");
      const legend = createWorldMapLegend();
      const menu = new WorldMapActionMenu(stage);

      const refreshZoom = (): void => {
        zoomBadge.textContent = `×${current.camera.zoom}`;
      };
      /** Le lieu où est Red ; pendant un trajet, la route qu'il parcourt et sa destination. */
      const refreshPlace = (): void => {
        const traveller = current.traveller;
        const target = traveller.destination;
        const segment = traveller.segment;
        if (target === null || segment === null) {
          place.textContent = nodeLabel(current.graph.node(traveller.node));
          return;
        }
        const where = linkLabel(current.graph.node(traveller.node), current.graph.node(segment.to));
        const targetNode = current.graph.node(target);
        const destination = nodeLabel(targetNode);
        // Sur la route ou dans le lieu de la destination, « Route 1 · vers Route 1 » ne dit rien de plus que
        // « Route 1 », ni « Mont Sélénite · vers Mont Sélénite · salle 2 / 3 » que « Mont Sélénite · salle 2 / 3 ».
        place.textContent =
          where === siteLabel(targetNode)
            ? destination
            : t("worldMap.onTheWay", { where, place: destination });
      };

      const current = new WorldMapScene(stage, map, atlas, UNLOCKED, refreshPlace);
      cleanups.push(() => current.dispose());
      stage.append(place, zoomBadge, legend, menu.element);

      const actionsFor = (node: WorldMapNode): WorldMapActionItem[] => {
        const items: WorldMapActionItem[] = [];
        if (!current.isHere(node.id)) {
          items.push({ label: t("worldMap.goHere"), run: () => current.travelTo(node.id) });
        }
        switch (node.kind) {
          case WorldMapNodeKind.Town:
            items.push({ label: t("worldMap.pokemonCenter") }, { label: t("worldMap.shop") });
            break;
          case WorldMapNodeKind.Place:
            items.push({ label: exploreLabel(node.style) });
            break;
          case WorldMapNodeKind.Step:
            items.push({ label: node.water ? t("worldMap.fish") : t("worldMap.searchPokemon") });
            break;
        }
        return items;
      };
      const openActions = (id: string, anchor: { x: number; y: number } | null): void => {
        const node = current.graph.node(id);
        menu.open(anchor, nodeLabel(node), nodeKindLabel(node), actionsFor(node));
      };
      /** Clavier, manette : le menu du nœud visé, sinon de là où est Red. */
      const openActionsAtCursor = (): boolean => {
        if (menu.isOpen) {
          return false;
        }
        const id = current.cursor ?? current.traveller.origin;
        openActions(id, current.nodePosition(id));
        return true;
      };
      cleanups.push(
        attachWorldMapPointer(current.canvas, {
          press: () => {
            if (!menu.isOpen) {
              return false;
            }
            menu.close();
            return true;
          },
          hover: (x, y) => {
            if (current.cursor !== null) {
              current.clearCursor();
              current.camera.follow = false;
            }
            current.hovered = current.nodeAt(x, y);
            current.canvas.dataset.pointing = String(current.hovered !== null);
          },
          leave: () => {
            current.hovered = null;
          },
          tap: (x, y) => {
            const id = current.nodeAt(x, y);
            if (id !== null) {
              current.clearCursor();
              current.travelTo(id);
            }
          },
          openActions: (x, y) => {
            const id = current.nodeAt(x, y);
            if (id !== null) {
              openActions(id, { x, y });
            }
          },
          pan: (dx, dy) => current.panBy(dx, dy),
          zoom: (step, x, y) => {
            current.zoomBy(step, { x, y });
            refreshZoom();
          },
        }),
      );

      const system = getInputSystem();
      if (system) {
        cleanups.push(
          system.register({
            // Menu ouvert : les flèches parcourent ses entrées ; fermé, elles mènent le curseur de la carte.
            context: () => (menu.isOpen ? "screen" : "board"),
            board: {
              moveCursor: (direction) => current.moveCursor(direction),
              confirmCursorTile: () => {
                const target = current.cursor;
                if (target === null) {
                  return false;
                }
                current.clearCursor();
                current.travelTo(target);
                return true;
              },
              cancel: () => {
                goBack();
                return true;
              },
              cycleTarget: (delta) => delta === 1 && openActionsAtCursor(),
              openCombatMenu: () => openActionsAtCursor(),
              rotateCamera: () => undefined,
              panCamera: (dx, dy) => current.panBy(dx, dy),
              zoomCamera: (step) => {
                current.zoomBy(step);
                refreshZoom();
              },
              setZoomLevel: (index) => {
                current.setZoomIndex(index);
                refreshZoom();
              },
              scrollLog: () => undefined,
              toggleLog: () => undefined,
              scrollTimeline: () => undefined,
            },
            menu: {
              focusMove: (direction) => menu.focusMove(direction),
              confirm: () =>
                system.tracker.current() === InputSource.Gamepad && activateFocusedControl(),
              cancel: () => {
                menu.close();
                return true;
              },
            },
          }),
        );
      }

      refreshZoom();
      refreshPlace();
      current.start();
    },
    dispose() {
      disposed = true;
      for (const cleanup of cleanups.splice(0)) {
        cleanup();
      }
      root?.remove();
      root = null;
    },
  };
}
