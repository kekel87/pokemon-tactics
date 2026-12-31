import { t } from "../../i18n";
import { getCategoryIconUrl, getTypeIconUrl } from "../../team/asset-paths";
import { getMoveInfo } from "../../team/team-builder-data";
import type { OfferedMove } from "../team/edit-limits";
import { openMovePickerModal } from "../team/MovePickerModal";

export interface CreateMovesListOptions {
  pokemonId: string;
  moves: string[];
  slotsCount?: number;
  /** Let the picker offer every implemented move, not just the pokemon's learnset (sandbox dummy). */
  allMoves?: boolean;
  /** Let the picker offer these alone (Adventure). */
  offered?: readonly OfferedMove[];
  /** Moves of the list the Pokémon no longer learns: their row says so. */
  lostMoves?: ReadonlySet<string>;
  onChange: (slotIndex: number, moveId: string) => void;
  /** Called instead of opening the picker. */
  onOpen?: (slotIndex: number) => void;
  signal?: AbortSignal;
}

export interface MovesList {
  element: HTMLDivElement;
  refresh: (pokemonId: string, moves: string[]) => void;
}

const DEFAULT_SLOTS = 4;

export function createMovesList(options: CreateMovesListOptions): MovesList {
  const slotsCount = options.slotsCount ?? DEFAULT_SLOTS;
  let currentPokemonId = options.pokemonId;
  let currentMoves = [...options.moves];

  const list = document.createElement("div");
  list.className = "tb-moves-list";

  const rows: HTMLButtonElement[] = [];

  const renderRow = (index: number): void => {
    const row = rows[index];
    if (row === undefined) {
      return;
    }
    row.replaceChildren();
    const moveId = currentMoves[index];
    const meta =
      moveId === undefined || moveId === "" ? null : getMoveInfo(moveId, currentPokemonId);

    if (meta === null) {
      row.dataset.state = "empty";
    } else {
      delete row.dataset.state;
    }

    const typeIcon = document.createElement("img");
    typeIcon.className = "tb-type-icon";
    typeIcon.loading = "lazy";
    typeIcon.decoding = "async";
    typeIcon.alt = meta?.type ?? "";
    if (meta === null) {
      typeIcon.hidden = true;
    } else {
      typeIcon.src = getTypeIconUrl(meta.type);
    }
    row.appendChild(typeIcon);

    const catIcon = document.createElement("img");
    catIcon.className = "tb-category-icon";
    catIcon.loading = "lazy";
    catIcon.decoding = "async";
    catIcon.alt = meta?.category ?? "";
    if (meta === null) {
      catIcon.hidden = true;
    } else {
      catIcon.src = getCategoryIconUrl(meta.category);
    }
    row.appendChild(catIcon);

    const name = document.createElement("span");
    name.className = "tb-move-name";
    name.textContent = meta?.name ?? t("teamBuilder.moveNone");
    if (meta !== null) {
      name.title = meta.shortDescription;
    }
    row.appendChild(name);

    const power = document.createElement("span");
    power.className = "tb-move-power";
    power.textContent = meta?.power !== undefined && meta?.power !== null ? String(meta.power) : "";
    row.appendChild(power);

    const acc = document.createElement("span");
    acc.className = "tb-move-acc";
    acc.textContent =
      meta?.accuracy !== undefined && meta?.accuracy !== null ? `${meta.accuracy}%` : "";
    row.appendChild(acc);

    if (moveId !== undefined && options.lostMoves?.has(moveId) === true) {
      const lost = document.createElement("span");
      lost.className = "tb-move-lost";
      lost.dataset.testid = "pokemon-edit-move-lost";
      lost.textContent = `⚠ ${t("teamBuilder.lostMove")}`;
      row.appendChild(lost);
    }
  };

  const openPicker = (slotIndex: number): void => {
    if (currentPokemonId === "") {
      return;
    }
    const excludeMoveIds = currentMoves.filter((id, idx) => id !== "" && idx !== slotIndex);
    openMovePickerModal({
      pokemonId: currentPokemonId,
      slotIndex,
      excludeMoveIds,
      allMoves: options.allMoves,
      offered: options.offered,
      onSelect: (move) => {
        currentMoves[slotIndex] = move.id;
        renderRow(slotIndex);
        options.onChange(slotIndex, move.id);
      },
    });
  };

  for (let i = 0; i < slotsCount; i++) {
    // `<button>` et non `<div>` : les lignes de capacité étaient inatteignables au clavier comme à la
    // manette (retour humain 2026-08-26 : « je n'arrive pas à aller sur les capacités »).
    // `.claude/rules/html.md` l'interdit déjà — « `<button type="button">` pour toute action ».
    const row = document.createElement("button");
    row.type = "button";
    row.className = "tb-move-row";
    row.dataset.testid = "pokemon-edit-move-row";
    row.addEventListener("click", () => (options.onOpen ?? openPicker)(i), {
      signal: options.signal,
    });
    rows.push(row);
    list.appendChild(row);
  }

  while (currentMoves.length < slotsCount) {
    currentMoves.push("");
  }
  for (let i = 0; i < slotsCount; i++) {
    renderRow(i);
  }

  return {
    element: list,
    refresh: (pokemonId: string, moves: string[]): void => {
      currentPokemonId = pokemonId;
      currentMoves = [...moves];
      while (currentMoves.length < slotsCount) {
        currentMoves.push("");
      }
      for (let i = 0; i < slotsCount; i++) {
        renderRow(i);
      }
    },
  };
}
