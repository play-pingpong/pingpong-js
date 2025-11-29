#!/bin/bash

# Example: Advanced Assertions
# Description: Complex assertions with multiple conditions

echo "🏓 PingPong CLI - Advanced Assertions Example"
echo "============================================"
echo ""

# Multiple assertions on single request
echo "📝 Running advanced assertions..."
pingpong send POST https://api.mockly.codes/users \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "age": 30
  }' \
  --assert "status == 201" \
  --assert "time < 1000" \
  --assert "body.id exists" \
  --assert "body.name == 'John Doe'" \
  --assert "body.email contains '@example.com'" \
  --assert "header.content-type == 'application/json'" \
  --no-save

echo ""
echo "📝 Testing array responses..."
pingpong send GET https://api.mockly.codes/users \
  --assert "status == 200" \
  --assert "time < 2000" \
  --no-save

echo ""
echo "✅ Advanced assertions complete!"

