#!/usr/bin/env bash
# Build the COSC 412 deck: PPTX (+ optional PDF via PowerPoint) and slide PNGs for visual QA.
#   NODE_MODULES=<dir with pptxgenjs, react, react-dom, react-icons, sharp> \
#   PPTX_SKILL=<pptx skill dir> PY=<python with python-pptx/lxml/defusedxml> \
#   [PDF=1] [GROUP="Group N"] bash docs/deliverables/412-presentation/src/build.sh
set -euo pipefail
B="$(cd "$(dirname "$0")" && pwd)"
OUT="$(cd "$B/.." && pwd)"
SCR="C:/Users/abdul/AppData/Local/Temp/claude/7b60883d82b0fa68/bc1d270d-f8ec-4bae-afee-5e03dfee686d/scratchpad"
NODE_MODULES="${NODE_MODULES:-$SCR/build/node_modules}"
PPTX_SKILL="${PPTX_SKILL:-C:/Users/abdul/.claude/skills/synced/f14fae75-fd10-437f-b3e3-98be616b30a0_e2e4473b-9d50-487b-b55f-5cd611b2a009/pptx}"
PY="${PY:-$SCR/venv/Scripts/python.exe}"
PNG="${PNG_DIR:-$SCR/build/png}"
PPTX="$OUT/COSC412-Presentation-PadelHub.pptx"
NODE_PATH="$(cygpath -w "$NODE_MODULES")" PPTX_SKILL="$PPTX_SKILL" node "$B/deck.js" "$(cygpath -w "$PPTX")"
"$PY" "$PPTX_SKILL/scripts/office/validate.py" "$PPTX"
PDFW=""; [ -n "${PDF:-}" ] && PDFW="$(cygpath -w "$OUT/COSC412-Presentation-PadelHub.pdf")"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$(cygpath -w "$B/render.ps1")" -Pptx "$(cygpath -w "$PPTX")" -Pdf "$PDFW" -PngDir "$(cygpath -w "$PNG")"
