#!/bin/bash

# Example: Simple GET Request
# Description: Basic GET request to retrieve data from an API

echo "🏓 PingPong CLI - Simple GET Request Example"
echo "============================================"
echo ""

# Simple GET request to retrieve users
echo "📝 Getting user data..."
pingpong send GET https://api.mockly.codes/users/1

echo ""
echo "✅ Done!"

