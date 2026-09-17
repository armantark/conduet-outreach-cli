import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";

describe("loadConfig", () => {
  it("requires OPENAI_API_KEY", () => {
    expect(() => loadConfig({ OPENAI_API_KEY: "" })).toThrow(/OPENAI_API_KEY/);
    expect(() => loadConfig({})).toThrow(/OPENAI_API_KEY/);
  });

  it("rejects an unknown reasoning effort", () => {
    expect(() =>
      loadConfig({ OPENAI_API_KEY: "k", OPENAI_REASONING_EFFORT: "ludicrous" }),
    ).toThrow(/OPENAI_REASONING_EFFORT/);
  });

  it("uses Luna max and the helper URL when env is sparse", () => {
    const config = loadConfig({ OPENAI_API_KEY: "k" });
    expect(config.openaiModel).toBe("gpt-5.6-luna");
    expect(config.reasoningEffort).toBe("max");
    expect(config.gtmTimeoutMs).toBe(15000);
    expect(config.gtmHelperUrl).toContain("company-analysis");
  });

  it("rejects a non-positive timeout", () => {
    expect(() => loadConfig({ OPENAI_API_KEY: "k", GTM_TIMEOUT_MS: "0" })).toThrow(
      /GTM_TIMEOUT_MS/,
    );
    expect(() => loadConfig({ OPENAI_API_KEY: "k", GTM_TIMEOUT_MS: "-5" })).toThrow(
      /GTM_TIMEOUT_MS/,
    );
  });

  it("honors OPENAI_MODEL and timeout overrides", () => {
    const config = loadConfig({
      OPENAI_API_KEY: "k",
      OPENAI_MODEL: "gpt-5.6-terra",
      OPENAI_REASONING_EFFORT: "low",
      GTM_TIMEOUT_MS: "8000",
    });
    expect(config.openaiModel).toBe("gpt-5.6-terra");
    expect(config.reasoningEffort).toBe("low");
    expect(config.gtmTimeoutMs).toBe(8000);
  });
});
