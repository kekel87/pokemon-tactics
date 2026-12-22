/** True if `stamp` is strictly more recent than the mon's last completed action. */
export function happenedSinceLastAction(
  stamp: number | undefined,
  lastActed: number | undefined,
): boolean {
  if (stamp === undefined) {
    return false;
  }
  return stamp > (lastActed ?? -1);
}
