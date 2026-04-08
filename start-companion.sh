#!/bin/bash

# Claude Code Companion Startup Script
echo "🚀 Starting Claude Code Companion..."

# Kill any existing processes
pkill -f "npm run dev" 2>/dev/null || true
pkill -f ngrok 2>/dev/null || true
sleep 1

# Start PM2 services
pm2 start ecosystem.config.js

# Save PM2 process list
pm2 save

# Setup PM2 to start on boot (if not already)
pm2_startup_cmd=$(pm2 startup | grep "sudo" | head -n 1)
if [ -n "$pm2_startup_cmd" ]; then
  echo "⚠️  To enable auto-start on boot, run:"
  echo "$pm2_startup_cmd"
fi

# Wait for services to be ready
echo "⏳ Waiting for services to start..."
sleep 5

# Check if services are running
if ! pm2 list | grep -q "online"; then
  echo "❌ Services failed to start. Check logs: pm2 logs"
  exit 1
fi

# Get local IP
LOCAL_IP=$(ifconfig | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}' | head -n 1)

echo ""
echo "✅ Claude Code Companion is running!"
echo ""
echo "📱 Access URLs:"
echo "  Local:   http://localhost:3200"
echo "  LAN:     http://${LOCAL_IP}:3200"
echo ""
echo "🔧 API: http://localhost:3100"
echo ""
echo "💡 Management Commands:"
echo "  View logs:  pm2 logs"
echo "  Stop:       ./stop-companion.sh"
echo "  Restart:    pm2 restart all"
echo "  Status:     pm2 status"
echo ""
echo "🔒 Public tunnel disabled for security"
echo ""
