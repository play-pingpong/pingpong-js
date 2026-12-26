#!/bin/bash

# Example: Run Collections
# Description: Run collections with request chaining and variables

echo "🏓 PingPong CLI - Run Collection Example"
echo "========================================"
echo ""

# Ensure collection exists (create if not)
if ! pingpong collection | grep -q "shop-api"; then
  echo "📝 Creating collection first..."
  bash "$(dirname "$0")/collection-create.sh"
fi

echo ""
echo "📝 Running entire collection..."
pingpong collection:run shop-api

echo ""
echo "📝 Running specific request from collection..."
pingpong collection:run shop-api "list-orders"

echo ""
echo "📝 Running one request with a value from an environment..."
pingpong env:create shop
pingpong env:set shop customerId 7
pingpong collection:run shop-api "get-customer" -e shop

echo ""
echo "📝 Running collection with headers..."
pingpong collection:run shop-api --show-headers

echo ""
echo "✅ Collection run complete!"
