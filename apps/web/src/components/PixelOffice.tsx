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

export function PixelOffice() {
  const { currentTool, toolExecutions, characterState } = useCompanionStore();

  // 格式化时间
  const formatDuration = (startTime: number) => {
    const seconds = Math.floor((Date.now() - startTime) / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}m ${secs}s`;
  };

  return (
    <div className="w-full h-full bg-gray-900 flex flex-col overflow-hidden">
      {/* 顶部状态栏 */}
      <div className="flex-shrink-0 px-4 py-3 bg-gray-800 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className={`w-3 h-3 rounded-full ${
              characterState === 'WORKING' ? 'bg-green-500 animate-pulse' :
              characterState === 'WAITING' ? 'bg-yellow-500' : 'bg-gray-500'
            }`} />
            <span className="text-white font-medium">
              {characterState === 'WORKING' ? '正在执行任务' :
               characterState === 'WAITING' ? '等待用户输入' : '空闲中'}
            </span>
          </div>
          <div className="text-sm text-gray-400">
            {toolExecutions.length} 个工具已执行
          </div>
        </div>
      </div>

      {/* 当前正在执行的工具 - 大卡片 */}
      {currentTool ? (
        <div className="flex-shrink-0 p-4 border-b border-gray-700">
          <div className="bg-gray-800 rounded-lg border-2 animate-pulse"
               style={{ borderColor: TOOL_COLORS[currentTool.tool] || TOOL_COLORS.default }}>
            <div className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-3xl">{TOOL_ICONS[currentTool.tool] || '⚙️'}</span>
                <div>
                  <h3 className="text-xl font-bold text-white">{currentTool.tool}</h3>
                  <p className="text-sm text-gray-400">正在执行...</p>
                </div>
              </div>

              {/* 输入参数 */}
              {currentTool.input && Object.keys(currentTool.input).length > 0 && (
                <div className="mt-2">
                  <span className="text-xs text-gray-500">参数</span>
                  <div className="mt-1 p-2 bg-gray-900 rounded text-xs font-mono text-gray-300 overflow-auto max-h-24">
                    {Object.entries(currentTool.input).map(([key, value]) => (
                      <div key={key} className="flex gap-2">
                        <span className="text-blue-400">{key}:</span>
                        <span className="text-gray-300 truncate">
                          {typeof value === 'string' ? value.slice(0, 100) : JSON.stringify(value).slice(0, 100)}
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
        <div className="flex-shrink-0 p-4 border-b border-gray-700">
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-8 text-center">
            <span className="text-4xl">😴</span>
            <p className="text-gray-400 mt-2">等待新任务...</p>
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
