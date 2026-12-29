export const StatusImmuneReason = {
  Type: "type",
  Weather: "weather",
} as const;

export type StatusImmuneReason = (typeof StatusImmuneReason)[keyof typeof StatusImmuneReason];
