#!/bin/bash

# Example: POST Request with JSON Body
# Description: Send JSON data in POST request and view response

echo "🏓 PingPong CLI - POST with JSON Example"
echo "========================================="
echo ""

# POST request with JSON body
echo "📝 Creating a new user..."
pingpong send POST https://api.mockly.codes/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "age": 30
  }'

echo ""
echo "✅ User created!"

