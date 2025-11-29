#!/bin/bash

# Example: Basic Load Testing
# Description: Simple load test with concurrent requests

echo "🏓 PingPong CLI - Basic Load Testing Example"
echo "==========================================="
echo ""

# Basic load test: 100 requests, 10 concurrent
echo "📝 Running basic load test (100 requests, 10 concurrent)..."
pingpong load https://api.mockly.codes/users \
  -n 100 \
  -c 10

echo ""
echo "📝 Running load test with POST requests..."
pingpong load https://api.mockly.codes/users \
  -m POST \
  -d '{"name":"Test User","email":"test@example.com"}' \
  -n 50 \
  -c 5

echo ""
echo "✅ Basic load testing complete!"

