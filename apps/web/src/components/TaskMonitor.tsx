'use client';

import { useState, useEffect } from 'react';
import type { ToolCall } from '@claude-companion/shared';

interface TaskMonitorProps {
  currentTool: ToolCall | null;
}

// Tool icons/names mapping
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

export function TaskMonitor({ currentTool }: TaskMonitorProps) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!currentTool) {
      setElapsed(0);
      return;
    }

    const interval = setInterval(() => {
      setElapsed(Date.now() - currentTool.startTime);
    }, 100);

    return () => clearInterval(interval);
  }, [currentTool]);

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  const truncatePath = (path: string, maxLength = 50) => {
    if (path.length <= maxLength) return path;
    return '...' + path.slice(-maxLength + 3);
  };

  return (
    <div className="card h-full">
      <h2 className="text-sm font-medium text-muted-foreground mb-4">Task Monitor</h2>

      {currentTool ? (
        <div className="space-y-4">
          {/* Current Tool */}
          <div className="bg-secondary/50 rounded-lg p-4 border border-primary/20">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-2xl">
                {TOOL_INFO[currentTool.toolName]?.icon || '🔧'}
              </span>
              <div>
                <h3 className={`font-medium ${TOOL_INFO[currentTool.toolName]?.color || 'text-foreground'}`}>
                  {currentTool.toolName}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Running for {formatDuration(elapsed)}
                </p>
              </div>
              <div className="ml-auto">
                <span className="flex items-center gap-1 text-yellow-500">
                  <span className="animate-pulse">●</span>
                  Active
                </span>
              </div>
            </div>

            {/* Parameters */}
            {Object.keys(currentTool.parameters).length > 0 && (
              <div className="mt-3 space-y-2">
                <h4 className="text-xs font-medium text-muted-foreground">Parameters</h4>
                <div className="bg-background/50 rounded p-2 text-sm font-mono overflow-auto max-h-40">
                  {Object.entries(currentTool.parameters).map(([key, value]) => (
                    <div key={key} className="flex gap-2">
                      <span className="text-primary">{key}:</span>
                      <span className="text-muted-foreground truncate">
                        {typeof value === 'string'
                          ? truncatePath(value)
                          : JSON.stringify(value).slice(0, 100)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Progress indicator */}
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-primary animate-pulse"
                style={{ width: '60%' }}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
          <span className="text-4xl mb-2">✨</span>
          <p>No active task</p>
          <p className="text-sm">Waiting for Claude to start working...</p>
        </div>
      )}
    </div>
  );
}
