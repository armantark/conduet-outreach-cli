import { describe, expect, it } from "vitest";
import { buildSystemPrompt, buildUserPrompt } from "../src/draft/prompt.js";

describe("buildSystemPrompt", () => {
  it("includes Unslop patterns once and omits Adding-soul", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain("<unslop>");
    expect(prompt).toContain("Puffery.");
    expect(prompt).toContain("fantastic");
    expect(prompt).not.toContain("Adding soul");
    expect(prompt).not.toContain("Let some mess in");
    expect(prompt).toContain("Commercial cold-email register");
  });

  it("includes both taste drafts and the skeleton", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain('tone="direct"');
    expect(prompt).toContain('tone="warm"');
    expect(prompt).toContain("Riverline");
    expect(prompt).toContain("ApexPay");
    expect(prompt).toContain("<skeleton>");
    expect(prompt).toContain("The Company Description is the claim about this Prospect");
  });
});

describe("buildUserPrompt", () => {
  const input = {
    recipientName: "Jane Doe",
    companyName: "ApexPay Gaming",
    companyDescription: "A payments provider for iGaming operators",
    tone: "warm" as const,
  };

  it("sends none when the GTM Profile is discarded", () => {
    const prompt = buildUserPrompt(input, {
      band: "description_only",
      reason: "low_or_missing_confidence",
      confidence: 0.12,
      profile: undefined,
    });
    expect(prompt).toContain(">none</gtm_profile>");
    expect(prompt).toContain("<tone>warm</tone>");
    expect(prompt).not.toContain("<repair>");
  });

  it("does not leak ticket drivers on a soft_hints slice", () => {
    const prompt = buildUserPrompt(input, {
      band: "soft_hints",
      reason: "helper_ok",
      confidence: 0.66,
      profile: { companyType: "platform", vertical: "igaming", supportMotion: "high_volume" },
    });
    expect(prompt).toContain('"companyType": "platform"');
    expect(prompt).not.toContain("likelyTicketDrivers");
    expect(prompt).not.toContain("isCryptoRelated");
  });

  it("serializes an allowlist slice and a repair list", () => {
    const prompt = buildUserPrompt(
      input,
      {
        band: "allowlist",
        reason: "helper_ok",
        confidence: 0.82,
        profile: { companyType: "operator", likelyTicketDrivers: ["kyc"] },
      },
      [{ code: "sentence_length", detail: "too long" }],
    );
    expect(prompt).toContain('"companyType": "operator"');
    expect(prompt).toContain("<repair>");
    expect(prompt).toContain("sentence_length");
  });
});
