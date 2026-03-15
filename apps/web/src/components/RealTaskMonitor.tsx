'use client';

import { useEffect, useState } from 'react';

interface ToolCall {
  id: string;
  toolName: string;
  parameters: Record<string, unknown>;
  startTime: number;
  endTime?: number;
  status: 'pending' | 'running' | 'completed' | 'error';
  // Task 工具特有
  subagent?: string;
  description?: string;
}

interface ActiveSession {
  sessionId: string;
  startTime: number;
  toolCalls: ToolCall[];
  currentAgent: string | null;
  currentTask: string | null;
}

const AGENT_INFO: Record<string, { icon: string; color: string; desc: string }> = {
  'bash': { icon: '💻', color: 'text-purple-400', desc: 'Shell 命令执行' },
  'general-purpose': { icon: '🤖', color: 'text-blue-400', desc: '通用任务处理' },
  'explore': { icon: '🔍', color: 'text-cyan-400', desc: '代码库探索' },
  'plan': { icon: '📐', color: 'text-green-400', desc: '实现规划' },
  'claude-code-guide': { icon: '📖', color: 'text-yellow-400', desc: 'Claude Code 指南' },
  'statusline-setup': { icon: '⚙️', color: 'text-orange-400', desc: '状态栏配置' },
};

const TOOL_INFO: Record<string, { icon: string; color: string }> = {
  Read: { icon: '📄', color: 'text-blue-400' },
  Edit: { icon: '✏️', color: 'text-green-400' },
  Write: { icon: '📝', color: 'text-yellow-400' },
  Bash: { icon: '💻', color: 'text-purple-400' },
  Grep: { icon: '🔍', color: 'text-orange-400' },
  Glob: { icon: '📂', color: 'text-cyan-400' },
  Task: { icon: '🤖', color: 'text-pink-400' },
  WebFetch: { icon: '🌐', color: 'text-indigo-400' },
  WebSearch: { icon: '🔎', color: 'text-teal-400' },
  AskUserQuestion: { icon: '❓', color: 'text-amber-400' },
};

export function RealTaskMonitor() {
  const [activeTools, setActiveTools] = useState<ToolCall[]>([]);
  const [recentTools, setRecentTools] = useState<ToolCall[]>([]);
  const [subagents, setSubagents] = useState<string[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    // 动态确定 WebSocket URL
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const hostname = window.location.hostname;
    const wsUrl = `${wsProtocol}//${hostname}:3100/ws`;

    const ws = new WebSocket(wsUrl);

    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'tool_start') {
        const tool = data.payload as ToolCall;

        // 检测 Task 工具（启动 subagent）
        if (tool.toolName === 'Task' && tool.parameters?.subagent_type) {
          const agentName = tool.parameters.subagent_type as string;
          setSubagents(prev => [...prev, agentName]);
        }

        setActiveTools(prev => [...prev, tool]);
      }

      if (data.type === 'tool_end') {
        const tool = data.payload as ToolCall;
        setActiveTools(prev => prev.filter(t => t.id !== tool.id));
        setRecentTools(prev => [tool, ...prev].slice(0, 20));
      }
    };

    return () => ws.close();
  }, []);

  const formatTime = (ms: number) => {
    const now = Date.now();
    const diff = now - ms;
    if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    return new Date(ms).toLocaleTimeString();
  };

  const formatDuration = (start: number, end?: number) => {
    const ms = (end || Date.now()) - start;
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  return (
    <div className="h-full flex flex-col">
      {/* 连接状态 */}
      <div className="flex items-center gap-2 mb-4">
        <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`} />
        <span className="text-sm text-muted-foreground">
          {connected ? '已连接' : '未连接'}
        </span>
      </div>

      {/* 活跃的 Subagents */}
      {subagents.length > 0 && (
        <div className="mb-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
          <h3 className="text-sm font-medium text-yellow-400 mb-2">🤖 活跃的 Subagent</h3>
          <div className="flex flex-wrap gap-2">
            {subagents.map((agent, i) => (
              <div key={i} className="flex items-center gap-2 px-2 py-1 bg-secondary rounded">
                <span>{AGENT_INFO[agent]?.icon || '🤖'}</span>
                <span className={AGENT_INFO[agent]?.color || 'text-foreground'}>
                  {agent}
                </span>
                <span className="text-xs text-muted-foreground">
                  {AGENT_INFO[agent]?.desc || ''}
                </span>
                <span className="animate-pulse">●</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 正在执行的工具 */}
      {activeTools.length > 0 && (
        <div className="mb-4">
          <h3 className="text-sm font-medium text-muted-foreground mb-2">⚡ 正在执行</h3>
          <div className="space-y-2">
            {activeTools.map(tool => (
              <div key={tool.id} className="p-3 bg-primary/10 border border-primary/30 rounded-lg animate-pulse">
                <div className="flex items-center gap-3">
                  <span className="text-xl">
                    {TOOL_INFO[tool.toolName]?.icon || '🔧'}
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`font-medium ${TOOL_INFO[tool.toolName]?.color || ''}`}>
                        {tool.toolName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDuration(tool.startTime)}
                      </span>
                    </div>
                    {/* 显示关键参数 */}
                    <div className="mt-1 text-xs text-muted-foreground font-mono">
                      {tool.parameters?.file_path && (
                        <span>📁 {tool.parameters.file_path as string}</span>
                      )}
                      {tool.parameters?.command && (
                        <span>$ {tool.parameters.command as string}</span>
                      )}
                      {tool.parameters?.pattern && (
                        <span>🔍 {tool.parameters.pattern as string}</span>
                      )}
                      {tool.parameters?.subagent_type && (
                        <span>🤖 agent: {tool.parameters.subagent_type as string}</span>
                      )}
                      {tool.parameters?.description && (
                        <span>📝 {tool.parameters.description as string}</span>
                      )}
                    </div>
                  </div>
                  <span className="text-yellow-500 animate-pulse">Running...</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 最近完成的工具 */}
      <div className="flex-1 overflow-auto">
        <h3 className="text-sm font-medium text-muted-foreground mb-2">📋 最近完成</h3>
        <div className="space-y-1">
          {recentTools.map((tool, i) => (
            <div key={`${tool.id}-${i}`} className="flex items-center gap-2 p-2 bg-secondary/50 rounded text-sm">
              <span>{TOOL_INFO[tool.toolName]?.icon || '🔧'}</span>
              <span className={TOOL_INFO[tool.toolName]?.color || ''}>
                {tool.toolName}
              </span>
              <span className="flex-1 text-xs text-muted-foreground truncate font-mono">
                {tool.parameters?.file_path?.toString() ||
                 tool.parameters?.command?.toString() ||
                 tool.parameters?.pattern?.toString() ||
                 ''}
              </span>
              <span className="text-xs text-muted-foreground">
                {formatTime(tool.startTime)}
              </span>
              <span className="text-xs text-muted-foreground">
                {formatDuration(tool.startTime, tool.endTime)}
              </span>
            </div>
          ))}

          {recentTools.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              等待工具调用...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
