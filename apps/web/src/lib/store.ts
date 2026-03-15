import { create } from 'zustand';
import type { CharacterState, ToolCall } from '@claude-companion/shared';

// 聊天消息类型
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

// 工具执行类型
export interface ToolExecution {
  id: string;
  tool: string;
  input: any;
  startTime: number;
  status: 'running' | 'completed' | 'error';
}

interface CompanionState {
  connected: boolean;
  characterState: CharacterState;
  currentTool: ToolCall | null;
  recentTools: ToolCall[];
  toolExecutions: ToolExecution[];
  notifications: { message: string; level: string; timestamp: number }[];
  stateHistory: { state: CharacterState; timestamp: number; reason?: string }[];

  // 聊天记录（全局保存）
  chatMessages: ChatMessage[];
  chatLoading: boolean;

  // Actions
  setConnected: (connected: boolean) => void;
  setCharacterState: (state: CharacterState, reason?: string) => void;
  setCurrentTool: (tool: ToolCall | null) => void;
  addRecentTool: (tool: ToolCall) => void;
  addToolExecution: (exec: ToolExecution) => void;
  updateToolExecution: (id: string, status: 'completed' | 'error') => void;
  addNotification: (message: string, level: string) => void;
  clearNotifications: () => void;
  setStateHistory: (history: { state: CharacterState; timestamp: number; reason?: string }[]) => void;

  // 聊天 Actions
  addChatMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  setChatLoading: (loading: boolean) => void;
  clearChatMessages: () => void;

  // WebSocket connection
  ws: WebSocket | null;
  connect: () => void;
  disconnect: () => void;
}

export const useCompanionStore = create<CompanionState>((set, get) => ({
  connected: false,
  characterState: 'IDLE',
  currentTool: null,
  recentTools: [],
  toolExecutions: [],
  notifications: [],
  stateHistory: [],
  ws: null,
  chatMessages: [],
  chatLoading: false,

  setConnected: (connected) => set({ connected }),
  setCharacterState: (state, reason) => {
    set((prev) => ({
      characterState: state,
      stateHistory: [...prev.stateHistory, { state, timestamp: Date.now(), reason }].slice(-50)
    }));
  },
  setCurrentTool: (tool) => set({ currentTool: tool }),
  addRecentTool: (tool) => set((prev) => ({
    recentTools: [tool, ...prev.recentTools].slice(0, 20)
  })),
  addToolExecution: (exec) => set((prev) => ({
    toolExecutions: [...prev.toolExecutions, exec].slice(-20)
  })),
  updateToolExecution: (id, status) => set((prev) => ({
    toolExecutions: prev.toolExecutions.map(e => e.id === id ? { ...e, status } : e)
  })),
  addNotification: (message, level) => set((prev) => ({
    notifications: [...prev.notifications, { message, level, timestamp: Date.now() }]
  })),
  clearNotifications: () => set({ notifications: [] }),
  setStateHistory: (history) => set({ stateHistory: history }),

  // 聊天相关
  addChatMessage: (message) => set((prev) => ({
    chatMessages: [...prev.chatMessages, {
      ...message,
      id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now()
    }]
  })),
  setChatLoading: (loading) => set({ chatLoading: loading }),
  clearChatMessages: () => set({ chatMessages: [] }),

  connect: () => {
    const existingWs = get().ws;
    if (existingWs) {
      existingWs.close();
    }

    // 动态确定 WebSocket URL
    // 如果从 Tailscale/远程访问，使用当前 hostname 但端口改为 3100
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const hostname = window.location.hostname;
    const wsUrl = `${wsProtocol}//${hostname}:3100/ws`;

    console.log('Connecting to WebSocket:', wsUrl);
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      set({ connected: true });
      console.log('WebSocket connected');
    };

    ws.onclose = () => {
      set({ connected: false, ws: null });
      console.log('WebSocket disconnected');

      // Reconnect after 3 seconds
      setTimeout(() => {
        if (!get().ws) {
          get().connect();
        }
      }, 3000);
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        switch (data.type) {
          case 'state_change':
            if (data.payload?.state) {
              get().setCharacterState(data.payload.state, data.payload.reason);
            }
            if (data.payload?.history) {
              get().setStateHistory(data.payload.history);
            }
            break;

          case 'tool_start':
            get().setCurrentTool({
              ...data.payload,
              status: 'running'
            });
            get().addToolExecution({
              id: data.payload?.id || `tool-${Date.now()}`,
              tool: data.payload?.tool || 'unknown',
              input: data.payload?.input || {},
              startTime: Date.now(),
              status: 'running'
            });
            break;

          case 'tool_end':
            get().addRecentTool({
              ...data.payload,
              status: 'completed'
            });
            if (data.payload?.id) {
              get().updateToolExecution(data.payload.id, 'completed');
            }
            if (get().currentTool?.id === data.payload?.id) {
              get().setCurrentTool(null);
            }
            break;

          case 'notification':
            get().addNotification(data.payload.message, data.payload.level);
            break;

          case 'pong':
            // Heartbeat response
            break;

          default:
            console.log('Unknown WebSocket message:', data);
        }
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };

    set({ ws });

    // Start heartbeat
    const heartbeat = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 30000);

    // Store heartbeat interval for cleanup
    (ws as any)._heartbeat = heartbeat;
  },

  disconnect: () => {
    const ws = get().ws;
    if (ws) {
      if ((ws as any)._heartbeat) {
        clearInterval((ws as any)._heartbeat);
      }
      ws.close();
    }
    set({ ws: null, connected: false });
  }
}));
