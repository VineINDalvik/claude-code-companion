'use client';

import { useEffect, useRef, useState } from 'react';
import { Terminal as XTerm } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';

interface TerminalProps {
  workingDir?: string;
}

export function Terminal({ workingDir }: TerminalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState('初始化中...');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !containerRef.current) return;

    if (containerRef.current.offsetWidth === 0 || containerRef.current.offsetHeight === 0) {
      setStatus('等待容器...');
      return;
    }

    let term: XTerm | null = null;
    let fitAddon: FitAddon | null = null;

    try {
      term = new XTerm({
        cursorBlink: true,
        fontSize: 16,
        fontFamily: 'Menlo, Monaco, "Courier New", monospace',
        theme: {
          background: '#1e1e1e',
          foreground: '#d4d4d4',
          cursor: '#ffffff',
          cursorAccent: '#1e1e1e',
          selectionBackground: '#264f78'
        },
        convertEol: true,
        allowProposedApi: true,
      });
      fitAddon = new FitAddon();
      term.loadAddon(fitAddon);
      term.open(containerRef.current);

      requestAnimationFrame(() => {
        try {
          fitAddon?.fit();
        } catch (e) {
          console.warn('Fit failed:', e);
        }
      });

      termRef.current = term;
      fitAddonRef.current = fitAddon;
    } catch (e) {
      console.error('Terminal init error:', e);
      setStatus('初始化失败');
      return;
    }

    const workingDirectory = workingDir || '/Users/vinexio';
    const hostname = window.location.hostname;
    setStatus('连接中...');

    fetch(`http://${hostname}:3100/api/terminal/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workingDir: workingDirectory })
    })
      .then(res => res.json())
      .then(data => {
        const wsUrl = `ws://${hostname}:3100/api/terminal/${data.sessionId}?workingDir=${encodeURIComponent(workingDirectory)}`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          setConnected(true);
          setStatus('已连接');
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === 'output') {
              termRef.current?.write(msg.data);
              // 自动滚动到底部
              termRef.current?.scrollToBottom();
            } else if (msg.type === 'ready') {
              termRef.current?.write('\x1b[32m✓ Claude Code 已启动\x1b[0m\r\n');
              termRef.current?.scrollToBottom();
            } else if (msg.type === 'exit') {
              termRef.current?.write('\r\n\x1b[33m[已退出]\x1b[0m\r\n');
              setConnected(false);
            }
          } catch (e) {}
        };

        ws.onclose = () => {
          setConnected(false);
          setStatus('已断开');
        };

        ws.onerror = () => {
          setConnected(false);
          setStatus('连接失败');
        };
      })
      .catch(() => setStatus('创建会话失败'));

    const dataDisposable = termRef.current?.onData((data) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'input', data }));
      }
    });

    const handleResize = () => {
      try {
        fitAddonRef.current?.fit();
      } catch (e) {}
    };
    window.addEventListener('resize', handleResize);

    return () => {
      dataDisposable?.dispose();
      window.removeEventListener('resize', handleResize);
      wsRef.current?.close();
      wsRef.current = null;
      termRef.current?.dispose();
      termRef.current = null;
      fitAddonRef.current = null;
    };
  }, [workingDir, mounted]);

  if (!mounted) {
    return <div className="flex items-center justify-center h-full text-gray-400">Loading...</div>;
  }

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e]">
      {/* 状态栏 */}
      <div className="flex-shrink-0 h-10 flex items-center justify-between px-3 bg-[#252526] border-b border-[#3c3c3c]">
        <div className="flex items-center gap-2">
          <span className="text-sm text-white font-medium">Claude Code</span>
          <span className="text-xs text-gray-400">{status}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-yellow-500'}`} />
        </div>
      </div>

      {/* 终端显示区域 - 最大化 */}
      <div ref={containerRef} className="flex-1 overflow-hidden" />

      {/* 手机端悬浮控制按钮 */}
      <div className="md:hidden absolute bottom-4 right-4 flex gap-2 z-50">
        <button
          onClick={() => {
            if (wsRef.current?.readyState === WebSocket.OPEN) {
              wsRef.current.send(JSON.stringify({ type: 'input', data: '\x1b' })); // ESC
            }
          }}
          className="px-3 py-2 text-sm font-medium bg-gray-700 text-gray-200 rounded-lg shadow-lg active:bg-gray-600"
        >
          ESC
        </button>
        <button
          onClick={() => {
            if (wsRef.current?.readyState === WebSocket.OPEN) {
              wsRef.current.send(JSON.stringify({ type: 'input', data: '\x03' })); // Ctrl+C
            }
          }}
          className="px-3 py-2 text-sm font-medium bg-red-600 text-white rounded-lg shadow-lg active:bg-red-500"
        >
          Ctrl+C
        </button>
      </div>
    </div>
  );
}
