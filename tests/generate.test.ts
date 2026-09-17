import { describe, expect, it, vi } from "vitest";
import { generateDraft } from "../src/draft/generate.js";
import { findViolations } from "../src/draft/constraints.js";
import type { AppConfig } from "../src/config.js";
import type { CliInput } from "../src/types.js";

const config: AppConfig = {
  openaiApiKey: "test-key",
  openaiModel: "gpt-5.6-luna",
  reasoningEffort: "max",
  gtmHelperUrl: "https://example.test/company-analysis",
  gtmTimeoutMs: 50,
};

const input: CliInput = {
  recipientName: "Jane Doe",
  companyName: "Riverline Sportsbook",
  companyDescription: "A sportsbook operator with high withdrawal volume",
  tone: "direct",
};

const slice = {
  band: "description_only" as const,
  reason: "test",
  confidence: undefined,
  profile: undefined,
};

const cleanBody =
  "Hi Jane. Acme can help Riverline cut KYC tickets. Want a short call?\n\nBest, Acme";

describe("generateDraft", () => {
  it("regenerates once when a sentence is too long", async () => {
    const long =
      "Hi Jane. We help support teams handle tickets across withdrawals verification promo disputes account access payouts fraud reviews identity checks settlement timing wallet issues geolocation age gates licensing and KYC queues every single day. Best, Acme";
    const parse = vi
      .fn()
      .mockResolvedValueOnce({ output_parsed: { body: long } })
      .mockResolvedValueOnce({ output_parsed: { body: cleanBody } });
    const client = { responses: { parse } };
    const draft = await generateDraft(config, input, slice, client as never);
    const firstCall = parse.mock.calls[0]?.[0] as {
      model: string;
      reasoning: { effort: string };
    };
    expect(firstCall.model).toBe("gpt-5.6-luna");
    expect(firstCall.reasoning).toEqual({ effort: "max" });
    expect(parse).toHaveBeenCalledTimes(2);
    const secondCall = parse.mock.calls[1]?.[0] as { input: Array<{ content: string }> };
    expect(secondCall.input[1]?.content).toContain("<repair>");
    expect(secondCall.input[1]?.content).toContain("sentence_length");
    expect(draft.body).toContain("Riverline");
    expect(draft.body).not.toMatch(/geolocation/);
  });

  it("retries OpenAI failures then returns a body", async () => {
    const parse = vi
      .fn()
      .mockRejectedValueOnce(new Error("429"))
      .mockResolvedValueOnce({ output_parsed: { body: cleanBody } });
    const draft = await generateDraft(config, input, slice, {
      responses: { parse },
    } as never);
    expect(parse).toHaveBeenCalledTimes(2);
    expect(draft.body).toContain("Acme");
  });

  it("throws after OpenAI keeps failing", async () => {
    const parse = vi.fn().mockRejectedValue(new Error("boom"));
    await expect(
      generateDraft(config, input, slice, { responses: { parse } } as never),
    ).rejects.toThrow("boom");
    expect(parse).toHaveBeenCalledTimes(3);
  });

  it("retries then throws when the model returns no parsed draft", async () => {
    const parse = vi.fn().mockResolvedValue({ output_parsed: null });
    await expect(
      generateDraft(config, input, slice, { responses: { parse } } as never),
    ).rejects.toThrow(/no parsed draft/);
    expect(parse).toHaveBeenCalledTimes(3);
  });

  it("still prints when the regenerate leaves a leftover Constraint", async () => {
    const long =
      "Hi Jane. We help support teams handle tickets across withdrawals verification promo disputes account access payouts fraud reviews identity checks settlement timing wallet issues geolocation age gates licensing and KYC queues every single day. Best, Acme";
    const parse = vi.fn().mockResolvedValue({ output_parsed: { body: long } });
    const draft = await generateDraft(config, input, slice, {
      responses: { parse },
    } as never);
    expect(parse).toHaveBeenCalledTimes(2);
    expect(draft.body.length).toBeGreaterThan(0);
    expect(findViolations(draft.body).some((v) => v.code === "sentence_length")).toBe(true);
  });
});
