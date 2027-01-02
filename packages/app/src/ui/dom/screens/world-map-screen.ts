import type { AdventureSave } from "../../../adventure/campaign/adventure-save";
import "../../../styles/world-map.css";
import { type WorldMap, type WorldMapNode, WorldMapNodeKind } from "@pokemon-tactic/core";
import { uiScaleFor } from "@pokemon-tactic/ui-dom";
import { exportAdventureSave } from "../../../adventure/campaign/adventure-save";
import {
  currentAdventure,
  onAdventureChanged,
  onAdventureUnsaved,
  requireAdventure,
  updateAdventure,
} from "../../../adventure/campaign/adventure-store";
import { canFlyAbroad, canLandIn, FLIGHT_BEARERS } from "../../../adventure/campaign/flight";
import { travelToRegion } from "../../../adventure/campaign/region-travel";
import { createSavedNotice } from "../../../adventure/campaign/saved-notice";
import { showUnsavedNotice } from "../../../adventure/campaign/unsaved-notice";
import { activeLures } from "../../../adventure/campaign/wild-lures";
import { DialogueBox } from "../../../adventure/dialogue/dialogue-box";
import { adventureItemIcons, trainerPortraits } from "../../../adventure/dialogue/sprite-sheet";
import { AdventureDirector } from "../../../adventure/story/adventure-director";
import { AdventurePanels } from "../../../adventure/story/adventure-panels";
import { itemIcon } from "../../../adventure/story/item-rows";
import { arriveAt, enterCombat, TRAVEL_UNLOCKS } from "../../../adventure/story/journey";
import { regionOf } from "../../../adventure/story/regions";
import {
  movesBy,
  rideActionLabel,
  rideOf,
  ridesBetween,
  settleVisited,
  toggleRide,
} from "../../../adventure/story/ride";
import { itemName, story } from "../../../adventure/story/story-text";
import {
  challengerNodes,
  departureEvent,
  hasKeyItem,
  KeyItem,
  lockBetween,
  lockedNodes,
  nextQuestNodes,
  rivalGuards,
  sleepingSnorlaxes,
} from "../../../adventure/story/storyline";
import { teamBarCells } from "../../../adventure/story/team-bar";
import { wildSightings } from "../../../adventure/story/wild-sightings";
import { WORLD_MAP_NEAR_ZOOM_INDEX } from "../../../adventure/world-map/constants";
import { playEncounterIntro, playTrainerAlert } from "../../../adventure/world-map/encounter-intro";
import { playEvolution } from "../../../adventure/world-map/evolution-scene";
import {
  type LoadedWorldMapAtlas,
  loadWorldMapAtlas,
} from "../../../adventure/world-map/load-world-map-atlas";
import { zoneOf } from "../../../adventure/world-map/map-zones";
import { pixelIcon } from "../../../adventure/world-map/pixel-icon";
import { coverCrossing, uncoverCrossing } from "../../../adventure/world-map/region-crossing";
import {
  closedNeighbours,
  loadShownMap,
  type ShownMap,
} from "../../../adventure/world-map/shown-map";
import {
  currentFlight,
  isWestward,
  startWorldFlight,
} from "../../../adventure/world-map/world-flight";
import {
  type WorldMapActionItem,
  WorldMapActionMenu,
} from "../../../adventure/world-map/world-map-action-menu";
import { createWorldMapCommands } from "../../../adventure/world-map/world-map-commands";
import {
  linkLabel,
  nodeKindLabel,
  nodeLabel,
  siteLabel,
} from "../../../adventure/world-map/world-map-labels";
import { createWorldMapLegend } from "../../../adventure/world-map/world-map-legend";
import { attachWorldMapPointer } from "../../../adventure/world-map/world-map-pointer";
import { WorldMapScene } from "../../../adventure/world-map/world-map-scene";
import { LOAD_FAILURE_KEYS } from "../../../app/load-failure";
import type { Navigate, Screen } from "../../../app/screen-manager";
import { continueBattleMusic } from "../../../audio/music-player";
import { ADVENTURE_SOUND_IDS, preloadSoundBundle } from "../../../audio/sound-bank";
import { t } from "../../../i18n";
import {
  activateFocusedControl,
  focusInDirection,
  isModalOpen,
} from "../../../input/focus-navigation";
import { InputSource } from "../../../input/input-source";
import { getInputSystem } from "../../../input/input-system";
import { getPortraitUrl } from "../../../team/portrait-sheet";
import { sheetIcon } from "../sheet-icon";
import { cancelToModalOrBack, el } from "./elements";

