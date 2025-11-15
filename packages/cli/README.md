# 🏓 0xPingPong CLI

Fast, beautiful, and powerful command-line API testing tool.

[![npm version](https://img.shields.io/npm/v/@0xdps/pingpong-cli.svg)](https://www.npmjs.com/package/@0xdps/pingpong-cli)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## ✨ Features

- 🚀 **Blazing fast** - Built with Undici (2-3x faster than native fetch)
- 🎨 **Beautiful output** - Colorful, formatted responses with syntax highlighting
- 📝 **Interactive mode** - Build requests with guided prompts
- 📜 **Request history** - Auto-saves requests with full history management
- ⚙️ **Configurable** - Customize timeout, history size, and more
- 💾 **Export/Import** - Backup and share your request history

## 📦 Installation

```bash
# Install globally
npm install -g @0xdps/pingpong-cli

# Or use with npx (no install needed)
npx @0xdps/pingpong-cli send GET https://api.github.com/users/octocat
```

## 🚀 Quick Start

### Simple GET request
```bash
pingpong send GET https://api.github.com/users/octocat
```

### POST with headers and body
```bash
pingpong send POST https://api.example.com/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer token123" \
  -d '{"name": "John Doe", "email": "john@example.com"}'
```

### Interactive mode (recommended for beginners)
```bash
pingpong request
# or shorthand
pingpong i
```

## 📚 Commands

### `send` - Send HTTP Request

```bash
pingpong send <METHOD> <URL> [options]

Options:
  -H, --header <key:value>   Add headers (repeatable)
  -d, --data <body>         Request body (JSON string or @file)
  -t, --timeout <ms>        Request timeout in milliseconds
  --no-redirect             Don't follow redirects
  --no-save                 Don't save to history

Examples:
  pingpong send GET https://httpbin.org/get
  pingpong send POST https://httpbin.org/post -d @request.json
  pingpong send DELETE https://api.example.com/users/123 -H "Auth: Bearer xxx"
```

### `request` (alias: `i`) - Interactive Mode

Build requests with guided prompts:

```bash
pingpong request
```

Features:
- Select HTTP method from list
- Add headers with editor
- Add request body for POST/PUT/PATCH
- Automatically validates and sends

### `history` (alias: `h`) - Manage History

```bash
pingpong history [options]

Options:
  -c, --clear           Clear all history
  -e, --export <file>   Export history to JSON file
  -i, --import <file>   Import history from JSON file

Examples:
  pingpong history                    # View recent requests
  pingpong history -e backup.json     # Export
  pingpong history -i backup.json     # Import
  pingpong history --clear            # Clear (with confirmation)
```

### `config` - Configuration

```bash
pingpong config [options]

Options:
  -s, --set <key=value>   Set configuration value
  -g, --get <key>         Get configuration value

Config keys:
  defaultTimeout       Request timeout (default: 30000ms)
  maxHistoryItems      Max history entries (default: 100)
  autoSaveHistory      Auto-save requests (default: true)
  theme               Color theme (default: 'dark')

Examples:
  pingpong config                           # View all settings
  pingpong config --set defaultTimeout=5000 # Set timeout
  pingpong config --get maxHistoryItems     # Get specific value
```

## 🎨 Output Features

### Color-coded Status
- 🟢 2xx Success (green)
- 🟡 3xx/4xx Warnings (yellow)  
- 🔴 5xx Errors (red)

### Pretty JSON Formatting
- Syntax-highlighted JSON responses
- Automatic JSON parsing and formatting
- Falls back to raw text for non-JSON

### Response Metrics
- ⏱️ Response time in human-readable format
- 📦 Response size in KB/MB
- 📊 Formatted headers table

### History Table
- Clean tabular view of past requests
- Method, URL, status, and timing
- Shows last 20 requests

## 💡 Tips & Tricks

### Load body from file
```bash
pingpong send POST https://api.example.com/data -d @body.json
```

### Multiple headers
```bash
pingpong send GET https://api.example.com \
  -H "Accept: application/json" \
  -H "User-Agent: MyApp/1.0" \
  -H "X-Custom-Header: value"
```

### Custom timeout for slow APIs
```bash
pingpong send GET https://slow-api.example.com --timeout 60000
```

### Don't save sensitive requests
```bash
pingpong send POST https://api.example.com/auth --no-save -d '{"password":"..."}'
```

## 📝 Examples

### REST API Testing
```bash
# GET users
pingpong send GET https://jsonplaceholder.typicode.com/users

# Create user
pingpong send POST https://jsonplaceholder.typicode.com/users \
  -H "Content-Type: application/json" \
  -d '{"name":"John","email":"john@example.com"}'

# Update user
pingpong send PUT https://jsonplaceholder.typicode.com/users/1 \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane"}'

# Delete user
pingpong send DELETE https://jsonplaceholder.typicode.com/users/1
```

### GraphQL
```bash
pingpong send POST https://api.spacex.land/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ launchesPast(limit: 10) { mission_name } }"}'
```

### With Authentication
```bash
# Bearer token
pingpong send GET https://api.example.com/protected \
  -H "Authorization: Bearer eyJhbGc..."

# API key
pingpong send GET https://api.example.com/data \
  -H "X-API-Key: your-api-key"
```

## 🆚 Why 0xPingPong CLI?

| Feature | 0xPingPong | curl | httpie | Postman |
|---------|-----------|------|--------|---------|
| Speed | ⚡⚡⚡ | ⚡⚡ | ⚡⚡ | ⚡ |
| Beautiful output | ✅ | ❌ | ✅ | ✅ |
| Interactive mode | ✅ | ❌ | ❌ | ✅ |
| History | ✅ | ❌ | ❌ | ✅ |
| Lightweight | ✅ | ✅ | ✅ | ❌ |
| Easy syntax | ✅ | ❌ | ✅ | ✅ |

## 🐛 Troubleshooting

### Command not found
```bash
npm install -g @0xdps/pingpong-cli
# Or use npx
npx @0xdps/pingpong-cli send GET https://api.example.com
```

### Timeout errors
Increase timeout for slow APIs:
```bash
pingpong send GET https://slow-api.com --timeout 60000
```

### SSL errors
For development/testing with self-signed certs, use the `--no-verify` option (not implemented yet).

## 🔧 Advanced Usage

### Configuration file location
```
~/.config/0xpingpong/config.json
~/.config/0xpingpong-history/config.json
```

### Programmatic usage
```javascript
const { HttpClient } = require('@0xdps/pingpong-cli/dist/httpClient');

const client = new HttpClient();
const response = await client.send({
  method: 'GET',
  url: 'https://api.example.com'
});
```

## 🔧 Development

```bash
# Clone the repo
git clone https://github.com/0xdps/pingpong-extension.git
cd pingpong-extension/packages/cli

# Install dependencies
npm install

# Build
npm run build

# Test
npm test
```

## 📄 License

MIT License - see [LICENSE](LICENSE) file

## 🙏 Credits

Built with:
- [undici](https://github.com/nodejs/undici) - Fast HTTP client
- [commander](https://github.com/tj/commander.js) - CLI framework
- [chalk](https://github.com/chalk/chalk) - Terminal colors
- [inquirer](https://github.com/SBoudrias/Inquirer.js) - Interactive prompts
- [ora](https://github.com/sindresorhus/ora) - Elegant spinners
- [cli-table3](https://github.com/cli-table/cli-table3) - Pretty tables

---

Made with ❤️ by [0xdps](https://0xdps.xyz)
