import "dotenv/config";
import { loadConfig, logDiag } from "./config.js";
import { readCliInput } from "./cli.js";
import { fetchGtmSlice } from "./gtm/client.js";
import { generateDraft } from "./draft/generate.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const input = await readCliInput({ output: process.stderr });
  const slice = await fetchGtmSlice({
    url: config.gtmHelperUrl,
    companyName: input.companyName,
    companyDescription: input.companyDescription,
    timeoutMs: config.gtmTimeoutMs,
  });
  const draft = await generateDraft(config, input, slice);
  process.stdout.write(`${draft.body.trim()}\n`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "unknown error";
  logDiag(`fatal: ${message}`);
  process.exitCode = 1;
});
