// Discovers provider adapters: every providers/<folder>/<id>.ts with a default export.
// Drop a new adapter file in and it is available to storyboard.json by its id.
import { readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Provider } from "./types.ts";

const HERE = dirname(fileURLToPath(import.meta.url));

export async function loadProviders(): Promise<Map<string, Provider>> {
  const found = new Map<string, Provider>();
  for (const entry of readdirSync(HERE)) {
    const dir = join(HERE, entry);
    if (!statSync(dir).isDirectory()) continue;
    for (const f of readdirSync(dir)) {
      if (!f.endsWith(".ts") || f.startsWith("_")) continue;
      const mod = (await import(pathToFileURL(join(dir, f)).href)) as { default?: Provider };
      const p = mod.default;
      if (!p?.id || typeof p.generate !== "function") continue;
      if (found.has(p.id)) throw new Error(`duplicate provider id "${p.id}" (${join(entry, f)})`);
      found.set(p.id, p);
    }
  }
  return found;
}

export function missingEnv(p: Provider, env = process.env): string[] {
  return p.requiredEnv.filter((k) => !env[k]);
}
