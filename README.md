# Acme Outreach Draft CLI

## Intro

First, hello! I'm happy to work on this assessment for you all. Please let me know if you have any questions or things that need to be addressed. I used Cursor with Grok 4.6 High to design and implement this; normally, I would use something smart like Fable to design, Opus as orchestrator, and then Sol for implementation, but they are expensive models. Please check out `./memory-bank` for more context as to decisions made and a raw Cursor agent transcript. The rest of this readme follows ASD-STE100 writing style, loosely.

The company that set this take-home is anonymized as Acme in this repository, and the reviewer's name is removed.

## Purpose

This is a Node CLI that prompts for Recipient name, Prospect company name, short Company Description, and Tone (`direct` or `warm`), then writes one Outreach Draft. A Acme person sends it him or herself, the CLI does not send mail.

## Setup

```bash
cp .env.example .env   # set OPENAI_API_KEY
npm install
npm start
```



## Non-interactive run

`npm start` does not always keep stdin. Pipe to Node directly:

```bash
node --import tsx src/index.ts < answers.txt
```

Stdout is the draft. Stderr is prompts, helper band, retries, and Constraint notes. `npm start` also prints `npm notice` lines on stderr.

## Why the helper is untrusted

The helper is a real-world-style dependency. It is usually fast. It can be slow or down. The JSON is not a contract. Extra fields and unknown enums happen. A complete-looking payload can still be junk.

Design-time measurements (first hits):


| Name                     | confidence | note                                                                                               |
| ------------------------ | ---------- | -------------------------------------------------------------------------------------------------- |
| Riverline Sportsbook     | 0.77       | extra ticket drivers beyond the brief                                                              |
| ApexPay Gaming           | 0.66       | `companyType=platform`, `isCryptoRelated=false` while the brief description says payments + crypto |
| Totally Fake Widgets LLC | 0.12       | still returns manufacturing / shipping / vendor                                                    |


Later runs (24 Aug 2026): ApexPay moved to about 0.73; Riverline TTY run hit about 0.84; Riverline after a 15s timeout then retry hit about 0.92. Confidence is the helper's self-score, not draft quality.

Fake Widgets is why a 0.12 payload must not be treated like a 0.82 payload.

## Confidence bands

I chose these cutoffs:


| Band               | Line               | What enters the prompt                                                                                                                                         |
| ------------------ | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `description_only` | missing or `< 0.4` | Company Description only                                                                                                                                       |
| `soft_hints`       | `0.4` to `< 0.7`   | `companyType`, `vertical`, `supportMotion`                                                                                                                     |
| `allowlist`        | `≥ 0.7`            | those, plus ticket drivers, compliance themes, regions, KYC intensity. `isCryptoRelated` only if the Company Description also claims crypto/bitcoin/blockchain |


Unknown enums stay as hint text. No crash. No invented story around them.

If the helper times out (15s), 400s, or returns non-JSON, it retries twice more (three attempts total), then uses `description_only` and logs the reason on stderr.

Company Description wins when it conflicts with the GTM Profile. The prompt is told the helper is untrusted. Do not read helper hints as facts Acme already knows.

The brief's own Riverline body has a 32-word sentence. The taste pair in the prompt is the same voice with that sentence split, so few-shot does not teach a Constraint break.

## Model

Default model is `gpt-5.6-luna` via the OpenAI Responses API with `reasoning.effort=max`. Override with `OPENAI_MODEL` and `OPENAI_REASONING_EFFORT`.

The prompt includes the Unslop pattern list once, a commercial cold-email register override, both brief drafts as a taste pair, and a skeleton. Unslop Process / "Adding soul" / "Let some mess in" is omitted on purpose. A cold email is not a blog. Link to the raw skill: [https://github.com/cursor/plugins/blob/main/pstack/skills/unslop/SKILL.md](https://github.com/cursor/plugins/blob/main/pstack/skills/unslop/SKILL.md)

## Constraints

Hard bans from the brief are stripped when they are mechanical (em dash, leading Furthermore/Additionally, extra `!`, the word fantastic). Sentence length >30 words and repeated sentence starters trigger one regenerate. Then the draft is printed even if leftovers remain.

## Tests

```bash
npm test          # unit + integration (mocked helper and model)
npm run typecheck
OPENAI_LIVE=1 npm run test:e2e   # real helper + real OpenAI, needs .env
```

Manual testing is `npm start` and typing the four answers.

The pipe regression is `npm run test:manual` / `scripts/manual-check.sh`.

## Stack

Node 20+, TypeScript, tsx, Vitest, openai SDK, Zod, dotenv, readline.

## With more time

I think I'd add an optional rewriter pass through Kimi K2 0905 or Opus 3. In my opinion, those models are stronger at prose than the frontier stack, since current models are RLed far too heavily on coding, but not in this build since it requires extra API keys and complexity out of scope for this project. I would also have liked to add a small UI through a webapp, likely written in Svelte. I also would have built out a visualizer/record of the nodes in the execution trace/graph so as to see how the prompts are being composited and used, similar to Langfuse/LangSmith and other LLMops dashboards. You would then be able to see all inputs and outputs as they were run, with an optional redaction toggle for safety.