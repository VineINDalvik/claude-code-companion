// Shared types for Claude Code Companion

export type CharacterState = 'IDLE' | 'WORKING' | 'WAITING';

export interface ToolCall {
  id: string;
  toolName: string;
  parameters: Record<string, unknown>;
  startTime: number;
  endTime?: number;
  status: 'pending' | 'running' | 'completed' | 'error';
  error?: string;
}

export interface HookPayload {
  type: 'PreToolUse' | 'PostToolUse' | 'Notification';
  toolName?: string;
  parameters?: Record<string, unknown>;
  result?: unknown;
  error?: string;
  timestamp: number;
  sessionId: string;
}

export interface AgentInfo {
  id: string;
  name: string;
  description: string;
  type: 'agent' | 'skill';
  tools?: string[];
  systemPrompt?: string;
}

export interface TaskInfo {
  id: string;
  toolCalls: ToolCall[];
  status: 'pending' | 'running' | 'completed' | 'error';
  startTime: number;
  endTime?: number;
  totalTokens?: number;
}

export interface ResourceItem {
  id: string;
  type: 'file' | 'directory' | 'url';
  path: string;
  name: string;
  mimeType?: string;
  size?: number;
  thumbnailUrl?: string;
  publicUrl?: string;
  createdAt: number;
  isFavorite: boolean;
  tags: string[];
}

export interface WebSocketMessage {
  type: 'state_change' | 'tool_start' | 'tool_end' | 'notification' | 'task_update' | 'resource_update';
  payload: unknown;
  timestamp: number;
}

export interface ServerState {
  characterState: CharacterState;
  currentTool: ToolCall | null;
  recentTools: ToolCall[];
  activeTask: TaskInfo | null;
  connectedClients: number;
}

// WebSocket event types
export interface StateChangeEvent {
  type: 'state_change';
  payload: {
    previousState: CharacterState;
    newState: CharacterState;
    reason?: string;
  };
  timestamp: number;
}

export interface ToolStartEvent {
  type: 'tool_start';
  payload: ToolCall;
  timestamp: number;
}

export interface ToolEndEvent {
  type: 'tool_end';
  payload: ToolCall;
  timestamp: number;
}

export interface NotificationEvent {
  type: 'notification';
  payload: {
    message: string;
    level: 'info' | 'warning' | 'error';
  };
  timestamp: number;
}
