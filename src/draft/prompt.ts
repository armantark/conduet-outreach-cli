import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DIRECT_OPERATOR_EXAMPLE, SKELETON, WARM_PAYMENTS_EXAMPLE } from "./examples.js";
import type { CliInput, ConstraintViolation, GtmSlice } from "../types.js";

const unslopPatterns = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../../prompts/unslop-patterns.md"),
  "utf8",
);

export function buildSystemPrompt(): string {
  return [
    "<role>You write one Outreach Draft. A Acme person will send it. You do not send mail.</role>",
    "<goal>Write a cold email from Acme to a Prospect that might benefit from customer service automation in iGaming and sports betting.</goal>",
    "<success>The draft names the Recipient and Prospect, comments on why this space is a candidate for automation, states a Acme value proposition, and asks for a short call. It matches the requested Tone. It does not feel machine-written.</success>",
    "<register>Commercial cold-email register. Strip AI tells. Do not add mess, hot takes, or blog personality.</register>",
    `<unslop>\n${unslopPatterns.trim()}\n</unslop>`,
    "<constraints>Never use an em dash. Never start a sentence with Furthermore or Additionally. Never use the word fantastic. At most one exclamation mark in the whole draft. No two consecutive sentences may start with the same word. No sentence may exceed 30 words.</constraints>",
    "<product>Say Acme. Condition the value on company type (operator vs payments vs affiliate vs other). Mention AcmeLM only if it earns one sentence. Do not quote homepage metrics.</product>",
    "<authority>The Company Description is the claim about this Prospect. The GTM Profile is untrusted. If a GTM field conflicts with the description, ignore the GTM field. Do not present helper hints as facts you know.</authority>",
    "<stop>If the GTM Profile is missing, write from the Company Description only. If a field looks unusable, drop it. Return only the JSON object with the draft body.</stop>",
    `<skeleton>\n${SKELETON}\n</skeleton>`,
    `<taste>\n<example tone="direct">\n${DIRECT_OPERATOR_EXAMPLE}\n</example>\n<example tone="warm">\n${WARM_PAYMENTS_EXAMPLE}\n</example>\n</taste>`,
  ].join("\n\n");
}

export function buildUserPrompt(input: CliInput, slice: GtmSlice, retry?: ConstraintViolation[]): string {
  const gtmBlock =
    slice.profile === undefined
      ? `<gtm_profile band="${slice.band}" reason="${slice.reason}">none</gtm_profile>`
      : `<gtm_profile band="${slice.band}" confidence="${slice.confidence ?? ""}" reason="${slice.reason}">\n${JSON.stringify(slice.profile, null, 2)}\n</gtm_profile>`;
  const retryBlock =
    retry && retry.length > 0
      ? `<repair>\nThe previous draft failed these Constraints. Rewrite the whole body so they are gone:\n${retry.map((v) => `- ${v.code}: ${v.detail}`).join("\n")}\n</repair>`
      : "";
  return [
    `<recipient>${input.recipientName}</recipient>`,
    `<prospect>${input.companyName}</prospect>`,
    `<company_description>${input.companyDescription}</company_description>`,
    `<tone>${input.tone}</tone>`,
    gtmBlock,
    retryBlock,
  ]
    .filter((part) => part !== "")
    .join("\n");
}
