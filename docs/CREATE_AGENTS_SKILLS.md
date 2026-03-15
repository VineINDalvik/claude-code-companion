# 创建自定义 Agent 和 Skill

## 概念区分

### Agent（子代理）
Agent 是 Claude Code 的**内置子代理系统**，它们是预定义的专门化代理：

| Agent | 用途 | 工具权限 |
|-------|------|---------|
| `bash` | 执行 shell 命令 | Bash |
| `general-purpose` | 通用任务 | 所有工具 |
| `explore` | 探索代码库 | Glob, Grep, Read |
| `plan` | 规划实现方案 | Glob, Grep, Read |

**注意**：Agent 是 Claude Code 内置的，**用户无法自定义创建**。

### Skill（技能）
Skill 是**用户可调用的命令**，通过 `/skill-name` 触发：

| Skill | 触发方式 | 用途 |
|-------|---------|------|
| `commit` | `/commit` | 创建 git commit |
| `review-pr` | `/review-pr 123` | 审查 PR |

**Skill 可以通过 MCP Server 或 Plugin 创建**。

---

## 创建自定义 Skill

### 方法一：通过 MCP Server（推荐）

创建一个 MCP Server，定义你的 skill：

```typescript
// mcp-server.ts
import { Server } from '@modelcontextprotocol/sdk/server/index.js';

const server = new Server({
  name: 'my-custom-skills',
  version: '1.0.0',
}, {
  capabilities: {
    tools: {}
  }
});

// 定义 tool（可以被 /skill 调用）
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'obsidian_sync',
      description: 'Sync notes with Obsidian vault',
      inputSchema: {
        type: 'object',
        properties: {
          vault_path: { type: 'string', description: 'Path to Obsidian vault' },
          note_name: { type: 'string', description: 'Note to sync' }
        },
        required: ['vault_path']
      }
    }
  ]
}));
```

### 方法二：通过 Claude Code Plugin

创建 `.claude-plugin/marketplace.json`：

```json
{
  "id": "my-skills",
  "name": "My Custom Skills",
  "version": "1.0.0",
  "skills": [
    {
      "id": "obsidian-sync",
      "name": "Sync with Obsidian",
      "description": "Sync current context to Obsidian vault",
      "prompt": "Read the current file and append it to the Obsidian vault at {{vault_path}}"
    }
  ]
}
```

---

## 实际示例：Obsidian 联动

### 1. 创建 Obsidian Skill

```bash
mkdir -p ~/.claude/plugins/obsidian-plugin
```

创建 `~/.claude/plugins/obsidian-plugin/marketplace.json`：

```json
{
  "id": "obsidian@local",
  "name": "Obsidian Integration",
  "version": "1.0.0",
  "description": "Sync with Obsidian vault",
  "skills": [
    {
      "id": "obsidian-append",
      "name": "Append to Obsidian",
      "description": "Append current context to an Obsidian note",
      "prompt": "将当前对话内容追加到 Obsidian vault。Vault 路径: {{vault_path}}，笔记名称: {{note_name}}"
    },
    {
      "id": "obsidian-search",
      "name": "Search Obsidian",
      "description": "Search notes in Obsidian vault",
      "prompt": "在 Obsidian vault 中搜索: {{query}}。Vault 路径: {{vault_path}}"
    }
  ],
  "configSchema": {
    "vault_path": {
      "type": "string",
      "description": "Path to your Obsidian vault",
      "default": "~/Documents/Obsidian/Main"
    }
  }
}
```

### 2. 使用

```bash
# 在 Claude Code 中
/obsidian-append --note-name "Project Notes"

# 或搜索
/obsidian-search --query "API design"
```

---

## 实际示例：手机交互

### 通过 MCP Server 暴露 API

```typescript
// mobile-mcp-server.ts
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'send_notification',
      description: 'Send push notification to phone',
      inputSchema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          body: { type: 'string' },
          url: { type: 'string', description: 'Deep link URL' }
        },
        required: ['title', 'body']
      }
    },
    {
      name: 'get_location',
      description: 'Get current phone location',
      inputSchema: { type: 'object', properties: {} }
    }
  ]
}));
```

---

## 关键理解

1. **Agent** = Claude Code 内置的子代理（不能自定义）
2. **Skill** = 通过 MCP Server 或 Plugin 定义的命令（可以自定义）
3. **Tool** = 底层能力（Read, Write, Bash 等）

### 执行流程

```
用户输入 → Claude 解析 → 选择 Agent → 调用 Tool(s)
                ↓
          可能触发 Skill (/commit)
                ↓
          通过 MCP 调用外部服务
```

### 监控什么

Dashboard 应该显示：
- 当前**活跃的 subagent**（如果用了 Task 工具）
- **Tool 调用链**：哪个 tool → 参数 → 耗时 → 结果
- **Skill 触发**：用户或 Claude 调用了哪个 skill
