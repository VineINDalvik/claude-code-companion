#!/bin/bash

# Claude Code Companion Startup Script with Public Access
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

# Start ngrok for public access
echo "🌐 Starting ngrok tunnel..."
ngrok http 3200 --log=stdout > /tmp/companion-ngrok.log 2>&1 &
NGROK_PID=$!

# Wait for ngrok to start
sleep 3

# Get public URL from ngrok API
PUBLIC_URL=""
for i in {1..10}; do
  PUBLIC_URL=$(curl -s http://localhost:4040/api/tunnels | jq -r '.tunnels[0].public_url' 2>/dev/null)
  if [ -n "$PUBLIC_URL" ] && [ "$PUBLIC_URL" != "null" ]; then
    break
  fi
  sleep 1
done

# Get local IP
LOCAL_IP=$(ifconfig | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}' | head -n 1)

echo ""
echo "✅ Claude Code Companion is running!"
echo ""
echo "📱 Access URLs:"
echo "  Local:   http://localhost:3200"
echo "  LAN:     http://${LOCAL_IP}:3200"
if [ -n "$PUBLIC_URL" ] && [ "$PUBLIC_URL" != "null" ]; then
  echo "  Public:  $PUBLIC_URL"
  echo ""
  echo "📱 Scan this QR code on your phone:"
  qrencode -t UTF8 "$PUBLIC_URL" 2>/dev/null || echo "Install qrencode for QR: brew install qrencode"
else
  echo ""
  echo "⚠️  Public URL not available."
  echo "   Ngrok may need authentication. Run: ngrok config add-authtoken YOUR_TOKEN"
  echo "   Get free token at: https://ngrok.com/signup"
  echo ""
  echo "📱 For now, use LAN URL on same WiFi: http://${LOCAL_IP}:3200"
fi
echo ""
echo "🔧 API: http://localhost:3100"
echo ""
echo "💡 Management Commands:"
echo "  View logs:  pm2 logs"
echo "  Stop:       ./stop-companion.sh"
echo "  Restart:    pm2 restart all"
echo "  Status:     pm2 status"
echo ""
