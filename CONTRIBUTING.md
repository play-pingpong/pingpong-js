# Contributing to PingPong

Thank you for your interest in contributing! This document provides guidelines for contributing to any of the three PingPong products: Browser Extension, CLI, or Core Library.

## 🌟 Ways to Contribute

- 🐛 **Report bugs** - Open an issue with detailed reproduction steps
- 💡 **Suggest features** - Propose new functionality or improvements
- 📖 **Improve documentation** - Fix typos, add examples, clarify instructions
- 🔧 **Submit code** - Fix bugs, implement features, add tests
- 🎨 **Improve UI/UX** - Enhance the browser extension or CLI output
- 🧪 **Write tests** - Increase test coverage
- 🌍 **Localization** - Help translate (future feature)

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- Git
- For browser extension: Chrome or Firefox
- For CLI: Basic terminal knowledge

### Setup

```bash
# Fork and clone the repository
git clone https://github.com/YOUR_USERNAME/pingpong-extension.git
cd pingpong-extension

# Install dependencies
npm install

# Build all packages
npm run build:all

# For browser extension development
npm run dev:chrome    # Chrome with file watching
npm run dev:firefox   # Firefox with file watching

# For CLI development
cd packages/cli
npm run build
npm link              # Test CLI globally

# For core library development
cd packages/core
npm run build
npm test
```

## 📁 Project Structure

```
pingpong-extension/
├── extension/              # Browser extension source
│   ├── background/         # Background scripts
│   ├── components/         # React components
│   ├── pages/              # Main pages
│   └── utils/              # Utilities
├── packages/
│   ├── fetch/              # Fetch library (@0xpingpong/fetch)
│   │   └── src/
│   ├── cli/                # CLI tool (@0xpingpong/cli)
│   │   └── src/
│   └── core/               # Core library (@0xpingpong/core)
│       └── src/
├── builds/                 # Built extensions
├── assets/                 # Static assets
└── manifests/              # Browser manifests
```

## 🔀 Git Workflow

### Branching Strategy

We use `trunk` as our main branch (instead of `main`/`master`).

1. **Fork** the repository
2. **Create a branch** from `trunk`:
   ```bash
   git checkout trunk
   git pull origin trunk
   git checkout -b feature/your-feature-name
   ```

3. **Make your changes** with clear, atomic commits:
   ```bash
   git add .
   git commit -m "feat(cli): add JSON export for load test results"
   ```

4. **Push** to your fork:
   ```bash
   git push origin feature/your-feature-name
   ```

5. **Open a Pull Request** against `trunk`

### Commit Message Convention

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, semicolons, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks (dependencies, build, etc.)
- `perf`: Performance improvements

**Scopes:**
- `extension`: Browser extension
- `cli`: CLI tool (@0xpingpong/cli)
- `fetch`: Fetch library (@0xpingpong/fetch)
- `core`: Core library (@0xpingpong/core)
- `build`: Build system
- `deps`: Dependencies

**Examples:**
```
feat(cli): add load testing with concurrent requests
fix(extension): resolve cURL import parsing issue
docs(readme): add collection chaining examples
refactor(core): improve JSONPath extraction performance
feat(fetch): add proxy support for Node.js
test(cli): add assertion engine unit tests
chore(deps): update undici to v7.16.0
```

## 🧪 Testing

### Browser Extension

Manual testing required:
1. Build extension: `npm run build:chrome`
2. Load unpacked extension in Chrome
3. Test all features manually
4. Check console for errors

### CLI

```bash
cd packages/cli

# Run manual tests
npm run build
node dist/index.js send GET https://httpbin.org/get

# Test load testing
node dist/index.js load https://httpbin.org/get -n 50 -c 10

# Test collections
node dist/index.js collection:create test
node dist/index.js collection:run test
```

### Core Library

```bash
cd packages/core
npm test                 # Run all tests
npm test -- --watch      # Watch mode
npm run test:coverage    # Coverage report
```

## 📝 Pull Request Guidelines

### Before Submitting

- ✅ Code builds without errors
- ✅ TypeScript type checking passes (`npm run type-check`)
- ✅ Manual testing completed
- ✅ Documentation updated (if applicable)
- ✅ Commit messages follow convention
- ✅ Branch is up-to-date with `trunk`

### PR Template

When opening a PR, include:

