export interface MoveFlags {
  contact?: boolean;
  sound?: boolean;
  bullet?: boolean;
  wind?: boolean;
  powder?: boolean;
  pulse?: boolean;
  punch?: boolean;
  bite?: boolean;
  slicing?: boolean;
  dance?: boolean;
  protect?: boolean;
  mirror?: boolean;
  snatch?: boolean;
  metronome?: boolean;
  bypasssub?: boolean;
  reflectable?: boolean;
  charge?: boolean;
  recharge?: boolean;
  gravity?: boolean;
  heal?: boolean;
  /** Never picked by Assistance (assist). */
  noassist?: boolean;
  /** Never misses and hits twice as hard someone who used Lilliput (minimize). */
  minimize?: boolean;
  /** Thaws a frozen target it wounds, whatever its type (Ébullition, Sable Ardent). */
  defrost?: boolean;
  /** Sealed on the turn that follows its use (Lune Rouge, Marteau Mastoc). */
  cantusetwice?: boolean;
}
