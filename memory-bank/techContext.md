# Tech context

- Node 20+, TypeScript, `tsx`, Vitest
- `openai` SDK Responses API, `zod`, `dotenv`
- Helper: POST `https://code-challenge-basic-463015353641.us-central1.run.app/company-analysis` with `{ "name": "<Prospect>" }`
- Default model `gpt-5.6-luna`, `reasoning.effort=max`. Override with `OPENAI_MODEL` and `OPENAI_REASONING_EFFORT`.
- Key in `.env` as `OPENAI_API_KEY`. Never commit it. `.gitignore` already lists `.env`.
- Helper timeout 15s, 2 retries, fail open to `description_only`. `GTM_TIMEOUT_MS` overrides the timeout.
- Run: `npm start` (interactive) or `node --import tsx src/index.ts` (pipes). `npm start` does not always keep stdin.
- Tests: `npm test`, `npm run typecheck`, `OPENAI_LIVE=1 npm run test:e2e`
- Piped README regression: `scripts/manual-check.sh` / `npm run test:manual`
- Manual means `npm start` on a TTY and typing the four answers. Do not treat the pipe script as that.
- `npm start` writes `npm notice` lines to stderr. Live e2e spawns `node --import tsx` so those notices never hit stdout.
