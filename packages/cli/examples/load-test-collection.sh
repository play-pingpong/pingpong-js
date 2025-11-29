#!/bin/bash

# Example: Load Test Collection
# Description: Run load testing on an entire collection

echo "🏓 PingPong CLI - Load Test Collection Example"
echo "=============================================="
echo ""

# Create test collection
echo "📝 Creating test collection..."
pingpong collection:create load-test \
  --base-url https://api.mockly.codes

pingpong collection:add load-test "get-users" \
  -m GET \
  -u /users

pingpong collection:add load-test "create-user" \
  -m POST \
  -u /users \
  -d '{"name":"Test","email":"test@example.com"}'

echo ""
echo "📝 Running collection load test (50 iterations, 5 concurrent)..."
pingpong collection:run load-test \
  --load \
  -n 50 \
  -c 5

echo ""
echo "📝 Running specific request load test (100 iterations)..."
pingpong collection:run load-test \
  --load \
  -n 100 \
  -c 10 \
  -r "get-users"

echo ""
echo "✅ Collection load testing complete!"

