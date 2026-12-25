#!/bin/bash

# Example: Cookie Management
# Description: Manage cookies across requests

echo "🏓 PingPong CLI - Cookie Management Example"
echo "==========================================="
echo ""

# Login to get cookies
echo "📝 Logging in (stores cookies)..."
pingpong send POST https://api.lemock.dev/auth/login \
  -d '{"email":"user@example.com","password":"pass"}' \
  --no-save

echo ""
echo "📝 Next request automatically includes stored cookies..."
pingpong send GET https://api.lemock.dev/users/me \
  --no-save

echo ""
echo "📝 List all cookies..."
pingpong cookies

echo ""
echo "📝 Export cookies to file..."
pingpong cookies:export cookies.json

echo ""
echo "📝 View exported cookies..."
cat cookies.json | jq .

echo ""
echo "📝 Clear specific domain cookies..."
pingpong cookies:clear api.lemock.dev

echo ""
echo "📝 Import cookies from file..."
pingpong cookies:import cookies.json

echo ""
echo "✅ Cookie management complete!"

