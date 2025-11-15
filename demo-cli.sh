#!/bin/bash
# Demo script for 0xPingPong CLI

echo "🏓 0xPingPong CLI Demo"
echo "===================="
echo ""

# Install (if needed)
echo "📦 Make sure CLI is built:"
echo "$ npm run build:cli"
echo ""

# Basic GET
echo "✅ Test 1: Simple GET request"
echo "$ node dist/cli/index.js send GET https://httpbin.org/get"
node dist/cli/index.js send GET https://httpbin.org/get
echo ""

# POST with JSON
echo "✅ Test 2: POST with JSON body"
echo "$ node dist/cli/index.js send POST https://httpbin.org/post -H 'Content-Type: application/json' -d '{\"name\":\"John\",\"age\":30}'"
node dist/cli/index.js send POST https://httpbin.org/post -H "Content-Type: application/json" -d '{"name":"John","age":30}'
echo ""

# View history
echo "✅ Test 3: View history"
echo "$ node dist/cli/index.js history"
node dist/cli/index.js history
echo ""

# View config
echo "✅ Test 4: View configuration"
echo "$ node dist/cli/index.js config"
node dist/cli/index.js config
echo ""

echo "✨ Demo complete!"
echo ""
echo "Try these commands:"
echo "  node dist/cli/index.js send GET https://api.github.com/users/octocat"
echo "  node dist/cli/index.js request  # Interactive mode"
echo "  node dist/cli/index.js history --export backup.json"
