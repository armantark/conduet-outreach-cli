# Outreach Drafts

A CLI that writes a cold Outreach Draft from a human Company Description plus an untrusted GTM Profile. Acme staff send the draft. The CLI does not send mail.

## People and companies

**Recipient**:
The named person the draft addresses.
_Avoid_: User, contact, lead

**Prospect**:
The company Acme might sell to. Not a customer yet.
_Avoid_: Customer, account, client, lead

**Company Description**:
The human-written claim about the Prospect. When it conflicts with the GTM Profile, this claim wins.
_Avoid_: Bio, about, prompt, input

## Signals

**GTM Profile**:
Untrusted structured hints from the helper endpoint. Presence of a field is not proof the field is true.
_Avoid_: Company analysis, enrichment, facts, intel, research

**Confidence**:
The helper's self-score from 0 to 1. It is not a score of draft quality.
_Avoid_: Accuracy, quality, trust score

**Tone**:
A generation flag, `direct` or `warm`. It is not a property of the Prospect.

## Output

**Outreach Draft**:
Copy for a Acme person to send. Printed to stdout. Not a sent message.
_Avoid_: Email, message, campaign, sample

**Constraint**:
A syntactic rule the draft must pass (bans, sentence length, exclamation cap, sentence-start repetition).
_Avoid_: Style guide, quality bar

**Unslop**:
The Cursor pstack pattern list for AI tells. The generator prompt includes the list verbatim. It is not a Constraint.
_Avoid_: Humanizer, style guide
