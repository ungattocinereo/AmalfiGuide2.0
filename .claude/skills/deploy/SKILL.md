---
name: deploy
description: Use when deploying, releasing, shipping, or checking deployment status. Triggers on "deploy", "release", "ship it", "выкатить", "задеплоить", "релиз", "на прод", "в продакшен", "деплой", "push to prod".
---

# Deploy Amalfi.Day Guide

Interactive deployment workflow. Determines readiness, runs checks, deploys to the correct tier.

## Flow

```dot
digraph deploy {
  "Invoke skill" -> "Run preflight checks";
  "Run preflight checks" -> "Ask readiness level";
  "Ask readiness level" -> "Dev preview" [label="experimenting"];
  "Ask readiness level" -> "Stage" [label="ready for review"];
  "Ask readiness level" -> "Production" [label="approved for release"];
  "Dev preview" -> "Push branch, show URL";
  "Stage" -> "Merge to main, show URL";
  "Production" -> "Confirm version + changelog";
  "Confirm version + changelog" -> "Create GitHub Release";
  "Create GitHub Release" -> "Monitor workflow, show result";
}
```

## Step 1: Preflight Checks

Run ALL of these before anything else. Stop if any fail:

```bash
npm run lint          # Must have 0 errors (warnings OK)
npm run build         # Must complete successfully
git status            # Must have clean working tree (no uncommitted changes)
```

If lint or build fails — stop, report errors, help fix them. Do NOT proceed to deploy.

If there are uncommitted changes — ask user whether to commit them first.

## Step 2: Ask Readiness Level

Use AskUserQuestion with these options:

**Question:** "What stage is this work at?"

| Option | Label | What happens |
|--------|-------|-------------|
| 1 | **Dev preview** — testing a feature branch | Push current branch, get preview URL |
| 2 | **Stage** — ready for review on main | Merge to main, get stage URL |
| 3 | **Production release** — approved, ship it | Create GitHub Release, deploy to guide.amalfi.day |

## Step 3a: Dev Preview

```bash
# Ensure we're NOT on main
git branch --show-current   # Must not be "main"

# Push the branch
git push origin $(git branch --show-current)
```

Then monitor: `gh run list --limit 1` until "Deploy Dev" completes.
Extract URL from workflow logs and show to user.

## Step 3b: Stage

```bash
# Get current branch
BRANCH=$(git branch --show-current)

# If not on main — merge first
git checkout main
git pull origin main
git merge $BRANCH
git push origin main
```

Monitor: `gh run list --limit 1` until "Deploy Stage" completes.
Extract URL and show to user.

Offer: "Want to clean up the feature branch?"

## Step 3c: Production Release

**This is the critical path. Be thorough.**

### 3c.1: Safety confirmation

Use AskUserQuestion:

**"This will update guide.amalfi.day for all users. Confirm:"**

Options:
- **Yes, ship it** — proceed with release
- **Wait, let me check stage first** — show latest stage URL
- **Cancel** — abort

### 3c.2: Determine version

Check latest release tag:
```bash
git tag --sort=-v:refname | head -5
```

Suggest next version (bump patch for fixes, minor for features, major for breaking changes). Let user override.

### 3c.3: Gather changelog

Ask user: "What changed in this release? (will be shown in GitHub Release notes)"

Or offer to auto-generate from commits since last tag:
```bash
git log $(git describe --tags --abbrev=0)..HEAD --oneline
```

### 3c.4: Create release

```bash
gh release create v{VERSION} --target main --title "{TITLE}" --notes "{NOTES}"
```

### 3c.5: Monitor deployment

```bash
# Wait for workflow to start
sleep 10
gh run list --limit 1

# Watch until complete
gh run view {RUN_ID}
```

Report final status. If failed — show `gh run view {ID} --log-failed` and help debug.

If succeeded: "guide.amalfi.day is live with v{VERSION}"

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Lint fails | `npm run lint` — fix errors (not warnings), recommit |
| Build fails | `npm run build` — check error output, fix, recommit |
| Workflow stuck | `gh run list --limit 3` — check if previous run blocking |
| Wrong version deployed | Create new patch release (e.g., v1.0.1) |
| Need to rollback prod | `gh release create v{PREV}.1 --target {SAFE_SHA}` |

## Environment Badges

After deploy, remind user how to verify:
- **Dev:** Green badge bottom-left says `DEVELOPMENT`
- **Stage:** Yellow badge bottom-left says `STAGING`
- **Prod:** No badge (clean)
