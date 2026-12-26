// Discovers provider adapters: every providers/<id>.ts whose default export is a Provider.
// Drop a new adapter file in and storyboard.json can use it by its id. Keys are read from .env.
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Provider } from "./types.ts";

const HERE = dirname(fileURLToPath(import.meta.url));

// Real environment variables win over .env.
const ENV_FILE = join(HERE, "..", ".env");
if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

export async function loadProviders(): Promise<Map<string, Provider>> {
  const found = new Map<string, Provider>();
  for (const f of readdirSync(HERE)) {
    if (!f.endsWith(".ts") || f === "registry.ts" || f === "types.ts") continue;
    const p = ((await import(pathToFileURL(join(HERE, f)).href)) as { default?: Provider }).default;
    if (!p?.id || typeof p.generate !== "function") continue;
    if (found.has(p.id)) throw new Error(`duplicate provider id "${p.id}" (${f})`);
    found.set(p.id, p);
  }
  return found;
}

export function missingEnv(p: Provider, env = process.env): string[] {
  return p.requiredEnv.filter((k) => !env[k]);
}
