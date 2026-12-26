#!/bin/zsh
set -eu
cd "${0:A:h}/04_Apps/Sandbox"
export PATH="$HOME/.hermes/node/bin:/opt/homebrew/bin:$PATH"
if [[ ! -f dist/index.html ]]; then
  npm ci --ignore-scripts --no-audit --no-fund
  npm run build
fi
if [[ "${1:-}" == "--no-open" ]]; then exec node serve.mjs; fi
exec node serve.mjs --open
