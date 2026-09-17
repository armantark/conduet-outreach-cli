# Testing

Recorded 24 Aug 2026. Re-run the three automated gates after any prompt, band, or CLI change. Manual means a real TTY `npm start` session with typed answers, not a pipe.

## Automated (this tree)

| Gate | Command | Last result |
|---|---|---|
| unit + integration | `npm test` | 48 passed, 5 skipped (live), 24 Aug 2026 ~16:44 PDT |
| types | `npm run typecheck` | clean, same window |
| live e2e | `OPENAI_LIVE=1 npm run test:e2e` | 5 passed in 76s, 24 Aug 2026 16:44–16:45 PDT |
| piped README path | `scripts/manual-check.sh` | exit 0, 16:49–16:50 PDT. This is still a pipe, not a TTY session. |

Live e2e coverage:

- Riverline / `direct` via `generateDraft`
- ApexPay / `warm` via spawned `node --import tsx src/index.ts`
- Live helper: Fake Widgets `description_only`, empty name HTTP 400, Riverline extra fields parse

Needs `.env` `OPENAI_API_KEY`. Never commit `.env`.

## Manual (TTY)

24 Aug 2026 ~16:52 PDT. Spawned `npm start` on a PTY, typed after each prompt:

1. Recipient: Jane Doe
2. Company: Riverline Sportsbook
3. Description: sportsbook operator, withdrawals / KYC / promo disputes / big game days
4. Tone: `direct`

Exit 0 in ~11s. Helper `allowlist` `confidence≈0.84` attempt 1/3. Draft named Jane, Riverline, Acme, asked for a 15-minute call, no em dash, no Furthermore/Additionally/fantastic.

Prompts appeared on the TTY mixed with `npm notice` and the `gtm:` line, then the draft. That is how an interactive session looks. Piped stdout-only is a different path (`index.ts` writes prompts to stderr).

There is no browser UI. Pinchtab does not apply.

## Not run

- Interactive TTY session for ApexPay / `warm` (piped and e2e only)
- GitHub publish / tag `the reviewer`
- README humanizer, Kimi rewriter, Bugbot
