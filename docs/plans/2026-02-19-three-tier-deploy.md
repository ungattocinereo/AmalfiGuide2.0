# Three-Tier Deploy Pipeline Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement a three-tier deployment pipeline (dev/stage/prod) using GitHub Actions + Vercel CLI, where feature branches deploy to dev, main deploys to stage, and GitHub Releases deploy to production at `guide.amalfi.day`.

**Architecture:** Three GitHub Actions workflows trigger on different events. Each uses `vercel` CLI to create deployments. Dev environments are ephemeral (created per feature branch, deleted when branch is deleted). Stage is a persistent preview deployment from `main`. Prod is the production deployment triggered by GitHub Release, aliased to `guide.amalfi.day`. All dev/stage URLs use Vercel's auto-generated `*.vercel.app` domains.

**Tech Stack:** GitHub Actions, Vercel CLI (`vercel`), GitHub Environments with secrets

---

## Prerequisites (Manual — before running this plan)

The following must be done manually in the Vercel Dashboard and GitHub Settings UI before the workflows will work:

### Vercel Setup
1. Install Vercel CLI locally: `npm i -g vercel`
2. Run `vercel link` in the project root to link to the existing Vercel project
3. Get these values from Vercel Dashboard → Settings:
   - **VERCEL_TOKEN**: Create at https://vercel.com/account/tokens
   - **VERCEL_ORG_ID**: Project Settings → General → "Vercel Org ID"
   - **VERCEL_PROJECT_ID**: Project Settings → General → "Project ID"

### GitHub Setup
1. Go to repo Settings → Environments, create three environments:
   - `development`
   - `staging`
   - `production` (enable "Required reviewers" if desired for manual approval)
2. Go to repo Settings → Secrets and variables → Actions, add these **repository secrets**:
   - `VERCEL_TOKEN`
   - `VERCEL_ORG_ID`
   - `VERCEL_PROJECT_ID`

### Vercel Dashboard: Disable Git Integration Auto-Deploy
**CRITICAL**: Since we are managing deployments via GitHub Actions + Vercel CLI, the default Vercel Git integration (auto-deploy on push) must be disabled to avoid duplicate deployments.
1. Go to Vercel Dashboard → Project Settings → Git
2. Under "Deployment Protection" or "Connected Git Repository", disable automatic deployments
3. This ensures ONLY our GitHub Actions workflows create deployments

---

## Task 1: Create the Dev Deployment Workflow

**Files:**
- Create: `.github/workflows/deploy-dev.yml`

**Step 1: Create the workflow file**

```yaml
# .github/workflows/deploy-dev.yml
#
# Deploys feature branches to Vercel preview environments.
# Creates a new deployment on push, deletes it when branch is deleted.
#
# Trigger: push to any branch EXCEPT main
# Trigger: branch deletion (for cleanup)
#
# Deployment URL: auto-generated *.vercel.app

name: Deploy Dev

on:
  push:
    branches:
      - '**'
      - '!main'
  delete:
    branches:
      - '**'

concurrency:
  group: dev-${{ github.ref_name }}
  cancel-in-progress: true

jobs:
  deploy:
    if: github.event_name == 'push'
    name: Deploy to Dev
    runs-on: ubuntu-latest
    environment:
      name: development
      url: ${{ steps.deploy.outputs.url }}
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Install Vercel CLI
        run: npm i -g vercel

      - name: Pull Vercel environment
        run: vercel pull --yes --environment=preview --token=${{ secrets.VERCEL_TOKEN }}
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}

      - name: Build project
        run: vercel build --token=${{ secrets.VERCEL_TOKEN }}
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}

      - name: Deploy to Vercel (preview)
        id: deploy
        run: |
          DEPLOY_URL=$(vercel deploy --prebuilt --token=${{ secrets.VERCEL_TOKEN }} --meta branch=${{ github.ref_name }})
          echo "url=$DEPLOY_URL" >> "$GITHUB_OUTPUT"
          echo "### :rocket: Dev Deployment" >> "$GITHUB_STEP_SUMMARY"
          echo "**Branch:** \`${{ github.ref_name }}\`" >> "$GITHUB_STEP_SUMMARY"
          echo "**URL:** $DEPLOY_URL" >> "$GITHUB_STEP_SUMMARY"
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}

      - name: Comment PR with deploy URL
        if: github.event_name == 'push'
        uses: actions/github-script@v7
        with:
          script: |
            const { data: prs } = await github.rest.pulls.list({
              owner: context.repo.owner,
              repo: context.repo.repo,
              head: `${context.repo.owner}:${context.ref.replace('refs/heads/', '')}`,
              state: 'open'
            });
            for (const pr of prs) {
              await github.rest.issues.createComment({
                owner: context.repo.owner,
                repo: context.repo.repo,
                issue_number: pr.number,
                body: `**:rocket: Dev Preview deployed!**\n\n${{ steps.deploy.outputs.url }}\n\nBranch: \`${{ github.ref_name }}\` | Commit: \`${context.sha.substring(0, 7)}\``
              });
            }

  cleanup:
    if: github.event_name == 'delete' && github.event.ref_type == 'branch'
    name: Cleanup Dev Environment
    runs-on: ubuntu-latest
    steps:
      - name: Install Vercel CLI
        run: npm i -g vercel

      - name: Remove deployments for deleted branch
        run: |
          echo "### :wastebasket: Cleaning up deployments for branch: ${{ github.event.ref }}" >> "$GITHUB_STEP_SUMMARY"

          # List all deployments with this branch metadata
          DEPLOYMENTS=$(vercel list --token=${{ secrets.VERCEL_TOKEN }} --meta branch=${{ github.event.ref }} 2>/dev/null | grep -E 'https://' | awk '{print $2}' || true)

          if [ -z "$DEPLOYMENTS" ]; then
            echo "No deployments found for branch ${{ github.event.ref }}"
            echo "No deployments found to clean up." >> "$GITHUB_STEP_SUMMARY"
            exit 0
          fi

          for URL in $DEPLOYMENTS; do
            echo "Removing deployment: $URL"
            vercel remove "$URL" --yes --token=${{ secrets.VERCEL_TOKEN }} || true
            echo "- Removed: $URL" >> "$GITHUB_STEP_SUMMARY"
          done
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
```

**Step 2: Verify the file is valid YAML**

Run: `npx yaml-lint .github/workflows/deploy-dev.yml || python3 -c "import yaml; yaml.safe_load(open('.github/workflows/deploy-dev.yml'))"`
Expected: No errors

**Step 3: Commit**

```bash
git add .github/workflows/deploy-dev.yml
git commit -m "ci: add dev deployment workflow for feature branches

