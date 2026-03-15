# Claude Code Companion - 远程访问与联动方案

## 一、OpenClaw 是什么

根据你提供的文档，**OpenClaw** 是一个开源的 AI Agent 框架：

### 核心架构
```
Workspace（状态核心）
├── Soul（行为原则）
├── Memory（长期记忆）
├── Tool（工具集）
├── Identity（角色定位）
├── Heartbeat（运行节奏）
└── Bootstrap（初始化规则）

Skills（模块化能力单元）── 可封装单步或复合流程
Cron Job（定时任务调度）
Agents（无状态执行单元）
```

### 与 Claude Code 的关系
| 特性 | OpenClaw | Claude Code |
|------|----------|-------------|
| 定位 | 通用 Agent 框架 | 代码助手 |
| Skills | 可自定义创建 | 通过 MCP/Plugin |
| 记忆 | Memory 模块 | 会话上下文 |
| 定时任务 | Cron Job | ❌ 不支持 |
| Web UI | ✅ 有 | ❌ 无（需要自己建） |

---

## 二、访问方案设计

### 方案 A：Tailscale（推荐）

```
┌─────────────────┐                    ┌─────────────────┐
│   MacBook Pro   │  Tailscale Network │      iPhone      │
│  (localhost)    │◄──────────────────►│   (mobile)      │
│                 │                    │                 │
│  ┌───────────┐  │                    │  ┌───────────┐  │
│  │ Companion │  │                    │  │ Safari    │  │
│  │ :3100     │  │                    │  │ Dashboard │  │
│  │ :3200     │  │                    │  └───────────┘  │
│  └───────────┘  │                    │                 │
│  ┌───────────┐  │                    │                 │
│  │ OpenClaw  │  │                    │                 │
│  │ :xxxx     │  │                    │                 │
│  └───────────┘  │                    │                 │
└─────────────────┘                    └─────────────────┘
```

**步骤：**
```bash
# 1. 安装 Tailscale
brew install tailscale

# 2. 启动并登录
sudo tailscale up

# 3. 获取你的 Tailscale IP
tailscale ip

# 4. 手机安装 Tailscale App，登录同一账号

# 5. 手机访问
# http://<tailscale-ip>:3200
```

### 方案 B：Cloudflare Tunnel（无需客户端）

```bash
# 1. 安装 cloudflared
brew install cloudflare/cloudflare/cloudflared

# 2. 登录
cloudflared tunnel login

# 3. 创建隧道（一次性）
cloudflared tunnel create claude-companion

# 4. 启动隧道
cloudflared tunnel --url http://localhost:3200

# 输出示例：
# Your quick Tunnel has been created! Visit it at:
# https://random-name-xxxx.trycloudflare.com
```

### 方案 C：LocalTunnel（最简单）

```bash
# 1. 安装
npm install -g localtunnel

# 2. 启动
lt --port 3200

# 输出：your url is: https://random-name.loca.lt
```

---

## 三、与 OpenClaw 的联动设计

### 架构整合

```
┌────────────────────────────────────────────────────────────┐
│                    Companion Dashboard                      │
├────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │ Claude Code │  │  OpenClaw   │  │   Obsidian  │         │
│  │   Hooks     │  │   Skills    │  │   Vault     │         │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘         │
│         │                │                │                 │
│         ▼                ▼                ▼                 │
│  ┌─────────────────────────────────────────────────┐       │
│  │              Event Bus (WebSocket)               │       │
│  └─────────────────────────────────────────────────┘       │
│         │                                                   │
│         ▼                                                   │
│  ┌─────────────────────────────────────────────────┐       │
│  │              Dashboard UI (Next.js)              │       │
│  │                                                  │       │
│  │  ┌─────────────┐ ┌─────────────┐ ┌────────────┐ │       │
│  │  │ Task Monitor│ │ Agent Status│ │Skill Library│ │       │
│  │  └─────────────┘ └─────────────┘ └────────────┘ │       │
│  └─────────────────────────────────────────────────┘       │
│                                                             │
└────────────────────────────────────────────────────────────┘
```

### OpenClaw Webhook 集成

