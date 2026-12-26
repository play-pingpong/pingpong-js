#!/bin/bash

# Example: Create and Manage Collections
# Description: Create a collection and add requests that use each other's values

echo "🏓 PingPong CLI - Collections Example"
echo "===================================="
echo ""

# Create a new collection
echo "📝 Creating API collection..."
pingpong collection:create shop-api \
  --base-url https://api.lemock.dev

echo ""
echo "📝 Adding a request for all orders..."
pingpong collection:add shop-api "list-orders" \
  -m GET \
  -u /orders \
  -a "status == 200"

echo ""
echo "📝 Adding a request for one order, which saves its customer..."
pingpong collection:add shop-api "get-order" \
  -m GET \
  -u /orders/3 \
  -e "customerId=$.customer_id" \
  -a "status == 200"

echo ""
echo "📝 Adding a request for that customer..."
pingpong collection:add shop-api "get-customer" \
  -m GET \
  -u "/customers/{{customerId}}" \
  -a "status == 200" "time < 5000"

echo ""
echo "✅ Collection created with 3 requests!"
