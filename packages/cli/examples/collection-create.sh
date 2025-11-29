#!/bin/bash

# Example: Create and Manage Collections
# Description: Create a collection, add requests, and manage them

echo "🏓 PingPong CLI - Collections Example"
echo "===================================="
echo ""

# Create a new collection
echo "📝 Creating API collection..."
pingpong collection:create user-api \
  --base-url https://api.mockly.codes

echo ""
echo "📝 Adding GET users request..."
pingpong collection:add user-api "list-users" \
  -m GET \
  -u /users

echo ""
echo "📝 Adding GET user by ID request..."
pingpong collection:add user-api "get-user" \
  -m GET \
  -u "/users/{{userId}}"

echo ""
echo "📝 Adding POST create user request..."
pingpong collection:add user-api "create-user" \
  -m POST \
  -u /users \
  -d '{
    "name": "{{userName}}",
    "email": "{{userEmail}}"
  }' \
  -e "userId=$.id" \
  -a "status == 201"

echo ""
echo "📝 Adding PUT update user request..."
pingpong collection:add user-api "update-user" \
  -m PUT \
  -u "/users/{{userId}}" \
  -d '{
    "name": "{{newName}}",
    "email": "{{newEmail}}"
  }' \
  -a "status == 200"

echo ""
echo "📝 Adding DELETE user request..."
pingpong collection:add user-api "delete-user" \
  -m DELETE \
  -u "/users/{{userId}}" \
  -a "status == 204"

echo ""
echo "✅ Collection created with 5 requests!"

