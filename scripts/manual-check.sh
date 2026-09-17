#!/usr/bin/env bash
# README manual path: draft on stdout, band on stderr, Constraint-clean.
# Usage: scripts/manual-check.sh
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
out="$(mktemp)"
err="$(mktemp)"
cleanup() { rm -f "$out" "$err"; }
trap cleanup EXIT

fail() {
  echo "FAIL: $1" >&2
  echo "----- stdout -----" >&2
  cat "$out" >&2
  echo "----- stderr -----" >&2
  cat "$err" >&2
  exit 1
}

check_draft() {
  local who="$1"
  local company="$2"
  if grep -q $'\u2014' "$out"; then
    fail "em dash in stdout ($who)"
  fi
  if grep -q "Recipient's name" "$out"; then
    fail "prompts leaked onto stdout ($who)"
  fi
  if ! grep -qi "Jane" "$out"; then
    fail "stdout missing Jane ($who)"
  fi
  if ! grep -qi "$company" "$out"; then
    fail "stdout missing $company ($who)"
  fi
  if ! grep -qi "Acme" "$out"; then
    fail "stdout missing Acme ($who)"
  fi
  if ! grep -Ei "call|conversation|chat|meet" "$out" >/dev/null; then
    fail "stdout has no call ask ($who)"
  fi
  if ! grep -q "gtm: band=" "$err"; then
    fail "stderr missing gtm band ($who)"
  fi
  echo "PASS: $who"
  echo "----- stdout ($who) -----"
  cat "$out"
  echo "----- stderr ($who) -----"
  cat "$err"
}

riverline_desc="A sportsbook operator with high withdrawal volume, KYC questions, promo eligibility disputes, and periodic support spikes on big game days"
apex_desc="A payments provider for iGaming operators that supports card, ACH, and crypto on-ramps, and handles a high volume of payout status and fraud review tickets from operators and end users"

echo "== README npm start (Riverline / direct) =="
set +e
printf '%s\n' "Jane Doe" "Riverline Sportsbook" "$riverline_desc" "direct" | npm start >"$out" 2>"$err"
npm_code=$?
set -e
if [[ "$npm_code" -ne 0 ]]; then
  fail "npm start exited $npm_code"
fi
check_draft "npm start Riverline" "Riverline"

echo "== node --import tsx (ApexPay / warm) =="
set +e
printf '%s\n' "Jane Doe" "ApexPay Gaming" "$apex_desc" "warm" | node --import tsx src/index.ts >"$out" 2>"$err"
node_code=$?
set -e
if [[ "$node_code" -ne 0 ]]; then
  fail "node CLI exited $node_code"
fi
check_draft "node ApexPay" "ApexPay"
