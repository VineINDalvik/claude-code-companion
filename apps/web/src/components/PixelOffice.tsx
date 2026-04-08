'use client';

import { useState, useEffect } from 'react';
import { useCompanionStore } from '@/lib/store';

// 工具图标映射
const TOOL_ICONS: Record<string, string> = {
  Read: '📖',
  Edit: '✏️',
  Write: '📝',
  Bash: '💻',
  Grep: '🔍',
  Glob: '📂',
  WebFetch: '🌐',
  WebSearch: '🔎',
  Task: '🤖',
  Skill: '⚡',
  default: '⚙️'
};

// 工具颜色映射
const TOOL_COLORS: Record<string, string> = {
  Read: '#3B82F6',
  Edit: '#F59E0B',
  Write: '#10B981',
  Bash: '#EF4444',
  Grep: '#8B5CF6',
  Glob: '#EC4899',
  WebFetch: '#06B6D4',
  WebSearch: '#6366F1',
  Task: '#F97316',
  default: '#6B7280'
};

// 设置面板组件
function SettingsDropdown({ onClose }: { onClose: () => void }) {
  const [settings, setSettings] = useState({
    model: 'claude-sonnet-4-20250514',
    permissionMode: 'accept-all',
    cwd: '/Users/vinexio',
    anthropicApiKey: '',
    baseUrl: '',
    githubToken: '',
    autoScroll: true,
    notifications: true
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // 加载设置
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const hostname = window.location.hostname;
        const res = await fetch(`http://${hostname}:3100/api/settings`);
        const data = await res.json();
        setSettings(prev => ({
          ...prev,
          model: data.model || prev.model,
          permissionMode: data.permissionMode || prev.permissionMode,
          cwd: data.cwd || prev.cwd,
          anthropicApiKey: data.anthropicApiKey || prev.anthropicApiKey,
          baseUrl: data.baseUrl || prev.baseUrl,
          githubToken: data.githubToken || prev.githubToken
        }));
      } catch (err) {
        console.error('Failed to load settings:', err);
      }
    };
    loadSettings();
  }, []);

  const saveSettings = async () => {
    setSaving(true);
    try {
      const hostname = window.location.hostname;
      const res = await fetch(`http://${hostname}:3100/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });
      const data = await res.json();
      if (data.success) {
        setMessage('已保存');
        setTimeout(() => setMessage(null), 2000);
      }
    } catch (err) {
      setMessage('保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="absolute top-12 right-2 w-80 max-h-[85vh] overflow-auto bg-gray-800 rounded-lg shadow-xl border border-gray-600 z-50">
      <div className="p-3 border-b border-gray-700 flex items-center justify-between sticky top-0 bg-gray-800">
        <h3 className="text-white font-medium">⚙️ 设置</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-white text-sm">✕</button>
      </div>

      {message && (
        <div className="mx-3 mt-2 p-2 bg-green-600/30 text-green-400 rounded text-xs text-center">
          {message}
        </div>
      )}

      <div className="p-3 space-y-4">
        {/* 模型选择 */}
        <div>
          <label className="text-xs text-gray-400">模型</label>
          <select
            value={settings.model}
            onChange={(e) => setSettings({ ...settings, model: e.target.value })}
            className="w-full mt-1 px-2 py-1.5 bg-gray-700 text-white text-sm rounded border border-gray-600"
          >
            <option value="claude-sonnet-4-20250514">Claude Sonnet 4</option>
            <option value="claude-opus-4-20250514">Claude Opus 4</option>
            <option value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet</option>
            <option value="claude-3-5-haiku-20241022">Claude 3.5 Haiku</option>
            <option value="pub-glm-5">GLM-5 (Custom)</option>
          </select>
        </div>

        {/* API Key */}
        <div>
          <label className="text-xs text-gray-400">Anthropic API Key</label>
          <input
            type="password"
            value={settings.anthropicApiKey}
            onChange={(e) => setSettings({ ...settings, anthropicApiKey: e.target.value })}
            placeholder="sk-ant-..."
            className="w-full mt-1 px-2 py-1.5 bg-gray-700 text-white text-sm rounded border border-gray-600"
          />
        </div>

        {/* Base URL */}
        <div>
          <label className="text-xs text-gray-400">API Base URL (可选)</label>
          <input
            type="text"
            value={settings.baseUrl}
            onChange={(e) => setSettings({ ...settings, baseUrl: e.target.value })}
            placeholder="https://api.anthropic.com"
            className="w-full mt-1 px-2 py-1.5 bg-gray-700 text-white text-sm rounded border border-gray-600"
          />
        </div>

        {/* GitHub Token */}
        <div>
          <label className="text-xs text-gray-400">GitHub Token (社区源同步用)</label>
          <input
            type="password"
            value={settings.githubToken}
            onChange={(e) => setSettings({ ...settings, githubToken: e.target.value })}
            placeholder="ghp_..."
            className="w-full mt-1 px-2 py-1.5 bg-gray-700 text-white text-sm rounded border border-gray-600"
          />
          <p className="text-[10px] text-gray-500 mt-1">用于避免 GitHub API 限流</p>
        </div>

        {/* 权限模式 */}
        <div>
          <label className="text-xs text-gray-400">权限模式</label>
          <select
            value={settings.permissionMode}
            onChange={(e) => setSettings({ ...settings, permissionMode: e.target.value })}
            className="w-full mt-1 px-2 py-1.5 bg-gray-700 text-white text-sm rounded border border-gray-600"
          >
            <option value="default">默认 (每次询问)</option>
            <option value="accept-all">自动接受所有</option>
            <option value="plan">规划模式</option>
          </select>
        </div>

        {/* 工作目录 */}
        <div>
          <label className="text-xs text-gray-400">默认工作目录</label>
          <input
            type="text"
            value={settings.cwd}
            onChange={(e) => setSettings({ ...settings, cwd: e.target.value })}
            className="w-full mt-1 px-2 py-1.5 bg-gray-700 text-white text-sm rounded border border-gray-600"
          />
        </div>

        {/* 开关选项 */}
        <div className="flex items-center justify-between py-1">
          <span className="text-sm text-gray-300">自动滚动 Terminal</span>
          <button
            onClick={() => setSettings({ ...settings, autoScroll: !settings.autoScroll })}
            className={`w-10 h-5 rounded-full ${settings.autoScroll ? 'bg-blue-600' : 'bg-gray-600'}`}
          >
            <span className={`block w-4 h-4 rounded-full bg-white transform transition-transform ${settings.autoScroll ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-sm text-gray-300">任务通知</span>
          <button
            onClick={() => setSettings({ ...settings, notifications: !settings.notifications })}
            className={`w-10 h-5 rounded-full ${settings.notifications ? 'bg-blue-600' : 'bg-gray-600'}`}
          >
            <span className={`block w-4 h-4 rounded-full bg-white transform transition-transform ${settings.notifications ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </div>
      </div>

      <div className="p-3 border-t border-gray-700 sticky bottom-0 bg-gray-800">
        <button
          onClick={saveSettings}
          disabled={saving}
          className="w-full py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? '保存中...' : '保存设置'}
        </button>
      </div>
    </div>
  );
}

export function PixelOffice() {
  const { currentTool, toolExecutions, characterState } = useCompanionStore();
  const [showSettings, setShowSettings] = useState(false);
  const [activeAgent, setActiveAgent] = useState<string | null>(null);
  const [activeSkill, setActiveSkill] = useState<string | null>(null);

  // 解析当前执行的 Agent/Skill
  useEffect(() => {
    if (currentTool) {
      // 检查是否是 Skill 调用
      if (currentTool.tool === 'Skill') {
        const skillName = currentTool.input?.skill;
        setActiveSkill(skillName || null);
        setActiveAgent(null);
      }
      // 检查是否是 Agent 调用 (Task)
      else if (currentTool.tool === 'Task') {
        const agentType = currentTool.input?.subagent_type;
        setActiveAgent(agentType || null);
        setActiveSkill(null);
      }
      // 普通工具调用
      else {
        setActiveAgent(null);
        setActiveSkill(null);
      }
    }
  }, [currentTool]);

  // 格式化时间
  const formatDuration = (startTime: number) => {
    const seconds = Math.floor((Date.now() - startTime) / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}m ${secs}s`;
  };

  // 获取任务描述
  const getTaskDescription = () => {
    if (activeSkill) {
      return `正在执行 Skill: ${activeSkill}`;
    }
    if (activeAgent) {
      return `Agent ${activeAgent} 正在工作`;
    }
    if (currentTool) {
      // 从工具参数中提取关键信息
      const input = currentTool.input || {};
      if (input.file_path) {
        return `正在${currentTool.tool === 'Read' ? '读取' : currentTool.tool === 'Edit' ? '编辑' : '处理'}: ${input.file_path.split('/').pop()}`;
      }
      if (input.command) {
        return `执行命令: ${input.command.slice(0, 30)}...`;
      }
      if (input.prompt) {
        return input.prompt.slice(0, 50) + '...';
      }
      return `正在执行 ${currentTool.tool}`;
    }
    return '等待任务...';
  };

  return (
    <div className="w-full h-full bg-gray-900 flex flex-col overflow-hidden">
      {/* 顶部状态栏 */}
      <div className="flex-shrink-0 px-4 py-3 bg-gray-800 border-b border-gray-700 relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className={`w-3 h-3 rounded-full ${
              characterState === 'WORKING' ? 'bg-green-500 animate-pulse' :
              characterState === 'WAITING' ? 'bg-yellow-500' : 'bg-gray-500'
            }`} />
            <div>
              <span className="text-white font-medium">
                {characterState === 'WORKING' ? '正在执行任务' :
                 characterState === 'WAITING' ? '等待用户输入' : '空闲中'}
              </span>
              {currentTool && (
                <p className="text-xs text-gray-400 mt-0.5">{getTaskDescription()}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">
              {toolExecutions.length} 个工具
            </span>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded"
            >
              ⚙️
            </button>
          </div>
        </div>

        {/* 设置下拉面板 */}
        {showSettings && (
          <SettingsDropdown onClose={() => setShowSettings(false)} />
        )}
      </div>

      {/* 当前正在执行的任务 - 大卡片 */}
      {currentTool ? (
        <div className="flex-shrink-0 p-3 md:p-4 border-b border-gray-700">
          <div
            className="bg-gray-800 rounded-lg border-2 animate-pulse overflow-hidden"
            style={{ borderColor: TOOL_COLORS[currentTool.tool] || TOOL_COLORS.default }}
          >
            {/* Agent/Skill 指示器 */}
            {(activeAgent || activeSkill) && (
              <div className={`px-3 py-1.5 text-xs font-medium ${
                activeAgent ? 'bg-blue-600' : 'bg-purple-600'
              } text-white`}>
                {activeAgent ? `🤖 Agent: ${activeAgent}` : `⚡ Skill: ${activeSkill}`}
              </div>
            )}

            <div className="p-3 md:p-4">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-2xl md:text-3xl">{TOOL_ICONS[currentTool.tool] || '⚙️'}</span>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg md:text-xl font-bold text-white">{currentTool.tool}</h3>
                  <p className="text-xs md:text-sm text-gray-400 truncate">{getTaskDescription()}</p>
                </div>
              </div>

              {/* 输入参数 */}
              {currentTool.input && Object.keys(currentTool.input).length > 0 && (
                <div className="mt-2">
                  <span className="text-[10px] md:text-xs text-gray-500">参数</span>
                  <div className="mt-1 p-2 bg-gray-900 rounded text-[10px] md:text-xs font-mono text-gray-300 overflow-auto max-h-20 md:max-h-24">
                    {Object.entries(currentTool.input).slice(0, 4).map(([key, value]) => (
                      <div key={key} className="flex gap-2">
                        <span className="text-blue-400 flex-shrink-0">{key}:</span>
                        <span className="text-gray-300 truncate">
                          {typeof value === 'string' ? value.slice(0, 60) : JSON.stringify(value).slice(0, 60)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-shrink-0 p-3 md:p-4 border-b border-gray-700">
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-4 md:p-8 text-center">
            <span className="text-3xl md:text-4xl">😴</span>
            <p className="text-gray-400 mt-2 text-sm md:text-base">等待新任务...</p>
            <p className="text-gray-600 text-xs mt-1">和 Claude Code 对话开始工作</p>
          </div>
        </div>
      )}

      {/* 工具执行历史 */}
      <div className="flex-1 overflow-auto p-2 md:p-4">
        <h4 className="text-xs md:text-sm text-gray-500 mb-2">执行历史</h4>
        <div className="space-y-1 md:space-y-2">
          {toolExecutions.length === 0 ? (
            <p className="text-gray-600 text-xs md:text-sm">暂无执行记录</p>
          ) : (
            [...toolExecutions].reverse().map((exec, i) => (
              <div
                key={exec.id || i}
                className="flex items-center gap-2 md:gap-3 p-2 md:p-3 bg-gray-800 rounded-lg border border-gray-700"
              >
                <span className="text-base md:text-xl">{TOOL_ICONS[exec.tool] || '⚙️'}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1 md:gap-2">
                    <span className="font-medium text-white text-xs md:text-base">{exec.tool}</span>
                    <span className={`text-[10px] md:text-xs px-1.5 md:px-2 py-0.5 rounded ${
                      exec.status === 'running' ? 'bg-yellow-600' :
                      exec.status === 'completed' ? 'bg-green-600' : 'bg-red-600'
                    } text-white`}>
                      {exec.status}
                    </span>
                  </div>
                  {exec.input && Object.keys(exec.input).length > 0 && (
                    <p className="text-[10px] md:text-xs text-gray-500 truncate mt-0.5 md:mt-1">
                      {Object.entries(exec.input).slice(0, 1).map(([k, v]) =>
                        `${k}: ${typeof v === 'string' ? v.slice(0, 20) : '...'}`
                      ).join('')}
                    </p>
                  )}
                </div>
                <span className="text-[10px] md:text-xs text-gray-500">
                  {formatDuration(exec.startTime)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
