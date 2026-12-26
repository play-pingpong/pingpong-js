# Contributing to PingPong

Thank you for your interest in contributing! This document provides guidelines for contributing to `@pingpong-js/fetch`, its plugins and the CLI. The [web app](https://github.com/play-pingpong/pingpong-pwa), the [browser extension](https://github.com/play-pingpong/pingpong-extension) and the [project format](https://github.com/play-pingpong/pingpong-format) have their own repositories.

## 🌟 Ways to Contribute

- 🐛 **Report bugs** - Open an issue with detailed reproduction steps
- 💡 **Suggest features** - Propose new functionality or improvements
- 📖 **Improve documentation** - Fix typos, add examples, clarify instructions
- 🔧 **Submit code** - Fix bugs, implement features, add tests
- 🧪 **Write tests** - Increase test coverage
- 🌍 **Localization** - Help translate (future feature)

## 🚀 Getting Started

### Prerequisites

- Node.js 20 or newer
- [pnpm](https://pnpm.io/installation). `npm install` doesn't work here, because the packages use each other directly
- For the test with bundlers: Chrome

### Setup

```bash
# Fork and clone the repository
git clone https://github.com/YOUR_USERNAME/pingpong-js.git
cd pingpong-js

pnpm install
pnpm build:packages

node packages/cli/dist/index.js --help
```

After a change in `packages/fetch`, build it again with `pnpm build:fetch`, so the plugins and the CLI see it.

## 📁 Project Structure

```
pingpong-js/
└── packages/
    ├── fetch/        # @pingpong-js/fetch: HTTP client for browsers, workers and Node
    ├── plugin-*/     # Plugins for fetch: cache, retry, zod
    └── cli/          # @pingpong-js/cli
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
- `cli`: `@pingpong-js/cli`
- `fetch`: `@pingpong-js/fetch`
- `plugin-cache`, `plugin-retry`, `plugin-zod`: The plugins
- `build`: Build system
- `deps`: Dependencies

**Examples:**
```
feat(cli): add load testing with concurrent requests
docs(readme): add collection chaining examples
feat(fetch): add proxy support for Node.js
test(cli): add assertion engine unit tests
chore(deps): update undici to v7.16.0
```

## 🧪 Testing

```bash
pnpm type-check
pnpm test             # all packages, fetch also with bundlers and in Chrome
pnpm build:packages   # everything builds
```

## 📝 Pull Request Guidelines

### Before Submitting

- ✅ Code builds without errors
- ✅ TypeScript type checking passes (`pnpm type-check`)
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
- [ ] Fetch
- [ ] Plugins
- [ ] CLI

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

### Naming Conventions

- **Files**: camelCase (`httpClient.ts`, `loadTester.ts`)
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
- [ ] Fetch
- [ ] Plugins
- [ ] CLI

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
- Browser: [if it happens in one: Chrome 143, Firefox 146]
- Node.js: [if it happens there: v20.18.0]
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
- Update the package's CHANGELOG.md for user-facing changes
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

- 🐛 **Issues**: [GitHub Issues](https://github.com/play-pingpong/pingpong-js/issues)
- 📧 **Email**: dps.manit@gmail.com

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

**Thank you for contributing to PingPong! 🏓**

Every contribution, big or small, makes this project better for everyone.
