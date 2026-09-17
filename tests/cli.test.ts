import { Readable, Writable } from "node:stream";
import { describe, expect, it } from "vitest";
import { readCliInput } from "../src/cli.js";

describe("readCliInput", () => {
  it("reads the four prompts from a pipe", async () => {
    const input = Readable.from(
      "Jordan Lee\nBig Bet Sports\nA sportsbook operator with high withdrawal volume\ndirect\n",
    );
    let written = "";
    const output = new Writable({
      write(chunk, _enc, cb) {
        written += String(chunk);
        cb();
      },
    });
    const result = await readCliInput({ input, output });
    expect(result).toEqual({
      recipientName: "Jordan Lee",
      companyName: "Big Bet Sports",
      companyDescription: "A sportsbook operator with high withdrawal volume",
      tone: "direct",
    });
    expect(written).toContain("Recipient's name:");
  });

  it("rejects a blank recipient", async () => {
    const input = Readable.from("\nCo\nDesc\ndirect\n");
    const output = new Writable({ write(_c, _e, cb) { cb(); } });
    await expect(readCliInput({ input, output })).rejects.toThrow(/required/);
  });

  it("rejects a blank company name", async () => {
    const input = Readable.from("Jane\n\nA sportsbook operator\ndirect\n");
    const output = new Writable({ write(_c, _e, cb) { cb(); } });
    await expect(readCliInput({ input, output })).rejects.toThrow(/required/);
  });

  it("rejects truncated stdin", async () => {
    const input = Readable.from("Jane\n");
    const output = new Writable({ write(_c, _e, cb) { cb(); } });
    await expect(readCliInput({ input, output })).rejects.toThrow(/end of input/);
  });

  it("re-asks until tone is direct or warm", async () => {
    const input = Readable.from("Jane\nCo\nA sportsbook operator\nhot\nwarm\n");
    let written = "";
    const output = new Writable({
      write(chunk, _enc, cb) {
        written += String(chunk);
        cb();
      },
    });
    const result = await readCliInput({ input, output });
    expect(result.tone).toBe("warm");
    expect(written).toContain('Tone must be "direct" or "warm"');
  });
});
