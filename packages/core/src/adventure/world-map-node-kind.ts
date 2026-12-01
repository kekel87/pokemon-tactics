export const WorldMapNodeKind = {
  Town: "town",
  Place: "place",
  Step: "step",
} as const;

export type WorldMapNodeKind = (typeof WorldMapNodeKind)[keyof typeof WorldMapNodeKind];