```markdown
## Description
Brief description of what this PR does.

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Product(s) Affected
- [ ] Browser Extension
- [ ] CLI
- [ ] Core Library

## Testing
Describe how you tested this change.

## Screenshots (if applicable)
For UI changes, include before/after screenshots.

## Checklist
- [ ] Code builds successfully
- [ ] Type checking passes
- [ ] Manually tested
- [ ] Documentation updated
- [ ] Follows commit message convention
```

### Review Process

1. **Automated checks** - Must pass (type checking, build)
2. **Code review** - Maintainer will review within 2-3 days
3. **Changes requested** - Address feedback and update PR
4. **Approval** - Once approved, maintainer will merge

## 🎨 Code Style

### TypeScript

- Use TypeScript strict mode
- Prefer `interface` over `type` for object shapes
- Use explicit return types for functions
- Avoid `any` - use `unknown` when type is truly unknown

### React (Browser Extension)

- Use functional components with hooks
- Use TypeScript for props
- Keep components small and focused
- Use proper semantic HTML

### Naming Conventions

- **Files**: camelCase (`httpClient.ts`, `loadTester.ts`)
- **Components**: PascalCase (`RequestPanel.tsx`, `ResponsePanel.tsx`)
- **Functions**: camelCase (`sendRequest()`, `parseHeaders()`)
- **Classes**: PascalCase (`HttpClient`, `CookieJar`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_RETRIES`, `DEFAULT_TIMEOUT`)
- **Interfaces/Types**: PascalCase (`RequestOptions`, `LoadTestConfig`)

### Formatting

We use consistent formatting:
- 2 spaces indentation
- Single quotes for strings
- Semicolons required
- Max line length: 100 characters (flexible)

## 🐛 Bug Reports

### Before Submitting

1. **Search existing issues** - Your bug may already be reported
2. **Update to latest version** - Bug might be fixed
3. **Reproduce the bug** - Ensure it's consistent

### Bug Report Template

```markdown
## Bug Description
Clear description of the bug.

## Product
- [ ] Browser Extension (Chrome/Firefox)
- [ ] CLI
- [ ] Core Library

## Steps to Reproduce
1. Step one
2. Step two
3. Step three

## Expected Behavior
What should happen.

## Actual Behavior
What actually happens.

## Environment
- OS: [e.g., macOS 14.0, Windows 11, Ubuntu 22.04]
- Browser: [if extension bug: Chrome 120, Firefox 121]
- Node.js: [if CLI/Core bug: v18.17.0]
- Package version: [e.g., CLI v1.0.0]

## Screenshots/Logs
If applicable, add screenshots or error logs.

## Additional Context
Any other relevant information.
```

## 💡 Feature Requests

We love feature ideas! When suggesting features:

1. **Check existing issues** - Feature might be planned
2. **Describe the problem** - What are you trying to solve?
3. **Propose a solution** - How would you implement it?
4. **Consider alternatives** - Are there other approaches?
5. **Think about impact** - How does this affect existing users?

## 📚 Documentation

Good documentation is crucial! When contributing:

- Keep README.md updated
- Add inline code comments for complex logic
- Update CHANGELOG.md for user-facing changes
- Include examples for new features

## 🔒 Security

Found a security vulnerability? **DO NOT** open a public issue.

Please email: **dps.manit@gmail.com** (or create a private security advisory)

We take security seriously and will respond promptly.

## 📜 Code of Conduct

### Our Standards

- **Be respectful** - Treat everyone with respect
- **Be constructive** - Provide helpful feedback
- **Be collaborative** - Work together toward goals
- **Be patient** - Remember everyone is learning

### Unacceptable Behavior

- Harassment, discrimination, or offensive comments
- Trolling, insulting, or derogatory comments
- Personal or political attacks
- Publishing others' private information

### Enforcement

Violations will result in:
1. Warning
2. Temporary ban
3. Permanent ban (for severe or repeated violations)

Report issues to: **dps.manit@gmail.com**

## 🎁 Recognition

Contributors will be:
- Listed in release notes
- Credited in README (for significant contributions)
- Given GitHub contributor badge

## 📞 Questions?

- 💬 **Discussions**: [GitHub Discussions](https://github.com/0xdps/pingpong-extension/discussions)
- 🐛 **Issues**: [GitHub Issues](https://github.com/0xdps/pingpong-extension/issues)
- 📧 **Email**: dps.manit@gmail.com

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

**Thank you for contributing to PingPong! 🏓**

Every contribution, big or small, makes this project better for everyone.
