#!/bin/bash

# Example: Request Chaining
# Description: Extract values from responses and use them in subsequent requests

echo "🏓 PingPong CLI - Request Chaining Example"
echo "=========================================="
echo ""

# Step 1: Login and extract token
echo "📝 Step 1: Logging in..."
pingpong send POST https://api.mockly.codes/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "secure_password"
  }' \
  --extract "token=$.token" \
  --extract "userId=$.id" \
  --no-save

echo ""
echo "📝 Step 2: Using extracted token in next request..."

# Step 2: Use extracted token to get user profile
# Note: In a real scenario, you would use the extracted token from Step 1
pingpong send GET https://api.mockly.codes/users/me \
  -H "Authorization: Bearer {{token}}" \
  --no-save

echo ""
echo "✅ Request chaining complete!"

