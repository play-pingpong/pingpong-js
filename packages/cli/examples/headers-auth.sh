#!/bin/bash

# Example: Headers and Authentication
# Description: Add custom headers and bearer token authentication

echo "🏓 PingPong CLI - Headers & Authentication Example"
echo "=================================================="
echo ""

# GET request with multiple headers and bearer token
echo "📝 Getting authenticated user profile..."
pingpong send GET https://api.mockly.codes/users/me \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9" \
  -H "X-API-Key: test-api-key-123" \
  -H "User-Agent: PingPong/1.0" \
  -H "Accept: application/json"

echo ""
echo "✅ Retrieved authenticated data!"

