#!/usr/bin/env bash
# Build the 412 final report: PDF, TOC page numbers (two passes), then strip the running header/footer from the cover.
set -euo pipefail
cd "$(dirname "$0")/../../.."
D=docs/deliverables/412-final
B() { node $D/build-pdf.mjs $D/index.html $D/COSC412-Final-Report-PadelHub.pdf "COSC 412 · Final Report · PadelHub · Group [[TODO-TEAM: group number]]" A4 "PadelHub · COSC 412 Final Comprehensive Report|Fall 2026 · Section 1"; }
B; python $D/fill_toc.py $D/index.html $D/COSC412-Final-Report-PadelHub.pdf
B; python $D/fill_toc.py $D/index.html $D/COSC412-Final-Report-PadelHub.pdf
B; python $D/strip_cover.py $D/COSC412-Final-Report-PadelHub.pdf
