#!/bin/bash
# Run once after creating your Firebase project to enable auto-deletion of expired sessions.
# Requires: firebase CLI installed and logged in (npm install -g firebase-tools)
set -e

PROJECT_ID="${1:-$(grep VITE_FIREBASE_PROJECT_ID .env.local 2>/dev/null | cut -d= -f2)}"

if [ -z "$PROJECT_ID" ]; then
  echo "Usage: ./scripts/setup-firestore-ttl.sh <project-id>"
  echo "Or set VITE_FIREBASE_PROJECT_ID in .env.local"
  exit 1
fi

echo "Setting up Firestore TTL for project: $PROJECT_ID"
firebase --project "$PROJECT_ID" firestore:ttl-policy:create sessions expiresAt
echo "TTL policy created. Sessions with expiresAt in the past will be auto-deleted."
