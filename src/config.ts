export interface AppConfig {
  openaiApiKey: string;
  openaiModel: string;
  reasoningEffort: "none" | "minimal" | "low" | "medium" | "high" | "xhigh" | "max";
  gtmHelperUrl: string;
  gtmTimeoutMs: number;
}

const EFFORTS = [
  "none",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
] as const;

function isEffort(value: string): value is AppConfig["reasoningEffort"] {
  return (EFFORTS as readonly string[]).includes(value);
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const openaiApiKey = env.OPENAI_API_KEY?.trim() ?? "";
  if (openaiApiKey === "") {
    throw new Error("OPENAI_API_KEY is missing. Copy .env.example to .env and set the key.");
  }
  const effortRaw = env.OPENAI_REASONING_EFFORT?.trim() ?? "max";
  if (!isEffort(effortRaw)) {
    throw new Error(`OPENAI_REASONING_EFFORT must be one of: ${EFFORTS.join(", ")}`);
  }
  const timeoutRaw = env.GTM_TIMEOUT_MS?.trim() ?? "15000";
  const gtmTimeoutMs = Number.parseInt(timeoutRaw, 10);
  if (!Number.isFinite(gtmTimeoutMs) || gtmTimeoutMs <= 0) {
    throw new Error("GTM_TIMEOUT_MS must be a positive integer.");
  }
  return {
    openaiApiKey,
    openaiModel: env.OPENAI_MODEL?.trim() || "gpt-5.6-luna",
    reasoningEffort: effortRaw,
    gtmHelperUrl:
      env.GTM_HELPER_URL?.trim() ||
      "https://code-challenge-basic-463015353641.us-central1.run.app/company-analysis",
    gtmTimeoutMs,
  };
}

export function logDiag(message: string): void {
  process.stderr.write(`${message}\n`);
}
