import { Category } from "../enums/category";
import type { MoveDefinition } from "../types/move-definition";

/** True for a move held off by Defense: the physical ones, and Choc Psy, Frappe Psy, Lame Ointe. */
export function hitsDefense(move: MoveDefinition): boolean {
  return move.category === Category.Physical || move.hitsPhysicalDefense === true;
}
