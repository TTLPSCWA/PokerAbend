#!/usr/bin/env bash
# Browser dependencies on ephemeral Ubuntu Actions runners.
set -euo pipefail

sudo tee /etc/apt/apt.conf.d/80-pokerabend-playwright >/dev/null <<'APT'
Acquire::Retries "3";
Acquire::http::Timeout "20";
Acquire::https::Timeout "20";
APT

exec npx playwright install --with-deps "$@"
