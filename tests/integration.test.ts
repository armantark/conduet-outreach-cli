import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchGtmSlice } from "../src/gtm/client.js";
import { generateDraft } from "../src/draft/generate.js";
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
  companyDescription: "A sportsbook operator with high withdrawal volume and frequent KYC tickets",
  tone: "direct",
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("helper client", () => {
  it("fails open to description_only after retries", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      }),
    );
    const slice = await fetchGtmSlice({
      url: config.gtmHelperUrl,
      companyName: input.companyName,
      companyDescription: input.companyDescription,
      timeoutMs: 50,
    });
    expect(slice.band).toBe("description_only");
    expect(slice.profile).toBeUndefined();
  });

  it("uses allowlist fields on a high-confidence happy path", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            vertical: "igaming",
            companyType: "operator",
            supportMotion: "high_volume",
            likelyTicketDrivers: ["withdrawals", "kyc"],
            confidence: 0.82,
          }),
      })),
    );
    const slice = await fetchGtmSlice({
      url: config.gtmHelperUrl,
      companyName: input.companyName,
      companyDescription: input.companyDescription,
      timeoutMs: 50,
    });
    expect(slice.band).toBe("allowlist");
    expect(slice.profile?.likelyTicketDrivers).toEqual(["withdrawals", "kyc"]);
  });

  it("POSTs { name } and fails open on HTTP 400", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      expect(JSON.parse(String(init?.body))).toEqual({ name: "Riverline Sportsbook" });
      return {
        ok: false,
        status: 400,
        text: async () => JSON.stringify({ success: false, error: { name: "ZodError" } }),
      };
    });
    vi.stubGlobal("fetch", fetchMock);
    const slice = await fetchGtmSlice({
      url: config.gtmHelperUrl,
      companyName: input.companyName,
      companyDescription: input.companyDescription,
      timeoutMs: 50,
    });
    expect(slice.band).toBe("description_only");
    expect(slice.reason).toContain("400");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("fails open on non-JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        text: async () => "<html>nope</html>",
      })),
    );
    const slice = await fetchGtmSlice({
      url: config.gtmHelperUrl,
      companyName: input.companyName,
      companyDescription: input.companyDescription,
      timeoutMs: 50,
    });
    expect(slice.band).toBe("description_only");
    expect(slice.reason).toMatch(/non-JSON/);
  });

  it("fails open on abort/timeout", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) => {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const error = new Error("aborted");
            error.name = "AbortError";
            reject(error);
          });
        });
      }),
    );
    const slice = await fetchGtmSlice({
      url: config.gtmHelperUrl,
      companyName: input.companyName,
      companyDescription: input.companyDescription,
      timeoutMs: 30,
    });
    expect(slice.band).toBe("description_only");
    expect(slice.reason).toMatch(/timeout/);
  });

  it("treats a complete 0.12 payload as description_only", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            vertical: "manufacturing",
            companyType: "vendor",
            likelyTicketDrivers: ["shipping"],
            confidence: 0.12,
          }),
      })),
    );
    const slice = await fetchGtmSlice({
      url: config.gtmHelperUrl,
      companyName: "Totally Fake Widgets LLC",
      companyDescription: "A widget vendor",
      timeoutMs: 50,
    });
    expect(slice.band).toBe("description_only");
    expect(slice.profile).toBeUndefined();
  });

  it("drops isCryptoRelated when the description does not claim crypto", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            companyType: "platform",
            vertical: "igaming",
            supportMotion: "high_volume",
            isCryptoRelated: false,
            likelyTicketDrivers: ["payouts"],
            confidence: 0.85,
          }),
      })),
    );
    const slice = await fetchGtmSlice({
      url: config.gtmHelperUrl,
      companyName: "ApexPay Gaming",
      companyDescription: "A payments provider for iGaming operators that supports card and ACH",
      timeoutMs: 50,
    });
    expect(slice.band).toBe("allowlist");
    expect(slice.profile?.isCryptoRelated).toBeUndefined();
    expect(slice.profile?.likelyTicketDrivers).toEqual(["payouts"]);
  });

  it("uses the second attempt after a 400", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 400,
        text: async () => "{}",
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            companyType: "operator",
            vertical: "igaming",
            supportMotion: "high_volume",
            confidence: 0.5,
          }),
      });
    vi.stubGlobal("fetch", fetchMock);
    const slice = await fetchGtmSlice({
      url: config.gtmHelperUrl,
      companyName: input.companyName,
      companyDescription: input.companyDescription,
      timeoutMs: 50,
    });
    expect(slice.band).toBe("soft_hints");
    expect(slice.profile?.companyType).toBe("operator");
    expect(slice.profile?.likelyTicketDrivers).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("generateDraft with a fake model", () => {
  it("strips mechanical bans and prints the body", async () => {
    const client = {
      responses: {
        parse: vi.fn(async () => ({
          output_parsed: {
            body: "Hi Jane. Furthermore, Acme can help Riverline cut KYC tickets. Want a call?\n\nBest, Acme",
          },
        })),
      },
    };
    const draft = await generateDraft(config, input, {
      band: "description_only",
      reason: "test",
      confidence: undefined,
      profile: undefined,
    }, client as never);
    expect(draft.body.includes("Furthermore")).toBe(false);
    expect(draft.body.includes("Riverline")).toBe(true);
  });
});
