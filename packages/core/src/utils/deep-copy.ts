/** Typed here: packages that read the core's sources know neither the DOM nor the Node globals. */
declare function structuredClone<T>(value: T): T;

export function deepCopy<T>(value: T): T {
  return structuredClone(value);
}
