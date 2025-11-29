#!/bin/bash

# Example: Basic Assertions
# Description: Validate responses using basic assertions

echo "🏓 PingPong CLI - Basic Assertions Example"
echo "=========================================="
echo ""

# Status code assertion
echo "📝 Testing status code..."
pingpong send GET https://api.mockly.codes/users/1 \
  --assert "status == 200" \
  --no-save

echo ""
echo "📝 Testing response time..."
pingpong send GET https://api.mockly.codes/users \
  --assert "time < 2000" \
  --no-save

echo ""
echo "📝 Testing headers..."
pingpong send GET https://api.mockly.codes/users \
  --assert "header.content-type == 'application/json'" \
  --no-save

echo ""
echo "📝 Testing JSON response body..."
pingpong send GET https://api.mockly.codes/users/1 \
  --assert "body.id exists" \
  --assert "body.email exists" \
  --no-save

echo ""
echo "✅ Basic assertions complete!"

