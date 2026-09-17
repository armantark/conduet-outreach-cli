import type { GtmProfile } from "../types.js";

function descriptionClaimsCrypto(description: string): boolean {
  return /\bcrypto\b|\bbitcoin\b|\bblockchain\b/i.test(description);
}

export function reconcileWithDescription(profile: GtmProfile, description: string): GtmProfile {
  const next: GtmProfile = { ...profile };
  if (next.isCryptoRelated !== undefined && !descriptionClaimsCrypto(description)) {
    delete next.isCryptoRelated;
  }
  return next;
}
