// Run the storyboard's generate jobs through provider adapters.
//   node scripts/generate-assets.ts <project> [--scene hook] [--force] [--dry-run] [--paid]
// Adapters that call a paid API only run with --paid, so nothing is spent by accident.
// Every output is recorded in generated-assets/manifest.json (provider, model, prompt, seed, license).
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { loadProviders, missingEnv } from "../providers/registry.ts";
import { args, projectDir, readJson } from "./lib/project.ts";
import type { Storyboard } from "./lib/project.ts";

interface ManifestEntry { out: string; scene: string; kind: string; provider: string; prompt?: string; model?: string; seed?: number; license?: string; cost?: string; created: string }

if (import.meta.main) {
  const a = args();
  const dir = projectDir(a._[0]);
  const sb = readJson<Storyboard>(join(dir, "storyboard.json"));
  const providers = await loadProviders();
  const mPath = join(dir, "generated-assets/manifest.json");
  const manifest: ManifestEntry[] = existsSync(mPath) ? readJson(mPath) : [];
  let made = 0, skipped = 0, todo = 0, failed = 0, held = 0;

  for (const scene of sb.scenes) {
    if (a.scene && a.scene !== scene.id) continue;
    for (const job of scene.generate ?? []) {
      const out = join(dir, job.out);
      const p = providers.get(job.provider);
      const label = `[${scene.id}] ${job.kind} ${job.provider} -> ${job.out}`;
      if (!p) { console.error(`✗ ${label}: provider not installed`); failed++; continue; }
      if (existsSync(out) && !a.force && job.provider !== "manual") { skipped++; continue; }
      if (!p.local && !a.paid && !a["dry-run"]) { console.log(`$ ${label}: calls a paid API; add --paid to run it`); held++; continue; }
      const missing = missingEnv(p);
      if (missing.length) { console.error(`✗ ${label}: set ${missing.join(", ")} in .env`); failed++; continue; }
      if (a["dry-run"]) { console.log(`· ${label}${job.prompt ? `\n    ${job.prompt}` : ""}`); continue; }
      mkdirSync(dirname(out), { recursive: true });
      try {
        const r = await p.generate(job, { projectDir: dir, outPath: out, env: process.env, log: (m) => console.log(`  ${m}`) });
        const entry: ManifestEntry = { out: job.out, scene: scene.id, kind: job.kind, provider: p.id, prompt: job.prompt, model: r.model, seed: r.seed, license: r.license, cost: r.cost, created: new Date().toISOString() };
        const i = manifest.findIndex((m) => m.out === job.out);
        if (i >= 0) manifest[i] = entry; else manifest.push(entry);
        console.log(`✓ ${label}`);
        made++;
      } catch (e) {
        if (job.provider === "manual") { todo++; continue; }
        console.error(`✗ ${label}: ${(e as Error).message}`);
        failed++;
      }
    }
  }
  if (!a["dry-run"]) {
    mkdirSync(dirname(mPath), { recursive: true });
    writeFileSync(mPath, JSON.stringify(manifest, null, 2) + "\n");
  }
  console.log(`\n${made} made, ${skipped} already there, ${todo} manual to-do, ${held} waiting for --paid, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
