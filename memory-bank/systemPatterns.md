# System patterns

- Domain language lives in `GLOSSARY.md`.
- GTM helper responses are parsed with Zod (extra fields allowed, unknown enums stay as strings) and sliced by Confidence before they reach the prompt.
- Bands: `<0.4` or missing → `description_only`; `0.4`–`<0.7` → `soft_hints` (`companyType`, `vertical`, `supportMotion` only); `≥0.7` → allowlist. `isCryptoRelated` is dropped unless the Company Description claims crypto/bitcoin/blockchain.
- Company Description wins over GTM Profile. The prompt is told the helper is untrusted. Helper Confidence can move between runs (ApexPay ~0.66 then ~0.73 on 24 Aug 2026).
- Fail-open: timeout, HTTP 400, non-JSON, or network error after 3 attempts → `description_only`, reason on stderr. Fake Widgets still returns a complete-looking payload at ~0.12; that is why the 0.4 line exists.
- Drafts come from `gpt-5.6-luna` via the OpenAI Responses API. Structured output is a Zod object with `body`. OpenAI calls retry 3 times.
- Brief Constraints are enforced in code after generation. Mechanical bans are stripped. Structural bans trigger one regenerate, then the body is printed even if leftovers remain.
- Unslop pattern list is included once. Process / Adding-soul is omitted. Commercial cold-email register override is in the system prompt.
- CLI: `readline` async iterator. Prompts go to stderr. Outreach Draft goes to stdout. The process does not send mail.