Creates Vercel preview deployments on push to feature branches.
Cleans up deployments when branches are deleted.
Posts deployment URL as PR comment."
```

---

## Task 2: Create the Stage Deployment Workflow

**Files:**
- Create: `.github/workflows/deploy-stage.yml`

**Step 1: Create the workflow file**

```yaml
# .github/workflows/deploy-stage.yml
#
# Deploys main branch to a persistent Vercel preview environment (stage).
# Runs lint before deploying to catch issues early.
#
# Trigger: push to main
# Deployment URL: auto-generated *.vercel.app (persistent per-project)

name: Deploy Stage

on:
  push:
    branches:
      - main

concurrency:
  group: stage-main
  cancel-in-progress: true

jobs:
  lint:
    name: Lint
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Run lint
        run: npm run lint

  deploy:
    name: Deploy to Stage
    needs: lint
    runs-on: ubuntu-latest
    environment:
      name: staging
      url: ${{ steps.deploy.outputs.url }}
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Install Vercel CLI
        run: npm i -g vercel

      - name: Pull Vercel environment
        run: vercel pull --yes --environment=preview --token=${{ secrets.VERCEL_TOKEN }}
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}

      - name: Build project
        run: vercel build --token=${{ secrets.VERCEL_TOKEN }}
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}

      - name: Deploy to Vercel (preview as stage)
        id: deploy
        run: |
          DEPLOY_URL=$(vercel deploy --prebuilt --token=${{ secrets.VERCEL_TOKEN }} --meta branch=main --meta environment=staging)
          echo "url=$DEPLOY_URL" >> "$GITHUB_OUTPUT"
          echo "### :white_check_mark: Stage Deployment" >> "$GITHUB_STEP_SUMMARY"
          echo "**Branch:** \`main\`" >> "$GITHUB_STEP_SUMMARY"
          echo "**URL:** $DEPLOY_URL" >> "$GITHUB_STEP_SUMMARY"
          echo "**Commit:** \`${{ github.sha }}\`" >> "$GITHUB_STEP_SUMMARY"
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
```

**Step 2: Verify the file is valid YAML**

Run: `npx yaml-lint .github/workflows/deploy-stage.yml || python3 -c "import yaml; yaml.safe_load(open('.github/workflows/deploy-stage.yml'))"`
Expected: No errors

**Step 3: Commit**

```bash
git add .github/workflows/deploy-stage.yml
git commit -m "ci: add stage deployment workflow for main branch

