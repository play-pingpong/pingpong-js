#!/bin/bash

# Example: Send Request Body from File
# Description: Load request body from external JSON file

echo "🏓 PingPong CLI - Body from File Example"
echo "========================================"
echo ""

# Create a sample JSON file
echo "📝 Creating request body file..."
cat > user-data.json << 'EOF'
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "age": 28,
  "address": {
    "street": "123 Main St",
    "city": "New York",
    "country": "USA"
  },
  "tags": ["vip", "verified"]
}
EOF

echo ""
echo "📝 Sending POST request with body from file..."
pingpong send POST https://api.mockly.codes/users \
  -d @user-data.json \
  --no-save

echo ""
echo "📝 Creating bulk data file..."
cat > bulk-data.json << 'EOF'
{
  "action": "bulk_create",
  "users": [
    {"name": "User 1", "email": "user1@example.com"},
    {"name": "User 2", "email": "user2@example.com"},
    {"name": "User 3", "email": "user3@example.com"}
  ]
}
EOF

echo ""
echo "📝 Sending bulk data from file..."
pingpong send POST https://api.mockly.codes/bulk \
  -d @bulk-data.json \
  --no-save

echo ""
echo "✅ File body examples complete!"

