#!/usr/bin/env bash
# Upload the generated meaning-voice MP3s to GitHub in one commit per
# language (Ali, 2026-12-29). Run from a clone of the repository that
# already contains public/audio/meaning/ and the code changes, with
# git credentials for alielemestekawy-cell/Al-Rushhd. Resumable:
# languages with nothing new to commit are skipped.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
for lang in en ur bn ml hi fil fr es tr fa id ms sw ne; do
  git add "public/audio/meaning/$lang"
  if git diff --cached --quiet; then
    echo "$lang: nothing new, skipped"
    continue
  fi
  git commit -m "Meaning voice: $lang"
  git push origin main
  echo "$lang: pushed"
done
echo "All meaning-voice languages pushed."
