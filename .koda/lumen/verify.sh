#!/usr/bin/env bash
# Lints and typechecks the packages that use Lumen. Tests and the rest of the repo run in the PR's CI.
# `--force`: turbo's hashes leave out external dependencies, so a cached result would predate the bump.
set -eo pipefail
filters=$(git grep -l '@ledgerhq/lumen-' -- '*package.json' | while read -r manifest; do
  printf -- '--filter=%s ' "$(node -p "require('./$manifest').name")"
done)
# Unquoted on purpose: one argument per filter.
pnpm turbo run lint typecheck $filters --force
