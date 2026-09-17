import { describe, expect, it } from "vitest";
import { fetchGtmSlice } from "../../src/gtm/client.js";
import { parseGtmProfile } from "../../src/gtm/schema.js";
import { bandForConfidence } from "../../src/gtm/bands.js";

const live = process.env.OPENAI_LIVE === "1" || process.env.GTM_LIVE === "1";
const helperUrl =
  "https://code-challenge-basic-463015353641.us-central1.run.app/company-analysis";

describe.skipIf(!live)("live helper contract", () => {
  it("returns a complete-looking payload for Fake Widgets at low confidence", async () => {
    const slice = await fetchGtmSlice({
      url: helperUrl,
      companyName: "Totally Fake Widgets LLC",
      companyDescription: "A made-up manufacturer",
      timeoutMs: 20000,
    });
    expect(slice.band).toBe("description_only");
    expect(slice.profile).toBeUndefined();
    expect(slice.confidence).toBeDefined();
    expect(slice.confidence ?? 1).toBeLessThan(0.4);
  }, 30000);

  it("400s on an empty company name at the wire", async () => {
    const response = await fetch(helperUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "" }),
    });
    expect(response.status).toBe(400);
    const payload: unknown = await response.json();
    expect(payload).toEqual(expect.objectContaining({ success: false }));
  }, 15000);

  it("parses Riverline as allowlist or soft_hints, never crashing on extra fields", async () => {
    const response = await fetch(helperUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Riverline Sportsbook" }),
    });
    expect(response.ok).toBe(true);
    const payload: unknown = await response.json();
    const profile = parseGtmProfile(payload);
    expect(bandForConfidence(profile.confidence)).not.toBe("description_only");
  }, 20000);
});
