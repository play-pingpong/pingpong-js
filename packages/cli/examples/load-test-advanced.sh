#!/bin/bash

# Example: Advanced Load Testing
# Description: Load testing with phases and duration-based testing

echo "🏓 PingPong CLI - Advanced Load Testing Example"
echo "=============================================="
echo ""

# Duration-based load test: 60 seconds at 20 req/s
echo "📝 Running duration-based load test (60s at 20 req/s)..."
pingpong load https://api.mockly.codes/health \
  --duration 60 \
  --rate 20 \
  -c 10

echo ""
echo "📝 Running with custom timeout..."
pingpong load https://api.mockly.codes/users \
  -n 500 \
  -c 25 \
  --timeout 10000

echo ""
echo "📝 Running with headers and body..."
pingpong load https://api.mockly.codes/users \
  -m POST \
  -H "Authorization: Bearer token123" \
  -d '{"name":"Load Test","email":"test@example.com"}' \
  -n 100 \
  -c 20

echo ""
echo "✅ Advanced load testing complete!"

