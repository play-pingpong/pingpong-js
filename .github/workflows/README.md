# GitHub Actions Workflows

This directory contains GitHub Actions workflows for automated testing, building, and publishing.

## Workflows

### `test.yml` - Test Pipeline

Runs on every push and pull request to the `trunk` branch for continuous integration.

**Triggers:**
- Push to `trunk` branch
- Pull requests targeting `trunk` branch

**Jobs:**

1. **build-and-test** 🔨
   - Tests on Node.js 18.x and 20.x matrix
   - Installs dependencies with `npm ci`
   - Builds Core library
   - Builds CLI
   - Runs CLI smoke test against httpbin.org

2. **lint** 🧹
   - Runs ESLint on all packages
   - Runs TypeScript compiler check (`tsc --noEmit`)

3. **security** 🔒
   - Runs `npm audit` on all packages
   - Checks for security vulnerabilities
   - Continues on error (won't block builds)

---

### `publish.yml` - Publish Pipeline

Runs only on git tags for publishing releases.

**Triggers:**
- Git tags with package-specific patterns:
  - `core-v*.*.*` - Publishes only Core (e.g., core-v1.0.0)
  - `cli-v*.*.*` - Publishes only CLI (e.g., cli-v1.2.0)
- Manual trigger via workflow_dispatch with package selection (both, core, or cli)

**Jobs:**

1. **test** ✅
   - Calls the test.yml workflow first
   - Ensures all tests pass before publishing

2. **detect-changes** 🔍
   - Determines which packages to publish based on:
     - Git tag pattern (core-v*, cli-v*, or v*)
     - Manual workflow input (both, core, or cli)
   - Extracts version numbers from package.json files
   - Outputs: `publish-core`, `publish-cli`, `core-version`, `cli-version`, `release-tag`

3. **package-extensions** 📦
   - Builds Chrome and Firefox extensions
   - Creates ZIP archives for distribution
   - Uploads as artifacts (available in release)

4. **publish-core-npm** 🚀 *(commented out)*
   - Runs only if Core package changed
   - Publishes `pingpong-core` to npm registry
   - Requires `NPM_TOKEN` secret

5. **publish-cli-npm** 🚀 *(commented out)*
   - Runs only if CLI package changed
   - Depends on `publish-core-npm` (CLI needs Core)
   - Publishes `pingpong-cli` to npm registry
   - Requires `NPM_TOKEN` secret

6. **publish-core-github** 📦 *(commented out)*
   - Runs only if Core package changed
   - Publishes `@0xdps/pingpong-core` to GitHub Packages
   - Uses `GITHUB_TOKEN` for authentication

7. **publish-cli-github** 📦 *(commented out)*
   - Runs only if CLI package changed
   - Depends on `publish-core-github`
   - Publishes `@0xdps/pingpong-cli` to GitHub Packages
   - Uses `GITHUB_TOKEN` for authentication

8. **create-release** 🎉 *(commented out)*
   - Creates GitHub release with extensions
   - Attaches Chrome and Firefox ZIP files
   - Generates dynamic release notes based on what changed
   - Shows versions and install commands only for changed packages

## Setup Instructions

### Required Secrets

To enable publishing (when uncommenting publish jobs in `publish.yml`):

1. **NPM_TOKEN** (for npm publishing)
   - Go to https://www.npmjs.com/settings/YOUR_USERNAME/tokens
   - Create a new "Automation" token
   - Add to GitHub: Settings → Secrets → Actions → New repository secret
   - Name: `NPM_TOKEN`
   - Value: Your npm token

---

## Release Process

### 1. Prepare Release

Update version in the package you want to publish:

```bash
# For Core package:
cd packages/core
npm version patch  # or minor, major

# For CLI package:
cd packages/cli
npm version patch  # or minor, major

# Update CHANGELOG.md with changes
# Document breaking changes, new features, bug fixes

# Commit changes
git add .
git commit -m "chore(core): bump version to 1.2.0"  # or chore(cli): ...
git push origin trunk
```

### 2. Create Package-Specific Git Tag

Use package-specific tag patterns to publish individual packages:

```bash
# Publish ONLY Core package
git tag core-v1.2.0
git push origin core-v1.2.0

# Publish ONLY CLI package
git tag cli-v1.3.0
git push origin cli-v1.3.0
```

**Tag Strategy:**
- `core-v*.*.*` → Only Core package publishes
- `cli-v*.*.*` → Only CLI package publishes
- For both packages, use manual workflow trigger or create both tags

This allows independent versioning of packages! 🎯

### 3. Manual Publish (Alternative)

You can also trigger publishes manually from GitHub UI:

1. Go to Actions → Publish Pipeline → Run workflow
2. Select options:
   - **Package**: Choose `both`, `core`, or `cli`
   - **Version**: Enter version number (e.g., `1.2.0`)
3. Click "Run workflow"

### 4. Monitor Publish Pipeline

- Go to Actions tab in GitHub
- Watch the "Publish Pipeline" run
- Test pipeline runs first automatically
- After test passes:
  - package-extensions creates ZIP files
  - Only selected packages publish to npm/GitHub
  - GitHub release created with appropriate packages listed

### 5. Verify Release

```bash
# If Core was published:
npm install pingpong-core@latest
node -e "console.log(require('pingpong-core'))"

# If CLI was published:
npm install -g pingpong-cli@latest
pingpong --version
pp --version  # Short alias
pp https://httpbin.org/get
```

## Release Examples

### Example 1: Core Only Release
```bash
cd packages/core
npm version minor  # 1.1.0 → 1.2.0
git add . && git commit -m "chore(core): bump to 1.2.0"
git push origin trunk

git tag core-v1.2.0
git push origin core-v1.2.0
```
→ Only Core publishes as `pingpong-core@1.2.0`

### Example 2: CLI Only Release
```bash
cd packages/cli
npm version patch  # 1.3.0 → 1.3.1
git add . && git commit -m "chore(cli): bump to 1.3.1"
git push origin trunk

git tag cli-v1.3.1
git push origin cli-v1.3.1
```
→ Only CLI publishes as `pingpong-cli@1.3.1`

### Example 3: Coordinated Release (Both)

**Option 1: Manual Trigger**
```bash
cd packages/core
npm version major  # 1.2.0 → 2.0.0

cd ../cli
npm version major  # 1.3.1 → 2.0.0

git add . && git commit -m "chore: bump to 2.0.0"
git push origin trunk

# Use GitHub UI: Actions → Publish Pipeline → Run workflow
# Select: Package=both, Version=2.0.0
```

**Option 2: Create Both Tags**
```bash
git tag core-v2.0.0
git tag cli-v2.0.0
git push origin core-v2.0.0
git push origin cli-v2.0.0
```
→ Both packages publish with version 2.0.0

---

## Local Development

Run checks locally before pushing:

```bash
# Run linting
npm run lint

# Run security audit
npm audit

# Build all packages
npm run build:all

# Test CLI locally
cd packages/cli
npm link
pingpong --version
pp --version

# Test API request
pingpong https://httpbin.org/get
```

## Workflow Status

Check workflow status:
- Test Badge: `[![Test Pipeline](https://github.com/0xdps/pingpong-extension/workflows/Test%20Pipeline/badge.svg)](https://github.com/0xdps/pingpong-extension/actions)`
- Publish Badge: `[![Publish Pipeline](https://github.com/0xdps/pingpong-extension/workflows/Publish%20Pipeline/badge.svg)](https://github.com/0xdps/pingpong-extension/actions)`
- Actions tab: https://github.com/0xdps/pingpong-extension/actions

## Artifacts

Artifacts are available after workflow runs:

**Test Pipeline:**
- No artifacts (test results only)

**Publish Pipeline:**
- **chrome-extension**: Chrome extension ZIP
- **firefox-extension**: Firefox extension ZIP

Download from: Actions → Workflow run → Artifacts section

## Manual Publishing

If you need to publish manually:

### npm:
```bash
# Publish Core
cd packages/core
npm publish

# Publish CLI
cd packages/cli
npm publish
```

### GitHub Packages:
```bash
# Login to GitHub Package Registry
npm login --registry=https://npm.pkg.github.com

# Publish with scope
cd packages/core
npm pkg set name='@0xdps/pingpong-core'
npm publish --registry=https://npm.pkg.github.com

cd ../cli
npm pkg set name='@0xdps/pingpong-cli'
npm publish --registry=https://npm.pkg.github.com
```

## Troubleshooting

**Test pipeline fails:**
- Check build logs in Actions tab
- Run `npm run build:all` locally to reproduce
- Fix TypeScript errors before pushing

**Publish pipeline doesn't trigger:**
- Ensure tag matches `v*.*.*` pattern (e.g., v1.0.0)
- Push tag with `git push origin v1.0.0`
- Check workflow file syntax in publish.yml

**npm publish fails:**
- Verify `NPM_TOKEN` secret is set correctly
- Check package versions aren't already published on npm
- Ensure npm account has publish rights to packages

**Extension packaging fails:**
- Check that `builds/chrome` and `builds/firefox` exist
- Run `npm run build:all` to generate builds
- Ensure all assets are properly copied
