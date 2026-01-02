# PingPong CLI Examples

This directory contains practical examples for all PingPong CLI features. Each file demonstrates a specific use case.

## 📚 Example Files

### Basic Requests
- **[simple-get.sh](./simple-get.sh)** - Simple GET request to retrieve data
- **[post-json.sh](./post-json.sh)** - POST request with JSON body
- **[headers-auth.sh](./headers-auth.sh)** - Adding headers and authentication

### Request Chaining & Variables
- **[request-chaining.sh](./request-chaining.sh)** - Extract values from responses and use in next requests
- **[environment-variables.sh](./environment-variables.sh)** - Use environment-specific variables

### Collections
- **[collection-create.sh](./collection-create.sh)** - Create and manage API collections
- **[collection-run.sh](./collection-run.sh)** - Run collections with request chaining
- **[collection-export.sh](./collection-export.sh)** - Export and import collections

### Assertions & Testing
- **[assertions-basic.sh](./assertions-basic.sh)** - Basic response validation
- **[assertions-advanced.sh](./assertions-advanced.sh)** - Complex assertions and CI/CD integration
- **[ci-cd-integration.sh](./ci-cd-integration.sh)** - GitHub Actions and CI/CD pipeline setup

### File Operations
- **[file-upload.sh](./file-upload.sh)** - Upload files with multipart form data
- **[file-from-body.sh](./file-from-body.sh)** - Send request body from file

### Load Testing
- **[load-test-basic.sh](./load-test-basic.sh)** - Basic load testing
- **[load-test-advanced.sh](./load-test-advanced.sh)** - Advanced load testing with phases
- **[load-test-collection.sh](./load-test-collection.sh)** - Load test entire collection

### Advanced Features
- **[proxy-support.sh](./proxy-support.sh)** - Route requests through HTTP proxy
- **[cookie-management.sh](./cookie-management.sh)** - Manage cookies across requests
- **[interactive-mode.sh](./interactive-mode.sh)** - Interactive request builder

## 🚀 Quick Start

### Run a Simple Example

```bash
# Make example executable
chmod +x examples/simple-get.sh

# Run the example
./examples/simple-get.sh
```

### View Example Content

```bash
# View without running
cat examples/simple-get.sh

# Run and show output
bash examples/post-json.sh
```

## 📖 Usage Pattern

All examples follow a consistent pattern:

```bash
#!/bin/bash

# Example: [Feature Name]
# Description: What this example demonstrates

# Run the command
pingpong [command] [args]
```

## 🎯 Feature Coverage

| Feature | Example | Difficulty |
|---------|---------|-----------|
| Basic GET | simple-get.sh | Beginner |
| POST JSON | post-json.sh | Beginner |
| Headers | headers-auth.sh | Beginner |
| Collections | collection-create.sh | Intermediate |
| Chaining | request-chaining.sh | Intermediate |
| Assertions | assertions-basic.sh | Intermediate |
| File Upload | file-upload.sh | Intermediate |
| Load Testing | load-test-basic.sh | Intermediate |
| Advanced | assertions-advanced.sh | Advanced |
| CI/CD | ci-cd-integration.sh | Advanced |

## 💡 Tips

- All examples use `https://api.mockly.codes` as the test API
- Examples are self-contained and can run independently
- Modify URLs and data to match your API
- Use `--no-save` flag to avoid saving test requests to history
- Run examples with `bash script.sh` if not executable

## 📝 Prerequisites

- PingPong CLI installed: `npm install -g @pingpong-js/cli`
- curl or similar tool (for some examples)
- Access to an HTTP API endpoint

## 🔗 See Also

- [PingPong CLI Documentation](../README.md)
- [Full Command Reference](../README.md#-commands)
- [GitHub Repository](https://github.com/0xdps/pingpong-extension)

