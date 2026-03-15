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
    serverUrl: 'localhost:3100',
    autoScroll: true,
    notifications: true
  });

  return (
    <div className="absolute top-12 right-2 w-64 bg-gray-800 rounded-lg shadow-xl border border-gray-600 z-50">
      <div className="p-3 border-b border-gray-700">
        <h3 className="text-white font-medium">设置</h3>
      </div>
      <div className="p-3 space-y-3">
        <div>
          <label className="text-xs text-gray-400">服务器地址</label>
          <input
            type="text"
            value={settings.serverUrl}
            onChange={(e) => setSettings({ ...settings, serverUrl: e.target.value })}
            className="w-full mt-1 px-2 py-1.5 bg-gray-700 text-white text-sm rounded border border-gray-600"
          />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-300">自动滚动</span>
          <button
            onClick={() => setSettings({ ...settings, autoScroll: !settings.autoScroll })}
            className={`w-10 h-5 rounded-full ${settings.autoScroll ? 'bg-blue-600' : 'bg-gray-600'}`}
          >
            <span className={`block w-4 h-4 rounded-full bg-white transform transition-transform ${settings.autoScroll ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-300">通知</span>
          <button
            onClick={() => setSettings({ ...settings, notifications: !settings.notifications })}
            className={`w-10 h-5 rounded-full ${settings.notifications ? 'bg-blue-600' : 'bg-gray-600'}`}
          >
            <span className={`block w-4 h-4 rounded-full bg-white transform transition-transform ${settings.notifications ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </div>
      </div>
      <div className="p-3 border-t border-gray-700">
        <button onClick={onClose} className="w-full py-1.5 bg-gray-700 text-gray-300 rounded text-sm hover:bg-gray-600">
          关闭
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
