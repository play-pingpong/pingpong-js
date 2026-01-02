#!/bin/bash

# Script to create and push git tags for packages
# Usage: ./scripts/tag-and-push.sh <package-name> <version>
# Example: ./scripts/tag-and-push.sh core 1.0.0

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_info() {
    echo -e "${BLUE}ℹ${NC} $1"
}

print_success() {
    echo -e "${GREEN}✓${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

# Check arguments
if [ $# -lt 1 ]; then
    print_error "Usage: $0 <package-name> [version]"
    echo ""
    echo "If version is omitted, reads from package.json"
    echo ""
    echo "Examples:"
    echo "  $0 core"
    echo "  $0 fetch 1.4.1"
    echo "  $0 cli 1.2.0"
    echo "  $0 plugin-cache"
    echo "  $0 plugin-retry"
    echo "  $0 plugin-zod"
    echo ""
    echo "Valid package names: core, fetch, cli, plugin-cache, plugin-retry, plugin-zod"
    exit 1
fi

PACKAGE_NAME=$1

# Validate package name and determine package path
case "$PACKAGE_NAME" in
    core|fetch|cli|plugin-cache|plugin-retry|plugin-zod)
        PACKAGE_PATH="packages/${PACKAGE_NAME}"
        ;;
    *)
        print_error "Invalid package name: $PACKAGE_NAME"
        echo "Valid package names: core, fetch, cli, plugin-cache, plugin-retry, plugin-zod"
        exit 1
        ;;
esac

# Check if package.json exists
PACKAGE_JSON="${PACKAGE_PATH}/package.json"
if [ ! -f "$PACKAGE_JSON" ]; then
    print_error "Package not found: $PACKAGE_JSON"
    exit 1
fi

# Get version from argument or package.json
if [ $# -ge 2 ]; then
    VERSION=$2
else
    VERSION=$(node -p "require('./$PACKAGE_JSON').version")
    print_info "Using version from package.json: $VERSION"
fi

TAG_NAME="${PACKAGE_NAME}-v${VERSION}"

# Validate version format (semantic versioning)
if [[ ! "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$ ]]; then
    print_error "Invalid version format: $VERSION"
    echo "Version must follow semantic versioning (e.g., 1.0.0, 1.2.3-beta.1)"
    exit 1
fi

# Check if package.json exists
if [ ! -f "$PACKAGE_JSON" ]; then
    print_error "Package not found: $PACKAGE_JSON"
    exit 1
fi

# Get current version from package.json
CURRENT_VERSION=$(node -p "require('./$PACKAGE_JSON').version")
print_info "Current version in package.json: $CURRENT_VERSION"
print_info "New version to tag: $VERSION"

# Warning if versions don't match (only if version was passed as argument)
if [ $# -ge 2 ] && [ "$CURRENT_VERSION" != "$VERSION" ]; then
    print_warning "Version mismatch detected!"
    echo "  package.json version: $CURRENT_VERSION"
    echo "  Tag version: $VERSION"
    read -p "Continue anyway? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_info "Aborted by user"
        exit 0
    fi
fi

# Check if tag already exists locally
if git rev-parse "$TAG_NAME" >/dev/null 2>&1; then
    print_error "Tag $TAG_NAME already exists locally"
    read -p "Delete and recreate? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        git tag -d "$TAG_NAME"
        print_success "Deleted local tag: $TAG_NAME"
    else
        exit 1
    fi
fi

# Check if tag exists on remote
if git ls-remote --tags origin | grep -q "refs/tags/${TAG_NAME}$"; then
    print_error "Tag $TAG_NAME already exists on remote"
    read -p "Delete remote tag and recreate? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        git push origin ":refs/tags/$TAG_NAME"
        print_success "Deleted remote tag: $TAG_NAME"
    else
        exit 1
    fi
fi

# Get current branch
CURRENT_BRANCH=$(git branch --show-current)
print_info "Current branch: $CURRENT_BRANCH"

# Check if working directory is clean
if [[ -n $(git status -s) ]]; then
    print_warning "Working directory is not clean"
    git status -s
    read -p "Continue anyway? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_info "Aborted by user"
        exit 0
    fi
fi

# Create the tag
print_info "Creating tag: $TAG_NAME"
git tag -a "$TAG_NAME" -m "Release @pingpong-js/${PACKAGE_NAME} v${VERSION}"
print_success "Tag created: $TAG_NAME"

# Push the tag
print_info "Pushing tag to origin..."
git push origin "$TAG_NAME"
print_success "Tag pushed to origin: $TAG_NAME"

# Get npm package name
NPM_PACKAGE_NAME=$(node -p "require('./$PACKAGE_JSON').name")

# Summary
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
print_success "Successfully created and pushed tag!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  📦 Package: ${NPM_PACKAGE_NAME}"
echo "  🏷️  Tag: ${TAG_NAME}"
echo "  🌿 Branch: ${CURRENT_BRANCH}"
echo ""
echo "  Next steps:"
echo "    1. Run: cd ${PACKAGE_PATH} && pnpm build"
echo "    2. Run: cd ${PACKAGE_PATH} && pnpm publish --access public"
echo ""
echo "  Or from root:"
echo "    pnpm run publish:${PACKAGE_NAME#pingpong-fetch.}"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
