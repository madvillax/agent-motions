// The contract every provider adapter implements. One file per adapter under
// providers/<kind-folder>/<id>.ts with a default export of type Provider.
import type { GenerateJob, GenerateKind } from "../scripts/lib/project.ts";

export interface ProviderContext {
  projectDir: string; // absolute path of the project
  outPath: string; // absolute path the adapter must write
  env: NodeJS.ProcessEnv;
  log: (msg: string) => void;
}

export interface ProviderResult {
  file: string; // absolute path written
  model?: string; // model / voice / version used
  seed?: number;
  cost?: string; // as reported by the provider, if any
  license?: string; // terms that apply to the output, e.g. "provider ToS, commercial use on paid plan"
  meta?: Record<string, unknown>;
}

export interface Provider {
  id: string; // referenced from storyboard.json generate[].provider
  kinds: GenerateKind[];
  description: string;
  requiredEnv: string[]; // API keys etc.; checked before the call
  local: boolean; // true = runs on this machine, nothing leaves it
  generate(job: GenerateJob, ctx: ProviderContext): Promise<ProviderResult>;
}
