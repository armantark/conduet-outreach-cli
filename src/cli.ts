import { createInterface } from "node:readline";
import { stdin as defaultInput, stdout as defaultOutput } from "node:process";
import type { Readable, Writable } from "node:stream";
import { isTone, type CliInput, type Tone } from "./types.js";

export async function readCliInput(
  stdio: { input?: Readable; output?: Writable } = {},
): Promise<CliInput> {
  const input = stdio.input ?? defaultInput;
  const output = stdio.output ?? defaultOutput;
  const rl = createInterface({ input, output, terminal: false });
  const lines = rl[Symbol.asyncIterator]();

  const ask = async (prompt: string): Promise<string> => {
    output.write(prompt);
    const next = await lines.next();
    if (next.done) {
      throw new Error("Unexpected end of input.");
    }
    return String(next.value).trim();
  };

  try {
    const recipientName = await ask("Recipient's name: ");
    const companyName = await ask("Company name: ");
    const companyDescription = await ask("Short company description: ");
    let tone: Tone | undefined;
    while (tone === undefined) {
      const raw = (await ask('Tone ("direct" or "warm"): ')).toLowerCase();
      if (isTone(raw)) {
        tone = raw;
      } else {
        output.write('Tone must be "direct" or "warm".\n');
      }
    }
    if (recipientName === "" || companyName === "" || companyDescription === "") {
      throw new Error("Recipient, company name, and description are required.");
    }
    return { recipientName, companyName, companyDescription, tone };
  } finally {
    rl.close();
  }
}
