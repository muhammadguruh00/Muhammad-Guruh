#!/bin/bash
set -e

echo "🔍 Starting repository structure validation..."

# Critical files that must exist
CRITICAL_FILES=(
  "index.html"
  "admin.html" 
  "css/style.css"
  "js/main.js"
  "js/admin.js"
  "manifest.json"
  "sw.js"
)

# Critical directories
CRITICAL_DIRS=(
  "css"
  "js"
  "assets"
  "assets/images"
  ".github/workflows"
)

# Validate files
echo "📄 Checking critical files..."
for file in "${CRITICAL_FILES[@]}"; do
  if [ -f "$file" ]; then
    size=$(wc -c < "$file")
    if [ "$size" -gt 0 ]; then
      echo "✅ $file ($size bytes)"
    else
      echo "❌ $file is empty"
      exit 1
    fi
  else
    echo "❌ $file is missing"
    exit 1
  fi
done

# Validate directories
echo "📁 Checking critical directories..."
for dir in "${CRITICAL_DIRS[@]}"; do
  if [ -d "$dir" ]; then
    file_count=$(find "$dir" -type f | wc -l)
    echo "✅ $dir ($file_count files)"
  else
    echo "❌ $dir is missing"
    exit 1
  fi
done

# Check file permissions
echo "🔒 Checking file permissions..."
if [ -x "js/main.js" ]; then
  echo "⚠️  main.js is executable - consider removing execute permission"
fi

# Check for large files
echo "📏 Checking for large files..."
find . -type f -size +5M -not -path "./.git/*" | while read file; do
  echo "⚠️  Large file: $file ($(du -h "$file" | cut -f1))"
done

echo "🎉 All validations passed! Repository is ready for deployment."