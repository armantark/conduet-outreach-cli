# Project brief

Take-home assignment received 24 Aug 2026 from a customer-support automation company that sells into iGaming and sports betting. The company name is replaced by "Acme" throughout this repository, and the reviewer's name and handle are removed. The live API key that came with the assignment was removed; set `OPENAI_API_KEY` in `.env`. Submission was a GitHub repo by 10pm ET the same day.

## Assignment, paraphrased

1. Set up a Node.js project with `npm init`.
2. Build a CLI (readline suggested) that prompts for a recipient name, a company name, a short company description, and a tone flag (`direct` or `warm`).
3. Use the OpenAI SDK to write one cold outreach email from Acme to that company. The email must name the recipient and company, say why the company's space is a strong candidate for support automation, state Acme's value proposition (automated support workflows, faster resolution, deflected repetitive tickets, agent assistance), suggest a short call, and match the tone.
4. Call the go-to-market helper endpoint (`POST` with `{ "name": <company> }`) and use it when it responds. The happy-path payload has `vertical`, `companyType`, `operatingRegions`, `supportMotion` (`high_volume`, `white_glove`, `mixed`), `isCryptoRelated`, `kycAmlIntensity` (`low`, `medium`, `high`), `likelyTicketDrivers`, `complianceThemes`, and `confidence` (0.0 to 1.0). The endpoint can be slow or down, and the shape is not a contract. Low-confidence and high-confidence responses must be handled differently. Where the line sits is the candidate's call and must be documented.
5. Use the helper response to tailor the email beyond the description alone, and decide which fields are noise or untrustworthy.
6. Output constraints. Hard bans: em dashes, "Furthermore" or "Additionally" at the start of a sentence, the word "fantastic". Structural: at most one exclamation mark, no two consecutive sentences start with the same word, no sentence over 30 words.

Two example emails came with the brief (Riverline Sportsbook, direct; ApexPay Gaming, warm). They are reproduced as the taste pair in `src/draft/examples.ts`.

Coding assistants are encouraged. Expected time: 2 to 3 hours. Ideas for more time should be noted. Evaluation: clean, well-organised code, and thoughtful prompt design with dynamic conditioning on the description and helper response.