/** Une Repousse, du Miel ou une Flûte en cours d'effet. */
function lureChip({ item, steps }: { item: string; steps?: number }): HTMLElement {
  const chip = el("span");
  const name = itemName(item);
  chip.title = steps === undefined ? name : story("lure.steps", { item: name, steps });
  const icon = itemIcon(adventureItemIcons.url(item));
  icon.alt = chip.title;
  chip.append(icon, steps === undefined ? "" : String(steps));
  return chip;
}

/** Le bouton montre ce qu'il va faire : la monture ou le vélo à prendre, les baskets pour en descendre. */
function rideIcon(save: AdventureSave): Element {
  if (save.riding === true) {
    return sheetIcon("boot");
  }
  const ride = rideOf(save);
  if (ride === null || ride === "bicycle") {
    return pixelIcon("bicycle");
  }
  const portrait = el("img", "wm-ride-portrait");
  portrait.src = getPortraitUrl(ride);
  portrait.alt = "";
  return portrait;
}

/**
 * La carte du monde de la région en cours (plans 253 et 322), cœur du mode Aventure (plan 255). Un canvas 2D plein écran,
 * sans en-tête ; cartouche du lieu, menu d'actions, légende, boîte de dialogue et panneaux en DOM
 * par-dessus. Red part de la position de la sauvegarde ; le directeur joue la trame à ses arrivées.
 */
