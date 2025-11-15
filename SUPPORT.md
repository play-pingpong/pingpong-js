# Support

Need help with 0xPingPong? We're here to assist! This guide will help you get support for any of our products: Browser Extension, CLI, or Core Library.

---

## 📚 Documentation

Before seeking support, check our comprehensive documentation:

- **[Main README](README.md)** - Complete guide for all three products
- **[CHANGELOG](CHANGELOG.md)** - Recent changes and version history
- **[CONTRIBUTING](CONTRIBUTING.md)** - Development and contribution guidelines

---

## 🐛 Bug Reports

Found a bug? We want to fix it!

### Before Reporting

1. **Search existing issues**: Your bug might already be reported
   - [Search issues](https://github.com/0xdps/pingpong-extension/issues)
2. **Update to latest version**: Bug might be fixed
   - Extension: Reload extension in browser
   - CLI: `npm update -g @0xdps/pingpong-cli`
3. **Reproduce consistently**: Ensure the bug happens reliably

### How to Report

[Create a new issue](https://github.com/0xdps/pingpong-extension/issues/new) with:

**Required information:**
- Product (Browser Extension / CLI / Core)
- Version (extension: check manifest, CLI: `pingpong --version`)
- Operating System (macOS 14.0, Windows 11, Ubuntu 22.04)
- Browser (if extension bug: Chrome 120, Firefox 121)
- Node.js version (if CLI bug: `node --version`)

**Steps to reproduce:**
1. Clear step-by-step instructions
2. Exact commands or actions
3. Expected vs. actual behavior

**Additional context:**
- Error messages (full text)
- Screenshots or recordings
- Console logs (if applicable)

**Example:**
```markdown
## Bug: CLI load test crashes with large concurrency

**Environment:**
- Product: CLI v1.0.0
- OS: macOS 14.0
- Node.js: v18.17.0

**Steps:**
1. Run: `pingpong load https://httpbin.org/get -n 1000 -c 500`
2. Wait ~5 seconds

**Expected:** Load test completes successfully
**Actual:** Process crashes with "MaxListenersExceededWarning"

**Error:**
```
(node:12345) MaxListenersExceededWarning: Possible EventEmitter memory leak detected
```
```

---

## 💡 Feature Requests

Have an idea? We'd love to hear it!

### Before Requesting

1. **Search existing issues**: Feature might be planned
2. **Check CHANGELOG**: Feature might already exist
3. **Consider scope**: Does it fit the product vision?

### How to Request

[Create a feature request](https://github.com/0xdps/pingpong-extension/issues/new) with:

- **Problem**: What problem are you trying to solve?
- **Solution**: How would this feature help?
- **Alternatives**: Have you considered other approaches?
- **Use case**: Real-world example of usage
- **Impact**: Who would benefit from this?

**Example:**
```markdown
## Feature: Export load test results to CSV

**Problem:**
I need to import load test results into Excel/Google Sheets for reporting.

**Solution:**
Add `--output-csv` flag to export results in CSV format.

**Use case:**
```bash
pingpong load https://api.example.com -n 100 --output-csv results.csv
```

**Impact:**
- Teams using Excel for reporting
- Integration with BI tools
- Historical performance tracking
```

---

## ❓ Questions

### Quick Questions

For quick questions, use:

- **[GitHub Discussions](https://github.com/0xdps/pingpong-extension/discussions)** - Q&A, ideas, show & tell
- **[Stack Overflow](https://stackoverflow.com/questions/tagged/0xpingpong)** - Tag: `0xpingpong`

### Common Questions

#### Browser Extension

**Q: Extension not appearing after installation?**
A: Check if you loaded the unpacked extension from `builds/chrome` or `builds/firefox`. Click the extensions icon (puzzle piece) to pin it.

**Q: cURL import not working?**
A: Ensure the cURL command is complete and properly formatted. Try copying just the `curl` command without shell variables.

**Q: Request history not syncing?**
A: History syncs via browser storage. If multiple tabs are open, refresh them after sending requests.

**Q: How to clear all data?**
A: Right-click extension icon → Manage Extension → Remove. Or use browser's extension settings to clear storage.

#### CLI

**Q: `command not found: pingpong`**
A: Install globally with `npm install -g @0xdps/pingpong-cli` or use `npx @0xdps/pingpong-cli`.

**Q: How to use variables in requests?**
A: Create an environment with `pingpong env:create dev`, set variables with `pingpong env:set dev API_KEY xxx`, use `{{API_KEY}}` in requests.

**Q: Load test failing with connection errors?**
A: Reduce concurrency (`-c`), increase timeout (`--timeout`), or check if target server has rate limiting.

**Q: Where is my data stored?**
A: `~/.config/0xpingpong-*/` directories. See [PRIVACY.md](PRIVACY.md) for details.

**Q: How to reset everything?**
A: Delete config directories:
```bash
rm -rf ~/.config/0xpingpong-*
```

**Q: Can I use in CI/CD?**
A: Yes! Use `--assert` flags and check exit codes. Example:
```bash
pingpong send GET $API_URL/health --assert "status == 200" --no-save
if [ $? -eq 0 ]; then echo "✓ Passed"; else echo "✗ Failed"; exit 1; fi
```

#### Core Library

**Q: How to use in my project?**
A: Install with `npm install @0xdps/pingpong-core`, then:
```typescript
import { JSONPath } from '@0xdps/pingpong-core';
const value = JSONPath.extract(data, '$.path.to.value');
```

**Q: TypeScript types not working?**
A: Ensure `@0xdps/pingpong-core` is in `dependencies` and rebuild your project.

---

## 🚨 Critical Issues

### Security Vulnerabilities

**DO NOT** open public issues for security vulnerabilities.

**Report privately to:**
- 📧 Email: **security@0xdps.xyz**
- GitHub: [Private security advisory](https://github.com/0xdps/pingpong-extension/security/advisories/new)

We'll respond within 48 hours.

### Service Disruptions

If you experience widespread issues:

1. Check [GitHub Issues](https://github.com/0xdps/pingpong-extension/issues) for reports
2. Check npm status (for CLI): [status.npmjs.org](https://status.npmjs.org)
3. Report if no existing issue found

---

## 📧 Contact

### Support Channels (in order of preference)

1. **🐛 [GitHub Issues](https://github.com/0xdps/pingpong-extension/issues)** - Bugs, feature requests
2. **💬 [GitHub Discussions](https://github.com/0xdps/pingpong-extension/discussions)** - Q&A, ideas, feedback
3. **📧 Email: dev@0xdps.xyz** - General inquiries, partnership
4. **🔒 Email: security@0xdps.xyz** - Security vulnerabilities only

### Response Times

We're an open-source project maintained by volunteers:

- **Critical bugs**: 24-48 hours
- **Regular bugs**: 2-5 days
- **Feature requests**: 1-2 weeks
- **Questions**: 1-3 days

**Note:** Response times are estimates, not guarantees.

---

## 🌍 Community

### Discussions

Join our community:

- **[GitHub Discussions](https://github.com/0xdps/pingpong-extension/discussions)** - Best place for community help
- **Show & Tell** - Share your workflows and use cases
- **Ideas** - Discuss future directions
- **Q&A** - Get help from the community

### Contributing

Want to help others? Consider:

- Answering questions in Discussions
- Improving documentation
- Fixing bugs
- Adding features

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## 📖 Resources

### Learning Resources

- **[README.md](README.md)** - Complete feature documentation
- **Examples** - See README for real-world examples
- **Sample Collections** - Coming soon

### Video Tutorials

Coming soon! Subscribe to stay updated:
- YouTube: [0xPingPong Channel](https://youtube.com/@0xpingpong) (planned)

### Blog Posts

- [Building a Fast CLI with Undici](https://0xdps.xyz/blog/fast-cli-undici) (planned)
- [Load Testing Best Practices](https://0xdps.xyz/blog/load-testing) (planned)

---

## 🔄 Updates

Stay informed about updates:

- **GitHub Releases**: [Watch releases](https://github.com/0xdps/pingpong-extension/releases)
- **npm**: [CLI releases](https://www.npmjs.com/package/@0xdps/pingpong-cli)
- **CHANGELOG**: [CHANGELOG.md](CHANGELOG.md)

---

## 🤝 Professional Support

Currently, we don't offer paid professional support. For enterprise needs:

- 📧 Email: **enterprise@0xdps.xyz**
- Describe your requirements
- We'll explore options

---

## 💖 Sponsorship

Love 0xPingPong? Consider sponsoring development:

- **[GitHub Sponsors](https://github.com/sponsors/0xdps)** (planned)
- **[Open Collective](https://opencollective.com/0xpingpong)** (planned)

Sponsors get:
- Priority support
- Feature request influence
- Name in README
- Warm fuzzy feelings 🥰

---

## 📊 Status

### Current Status

- **Browser Extension**: ✅ Stable
- **CLI**: ✅ Stable
- **Core Library**: ✅ Stable

### Known Issues

Check [open issues](https://github.com/0xdps/pingpong-extension/issues) for current known issues.

### Roadmap

See [Discussions - Roadmap](https://github.com/0xdps/pingpong-extension/discussions/categories/roadmap) for planned features.

---

## 🙏 Thank You

Thank you for using 0xPingPong! Your feedback helps make this project better for everyone.

**Need help?** Don't hesitate to reach out. We're here to help! 🏓

---

**Support-first. Community-driven. Open-source. Always.**
