import { z } from "zod";
import type { GtmProfile } from "../types.js";

const stringList = z.array(z.string()).optional();

export const gtmProfileSchema = z
  .object({
    vertical: z.string().optional(),
    companyType: z.string().optional(),
    operatingRegions: stringList,
    supportMotion: z.string().optional(),
    isCryptoRelated: z.boolean().optional(),
    kycAmlIntensity: z.string().optional(),
    likelyTicketDrivers: stringList,
    complianceThemes: stringList,
    confidence: z.number().min(0).max(1).optional(),
  })
  .passthrough();

export function parseGtmProfile(payload: unknown): GtmProfile {
  const parsed = gtmProfileSchema.parse(payload);
  const profile: GtmProfile = {};
  if (parsed.vertical !== undefined) profile.vertical = parsed.vertical;
  if (parsed.companyType !== undefined) profile.companyType = parsed.companyType;
  if (parsed.operatingRegions !== undefined) profile.operatingRegions = parsed.operatingRegions;
  if (parsed.supportMotion !== undefined) profile.supportMotion = parsed.supportMotion;
  if (parsed.isCryptoRelated !== undefined) profile.isCryptoRelated = parsed.isCryptoRelated;
  if (parsed.kycAmlIntensity !== undefined) profile.kycAmlIntensity = parsed.kycAmlIntensity;
  if (parsed.likelyTicketDrivers !== undefined) {
    profile.likelyTicketDrivers = parsed.likelyTicketDrivers;
  }
  if (parsed.complianceThemes !== undefined) profile.complianceThemes = parsed.complianceThemes;
  if (parsed.confidence !== undefined) profile.confidence = parsed.confidence;
  return profile;
}