在 OpenClaw 中配置 Webhook，将事件发送到 Companion：

```yaml
# openclaw-config.yaml
webhooks:
  - name: companion_sync
    url: http://localhost:3100/api/hooks/openclaw
    events:
      - skill_start
      - skill_end
      - agent_spawn
      - cron_trigger
```

### Companion 接收端

```typescript
// 添加到 hooks 路由
fastify.post('/hooks/openclaw', async (request, reply) => {
  const { event, skill_name, agent_id, status, payload } = request.body;

  // 广播到前端
  fastify.websocketServer.clients.forEach(client => {
    client.send(JSON.stringify({
      type: 'openclaw_event',
      payload: {
        event,
        skill: skill_name,
        agent: agent_id,
        status,
        data: payload
      },
      timestamp: Date.now()
    }));
  });

  return { received: true };
});
```

---

## 四、手机端交互设计

### 场景 1：监控面板（已实现）
- 访问 Dashboard 查看任务进度
- 实时状态更新

### 场景 2：发送指令（需实现）

```typescript
// 新增 API：从手机发送指令
fastify.post('/api/instructions', async (request, reply) => {
  const { type, content, target } = request.body;

  // 存储指令，等待 Claude Code 获取
  await prisma.instruction.create({
    data: {
      id: uuidv4(),
      type,        // 'task' | 'question' | 'file'
      content,     // 指令内容
      target,      // 目标 agent/skill
      status: 'pending',
      createdAt: Date.now()
    }
  });

  return { queued: true };
});

// Claude Code 定期轮询
fastify.get('/api/instructions/pending', async (request, reply) => {
  return await prisma.instruction.findMany({
    where: { status: 'pending' },
    orderBy: { createdAt: 'asc' }
  });
});
```

### 场景 3：推送通知

```typescript
// 使用 Bark（iOS）或 Pushover（跨平台）
import axios from 'axios';

async function sendPushNotification(title: string, body: string) {
  // Bark (iOS)
  await axios.get(`https://api.day.app/YOUR_KEY/${title}/${body}`);

  // Pushover (跨平台)
  await axios.post('https://api.pushover.net/1/messages.json', {
    token: 'YOUR_APP_TOKEN',
    user: 'YOUR_USER_KEY',
    title,
    message: body
  });
}
```

---

## 五、身份验证（简化版）

### 方案：Token 验证

```typescript
// 中间件
fastify.addHook('onRequest', async (request, reply) => {
  // 跳过公开路由
  if (request.url.startsWith('/health') || request.url.startsWith('/api/hooks')) {
    return;
  }

  const token = request.headers['x-companion-token'];

  if (!token || token !== process.env.COMPANION_TOKEN) {
    return reply.status(401).send({ error: 'Unauthorized' });
  }
});

// 手机端请求时带上 token
fetch('http://<ip>:3200/api/instructions', {
  headers: { 'X-Companion-Token': 'your-secret-token' }
});
```

---

## 六、实施路线图

### Phase 1：基础访问 ✅
- [x] 本地 Dashboard
- [x] Hooks 集成
- [ ] Tailscale 配置

### Phase 2：远程访问
- [ ] 配置 Tailscale 或 Cloudflare Tunnel
- [ ] 添加 Token 验证
- [ ] 响应式 UI 优化

### Phase 3：OpenClaw 联动
- [ ] OpenClaw Webhook 配置
- [ ] 事件接收与展示
- [ ] 统一任务视图

### Phase 4：手机指令
- [ ] 指令队列 API
- [ ] Claude Code 轮询机制
- [ ] 推送通知集成

---

## 七、立即可用的方案

**最快 5 分钟搞定远程访问：**

```bash
# 方案 1：Tailscale（推荐，安全）
brew install tailscale
sudo tailscale up
# 手机装 App，访问 http://<tailscale-ip>:3200

# 方案 2：Cloudflare Tunnel（无需安装 App）
brew install cloudflare/cloudflare/cloudflared
cloudflared tunnel --url http://localhost:3200
# 把输出的 URL 发到手机打开
```

**前提：确保 Companion Server 正在运行**
```bash
cd /Users/vinexio/claude-code-companion
npm run dev
```
