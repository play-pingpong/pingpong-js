#!/bin/bash

# Example: Advanced Assertions
# Description: Complex assertions with multiple conditions

echo "🏓 PingPong CLI - Advanced Assertions Example"
echo "============================================"
echo ""

# Multiple assertions on single request
echo "📝 Running advanced assertions..."
pingpong send POST https://httpbin.org/post \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "age": 30
  }' \
  --assert "status == 200" \
  --assert "time < 10000" \
  --assert "body.json.age == 30" \
  --assert 'body.json.name == "John Doe"' \
  --assert 'body.json.email endsWith "@example.com"' \
  --assert 'header.content-type == "application/json"' \
  --no-save

echo ""
echo "📝 Testing array responses..."
pingpong send GET https://api.lemock.dev/users \
  --assert "status == 200" \
  --assert "time < 2000" \
  --no-save

echo ""
echo "✅ Advanced assertions complete!"

