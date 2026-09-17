import { parseGtmProfile } from "./schema.js";
import { bandForConfidence, sliceForBand } from "./bands.js";
import { reconcileWithDescription } from "./reconcile.js";
import { logDiag } from "../config.js";
import type { GtmProfile, GtmSlice } from "../types.js";

const MAX_ATTEMPTS = 3;
const BACKOFF_MS = [500, 1500];

export class GtmUnavailableError extends Error {
  public override readonly name = "GtmUnavailableError";
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function postOnce(url: string, companyName: string, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: companyName }),
      signal: controller.signal,
    });
    const text = await response.text();
    let payload: unknown;
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      throw new GtmUnavailableError(`helper returned non-JSON (${response.status})`);
    }
    if (!response.ok) {
      throw new GtmUnavailableError(`helper HTTP ${response.status}`);
    }
    return payload;
  } catch (error) {
    if (error instanceof GtmUnavailableError) {
      throw error;
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new GtmUnavailableError(`timeout after ${timeoutMs}ms`);
    }
    throw new GtmUnavailableError(error instanceof Error ? error.message : "helper failed");
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchGtmSlice(options: {
  url: string;
  companyName: string;
  companyDescription: string;
  timeoutMs: number;
}): Promise<GtmSlice> {
  let lastReason = "helper_unavailable";
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const payload = await postOnce(options.url, options.companyName, options.timeoutMs);
      const profile = parseGtmProfile(payload);
      const confidence = profile.confidence;
      const band = bandForConfidence(confidence);
      const sliced = sliceForBand(profile, band);
      const reconciled = sliced === undefined ? undefined : reconcileWithDescription(sliced, options.companyDescription);
      logDiag(
        `gtm: band=${band} confidence=${confidence ?? "missing"} attempt=${attempt}/${MAX_ATTEMPTS}`,
      );
      return {
        band,
        reason: band === "description_only" ? "low_or_missing_confidence" : "helper_ok",
        confidence,
        profile: reconciled,
      };
    } catch (error) {
      lastReason = error instanceof Error ? error.message : "helper_unavailable";
      logDiag(`gtm: ${lastReason}, attempt ${attempt}/${MAX_ATTEMPTS}`);
      const backoff = BACKOFF_MS[attempt - 1];
      if (backoff !== undefined) {
        await sleep(backoff);
      }
    }
  }
  logDiag(`gtm: band=description_only reason=${lastReason}`);
  return {
    band: "description_only",
    reason: lastReason,
    confidence: undefined,
    profile: undefined,
  };
}

export function descriptionOnlySlice(reason: string): GtmSlice {
  return {
    band: "description_only",
    reason,
    confidence: undefined,
    profile: undefined,
  };
}