Deploys main to Vercel preview environment as staging.
Runs lint before deploy. Persistent URL per deployment."
```

---

## Task 3: Create the Prod Deployment Workflow

**Files:**
- Create: `.github/workflows/deploy-prod.yml`

**Step 1: Create the workflow file**

```yaml
# .github/workflows/deploy-prod.yml
#
# Deploys to production (guide.amalfi.day) when a GitHub Release is published.
# Uses `vercel deploy --prod` to promote to production domain.
#
# Trigger: GitHub Release published
# Deployment URL: guide.amalfi.day

name: Deploy Production

on:
  release:
    types:
      - published

concurrency:
  group: prod-release
  cancel-in-progress: false

jobs:
  lint:
    name: Lint
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Run lint
        run: npm run lint

  deploy:
    name: Deploy to Production
    needs: lint
    runs-on: ubuntu-latest
    environment:
      name: production
      url: https://guide.amalfi.day
    steps:
      - name: Checkout
        uses: actions/checkout@v4
        with:
          ref: ${{ github.event.release.tag_name }}

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Install Vercel CLI
        run: npm i -g vercel

      - name: Pull Vercel environment
        run: vercel pull --yes --environment=production --token=${{ secrets.VERCEL_TOKEN }}
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}

      - name: Build project
        run: vercel build --prod --token=${{ secrets.VERCEL_TOKEN }}
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}

      - name: Deploy to Production
        id: deploy
        run: |
          DEPLOY_URL=$(vercel deploy --prebuilt --prod --token=${{ secrets.VERCEL_TOKEN }})
          echo "url=$DEPLOY_URL" >> "$GITHUB_OUTPUT"
          echo "### :ship: Production Deployment" >> "$GITHUB_STEP_SUMMARY"
          echo "**Release:** \`${{ github.event.release.tag_name }}\`" >> "$GITHUB_STEP_SUMMARY"
          echo "**URL:** https://guide.amalfi.day" >> "$GITHUB_STEP_SUMMARY"
          echo "**Deploy URL:** $DEPLOY_URL" >> "$GITHUB_STEP_SUMMARY"
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
```

**Step 2: Verify the file is valid YAML**

Run: `npx yaml-lint .github/workflows/deploy-prod.yml || python3 -c "import yaml; yaml.safe_load(open('.github/workflows/deploy-prod.yml'))"`
Expected: No errors

**Step 3: Commit**

```bash
git add .github/workflows/deploy-prod.yml
git commit -m "ci: add production deployment workflow via GitHub Releases

Deploys to guide.amalfi.day when a GitHub Release is published.
Checks out the release tag, runs lint, builds and deploys --prod."
```

---

## Task 4: Update vercel.json with Environment-Aware Configuration

**Files:**
- Modify: `vercel.json`

**Step 1: Update vercel.json**

The current `vercel.json` is fine as-is for all environments. The security headers apply universally. No changes needed to `vercel.json` itself.

However, we should add a note to the project documentation. Skip to step 2.

**Step 2: Commit (skip if no changes)**

No changes needed for `vercel.json`. Move to next task.

---

## Task 5: Add Environment Indicator Component (Optional but Recommended)

This adds a small badge visible only in dev/stage environments so testers can immediately see which environment they're looking at.

**Files:**
- Create: `src/components/environment-badge.tsx`
- Modify: `src/app/layout.tsx` (add the badge)

**Step 1: Create the environment badge component**

```tsx
// src/components/environment-badge.tsx
'use client';

export function EnvironmentBadge() {
  const env = process.env.NEXT_PUBLIC_DEPLOY_ENV;

  // Only show in dev and stage — never in production
  if (!env || env === 'production') return null;

  const colors: Record<string, string> = {
    development: 'bg-green-500',
    staging: 'bg-yellow-500',
  };

  return (
    <div
      className={`fixed bottom-4 left-4 z-[9999] rounded-full px-3 py-1 text-xs font-bold text-white shadow-lg ${colors[env] ?? 'bg-gray-500'}`}
    >
      {env.toUpperCase()}
    </div>
  );
}
```

**Step 2: Add NEXT_PUBLIC_DEPLOY_ENV to each workflow**

In `deploy-dev.yml`, add to the "Build project" step's env:
```yaml
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
          NEXT_PUBLIC_DEPLOY_ENV: development
```

In `deploy-stage.yml`, add to the "Build project" step's env:
```yaml
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
          NEXT_PUBLIC_DEPLOY_ENV: staging
```

In `deploy-prod.yml`, add to the "Build project" step's env:
```yaml
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
          NEXT_PUBLIC_DEPLOY_ENV: production
```

**Step 3: Import the badge into layout.tsx**

Add `<EnvironmentBadge />` inside the `<body>` tag, after the existing providers.

Find this pattern in `src/app/layout.tsx`:
```tsx
</body>
```
Add just before it:
```tsx
<EnvironmentBadge />
```
And add the import at the top of the file.

**Step 4: Commit**

```bash
git add src/components/environment-badge.tsx src/app/layout.tsx .github/workflows/deploy-dev.yml .github/workflows/deploy-stage.yml .github/workflows/deploy-prod.yml
git commit -m "feat: add environment badge for dev/stage visibility

