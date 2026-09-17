import "dotenv/config";
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../../src/config.js";
import { fetchGtmSlice } from "../../src/gtm/client.js";
import { generateDraft } from "../../src/draft/generate.js";
import { findViolations } from "../../src/draft/constraints.js";

const live = process.env.OPENAI_LIVE === "1";
const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

describe.skipIf(!live)("live e2e against helper + OpenAI", () => {
  it("writes a Constraint-clean Riverline draft", async () => {
    const config = loadConfig();
    const input = {
      recipientName: "Jane Doe",
      companyName: "Riverline Sportsbook",
      companyDescription:
        "A sportsbook operator with high withdrawal volume, KYC questions, promo eligibility disputes, and periodic support spikes on big game days",
      tone: "direct" as const,
    };
    const slice = await fetchGtmSlice({
      url: config.gtmHelperUrl,
      companyName: input.companyName,
      companyDescription: input.companyDescription,
      timeoutMs: config.gtmTimeoutMs,
    });
    const draft = await generateDraft(config, input, slice);
    expect(draft.body).toMatch(/Jane/);
    expect(draft.body).toMatch(/Riverline/);
    expect(draft.body).toMatch(/Acme/);
    expect(findViolations(draft.body)).toEqual([]);
  }, 180_000);

  it("prints a Constraint-clean warm ApexPay draft on stdout only", async () => {
    const child = spawn("node", ["--import", "tsx", "src/index.ts"], {
      cwd: root,
      env: { ...process.env },
      stdio: ["pipe", "pipe", "pipe"],
    });
    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => {
      stdoutChunks.push(chunk);
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderrChunks.push(chunk);
    });
    child.stdin.write("Jane Doe\n");
    child.stdin.write("ApexPay Gaming\n");
    child.stdin.write(
      "A payments provider for iGaming operators that supports card, ACH, and crypto on-ramps, and handles a high volume of payout status and fraud review tickets from operators and end users\n",
    );
    child.stdin.write("warm\n");
    child.stdin.end();
    const code = await new Promise<number>((resolve, reject) => {
      child.on("error", reject);
      child.on("close", (exitCode) => {
        resolve(exitCode ?? 1);
      });
    });
    const stdout = Buffer.concat(stdoutChunks).toString();
    const stderr = Buffer.concat(stderrChunks).toString();
    expect(code).toBe(0);
    expect(stdout).not.toContain("Recipient's name");
    expect(stdout).toMatch(/Jane/);
    expect(stdout).toMatch(/ApexPay/);
    expect(stdout).toMatch(/Acme/);
    expect(findViolations(stdout)).toEqual([]);
    expect(stderr).toMatch(/gtm: band=/);
  }, 180_000);
});
