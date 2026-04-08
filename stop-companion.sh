#!/bin/bash

# Stop Claude Code Companion
echo "🛑 Stopping Claude Code Companion..."

# Stop PM2 services
pm2 stop all

# Kill cloudflared
pkill -f cloudflared

echo "✅ Companion stopped"
