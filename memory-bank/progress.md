# Progress

## Done 24 Aug 2026

- Grill locked. Plan: `memory-bank/status-updates/outreach-cli-plan-2026-08-24.html`. Results HTML from the first Riverline live run still exists beside it.
- CLI, helper bands, Luna Responses call, Constraints, README.
- Prompts write to stderr. Stdout is the Outreach Draft.
- Test `/goal` closed in commit `209bed3`: helper trust, Constraints, CLI input, prompt assembly, generation, plus a second live company/tone path.
- Automated: `npm test` 48 passed; `npm run typecheck` clean; `OPENAI_LIVE=1 npm run test:e2e` 5 passed (16:44–16:45 PDT).
- Piped regression: `scripts/manual-check.sh` passed (16:49–16:50 PDT). That is not a TTY session.
- Manual TTY: `npm start` on a PTY ~16:52 PDT. Typed Jane / Riverline / direct after each prompt. Exit 0, allowlist ~0.84, Constraint-clean draft.

## Not done

- Share on GitHub and tag `the reviewer` (brief submission step).
- Optional Kimi/Opus rewriter listed under README "With more time".
- README humanizer / security-review / Bugbot. Those were vibe-estimate extras, not the test goal.

## Known behavior

- Helper can 15s-timeout then succeed on retry (seen on Riverline manual run).
- ApexPay Confidence moved from ~0.66 at design time to ~0.73 on the later manual run. Fake Widgets still comes back as a full-looking low-confidence payload.
