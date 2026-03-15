# Claude Code Companion

A visual companion tool for Claude Code CLI with:
- Pixel character status visualization
- Agent/Skill browser
- Task monitoring
- Resource management with drag-drop support
- Mobile-friendly PWA

## Quick Start

```bash
# Install dependencies
npm install

# Generate Prisma client (from apps/server directory)
cd apps/server && npx prisma generate --schema=../../prisma/schema.prisma

# Run development servers (from root)
cd ../.. && npm run dev
```

This starts:
- Server at http://localhost:3100
- Web dashboard at http://localhost:3200

## Claude Code Hooks Setup

Add the following to `~/.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [{
      "matcher": { "toolName": ".*" },
      "hooks": [{
        "type": "command",
        "command": "curl -s -X POST http://localhost:3100/api/hooks/pre-tool -H 'Content-Type: application/json' -d @-"
      }]
    }],
    "PostToolUse": [{
      "matcher": { "toolName": ".*" },
      "hooks": [{
        "type": "command",
        "command": "curl -s -X POST http://localhost:3100/api/hooks/post-tool -H 'Content-Type: application/json' -d @-"
      }]
    }],
    "Notification": [{
      "matcher": {},
      "hooks": [{
        "type": "command",
        "command": "curl -s -X POST http://localhost:3100/api/hooks/notification -H 'Content-Type: application/json' -d @-"
      }]
    }]
  }
}
```

## Features

### Dashboard
- Pixel character showing current state (IDLE/WORKING/WAITING)
- Real-time task monitoring

### Agents Browser
- View available Claude Code agents
- See which tools each agent can use

### Skills Library
- Browse user-invocable skills
- Quick reference for skill commands

### Task Monitor
- View recent tool calls
- See execution time and parameters
- Tool usage statistics

### Resource Manager
- Drag-drop file management
- Generate @-path references
- Organize frequently used files

## Remote Access (Optional)

### Tailscale
```bash
tailscale serve --bg http://localhost:3200
```

### Cloudflare Tunnel
```bash
cloudflared tunnel --url http://localhost:3200
```

## Tech Stack

- **Backend**: Node.js + Fastify + TypeScript
- **Frontend**: Next.js 14 + React + Tailwind CSS
- **Database**: SQLite (Prisma)
- **Real-time**: WebSocket
