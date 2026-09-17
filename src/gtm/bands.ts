import type { GtmBand, GtmProfile, GtmSlice } from "../types.js";

// Fake Widgets still returned a full payload at 0.12. ApexPay sat at 0.66 with
// fields that contradicted the description. 0.4 / 0.7 splits "do not use" from
// "soft type hints" from "allowlist", instead of treating any 200 JSON as truth.
export const LOW_CONFIDENCE_CUTOFF = 0.4;
export const HIGH_CONFIDENCE_CUTOFF = 0.7;

export function bandForConfidence(confidence: number | undefined): GtmBand {
  if (confidence === undefined || confidence < LOW_CONFIDENCE_CUTOFF) {
    return "description_only";
  }
  if (confidence < HIGH_CONFIDENCE_CUTOFF) {
    return "soft_hints";
  }
  return "allowlist";
}

export function sliceForBand(profile: GtmProfile, band: GtmBand): GtmProfile | undefined {
  if (band === "description_only") {
    return undefined;
  }
  const slice: GtmProfile = {};
  if (profile.companyType !== undefined) slice.companyType = profile.companyType;
  if (profile.vertical !== undefined) slice.vertical = profile.vertical;
  if (profile.supportMotion !== undefined) slice.supportMotion = profile.supportMotion;
  if (band === "soft_hints") {
    return slice;
  }
  if (profile.likelyTicketDrivers !== undefined) {
    slice.likelyTicketDrivers = profile.likelyTicketDrivers;
  }
  if (profile.complianceThemes !== undefined) slice.complianceThemes = profile.complianceThemes;
  if (profile.operatingRegions !== undefined) slice.operatingRegions = profile.operatingRegions;
  if (profile.kycAmlIntensity !== undefined) slice.kycAmlIntensity = profile.kycAmlIntensity;
  if (profile.isCryptoRelated !== undefined) slice.isCryptoRelated = profile.isCryptoRelated;
  return slice;
}

export function describeBand(band: GtmBand, reason: string, confidence: number | undefined): GtmSlice {
  return {
    band,
    reason,
    confidence,
    profile: undefined,
  };
}
