#!/bin/bash

# Example: Request Chaining
# Description: Extract values from responses and use them in subsequent requests

echo "🏓 PingPong CLI - Request Chaining Example"
echo "=========================================="
echo ""

# Values are kept in the active environment until the next command
pingpong env:create chaining
pingpong env:use chaining

echo ""
echo "📝 Step 1: Finding out who ordered..."
pingpong send GET https://api.lemock.dev/orders/3 \
  --extract "customerId=$.customer_id"

echo ""
echo "📝 Step 2: Using that customer in the next request..."
pingpong send GET "https://api.lemock.dev/customers/{{customerId}}"

echo ""
echo "✅ Request chaining complete!"
