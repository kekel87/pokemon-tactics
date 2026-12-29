export function toShowdownId(kebab: string): string {
  return kebab.replace(/-/g, "").toLowerCase();
}
