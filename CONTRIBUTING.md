# Contributing to 0xPingPong

Thank you for your interest in contributing to 0xPingPong! We appreciate all contributions, whether it's bug reports, feature suggestions, or code improvements.

## 🚀 Getting Started

### Prerequisites
- Node.js 16 or higher
- npm or yarn
- A code editor (VS Code recommended)
- Chrome and/or Firefox for testing

### Development Setup

1. **Fork and clone the repository**:
   ```bash
   git clone https://github.com/YOUR_USERNAME/pingpong-extension.git
   cd pingpong-extension
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start development for your target browser**:
   ```bash
   npm run dev:chrome   # For Chrome development with watch mode
   npm run dev:firefox  # For Firefox development with watch mode
   ```

4. **Load the extension in your browser**:
   - **Chrome**: Go to `chrome://extensions/`, enable Developer mode, click "Load unpacked", select `builds/chrome`
   - **Firefox**: Go to `about:debugging`, click "Load Temporary Add-on", select `manifest.json` from `builds/firefox`

5. **Make changes** to files in the `src/` directory and reload the extension to test

## 📋 Development Guidelines

### Code Style
- Write clear, readable code with meaningful variable names
- Use TypeScript for type safety
- Follow existing code patterns and structure
- Use Tailwind CSS classes for styling (no inline styles)
- Add comments for complex logic

### Project Structure
- Components go in `src/components/`
- Pages go in `src/pages/`
- Utilities go in `src/utils/`
- Hooks go in `src/hooks/`
- Context providers go in `src/contexts/`
- Keep files focused and single-responsibility

### React & TypeScript
- Use functional components with hooks
- Properly type all props and state
- Avoid `any` types - use proper TypeScript types
- Use descriptive names for custom hooks (prefix with `use`)

### Styling
- Use Tailwind CSS utility classes
- Maintain consistency with existing styles
- Dark theme is the only supported theme
- Use semantic colors: `bg-gray-900` (dark background), `text-white` (light text)

### Browser Compatibility
- Test changes in both Chrome and Firefox
- Use `webextension-polyfill` for cross-browser API calls
- Check for Manifest V3 (Chrome) vs V2 (Firefox) differences
- Use the `browserAPI.ts` wrapper for consistent API access

## 🔄 Making Changes

### Workflow
1. Create a new branch from `trunk`:
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. Make your changes in the `src/` directory

3. Test thoroughly in both browsers:
   ```bash
   npm run dev:chrome
   npm run dev:firefox
   ```

4. Run type checking:
   ```bash
   npm run type-check
   ```

5. Build for production to verify the build works:
   ```bash
   npm run build:all
   ```

6. Commit with clear, descriptive messages:
   ```bash
   git commit -m "feat: add feature description"
   git commit -m "fix: resolve issue description"
   ```

7. Push to your fork and create a pull request

### Commit Message Format
- Use descriptive commit messages
- Prefix with: `feat:` (feature), `fix:` (bug fix), `docs:` (documentation), `style:` (formatting), `refactor:` (code reorganization), `test:` (tests), `chore:` (build/dependencies)
- Examples:
  - `feat: add cURL import with multi-line support`
  - `fix: resolve URL parsing issue for query params`
  - `docs: update README with new features`

## 🧪 Testing

### Manual Testing
- **Chrome**: Load unpacked from `builds/chrome`, test all features
- **Firefox**: Load temporary add-on from `builds/firefox`, test all features
- Test with both HTTP and HTTPS URLs
- Test with various request types (GET, POST, PUT, DELETE, etc.)
- Test with different content types (JSON, XML, form-data, etc.)
- Test with file uploads for binary content
- Import various cURL commands to ensure parsing works
- Test that history persists across browser sessions

### What to Test
- [ ] Extension loads without errors
- [ ] All UI components render correctly
- [ ] Request building works (all methods, headers, body types)
- [ ] cURL import correctly parses commands
- [ ] Responses display properly
- [ ] History saves and loads
- [ ] History syncs across tabs
- [ ] Settings persist
- [ ] Collapsible sections work correctly
- [ ] Field checkboxes disable/enable items properly
- [ ] Dark theme is consistent across all components

## 🐛 Reporting Issues

When reporting bugs, please include:
- Browser and version
- Steps to reproduce
- Expected behavior
- Actual behavior
- Screenshots or error messages if applicable
- Browser console errors (if any)

## 💡 Suggesting Features

When suggesting features, please:
- Describe the feature clearly
- Explain the use case
- Suggest how it might be implemented (if you have ideas)
- Consider how it affects browser performance

## 📝 Pull Request Process

1. **Update documentation** if your changes affect user-facing features
2. **Test in both browsers** before submitting
3. **Include a clear description** of what your PR does
4. **Reference any related issues** (e.g., "Fixes #123")
5. **Keep commits organized** and meaningful
6. **Be responsive** to feedback and review comments
7. **Squash commits** if requested during review

### PR Description Template
```
## Description
Brief description of the changes.

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation update
- [ ] Breaking change

## Testing
Describe how you tested these changes.

## Browsers Tested
- [ ] Chrome (version: X.X.X)
- [ ] Firefox (version: X.X.X)

## Screenshots (if applicable)
Add screenshots of UI changes.

## Checklist
- [ ] Code follows the style guidelines
- [ ] Changes tested in both browsers
- [ ] Type checking passes (`npm run type-check`)
- [ ] Build succeeds (`npm run build:all`)
- [ ] Documentation updated
```

## 📚 Resources

- [React Documentation](https://react.dev/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [WebExtensions API](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions)
- [Chrome Extension Documentation](https://developer.chrome.com/docs/extensions/)
- [Webpack Documentation](https://webpack.js.org/concepts/)

## 🤝 Code of Conduct

- Be respectful and inclusive
- Welcome diverse perspectives and experiences
- Focus on constructive feedback
- Harassment, discrimination, or abusive behavior will not be tolerated

## ❓ Questions?

- Open an issue on GitHub
- Check [SUPPORT.md](SUPPORT.md) for help
- Review existing issues and discussions

---

Thank you for contributing to making 0xPingPong even better! 🚀
