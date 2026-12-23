import { StatusType } from "../enums/status-type";
import type { VolatileStatus } from "../types/volatile-status";

/** Vampigraine, or a trap that hurts: what Tour Rapide shakes off. */
export function isBindingStatus({ type, damagePerTurn }: VolatileStatus): boolean {
  return type === StatusType.Seeded || (type === StatusType.Trapped && (damagePerTurn ?? 0) > 0);
}
