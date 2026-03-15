'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface ChatInterfaceProps {
  workingDir?: string;
}

// 全局状态
let globalMessages: Message[] = [];

export function ChatInterface({ workingDir }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const loadedRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // 滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 加载历史
  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;

    const loadHistory = async () => {
      try {
        const protocol = window.location.protocol;
        const hostname = window.location.hostname;
        const res = await fetch(`${protocol}//${hostname}:3100/api/chat/history`);
        const data = await res.json();
        if (data.history && data.history.length > 0) {
          globalMessages = data.history;
          setMessages([...globalMessages]);
        }
      } catch (err) {
        console.error('Failed to load history:', err);
      }
    };
    loadHistory();
  }, []);

  // 发送消息
  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setIsLoading(true);

    // 添加用户消息到显示
    const newUserMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: userMessage,
      timestamp: Date.now()
    };
    globalMessages.push(newUserMsg);
    setMessages([...globalMessages]);

    try {
      const protocol = window.location.protocol;
      const hostname = window.location.hostname;
      const apiUrl = `${protocol}//${hostname}:3100/api/chat`;

      console.log('[Chat] Sending to:', apiUrl);

      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          workingDir: workingDir || '/Users/vinexio'
        })
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();

      if (data.history) {
        globalMessages = data.history;
        setMessages([...globalMessages]);
      } else if (data.response) {
        const assistantMsg: Message = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: data.response,
          timestamp: Date.now()
        };
        globalMessages.push(assistantMsg);
        setMessages([...globalMessages]);
      }
    } catch (err) {
      console.error('Send error:', err);
      const errorMsg: Message = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: `发送失败: ${err instanceof Error ? err.message : String(err)}\n\n请检查服务器是否运行在端口 3100`,
        timestamp: Date.now()
      };
      globalMessages.push(errorMsg);
      setMessages([...globalMessages]);
    } finally {
      setIsLoading(false);
    }
  };

  // 输入框获得焦点时滚动到可见区域
  const handleInputFocus = () => {
    setTimeout(() => {
      inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);
  };

  // 清空历史
  const clearHistory = async () => {
    try {
      const protocol = window.location.protocol;
      const hostname = window.location.hostname;
      await fetch(`${protocol}//${hostname}:3100/api/chat/history`, { method: 'DELETE' });
      globalMessages = [];
      setMessages([]);
    } catch (err) {
      console.error('Clear error:', err);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900">
      {/* 头部 */}
      <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🤖</span>
          <div>
            <div className="font-semibold text-gray-900 dark:text-white">Claude Code</div>
            <div className="text-xs text-gray-500">{messages.length} 条消息</div>
          </div>
        </div>
        <button
          onClick={clearHistory}
          className="text-xs text-gray-500 hover:text-red-500 px-2 py-1"
        >
          清空历史
        </button>
      </div>

      {/* 消息显示区域 - 这是主要的显示区 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 dark:bg-gray-900">
        {messages.length === 0 && !isLoading && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🤖</div>
            <div className="text-xl font-medium text-gray-700 dark:text-gray-300 mb-2">
              Claude Code Client
            </div>
            <div className="text-gray-500 mb-4">
              输入你想让 Claude 做的事情
            </div>
            <div className="text-sm text-gray-400">
              例如：列出当前目录的文件、写一个 hello world 程序
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700'
              }`}
            >
              <div className="text-xs text-gray-400 mb-1">
                {msg.role === 'user' ? '你' : 'Claude'}
              </div>
              <div className="whitespace-pre-wrap text-sm leading-relaxed">
                {msg.content}
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white dark:bg-gray-800 rounded-2xl px-4 py-3 border border-gray-200 dark:border-gray-700">
              <div className="text-xs text-gray-400 mb-1">Claude</div>
              <div className="text-sm text-blue-500 animate-pulse">思考中...</div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 输入区域 - 固定在底部 */}
      <div className="flex-shrink-0 border-t border-gray-200 dark:border-gray-700 p-4 bg-white dark:bg-gray-800">
        <div className="flex gap-3">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onFocus={handleInputFocus}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            placeholder="输入你想让 Claude 做的事..."
            disabled={isLoading}
            className="flex-1 px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-base focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium disabled:opacity-50 disabled:bg-gray-400"
          >
            {isLoading ? '...' : '发送'}
          </button>
        </div>
      </div>
    </div>
  );
}
