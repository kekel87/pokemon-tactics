import { readdirSync } from "node:fs";
import { join } from "node:path";

/** Every map file: `stade/<id>.ts` and `aventure/<région>/<id>.ts`. Each exports `sheet`. */
export function mapFiles(): string[] {
  return ["stade", "aventure"].flatMap((folder) => {
    const root = join(import.meta.dirname, folder);
    return readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".ts"))
      .sort()
      .map((file) => join(root, file));
  });
}