export function createWorldMapScreen(navigate: Navigate): Screen<"world-map"> {
  let root: HTMLElement | null = null;
  let disposed = false;
  const cleanups: (() => void)[] = [];

  const goBack = (): void => navigate("adventure", undefined);

  return {
    async mount(host, params) {
      const save = currentAdventure();
      if (save === null) {
        goBack();
        return;
      }
      onAdventureUnsaved(showUnsavedNotice);
      const region = regionOf(save);
      const screenRoot = el("div", "scr-root wm-screen", "world-map-screen");
      root = screenRoot;
      const stage = el("div", "wm-stage");
      const status = el("p", "wm-status", "world-map-status");
      status.textContent = t("worldMap.loading");
      stage.append(status);
      root.append(stage);
      host.append(root);

      // L'atlas et la carte se chargent ensemble à l'ouverture, jamais au démarrage du jeu.
      let atlas: LoadedWorldMapAtlas;
      let map: WorldMap;
      let shown: ShownMap;
      try {
        [atlas, map, shown] = await Promise.all([
          loadWorldMapAtlas(zoneOf(region.id).atlas),
          region.loadWorldMap(),
          loadShownMap(save),
          trainerPortraits.load(),
        ]);
      } catch (error) {
        uncoverCrossing();
        currentFlight()?.uncover();
        if (params !== undefined && "loadFailure" in params) {
          // Ni le combat ni la carte : le menu principal, lui, est déjà là.
          navigate("main-menu", params);
          return;
        }
        const leave = el("button", "tb-btn", "world-map-leave");
        leave.type = "button";
        leave.textContent = t("screen.back");
        leave.addEventListener("click", goBack);
        status.textContent = t("worldMap.loadError");
        stage.append(leave);
        // biome-ignore lint/suspicious/noConsole: un atlas manquant doit laisser une trace, l'écran ne dit que « pas pu se charger »
        console.error(error);
        return;
      }
      if (disposed) {
        uncoverCrossing();
        return;
      }
      status.remove();
      // Les jingles et le « ! » des dresseurs viennent du paquet de sons : chargé avant le premier.
      preloadSoundBundle(ADVENTURE_SOUND_IDS);

      const place = el("div", "wm-place", "world-map-place");
      const legend = createWorldMapLegend();
      // Calque de l'interface posée sur la carte, à l'échelle de l'écran comme le chrome du combat :
      // en pixels fixes, elle était minuscule en 4K.
      const ui = el("div", "wm-ui");
      const scaleObserver = new ResizeObserver(() => {
        const scale = Math.max(1, uiScaleFor(stage.clientWidth, stage.clientHeight));
        stage.style.setProperty("--wm-scale", String(scale));
      });
      scaleObserver.observe(stage);
      cleanups.push(() => scaleObserver.disconnect());
      const menu = new WorldMapActionMenu(ui);
      const dialogue = new DialogueBox(ui);
      cleanups.push(() => dialogue.close());
      const hud = el("div", "adv-hud", "adventure-hud");
      /** On s'envole de la surface, à l'arrêt, comme dans les jeux. */
      const canTakeOff = (): boolean => !current.traveller.moving && !current.traveller.underground;
      const panels = new AdventurePanels(ui, {
        exportSave: () => exportAdventureSave(requireAdventure()),
        quit: () => navigate("main-menu", undefined),
        evolve: (uid, itemId) => director.useEvolutionItem(uid, itemId),
        travel: (region) => (canTakeOff() ? director.travel(region) : director.tellGrounded()),
        placeName: (nodeId) => siteLabel(current.graph.node(nodeId)),
      });
      const director = new AdventureDirector({
        dialogue,
        evolve: (from, to) => playEvolution(ui, from, to),
        alert: () =>
          playTrainerAlert((alerted) => {
            current.alerted = alerted;
          }),
        openRegion: (from, to) => {
          entering = true;
          const bearer = FLIGHT_BEARERS[from];
          void (async () => {
            await current.flyAway(bearer, isWestward(from, to));
            if (!disposed) {
              await startWorldFlight({ from, to, bearer, atlas }).covered;
              navigate("world-map", undefined);
            }
          })();
        },
        fight: (encounter) => {
          const combat = enterCombat(encounter, current.graph, current.night);
          entering = true;
          menu.close();
          if (combat.setup.musicId !== undefined) {
            continueBattleMusic(combat.setup.musicId);
          }
          void playEncounterIntro({
            screen: screenRoot,
            kind: encounter.kind,
            onCovered: () => {
              if (!disposed) {
                navigate("combat", combat);
              }
            },
          });
        },
      });
      /** L'entrée en combat ou le départ pour une autre région : plus rien ne répond jusqu'à l'écran suivant. */
      let entering = false;
      /** Une scène, un panneau ou le menu est ouvert : la carte ne réagit plus. */
      const overlayOpen = (): boolean => entering || director.busy || panels.isOpen || menu.isOpen;
      const hudButton = (label: string, run: () => void): HTMLButtonElement => {
        const button = el("button");
        button.type = "button";
        button.textContent = label;
        button.addEventListener("click", () => {
          if (!director.busy && !entering) {
            menu.close();
            run();
          }
        });
        return button;
      };
      const teamBar = el("div", "adv-bar", "adventure-team-bar");
      const money = el("span", "adv-money", "adventure-money");
      const pokedexButton = hudButton(story("menu.pokedex"), () => panels.pokedex());
      const worldButton = hudButton(story("menu.world"), () => panels.world());
      const lures = el("div", "adv-lures", "adventure-lures");
      const refreshHud = (save = requireAdventure()): void => {
        lures.replaceChildren(...activeLures(save).map(lureChip));
        money.textContent = story("settings.price", { price: save.money });
        pokedexButton.hidden = !hasKeyItem(save, KeyItem.Pokedex);
        worldButton.hidden = !canFlyAbroad(save);
        teamBar.replaceChildren(
          ...teamBarCells(save, (uid) => {
            if (!overlayOpen()) {
              panels.team(uid);
            }
          }),
        );
      };
      refreshHud();
      cleanups.push(onAdventureChanged(refreshHud));
      // Les icônes des Repousses, Miel et Flûtes arrivent après la carte.
      adventureItemIcons
        .load()
        .then(() => refreshHud())
        .catch(() => undefined);
      const rideButton = hudButton("", () => {
        toggleRide(requireAdventure());
        // Sinon Espace, sans curseur sur la carte, ferait redescendre Red aussitôt.
        rideButton.blur();
      });
      rideButton.dataset.testid = "world-map-ride";
      const refreshRide = (save = requireAdventure()): void => {
        const label = rideActionLabel(save);
        rideButton.hidden = label === null;
        if (label !== null) {
          rideButton.title = story(label);
          rideButton.ariaLabel = story(label);
          rideButton.replaceChildren(rideIcon(save));
        }
        legend.toggleAttribute("data-ride", label !== null);
      };
      refreshRide();
      cleanups.push(onAdventureChanged(refreshRide));
      hud.append(
        lures,
        money,
        hudButton(story("menu.team"), () => panels.team()),
        hudButton(story("menu.bag"), () => panels.bag()),
        pokedexButton,
        worldButton,
        rideButton,
      );
      if (params !== undefined && "loadFailure" in params) {
        director.resumeAfterLoadFailure(t(LOAD_FAILURE_KEYS[params.loadFailure]), goBack);
      } else if (params !== undefined && !("heading" in params)) {
        director.playReturn(params);
      }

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

      const current = new WorldMapScene(
        stage,
        shown.map,
        atlas,
        shown.look,
        TRAVEL_UNLOCKS,
        refreshPlace,
        requireAdventure().position,
      );
      cleanups.push(() => current.dispose());
      // Les lieux fermés par la trame, recalculés quand elle avance (colis, badge, objet clé) ou
      // quand Red se retrouve hors de la zone ouverte (défaite, sauvegarde chargée) ; un pas sur une
      // voie ouverte ne change rien, et la partie s'écrit à chaque nœud traversé.
      let lockStamp = "";
      const refreshLocks = (save = requireAdventure()): void => {
        // Red part pour une autre région : cette carte ne connaît pas ses lieux.
        if (save.region !== region.id) {
          return;
        }
        const stamp = [save.flags.length, save.badges.length, save.keyItems.length].join("|");
        if (stamp !== lockStamp || current.locked.has(save.position)) {
          lockStamp = stamp;
          const locked = lockedNodes(save, map.edges);
          current.locked = new Set([...locked, ...closedNeighbours(shown, locked)]);
        }
        // Tant que le professeur attend, le « ! » ne montre que lui.
        current.questNodes = director.introWaits ? [region.story.home] : nextQuestNodes(save);
        // Le « ! » de la trame passe avant la bulle d'un dresseur du même lieu.
        current.challengerNodes = challengerNodes(save).filter(
          (node) => !current.locked.has(node) && !current.questNodes.includes(node),
        );
        current.sleepers = sleepingSnorlaxes(save);
        current.sightings = wildSightings(save).filter(({ node }) => !current.locked.has(node));
      };
      refreshLocks();
      settleVisited(
        map.nodes.map(({ id }) => id),
        current.locked,
      );
      // Après `settleVisited`, qui écrit la partie à chaque ouverture de la carte.
      const saved = createSavedNotice();
      cleanups.push(saved.stop);
      current.traveller.rides = (from, to) => ridesBetween(requireAdventure(), from, to);
      current.traveller.rideOut = () => {
        const by = movesBy(requireAdventure());
        return by === "foot" ? null : by;
      };
      cleanups.push(onAdventureChanged(refreshLocks));
      current.isPassageOpen = (from, to) => lockBetween(requireAdventure(), from, to) === null;
      current.isAbroad = (id) => shown.neighbours.has(id);
      current.lockedGuard = (target) => {
        const save = requireAdventure();
        const neighbour = shown.neighbours.get(target);
        if (neighbour !== undefined) {
          if (canFlyAbroad(save)) {
            panels.world();
          } else {
            director.tellRegion(neighbour.region);
          }
          return;
        }
        const path = current.pathTo(target) ?? [];
        const start = current.traveller.origin;
        let from = start;
        for (const step of path) {
          const lock = lockBetween(save, from, step.to);
          if (lock !== null) {
            // Le rival qui tient le passage attend plus loin sur le chemin : Red va jusqu'à lui.
            if (from !== start && rivalGuards(save, from, step.to)) {
              current.travelTo(from);
              return;
            }
            director.play({ kind: "lock", text: lock }, from);
            return;
          }
          from = step.to;
        }
        director.play({ kind: "lock", text: "lock.unreachable" }, current.traveller.node);
      };
      current.departureGuard = (from, to) => {
        if (director.introWaits) {
          director.welcome();
          return true;
        }
        const event = departureEvent(requireAdventure(), from, to);
        if (event === null) {
          return false;
        }
        director.play(event, from);
        return true;
      };
      /** Une action choisie sur un lieu distant : jouée à l'arrivée, si rien n'a arrêté Red en route. */
      let arrivalAction: { readonly node: string; readonly label: string } | null = null;
      const travel = (id: string): void => {
        arrivalAction = null;
        current.travelTo(id);
      };
      current.traveller.arrivalGuard = (node, next) => {
        const neighbour = shown.neighbours.get(node);
        if (neighbour !== undefined) {
          const destination = current.traveller.destination ?? node;
          updateAdventure((draft) => travelToRegion(draft, neighbour.region, neighbour.id));
          entering = true;
          coverCrossing(screenRoot);
          navigate("world-map", {
            heading: shown.neighbours.get(destination) ?? { region: region.id, id: destination },
            zoomIndex: current.camera.zoomIndex,
          });
          return true;
        }
        const pending = arrivalAction;
        const event = arriveAt(node, next, pending?.node === node);
        if (event !== null) {
          arrivalAction = null;
          director.play(event, node);
          return true;
        }
        if (next === null && pending?.node === node) {
          arrivalAction = null;
          // Après la mise à l'arrêt de Red (fin de `update`), relue sur la partie du moment.
          queueMicrotask(() => {
            if (!overlayOpen() && current.isHere(node)) {
              localActions(current.graph.node(node))
                .find((item) => item.label === pending.label)
                ?.run?.();
            }
          });
        }
        return false;
      };
      ui.append(
        place,
        legend,
        hud,
        teamBar,
        menu.element,
        panels.element,
        dialogue.element,
        saved.element,
      );
      stage.append(ui);

      /** La manette abrège la traversée du planisphère ; le clavier et le doigt s'adressent à elle. */
      const skipFlight = (): boolean => {
        const crossing = currentFlight();
        crossing?.skip();
        return crossing !== null;
      };
      /** Red s'envole vers une ville ouverte de cette région ou de sa voisine. */
      const canFlyTo = (town: string): boolean => {
        if (current.locked.has(town) || !canTakeOff()) {
          return false;
        }
        const place = shown.neighbours.get(town) ?? { region: region.id, id: town };
        return canLandIn(requireAdventure(), place.region, place.id);
      };
      const fly = (town: string): void => {
        arrivalAction = null;
        current.flyTo(town, FLIGHT_BEARERS[region.id]);
      };

      const actionsFor = (node: WorldMapNode): WorldMapActionItem[] => {
        if (current.isHere(node.id)) {
          return localActions(node);
        }
        const items: WorldMapActionItem[] = [
          { label: t("worldMap.goHere"), run: () => travel(node.id) },
        ];
        if (node.kind === WorldMapNodeKind.Town && canFlyTo(node.id)) {
          items.push({ label: t("worldMap.flyHere"), run: () => fly(node.id) });
        }
        // Un lieu d'une autre région n'a ses actions qu'une fois sa carte chargée.
        if (current.locked.has(node.id) || shown.neighbours.has(node.id)) {
          return items;
        }
        // Les actions du lieu, à distance : un clic y mène Red et la lance à l'arrivée.
        for (const action of localActions(node)) {
          if (action.run === undefined) {
            continue;
          }
          items.push({
            ...action,
            run: () => {
              travel(node.id);
              if (current.traveller.destination === node.id) {
                arrivalAction = { node: node.id, label: action.label };
              }
            },
          });
        }
        return items;
      };
      const localActions = (node: WorldMapNode): WorldMapActionItem[] => {
        const items: WorldMapActionItem[] = [];
        items.push(
          ...director.actionsAt(
            node,
            (items, megaStones) => panels.shop(items, megaStones, director),
            () => panels.machines(director),
          ),
        );
        // Un lieu vidé, ou une étape que rien n'anime encore : le menu le dit, plutôt que de s'ouvrir vide.
        if (items.length === 0) {
          items.push({ label: t("worldMap.nothingHere") });
        }
        return items;
      };
      const openActions = (id: string, anchor: { x: number; y: number } | null): void => {
        const node = current.graph.node(id);
        menu.open(anchor, nodeLabel(node), nodeKindLabel(node), actionsFor(node));
      };
      /** Clavier, manette : le menu du nœud visé, sinon de là où est Red. */
      const openActionsAtCursor = (): boolean => {
        if (overlayOpen()) {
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
            if (overlayOpen() || dialogue.justClosed) {
              return;
            }
            const id = current.nodeAt(x, y);
            if (id !== null) {
              current.clearCursor();
              travel(id);
            }
          },
          openActions: (x, y) => {
            if (entering || director.busy || panels.isOpen) {
              return;
            }
            const id = current.nodeAt(x, y);
            if (id !== null) {
              openActions(id, { x, y });
            }
          },
          pan: (dx, dy) => current.panBy(dx, dy),
          zoom: (step, x, y) => {
            current.zoomBy(step, { x, y });
          },
        }),
      );

      const commands = createWorldMapCommands({
        menu,
        panels,
        busy: () => entering || director.busy,
        openTeam: () => panels.team(),
        openPlaceActions: openActionsAtCursor,
        toggleRide: () => toggleRide(requireAdventure()),
      });
      const system = getInputSystem();
      if (system) {
        cleanups.push(
          system.register({
            // Menu ouvert : les flèches parcourent ses entrées ; fermé, elles mènent le curseur de la carte.
            context: () => (overlayOpen() ? "screen" : "board"),
            board: {
              moveCursor: (direction) => current.moveCursor(direction),
              confirmCursorTile: () => {
                if (overlayOpen()) {
                  return true;
                }
                const target = current.cursor;
                if (target === null) {
                  return false;
                }
                current.clearCursor();
                travel(target);
                return true;
              },
              // La partie se quitte depuis l'Équipe (decision-1384) : la carte n'a pas d'autre sortie.
              cancel: () => {
                commands.openCombatMenu();
                return true;
              },
              cycleTarget: commands.cycleTarget,
              openCombatMenu: commands.openCombatMenu,
              // La carte ne tourne pas : ces boutons font défiler les onglets d'un écran plein.
              rotateCamera: (step) => {
                if (!isModalOpen()) {
                  panels.cycleTab(step);
                }
              },
              panCamera: (dx, dy) => current.panBy(dx, dy),
              zoomCamera: (step) => {
                current.zoomBy(step);
              },
              setZoomLevel: (index) => {
                current.setZoomIndex(WORLD_MAP_NEAR_ZOOM_INDEX + index);
              },
              scrollLog: () => undefined,
              toggleLog: () => undefined,
              scrollTimeline: () => undefined,
            },
            menu: {
              // Une liste ouverte par-dessus un panneau (les natures) prend les flèches et l'annulation.
              focusMove: (direction) =>
                isModalOpen() ? focusInDirection(direction) : commands.focusMove(direction),
              confirm: () =>
                skipFlight() ||
                (system.tracker.current() === InputSource.Gamepad && activateFocusedControl()),
              cancel: () =>
                skipFlight() ||
                cancelToModalOrBack(() => (panels.isOpen ? panels.cancel() : menu.close())),
            },
          }),
        );
      }

      refreshPlace();
      current.onFirstPaint = uncoverCrossing;
      current.start();
      const flight = currentFlight();
      if (flight !== null) {
        entering = true;
        await flight.arrived;
        flight.uncover();
        if (disposed) {
          return;
        }
        await current.land(flight.bearer, flight.isWestward);
        entering = false;
        refreshPlace();
      }
      if (params === undefined || "heading" in params) {
        director.start();
      }
      if (params !== undefined && "heading" in params && !director.busy) {
        current.camera.zoomIndex = params.zoomIndex;
        const target = shown.placeId(params.heading);
        const { node } = current.traveller;
        const event = arriveAt(node, current.pathTo(target)?.[0]?.to ?? null, false);
        if (event === null) {
          travel(target);
        } else {
          director.play(event, node);
        }
      }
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
