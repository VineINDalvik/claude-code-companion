'use client';

import { useCompanionStore } from '@/lib/store';
import { useMemo } from 'react';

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
};

export function TasksPage() {
  const { recentTools, stateHistory } = useCompanionStore();

  const stats = useMemo(() => {
    const toolCounts: Record<string, number> = {};
    recentTools.forEach(tool => {
      toolCounts[tool.toolName] = (toolCounts[tool.toolName] || 0) + 1;
    });
    return Object.entries(toolCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [recentTools]);

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  const formatDuration = (start: number, end?: number) => {
    const ms = (end || Date.now()) - start;
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <h3 className="text-sm text-muted-foreground mb-2">Total Tool Calls</h3>
          <p className="text-3xl font-bold">{recentTools.length}</p>
        </div>
        <div className="card">
          <h3 className="text-sm text-muted-foreground mb-2">State Changes</h3>
          <p className="text-3xl font-bold">{stateHistory.length}</p>
        </div>
        <div className="card">
          <h3 className="text-sm text-muted-foreground mb-2">Most Used Tool</h3>
          <p className="text-3xl font-bold">
            {stats[0]?.[0] || '-'}
          </p>
        </div>
      </div>

      {/* Tool Usage Chart */}
      <div className="card">
        <h3 className="text-sm font-medium text-muted-foreground mb-4">Tool Usage</h3>
        <div className="space-y-2">
          {stats.map(([toolName, count]) => (
            <div key={toolName} className="flex items-center gap-4">
              <span className="text-lg">
                {TOOL_INFO[toolName]?.icon || '🔧'}
              </span>
              <span className={`w-24 ${TOOL_INFO[toolName]?.color || 'text-foreground'}`}>
                {toolName}
              </span>
              <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary"
                  style={{ width: `${(count / (stats[0]?.[1] || 1)) * 100}%` }}
                />
              </div>
              <span className="text-sm text-muted-foreground w-12 text-right">
                {count}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Tools */}
      <div className="card">
        <h3 className="text-sm font-medium text-muted-foreground mb-4">Recent Tool Calls</h3>
        <div className="space-y-2 max-h-96 overflow-auto">
          {recentTools.map((tool, index) => (
            <div
              key={`${tool.id}-${index}`}
              className="flex items-center gap-3 p-2 bg-secondary/50 rounded"
            >
              <span className="text-lg">
                {TOOL_INFO[tool.toolName]?.icon || '🔧'}
              </span>
              <div className="flex-1 min-w-0">
                <span className={`font-medium ${TOOL_INFO[tool.toolName]?.color || ''}`}>
                  {tool.toolName}
                </span>
                {tool.parameters?.file_path && (
                  <span className="ml-2 text-sm text-muted-foreground truncate">
                    {tool.parameters.file_path as string}
                  </span>
                )}
              </div>
              <span className="text-xs text-muted-foreground">
                {formatTime(tool.startTime)}
              </span>
              <span className="text-xs text-muted-foreground">
                {formatDuration(tool.startTime, tool.endTime)}
              </span>
            </div>
          ))}

          {recentTools.length === 0 && (
            <div className="text-center text-muted-foreground py-4">
              No recent tool calls
            </div>
          )}
        </div>
      </div>

      {/* State History */}
      <div className="card">
        <h3 className="text-sm font-medium text-muted-foreground mb-4">State History</h3>
        <div className="flex flex-wrap gap-2">
          {stateHistory.slice(-20).map((entry, index) => (
            <div
              key={index}
              className={`px-2 py-1 rounded text-xs ${
                entry.state === 'IDLE' ? 'bg-green-500/20 text-green-400' :
                entry.state === 'WORKING' ? 'bg-yellow-500/20 text-yellow-400' :
                'bg-blue-500/20 text-blue-400'
              }`}
            >
              {entry.state}
              {entry.reason && <span className="opacity-60 ml-1">({entry.reason})</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
