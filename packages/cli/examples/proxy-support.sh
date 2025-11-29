#!/bin/bash

# Example: Proxy Support
# Description: Route requests through an HTTP proxy

echo "🏓 PingPong CLI - Proxy Support Example"
echo "======================================"
echo ""

# GET request through proxy
echo "📝 Sending GET request through proxy..."
pingpong send GET https://api.mockly.codes/users \
  -x http://localhost:8888 \
  --no-save

echo ""
echo "📝 Sending POST request through proxy..."
pingpong send POST https://api.mockly.codes/users \
  -x http://localhost:3128 \
  -d '{"name":"John","email":"john@example.com"}' \
  --no-save

echo ""
echo "📝 Sending load test through proxy..."
pingpong load https://api.mockly.codes/users \
  -n 50 \
  -c 5 \
  -x http://proxy.example.com:8080

echo ""
echo "✅ Proxy examples complete!"

