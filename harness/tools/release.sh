#!/usr/bin/env bash
# Publish harness/ as the tag harness-v<version>: a commit whose root is the harness folder.
# It uses plain git, so any CI (GitHub Actions, GitLab CI) can run it from the repository root.
# Usage: bash harness/tools/release.sh [remote]   (default remote: origin; set DRY_RUN=1 to skip the push)
set -euo pipefail

remote="${1:-origin}"
cd "$(git rev-parse --show-toplevel)"

version=$(node -p 'require("./harness/package.json").version')
tag="harness-v${version}"
if git ls-remote --exit-code --tags "$remote" "refs/tags/${tag}" >/dev/null; then
    echo "${tag} exists. Bump the version in harness/package.json, core/kernel.md and README.md first." >&2
    exit 1
fi

(cd harness && node tools/check.mjs && node tools/test-hooks.mjs)

sha=$(git subtree split --prefix harness)
git tag "$tag" "$sha"
if [ "${DRY_RUN:-}" = "1" ]; then
    echo "DRY_RUN: would push ${sha} to harness-dist and ${tag}"
    exit 0
fi
# harness-dist keeps the split commits reachable. The split is deterministic, so the branch only moves forward.
git push "$remote" "${sha}:refs/heads/harness-dist" "refs/tags/${tag}"
echo "Released ${tag} (${sha})"