Shows colored badge in bottom-left corner for dev (green) and stage (yellow).
Hidden in production. Uses NEXT_PUBLIC_DEPLOY_ENV build variable."
```

---

## Task 6: Update CLAUDE.md with Deployment Documentation

**Files:**
- Modify: `CLAUDE.md`

**Step 1: Add deployment section to CLAUDE.md**

Add the following section after the "## Key Tech Details" section:

```markdown
## Deployment Pipeline

Three-tier deployment via GitHub Actions + Vercel CLI:

| Environment | Trigger | Domain | Workflow |
|-------------|---------|--------|----------|
| **Dev** | Push to any branch except `main` | Auto-generated `*.vercel.app` | `deploy-dev.yml` |
| **Stage** | Push to `main` | Auto-generated `*.vercel.app` | `deploy-stage.yml` |
| **Prod** | GitHub Release published | `guide.amalfi.day` | `deploy-prod.yml` |

### Branch Strategy
- `feature/*` or any non-main branch → Dev preview deployment
- `main` → Stage deployment (lint must pass)
- GitHub Release (tag from main) → Production deployment

### Environment Cleanup
- Deleting a feature branch automatically removes its Vercel deployment
- Stage is overwritten on each push to main
- Production only changes on explicit GitHub Release

### Creating a Release
```bash
gh release create v1.x.x --target main --title "Release title" --notes "Release notes"
```

### Environment Variables
- `NEXT_PUBLIC_DEPLOY_ENV`: Set per workflow — `development`, `staging`, or `production`
- Vercel secrets (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`): In GitHub repo secrets
```

**Step 2: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: add deployment pipeline documentation to CLAUDE.md"
```

---

## Task 7: Verify Full Pipeline Locally (Dry Run)

**Step 1: Verify all workflow files parse correctly**

Run:
```bash
python3 -c "
import yaml, sys
for f in ['.github/workflows/deploy-dev.yml', '.github/workflows/deploy-stage.yml', '.github/workflows/deploy-prod.yml']:
    try:
        yaml.safe_load(open(f))
        print(f'OK: {f}')
    except Exception as e:
        print(f'FAIL: {f}: {e}')
        sys.exit(1)
"
```
Expected: All three files print `OK`

**Step 2: Verify the build still works**

Run: `npm run build`
Expected: Build completes successfully

**Step 3: Verify lint passes**

Run: `npm run lint`
Expected: No errors

**Step 4: Commit any remaining changes and push**

```bash
git push origin main
```

---

## Task 8: End-to-End Smoke Test

This task is manual and verifies the pipeline works in GitHub.

**Step 1: Test Dev deployment**

```bash
git checkout -b feature/test-deploy
echo "<!-- deploy test -->" >> src/app/page.tsx
git add src/app/page.tsx
git commit -m "test: verify dev deployment pipeline"
git push origin feature/test-deploy
```

Check GitHub Actions → should see "Deploy Dev" workflow running.
Once complete, the deployment URL will appear in the workflow summary.

**Step 2: Test branch cleanup**

```bash
git checkout main
git branch -d feature/test-deploy
git push origin --delete feature/test-deploy
```

Check GitHub Actions → should see "Cleanup Dev Environment" job run.

**Step 3: Test Stage deployment**

Push any change to main:
```bash
git checkout main
# (revert the test change if needed)
git push origin main
```

Check GitHub Actions → should see "Deploy Stage" workflow running.

**Step 4: Test Prod deployment**

```bash
gh release create v0.2.0 --target main --title "Test release" --notes "Testing deployment pipeline"
```

Check GitHub Actions → should see "Deploy Production" workflow running.
Verify `guide.amalfi.day` is updated.

---

## Summary of Created Files

```
.github/
  workflows/
    deploy-dev.yml       # Feature branch → Vercel preview
    deploy-stage.yml     # main → Vercel preview (stage)
    deploy-prod.yml      # GitHub Release → Vercel production
src/
  components/
    environment-badge.tsx # Visual env indicator (dev/stage only)
```

## Flow Diagram

```
feature/xyz push  ──→  deploy-dev.yml   ──→  xyz-abc123.vercel.app (preview)
feature/xyz delete ──→  deploy-dev.yml   ──→  cleanup: remove deployment

main push         ──→  deploy-stage.yml ──→  amalfi-guide-xyz.vercel.app (stage)

gh release create ──→  deploy-prod.yml  ──→  guide.amalfi.day (production)
```
