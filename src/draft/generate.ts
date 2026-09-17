import OpenAI from "openai";
import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";
import { applyConstraints, structuralViolations } from "./constraints.js";
import { buildSystemPrompt, buildUserPrompt } from "./prompt.js";
import { logDiag } from "../config.js";
import type { AppConfig } from "../config.js";
import type { CliInput, GtmSlice, OutreachDraft } from "../types.js";

const draftSchema = z.object({
  body: z.string(),
});

const OPENAI_ATTEMPTS = 3;
const OPENAI_BACKOFF_MS = [500, 1500];

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function callModel(
  client: OpenAI,
  config: AppConfig,
  input: CliInput,
  slice: GtmSlice,
  retryViolations: Parameters<typeof buildUserPrompt>[2],
): Promise<string> {
  let lastError: Error | undefined;
  for (let attempt = 1; attempt <= OPENAI_ATTEMPTS; attempt += 1) {
    try {
      const response = await client.responses.parse({
        model: config.openaiModel,
        reasoning: { effort: config.reasoningEffort },
        input: [
          { role: "system", content: buildSystemPrompt() },
          { role: "user", content: buildUserPrompt(input, slice, retryViolations) },
        ],
        text: { format: zodTextFormat(draftSchema, "outreach_draft") },
      });
      const parsed = response.output_parsed;
      if (parsed === null || parsed === undefined) {
        throw new Error("model returned no parsed draft");
      }
      return parsed.body;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("openai failed");
      logDiag(`openai: ${lastError.message}, attempt ${attempt}/${OPENAI_ATTEMPTS}`);
      const backoff = OPENAI_BACKOFF_MS[attempt - 1];
      if (backoff !== undefined) {
        await sleep(backoff);
      }
    }
  }
  throw lastError ?? new Error("openai failed");
}

export async function generateDraft(
  config: AppConfig,
  input: CliInput,
  slice: GtmSlice,
  client: OpenAI = new OpenAI({ apiKey: config.openaiApiKey }),
): Promise<OutreachDraft> {
  const first = await callModel(client, config, input, slice, undefined);
  const afterStrip = applyConstraints(first);
  if (afterStrip.stripped.length > 0) {
    logDiag(`constraints: stripped ${afterStrip.stripped.map((v) => v.code).join(", ")}`);
  }
  const structural = structuralViolations(afterStrip.remaining);
  if (structural.length === 0) {
    return { body: afterStrip.text };
  }
  logDiag(`constraints: regenerating once (${structural.map((v) => v.code).join(", ")})`);
  const second = await callModel(client, config, input, slice, afterStrip.remaining);
  const repaired = applyConstraints(second);
  if (repaired.remaining.length > 0) {
    logDiag(`constraints: leftover ${repaired.remaining.map((v) => v.code).join(", ")}`);
  }
  return { body: repaired.text };
}
