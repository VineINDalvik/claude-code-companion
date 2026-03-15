'use client';

import { useState, useEffect } from 'react';

interface Settings {
  model: string;
  permissionMode: string;
  cwd: string;
  apiKeySource: string;
  mcpServers: { name: string; status: string }[];
}

const AVAILABLE_MODELS = [
  { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4 (Default)' },
  { id: 'claude-opus-4-20250514', name: 'Claude Opus 4' },
  { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
  { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku' },
];

export function SettingsPanel() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const protocol = window.location.protocol;
      const hostname = window.location.hostname;
      const res = await fetch(`${protocol}//${hostname}:3100/api/settings`);
      const data = await res.json();
      setSettings(data);
    } catch (err) {
      console.error('Failed to load settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const protocol = window.location.protocol;
      const hostname = window.location.hostname;
      const res = await fetch(`${protocol}//${hostname}:3100/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });
      const data = await res.json();
      if (data.success) {
        setMessage('设置已保存！');
        setTimeout(() => setMessage(null), 3000);
      }
    } catch (err) {
      setMessage('保存失败');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-4">加载设置中...</div>;
  }

  return (
    <div className="p-4 space-y-6">
      <h2 className="text-xl font-semibold">⚙️ Claude Code 设置</h2>

      {message && (
        <div className="p-3 bg-green-500/20 text-green-400 rounded">
          {message}
        </div>
      )}

      {/* 模型选择 */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">模型</label>
        <select
          value={settings?.model || ''}
          onChange={(e) => setSettings({ ...settings!, model: e.target.value })}
          className="w-full p-2 bg-secondary rounded border border-border"
        >
          {AVAILABLE_MODELS.map(model => (
            <option key={model.id} value={model.id}>{model.name}</option>
          ))}
        </select>
      </div>

      {/* 权限模式 */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">权限模式</label>
        <select
          value={settings?.permissionMode || 'default'}
          onChange={(e) => setSettings({ ...settings!, permissionMode: e.target.value })}
          className="w-full p-2 bg-secondary rounded border border-border"
        >
          <option value="default">默认</option>
          <option value="accept-all">自动接受所有</option>
          <option value="plan">规划模式</option>
        </select>
      </div>

      {/* 工作目录 */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">工作目录</label>
        <input
          type="text"
          value={settings?.cwd || ''}
          onChange={(e) => setSettings({ ...settings!, cwd: e.target.value })}
          className="w-full p-2 bg-secondary rounded border border-border"
        />
      </div>

      {/* MCP 服务器状态 */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">MCP 服务器</label>
        <div className="space-y-2">
          {settings?.mcpServers?.map(server => (
            <div key={server.name} className="flex items-center gap-2 p-2 bg-secondary/50 rounded">
              <span className={`w-2 h-2 rounded-full ${server.status === 'connected' ? 'bg-green-500' : 'bg-red-500'}`} />
              <span>{server.name}</span>
              <span className="text-xs text-muted-foreground">{server.status}</span>
            </div>
          ))}
        </div>
      </div>

      {/* API Key 来源 */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">API Key 来源</label>
        <div className="p-2 bg-secondary/50 rounded text-sm">
          {settings?.apiKeySource || '未配置'}
        </div>
      </div>

      {/* 保存按钮 */}
      <button
        onClick={saveSettings}
        disabled={saving}
        className="w-full py-2 bg-primary text-primary-foreground rounded disabled:opacity-50"
      >
        {saving ? '保存中...' : '保存设置'}
      </button>
    </div>
  );
}
