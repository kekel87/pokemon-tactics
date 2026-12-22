/**
 * Why a move fizzled after being committed (plan 150). Carried on the `MoveFailed` event so the log
 * can explain the failure. Mirrors the other event `reason` enums (ProtectionReason, StatusImmuneReason…).
 *
 * - `Focus`    — a charging Mitra-Poing (focus-punch) was struck and lost its focus.
 * - `ShellTrap` — a Carapiège (shell-trap) was never armed by a physical hit.
 * - `HazardSank` — an entry hazard that doesn't float was aimed at a liquid tile.
 */
export const MoveFailedReason = {
  Focus: "focus",
  ShellTrap: "shell-trap",
  HazardSank: "hazard-sank",
} as const;

export type MoveFailedReason = (typeof MoveFailedReason)[keyof typeof MoveFailedReason];
