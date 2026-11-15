#!/usr/bin/env bash
# Playwright E2E, one project at a time, against the local stack (API with RATE_LIMIT_ENABLED=false; the
# config's webServer builds the app and serves it with `vite preview` on :4173; global setup reseeds).
#   bash docs/deliverables/_shared/evidence/scripts/run_e2e.sh chromium-desktop webkit-mobile firefox-desktop chromium-mobile
set -u
here="$(cd "$(dirname "$0")" && pwd)"
out="${E2E_OUT:-$here/../tests/e2e}"   # re-runs: E2E_OUT=<dir>; E2E_CONFIG=<file> for another config (e.g. Edge)
out="$(mkdir -p "$out" && cd "$out" && pwd)"
cfg=()
[ -n "${E2E_CONFIG:-}" ] && cfg=(--config "$E2E_CONFIG")
mkdir -p "$out"
cd "$here/../../../../../frontend"
for p in "$@"; do
  start=$(date +%s)
  PLAYWRIGHT_JSON_OUTPUT_NAME="$out/$p.json" npx playwright test "${cfg[@]}" --project="$p" --reporter=list,json > "$out/$p.txt" 2>&1
  code=$?
  echo "exit=$code wall=$(( $(date +%s) - start ))s" >> "$out/$p.txt"
  echo "$p exit=$code $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped)' "$out/$p.txt" | tr -s ' ' | tr '\n' ' ')"
done
