/**
 * Why a move fizzled after being committed (plan 150). Carried on the `MoveFailed` event so the log
 * can explain the failure. Mirrors the other event `reason` enums (ProtectionReason, StatusImmuneReason…).
 *
 * - `Focus`    — a charging Mitra-Poing (focus-punch) was struck and lost its focus.
 * - `ShellTrap` — a Carapiège (shell-trap) was never armed by a physical hit.
 * - `Bide` — Patience (bide) took nothing, or its last aggressor is out of reach.
 * - `NoFooting` — Interversion (ally-switch) would leave one of the two where it can't stand.
 * - `HazardSank` — an entry hazard that doesn't float was aimed at a liquid tile.
 */
export const MoveFailedReason = {
  Focus: "focus",
  ShellTrap: "shell-trap",
  Bide: "bide",
  NoFooting: "no-footing",
  HazardSank: "hazard-sank",
} as const;

export type MoveFailedReason = (typeof MoveFailedReason)[keyof typeof MoveFailedReason];
