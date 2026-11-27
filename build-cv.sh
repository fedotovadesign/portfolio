#!/bin/sh
# Rebuilds the downloadable CV PDF from cv.html (needs Google Chrome on macOS).
# Usage: ./build-cv.sh   then commit and push Product-Designer-Vera-Fedotova.pdf
cd "$(dirname "$0")" || exit 1
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="$PWD/Product-Designer-Vera-Fedotova.pdf" \
  "file://$PWD/cv.html" 2>/dev/null
echo "Saved Product-Designer-Vera-Fedotova.pdf"
