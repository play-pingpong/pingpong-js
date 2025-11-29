#!/bin/bash

# Example: Run Collections
# Description: Run collections with request chaining and variables

echo "🏓 PingPong CLI - Run Collection Example"
echo "========================================"
echo ""

# Ensure collection exists (create if not)
if ! pingpong collection:list | grep -q "user-api"; then
  echo "📝 Creating collection first..."
  bash ./collection-create.sh
fi

echo ""
echo "📝 Running entire collection..."
pingpong collection:run user-api

echo ""
echo "📝 Running specific request from collection..."
pingpong collection:run user-api -r "list-users"

echo ""
echo "📝 Running collection with custom environment..."
pingpong collection:run user-api -e dev

echo ""
echo "📝 Running collection with headers..."
pingpong collection:run user-api --show-headers

echo ""
echo "✅ Collection run complete!"

