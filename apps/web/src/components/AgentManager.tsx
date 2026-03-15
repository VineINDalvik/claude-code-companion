'use client';

import { useState, useEffect } from 'react';
import { TemplateMarket } from './TemplateMarket';

interface Agent {
  id: string;
  name: string;
  description: string;
  systemPrompt?: string;
  tools: string[];
  avatar: string;
  color: string;
  type: 'agent';
  isBuiltin?: boolean;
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

const AVATARS = ['🤖', '🧠', '👾', '🎮', '🔬', '📊', '🚀', '⚡', '🎯', '💡', '🦾', '🔧'];
const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#0ea5e9', '#f59e0b'];

export function AgentManager() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const emptyAgent: Partial<Agent> = {
    name: '',
    description: '',
    systemPrompt: '',
    tools: ['Read', 'Bash'],
    avatar: '🤖',
    color: '#6366f1'
  };

  const [formData, setFormData] = useState<Partial<Agent>>(emptyAgent);
  const [saving, setSaving] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);

  const loadAgents = async () => {
    setLoading(true);
    try {
      const hostname = window.location.hostname;
      const res = await fetch(`http://${hostname}:3100/api/agents`);
      const data = await res.json();
      setAgents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load agents:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAgents();
  }, []);

  const saveAgent = async () => {
    if (!formData.name?.trim()) {
      setMessage('请输入名称');
      return;
    }

    setSaving(true);
    try {
      const hostname = window.location.hostname;

      if (editingAgent && !editingAgent.isBuiltin) {
        await fetch(`http://${hostname}:3100/api/agents/${editingAgent.id}`, { method: 'DELETE' });
      }

      const res = await fetch(`http://${hostname}:3100/api/agents/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (data.success) {
        setMessage(editingAgent ? '已更新！' : '创建成功！');
        setFormData(emptyAgent);
        setEditingAgent(null);
        setShowEditor(false);
        loadAgents();
      } else {
        setMessage(data.error || '操作失败');
      }
    } catch (err) {
      setMessage('操作失败');
    } finally {
      setSaving(false);
    }
    setTimeout(() => setMessage(null), 3000);
  };

  const deleteAgent = async (agent: Agent) => {
    if (agent.isBuiltin) {
      setMessage('内置 Agent 不能删除');
      setTimeout(() => setMessage(null), 3000);
      return;
    }

    if (!confirm(`确定删除 "${agent.name}"？`)) return;

    try {
      const hostname = window.location.hostname;
      const res = await fetch(`http://${hostname}:3100/api/agents/${agent.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setMessage('已删除');
        loadAgents();
      } else {
        setMessage('删除失败');
      }
    } catch (err) {
      setMessage('删除失败');
    }
    setTimeout(() => setMessage(null), 3000);
  };

  const editAgent = (agent: Agent) => {
    setEditingAgent(agent);
    setFormData({
      name: agent.name,
      description: agent.description,
      systemPrompt: agent.systemPrompt,
      tools: agent.tools,
      avatar: agent.avatar,
      color: agent.color
    });
    setShowEditor(true);
  };

  const copyUsage = (agent: Agent) => {
    const usage = `使用 Task 工具启动 ${agent.name}:\n\nTask: "你的任务描述"\n使用 agent: ${agent.id}`;
    navigator.clipboard.writeText(usage);
    setCopiedId(agent.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleTool = (toolId: string) => {
    setFormData(prev => ({
      ...prev,
      tools: prev.tools?.includes(toolId)
        ? prev.tools.filter(t => t !== toolId)
        : [...(prev.tools || []), toolId]
    }));
  };

  const filteredAgents = agents.filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {message && (
        <div className={`mx-3 mt-2 p-2 rounded text-sm text-center ${
          message.includes('成功') || message.includes('更新') || message.includes('删除') || message.includes('已')
            ? 'bg-green-600 text-white'
            : 'bg-red-600 text-white'
        }`}>
          {message}
        </div>
      )}

      {/* 搜索栏 */}
      <div className="p-3 border-b border-gray-700">
        <div className="flex gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索 Agent..."
            className="flex-1 px-3 py-2 bg-gray-800 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none text-sm"
          />
          <button
            onClick={() => setShowTemplates(!showTemplates)}
            className={`px-3 py-2 rounded text-sm font-medium ${showTemplates ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
          >
            📦 模板
          </button>
          <button
            onClick={() => {
              setEditingAgent(null);
              setFormData(emptyAgent);
              setShowEditor(true);
              setShowTemplates(false);
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700"
          >
            + 新建
          </button>
        </div>
      </div>

      {/* 编辑器 */}
      {showTemplates ? (
        <TemplateMarket
          filterType="agent"
          onSelect={(template) => {
            if (template.type === 'agent') {
              loadAgents();
            }
          }}
        />
      ) : showEditor ? (
        <div className="flex-1 overflow-auto p-3 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">
              {editingAgent ? '编辑 Agent' : '创建 Agent'}
            </h3>
            <button onClick={() => { setShowEditor(false); setEditingAgent(null); }} className="text-gray-400 hover:text-white text-xl">✕</button>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">名称 *</label>
            <input
              type="text"
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="例如：代码审查助手"
              className="w-full px-3 py-2 bg-gray-800 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">描述</label>
            <textarea
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="这个 Agent 做什么？"
              className="w-full px-3 py-2 bg-gray-800 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none text-sm"
              rows={2}
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">系统提示词</label>
            <textarea
              value={formData.systemPrompt || ''}
              onChange={(e) => setFormData({ ...formData, systemPrompt: e.target.value })}
              placeholder="给 Agent 的指令..."
              className="w-full px-3 py-2 bg-gray-800 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none text-sm font-mono"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">头像</label>
            <div className="flex flex-wrap gap-1">
              {AVATARS.map(av => (
                <button key={av} onClick={() => setFormData({ ...formData, avatar: av })}
                  className={`w-8 h-8 text-base rounded ${formData.avatar === av ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'}`}>
                  {av}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">颜色</label>
            <div className="flex flex-wrap gap-1">
              {COLORS.map(color => (
                <button key={color} onClick={() => setFormData({ ...formData, color })}
                  className={`w-7 h-7 rounded ${formData.color === color ? 'ring-2 ring-white' : ''}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">可用工具</label>
            <div className="grid grid-cols-3 gap-1">
              {AVAILABLE_TOOLS.map(tool => (
                <button key={tool.id} onClick={() => toggleTool(tool.id)}
                  className={`flex items-center gap-1 p-1.5 rounded text-xs ${
                    formData.tools?.includes(tool.id) ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}>
                  <span>{tool.icon}</span>
                  <span>{tool.id}</span>
                </button>
              ))}
            </div>
          </div>

          <button onClick={saveAgent} disabled={saving || !formData.name?.trim()}
            className="w-full py-2 bg-green-600 text-white rounded font-medium hover:bg-green-700 disabled:opacity-50 disabled:bg-gray-600 text-sm">
            {saving ? '保存中...' : (editingAgent ? '更新' : '创建')}
          </button>
        </div>
      ) : (
        <div className="flex-1 overflow-auto p-2 space-y-2">
          {loading ? (
            <div className="text-center text-gray-400 py-8">加载中...</div>
          ) : filteredAgents.length === 0 ? (
            <div className="text-center text-gray-400 py-8">暂无数据</div>
          ) : (
            filteredAgents.map(agent => (
              <div key={agent.id} className="p-3 bg-gray-800 rounded border border-gray-700">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded flex items-center justify-center text-xl flex-shrink-0"
                    style={{ backgroundColor: agent.color || '#6366f1' }}>
                    {agent.avatar || '🤖'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white text-sm">{agent.name}</span>
                      {agent.isBuiltin && <span className="text-xs bg-gray-600 text-gray-300 px-1.5 py-0.5 rounded">内置</span>}
                    </div>
                    <p className="text-xs text-gray-400 mt-1 line-clamp-2">{agent.description}</p>

                    {/* 使用说明 */}
                    <div className="mt-2 p-2 bg-gray-900 rounded text-xs">
                      <div className="text-gray-500 mb-1">使用方式：</div>
                      <code className="text-green-400">Task: "任务" → agent: {agent.id}</code>
                    </div>

                    {/* 工具标签 */}
                    {agent.tools && agent.tools.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {agent.tools.slice(0, 5).map(tool => (
                          <span key={tool} className="text-xs bg-gray-700 text-gray-300 px-1.5 py-0.5 rounded">{tool}</span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 操作按钮 */}
                  <div className="flex flex-col gap-1">
                    <button onClick={() => copyUsage(agent)}
                      className={`p-1.5 rounded text-sm ${copiedId === agent.id ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>
                      {copiedId === agent.id ? '✓' : '📋'}
                    </button>
                    <button onClick={() => editAgent(agent)}
                      className="p-1.5 rounded text-sm bg-gray-700 text-gray-300 hover:bg-gray-600">✏️</button>
                    {!agent.isBuiltin && (
                      <button onClick={() => deleteAgent(agent)}
                        className="p-1.5 rounded text-sm bg-gray-700 text-gray-300 hover:bg-red-600 hover:text-white">🗑️</button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
