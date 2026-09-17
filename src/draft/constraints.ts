import type { ConstraintViolation } from "../types.js";

const MAX_WORDS = 30;
const BANNED_OPENERS = ["furthermore", "additionally"];

export function splitSentences(text: string): string[] {
  const chunks = text
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  return chunks;
}

function wordCount(sentence: string): number {
  return sentence.split(/\s+/).filter((w) => w.length > 0).length;
}

function firstWord(sentence: string): string {
  const match = sentence.match(/[A-Za-z']+/);
  return match?.[0]?.toLowerCase() ?? "";
}

export function findViolations(text: string): ConstraintViolation[] {
  const violations: ConstraintViolation[] = [];
  if (text.includes("\u2014")) {
    violations.push({ code: "em_dash", detail: "em dash is banned" });
  }
  const bangs = (text.match(/!/g) ?? []).length;
  if (bangs > 1) {
    violations.push({ code: "exclamation", detail: `found ${bangs} exclamation marks` });
  }
  if (/\bfantastic\b/i.test(text)) {
    violations.push({ code: "fantastic", detail: "the word fantastic is banned" });
  }
  const sentences = splitSentences(text);
  for (const sentence of sentences) {
    const lead = firstWord(sentence);
    if (BANNED_OPENERS.includes(lead)) {
      violations.push({ code: "banned_opener", detail: `sentence starts with ${lead}` });
    }
    if (wordCount(sentence) > MAX_WORDS) {
      violations.push({
        code: "sentence_length",
        detail: `sentence exceeds ${MAX_WORDS} words: ${sentence.slice(0, 80)}`,
      });
    }
  }
  for (let i = 1; i < sentences.length; i += 1) {
    const prev = sentences[i - 1];
    const curr = sentences[i];
    if (prev === undefined || curr === undefined) {
      continue;
    }
    const a = firstWord(prev);
    const b = firstWord(curr);
    if (a !== "" && a === b) {
      violations.push({
        code: "repeated_starter",
        detail: `consecutive sentences start with "${a}"`,
      });
    }
  }
  return violations;
}

function stripMechanical(text: string): string {
  let next = text.replaceAll("\u2014", ",");
  next = next.replace(/\bfantastic\b/gi, "");
  const sentences = splitSentences(next);
  const rewritten = sentences.map((sentence) => {
    const lead = firstWord(sentence);
    if (BANNED_OPENERS.includes(lead)) {
      return sentence.replace(/^(Furthermore|Additionally)\s*,?\s*/i, "").replace(/^[a-z]/, (ch) => ch.toUpperCase());
    }
    return sentence;
  });
  next = rewritten.join(" ");
  let seenBang = false;
  next = next.replace(/!/g, () => {
    if (!seenBang) {
      seenBang = true;
      return "!";
    }
    return ".";
  });
  return next.replace(/[ \t]{2,}/g, " ").replace(/ \n/g, "\n").trim();
}

export function applyConstraints(text: string): {
  text: string;
  stripped: ConstraintViolation[];
  remaining: ConstraintViolation[];
} {
  const before = findViolations(text);
  const strippedCodes = new Set(["em_dash", "fantastic", "banned_opener", "exclamation"]);
  const needsStrip = before.some((v) => strippedCodes.has(v.code));
  const next = needsStrip ? stripMechanical(text) : text;
  return {
    text: next,
    stripped: before.filter((v) => strippedCodes.has(v.code)),
    remaining: findViolations(next),
  };
}

export function structuralViolations(violations: ConstraintViolation[]): ConstraintViolation[] {
  return violations.filter((v) => v.code === "sentence_length" || v.code === "repeated_starter");
}
