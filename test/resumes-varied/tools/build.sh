#!/bin/bash
# Rebuilds test/resumes-varied: the invented resumes, PDF exports of five Word files
# (LibreOffice), and scanned copies for OCR. Needs python-docx, reportlab, Pillow,
# LibreOffice (soffice) and pdftoppm.
set -e
DIR="$(cd "$(dirname "$0")/.." && pwd)"
python3 "$DIR/tools/make_varied.py" "$DIR"
TMP=$(mktemp -d)
for n in 01 05 09 13 15; do cp "$DIR/v$n.docx" "$TMP/w$n.docx"; done
(cd "$TMP" && soffice --headless --convert-to pdf w*.docx >/dev/null 2>&1)
for n in 01 05 09 13 15; do cp "$TMP/w$n.pdf" "$DIR/" && cp "$DIR/v$n.json" "$DIR/w$n.json"; done
python3 "$DIR/tools/scan_copies.py" "$DIR"
