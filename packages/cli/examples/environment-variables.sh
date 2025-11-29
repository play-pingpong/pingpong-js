#!/bin/bash

# Example: Environment Variables
# Description: Create environments and use variables in requests

echo "🏓 PingPong CLI - Environment Variables Example"
echo "=============================================="
echo ""

# Create a development environment
echo "📝 Setting up development environment..."
pingpong env:create dev
pingpong env:set dev BASE_URL https://api.mockly.codes
pingpong env:set dev API_KEY dev_key_12345
pingpong env:set dev API_VERSION v1

echo ""
echo "📝 Setting up production environment..."
pingpong env:create prod
pingpong env:set prod BASE_URL https://api.prod.example.com
pingpong env:set prod API_KEY prod_key_67890
pingpong env:set prod API_VERSION v2

echo ""
echo "📝 Using development environment..."
pingpong env:use dev

# Make request using environment variables
pingpong send GET "{{BASE_URL}}/{{API_VERSION}}/users" \
  -H "X-API-Key: {{API_KEY}}" \
  -H "X-API-Version: {{API_VERSION}}" \
  --no-save

echo ""
echo "✅ Environment setup complete!"

