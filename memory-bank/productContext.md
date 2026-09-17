# Product context

Acme sells customer service automation to iGaming and sports betting companies. This CLI writes a cold Outreach Draft for a Acme person to send. It does not send mail.

The operator types a Recipient, Prospect, Company Description, and Tone. The CLI may also call an untrusted GTM helper. Piped stdout is the draft only. Stderr is prompts, helper band, retries, and Constraint notes.

The draft must name the Recipient and Prospect, comment on why this space is a candidate for automation, state a Acme value, ask for a short call, match Tone, and pass Constraints so it does not feel machine-written.
