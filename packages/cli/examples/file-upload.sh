#!/bin/bash

# Example: File Upload
# Description: Upload files using multipart form data

echo "🏓 PingPong CLI - File Upload Example"
echo "===================================="
echo ""

# Create sample files for upload
echo "📝 Creating sample files..."
echo "This is a text file for upload" > sample.txt
echo '{"test": "json data"}' > sample.json

echo ""
echo "📝 Uploading single file..."
pingpong send POST https://api.mockly.codes/upload \
  -f "file=@./sample.txt" \
  --no-save

echo ""
echo "📝 Uploading multiple files..."
pingpong send POST https://api.mockly.codes/upload \
  -f "document=@./sample.txt" \
  -f "data=@./sample.json" \
  --no-save

echo ""
echo "📝 Uploading files with additional form data..."
pingpong send POST https://api.mockly.codes/upload \
  -f "avatar=@./sample.txt" \
  -d '{
    "name": "John Doe",
    "description": "Profile update"
  }' \
  --no-save

echo ""
echo "✅ File upload examples complete!"

