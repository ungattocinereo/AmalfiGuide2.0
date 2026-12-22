#!/usr/bin/env bash
# Vercel's "ignored build step" (see ignoreCommand in vercel.json).
# Exit 0 skips the build, exit 1 builds.
# Skips a push that changed only files the site is not built from. When there is
# nothing to compare with (first push of a branch, old history), it builds.

[ -n "$VERCEL_GIT_PREVIOUS_SHA" ] || exit 1

git diff --quiet "$VERCEL_GIT_PREVIOUS_SHA" HEAD -- . \
  ':!docs' ':!tests' ':!img' ':!assets' ':!hero-concepts' \
  ':!.github' ':!.claude' ':!.agents' \
  ':!README.md' ':!CLAUDE.md' ':!squirrel.toml' \
  && exit 0

exit 1
