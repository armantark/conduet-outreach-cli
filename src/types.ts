export const TONES = ["direct", "warm"] as const;
export type Tone = (typeof TONES)[number];

export function isTone(value: string): value is Tone {
  return (TONES as readonly string[]).includes(value);
}

export interface CliInput {
  recipientName: string;
  companyName: string;
  companyDescription: string;
  tone: Tone;
}

export type GtmBand = "description_only" | "soft_hints" | "allowlist";

export interface GtmProfile {
  vertical?: string;
  companyType?: string;
  operatingRegions?: string[];
  supportMotion?: string;
  isCryptoRelated?: boolean;
  kycAmlIntensity?: string;
  likelyTicketDrivers?: string[];
  complianceThemes?: string[];
  confidence?: number;
}

export interface GtmSlice {
  band: GtmBand;
  reason: string;
  confidence: number | undefined;
  profile: GtmProfile | undefined;
}

export interface ConstraintViolation {
  code: string;
  detail: string;
}

export interface OutreachDraft {
  body: string;
}
