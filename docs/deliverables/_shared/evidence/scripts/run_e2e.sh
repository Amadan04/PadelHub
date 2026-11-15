#!/usr/bin/env bash
# Playwright E2E, one project at a time, against the local stack (API with RATE_LIMIT_ENABLED=false; the
# config's webServer builds the app and serves it with `vite preview` on :4173; global setup reseeds).
#   bash docs/deliverables/_shared/evidence/scripts/run_e2e.sh chromium-desktop webkit-mobile firefox-desktop chromium-mobile
set -u
here="$(cd "$(dirname "$0")" && pwd)"
out="$here/../tests/e2e"
mkdir -p "$out"
cd "$here/../../../../../frontend"
for p in "$@"; do
  start=$(date +%s)
  PLAYWRIGHT_JSON_OUTPUT_NAME="$out/$p.json" npx playwright test --project="$p" --reporter=list,json > "$out/$p.txt" 2>&1
  code=$?
  echo "exit=$code wall=$(( $(date +%s) - start ))s" >> "$out/$p.txt"
  echo "$p exit=$code $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped)' "$out/$p.txt" | tr -s ' ' | tr '\n' ' ')"
done
