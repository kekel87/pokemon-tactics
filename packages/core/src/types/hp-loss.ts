/** HP a mon is about to lose: the bounds are equal unless they follow a damage roll. */
export interface HpLoss {
  readonly min: number;
  readonly max: number;
}
