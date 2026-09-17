import { describe, expect, it } from "vitest";
import { applyConstraints, findViolations } from "../src/draft/constraints.js";
import { DIRECT_OPERATOR_EXAMPLE, WARM_PAYMENTS_EXAMPLE } from "../src/draft/examples.js";

describe("Constraint checker", () => {
  it("accepts the Constraint-clean taste pair", () => {
    expect(findViolations(DIRECT_OPERATOR_EXAMPLE)).toEqual([]);
    expect(findViolations(WARM_PAYMENTS_EXAMPLE)).toEqual([]);
  });

  it("flags the brief's own Riverline paragraph, which exceeds 30 words", () => {
    const fromBrief =
      "Given Riverline's customer-facing volume and the operational complexity that comes with US requirements, small reductions in handle time and repeat tickets can translate into a meaningful impact on cost and customer experience.";
    expect(findViolations(fromBrief).some((v) => v.code === "sentence_length")).toBe(true);
  });

  it("strips em dashes, fantastic, extra bangs, and banned openers", () => {
    const dirty =
      "Furthermore, we can help. This is fantastic work! Really! We move fast\u2014then we pause.";
    const result = applyConstraints(dirty);
    expect(result.text.includes("\u2014")).toBe(false);
    expect(/\bfantastic\b/i.test(result.text)).toBe(false);
    expect((result.text.match(/!/g) ?? []).length).toBeLessThanOrEqual(1);
    expect(findViolations(result.text).some((v) => v.code === "banned_opener")).toBe(false);
  });

  it("flags sentences over 30 words and repeated starters", () => {
    const long =
      "We help teams handle tickets across withdrawals verification promo disputes account access payouts fraud reviews identity checks settlement timing wallet issues geolocation age gates and licensing so the queue stays short.";
    const repeated = "We move fast. We also stay careful. They wait.";
    expect(findViolations(long).some((v) => v.code === "sentence_length")).toBe(true);
    expect(findViolations(repeated).some((v) => v.code === "repeated_starter")).toBe(true);
  });

  it("strips Additionally at the start of a sentence", () => {
    const result = applyConstraints("Additionally, Acme can cut KYC tickets. Want a short call?");
    expect(result.text.startsWith("Additionally")).toBe(false);
    expect(findViolations(result.text).some((v) => v.code === "banned_opener")).toBe(false);
  });

  it("does not treat an en dash as the banned em dash", () => {
    expect(findViolations("We move fast\u2013then we pause.").some((v) => v.code === "em_dash")).toBe(
      false,
    );
  });

  it("leaves structural violations in remaining after a mechanical strip", () => {
    const long =
      "Furthermore, we help support teams handle tickets across withdrawals verification promo disputes account access payouts fraud reviews identity checks settlement timing wallet issues geolocation age gates licensing and KYC queues every single day.";
    const result = applyConstraints(long);
    expect(result.stripped.some((v) => v.code === "banned_opener")).toBe(true);
    expect(result.remaining.some((v) => v.code === "sentence_length")).toBe(true);
  });
});
