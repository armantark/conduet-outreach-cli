import { describe, expect, it } from "vitest";
import { bandForConfidence, sliceForBand } from "../src/gtm/bands.js";
import { reconcileWithDescription } from "../src/gtm/reconcile.js";
import { parseGtmProfile } from "../src/gtm/schema.js";

describe("confidence bands", () => {
  it("discards the helper below 0.4 and when confidence is missing", () => {
    expect(bandForConfidence(0.12)).toBe("description_only");
    expect(bandForConfidence(undefined)).toBe("description_only");
    expect(bandForConfidence(0.39)).toBe("description_only");
  });

  it("uses soft hints between 0.4 and 0.7", () => {
    expect(bandForConfidence(0.4)).toBe("soft_hints");
    expect(bandForConfidence(0.66)).toBe("soft_hints");
    expect(bandForConfidence(0.69)).toBe("soft_hints");
  });

  it("opens the allowlist at 0.7", () => {
    expect(bandForConfidence(0.7)).toBe("allowlist");
    expect(bandForConfidence(0.82)).toBe("allowlist");
  });
});

describe("sliceForBand", () => {
  const full = {
    vertical: "igaming",
    companyType: "operator",
    supportMotion: "high_volume",
    likelyTicketDrivers: ["kyc"],
    complianceThemes: ["auditability"],
    operatingRegions: ["US"],
    kycAmlIntensity: "high",
    isCryptoRelated: true,
    confidence: 0.9,
  };

  it("returns nothing on description_only", () => {
    expect(sliceForBand(full, "description_only")).toBeUndefined();
  });

  it("keeps only type, vertical, and motion on soft_hints", () => {
    expect(sliceForBand(full, "soft_hints")).toEqual({
      vertical: "igaming",
      companyType: "operator",
      supportMotion: "high_volume",
    });
  });

  it("keeps the allowlist on high confidence", () => {
    const sliced = sliceForBand(full, "allowlist");
    expect(sliced?.likelyTicketDrivers).toEqual(["kyc"]);
    expect(sliced?.isCryptoRelated).toBe(true);
  });
});

describe("reconcileWithDescription", () => {
  it("drops isCryptoRelated unless the description claims crypto", () => {
    const withCrypto = reconcileWithDescription(
      { isCryptoRelated: false, companyType: "platform" },
      "A payments provider that supports card, ACH, and crypto on-ramps",
    );
    expect(withCrypto.isCryptoRelated).toBe(false);

    const withoutCrypto = reconcileWithDescription(
      { isCryptoRelated: false, companyType: "platform" },
      "A payments provider for iGaming operators",
    );
    expect(withoutCrypto.isCryptoRelated).toBeUndefined();
  });

  it("keeps isCryptoRelated when the description claims bitcoin or blockchain", () => {
    const fromBitcoin = reconcileWithDescription(
      { isCryptoRelated: true },
      "An operator that settles bitcoin withdrawals",
    );
    expect(fromBitcoin.isCryptoRelated).toBe(true);
    const fromChain = reconcileWithDescription(
      { isCryptoRelated: true },
      "A sportsbook with a blockchain loyalty ledger",
    );
    expect(fromChain.isCryptoRelated).toBe(true);
  });
});

describe("parseGtmProfile", () => {
  it("accepts extra fields and unknown enum strings", () => {
    const profile = parseGtmProfile({
      vertical: "manufacturing",
      companyType: "vendor",
      surprise: "noise",
      confidence: 0.12,
    });
    expect(profile.companyType).toBe("vendor");
    expect(profile.confidence).toBe(0.12);
  });

  it("rejects a helper payload that is not an object", () => {
    expect(() => parseGtmProfile("nope")).toThrow();
  });

  it("rejects confidence outside 0 to 1", () => {
    expect(() => parseGtmProfile({ confidence: 1.5 })).toThrow();
    expect(() => parseGtmProfile({ confidence: -0.1 })).toThrow();
  });
});

describe("soft_hints vs allowlist fields", () => {
  it("does not leak ticket drivers into the 0.66 band", () => {
    const profile = {
      companyType: "platform",
      vertical: "igaming",
      supportMotion: "high_volume",
      likelyTicketDrivers: ["withdrawals"],
      isCryptoRelated: false,
      confidence: 0.66,
    };
    expect(sliceForBand(profile, "soft_hints")?.likelyTicketDrivers).toBeUndefined();
    expect(sliceForBand(profile, "soft_hints")?.isCryptoRelated).toBeUndefined();
  });
});
