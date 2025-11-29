#!/bin/bash

# Example: Export and Import Collections
# Description: Export collections to JSON and import them elsewhere

echo "🏓 PingPong CLI - Export/Import Collections Example"
echo "=================================================="
echo ""

# Create a collection
echo "📝 Creating sample collection..."
pingpong collection:create export-demo \
  --base-url https://api.mockly.codes

pingpong collection:add export-demo "get-users" \
  -m GET \
  -u /users

pingpong collection:add export-demo "create-user" \
  -m POST \
  -u /users \
  -d '{"name":"Test","email":"test@example.com"}'

echo ""
echo "📝 Exporting collection to JSON..."
pingpong collection:export export-demo exported-collection.json

echo ""
echo "📝 Collection exported to: exported-collection.json"
echo ""
echo "📝 Collection content:"
cat exported-collection.json | jq .

echo ""
echo "📝 Importing collection from JSON..."
pingpong collection:import imported-collection.json

echo ""
echo "✅ Export/Import complete!"

