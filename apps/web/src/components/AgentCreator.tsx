'use client';

import { useState } from 'react';

interface Agent {
  id: string;
  name: string;
  description: string;
  systemPrompt?: string;
  tools: string[];
  avatar: string;
  color: string;
}

const AVAILABLE_TOOLS = [
  { id: 'Read', icon: '📄', desc: '读取文件' },
  { id: 'Edit', icon: '✏️', desc: '编辑文件' },
  { id: 'Write', icon: '📝', desc: '写入文件' },
  { id: 'Bash', icon: '💻', desc: '执行命令' },
  { id: 'Grep', icon: '🔍', desc: '搜索代码' },
  { id: 'Glob', icon: '📂', desc: '查找文件' },
  { id: 'WebFetch', icon: '🌐', desc: '获取网页' },
  { id: 'WebSearch', icon: '🔎', desc: '网络搜索' },
  { id: 'Task', icon: '🤖', desc: '启动子任务' },
];

const AVATARS = ['🤖', '🧠', '👾', '🎮', '🔬', '📊', '🚀', '⚡', '🎯', '💡'];
const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#0ea5e9', '#6366f1'];

export function AgentCreator() {
  const [agent, setAgent] = useState<Partial<Agent>>({
    name: '',
    description: '',
    systemPrompt: '',
    tools: ['Read', 'Bash'],
    avatar: '🤖',
    color: '#6366f1'
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const toggleTool = (toolId: string) => {
    setAgent(prev => ({
      ...prev,
      tools: prev.tools?.includes(toolId)
        ? prev.tools.filter(t => t !== toolId)
        : [...(prev.tools || []), toolId]
    }));
  };

  const saveAgent = async () => {
    if (!agent.name?.trim()) {
      setMessage('请输入 Agent 名称');
      return;
    }

    setSaving(true);
    try {
      const protocol = window.location.protocol;
      const hostname = window.location.hostname;
      const res = await fetch(`${protocol}//${hostname}:3100/api/agents/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(agent)
      });
      const data = await res.json();
      if (data.success) {
        setMessage('Agent 创建成功！');
        setAgent({
          name: '',
          description: '',
          systemPrompt: '',
          tools: ['Read', 'Bash'],
          avatar: '🤖',
          color: '#6366f1'
        });
      } else {
        setMessage(data.error || '创建失败');
      }
    } catch (err) {
      setMessage('创建失败');
    } finally {
      setSaving(false);
    }
    setTimeout(() => setMessage(null), 3000);
  };

  return (
    <div className="p-4 space-y-6">
      <h2 className="text-xl font-semibold">🤖 创建新 Agent</h2>

      {message && (
        <div className={`p-3 rounded ${message.includes('成功') ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
          {message}
        </div>
      )}

      {/* 名称 */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">名称 *</label>
        <input
          type="text"
          value={agent.name || ''}
          onChange={(e) => setAgent({ ...agent, name: e.target.value })}
          placeholder="例如：代码审查助手"
          className="w-full p-2 bg-secondary rounded border border-border"
        />
      </div>

      {/* 描述 */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">描述</label>
        <textarea
          value={agent.description || ''}
          onChange={(e) => setAgent({ ...agent, description: e.target.value })}
          placeholder="这个 Agent 做什么？"
          className="w-full p-2 bg-secondary rounded border border-border"
          rows={2}
        />
      </div>

      {/* 系统提示词 */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">系统提示词</label>
        <textarea
          value={agent.systemPrompt || ''}
          onChange={(e) => setAgent({ ...agent, systemPrompt: e.target.value })}
          placeholder="给 Agent 的指令..."
          className="w-full p-2 bg-secondary rounded border border-border font-mono text-sm"
          rows={4}
        />
      </div>

      {/* 头像选择 */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">头像</label>
        <div className="flex flex-wrap gap-2">
          {AVATARS.map(av => (
            <button
              key={av}
              onClick={() => setAgent({ ...agent, avatar: av })}
              className={`w-10 h-10 text-xl rounded ${
                agent.avatar === av ? 'bg-primary text-primary-foreground' : 'bg-secondary'
              }`}
            >
              {av}
            </button>
          ))}
        </div>
      </div>

      {/* 颜色选择 */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">颜色</label>
        <div className="flex flex-wrap gap-2">
          {COLORS.map(color => (
            <button
              key={color}
              onClick={() => setAgent({ ...agent, color })}
              className={`w-8 h-8 rounded ${
                agent.color === color ? 'ring-2 ring-white' : ''
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      {/* 工具选择 */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">可用工具</label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {AVAILABLE_TOOLS.map(tool => (
            <button
              key={tool.id}
              onClick={() => toggleTool(tool.id)}
              className={`flex items-center gap-2 p-2 rounded text-left ${
                agent.tools?.includes(tool.id)
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary'
              }`}
            >
              <span>{tool.icon}</span>
              <div className="flex-1">
                <div className="text-sm font-medium">{tool.id}</div>
                <div className="text-xs opacity-70">{tool.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 创建按钮 */}
      <button
        onClick={saveAgent}
        disabled={saving || !agent.name?.trim()}
        className="w-full py-2 bg-primary text-primary-foreground rounded disabled:opacity-50"
      >
        {saving ? '创建中...' : '创建 Agent'}
      </button>
    </div>
  );
}
