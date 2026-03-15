import { spawn } from 'child_process';
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { readFile, writeFile } from 'fs/promises';
import { existsSync, mkdirSync } from 'fs';
import * as path from 'path';
import { homedir } from 'os';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface ChatRequest {
  message: string;
  sessionId?: string;
  workingDir?: string;
}

// 聊天历史存储路径
const CHAT_HISTORY_PATH = path.join(homedir(), '.claude-companion', 'chat-history.json');

// 确保目录存在
const ensureDir = () => {
  const dir = path.join(homedir(), '.claude-companion');
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
};

// 加载聊天历史
async function loadChatHistory(): Promise<ChatMessage[]> {
  try {
    if (existsSync(CHAT_HISTORY_PATH)) {
      const content = await readFile(CHAT_HISTORY_PATH, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.error('Failed to load chat history:', err);
  }
  return [];
}

// 保存聊天历史
async function saveChatHistory(messages: ChatMessage[]) {
  ensureDir();
  await writeFile(CHAT_HISTORY_PATH, JSON.stringify(messages, null, 2));
}

export async function chatRoutes(fastify: FastifyInstance) {
  // 获取聊天历史
  fastify.get('/chat/history', async (request, reply) => {
    const history = await loadChatHistory();
    return { history };
  });

  // 发送消息并获取回复
  fastify.post('/chat', async (
    request: FastifyRequest<{ Body: ChatRequest }>,
    reply: FastifyReply
  ) => {
    const { message, workingDir } = request.body;

    if (!message?.trim()) {
      return reply.status(400).send({ error: 'Message is required' });
    }

    // 加载历史
    let history = await loadChatHistory();

    // 添加用户消息
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      role: 'user',
      content: message,
      timestamp: Date.now()
    };
    history.push(userMsg);

    console.log('[Chat] Starting claude process for:', message.substring(0, 50));

    return new Promise((resolve, reject) => {
      const claudeProcess = spawn('claude', [
        '-p',
        '--verbose',
        '--output-format', 'stream-json',
        '--input-format', 'text'
      ], {
        cwd: workingDir || process.cwd(),
        env: { ...process.env }
      });

      let assistantMessage = '';
      let resultText = '';
      let errorOutput = '';

      // 发送用户输入
      claudeProcess.stdin.write(message);
      claudeProcess.stdin.end();

      // 处理输出
      claudeProcess.stdout.on('data', (data) => {
        const lines = data.toString().split('\n').filter(Boolean);

        for (const line of lines) {
          try {
            const parsed = JSON.parse(line);

            if (parsed.type === 'system') continue;

            if (parsed.type === 'assistant' && parsed.message?.content) {
              for (const block of parsed.message.content) {
                if (block.type === 'text' && block.text) {
                  assistantMessage += block.text;
                }
              }
            }

            if (parsed.type === 'result' && parsed.result) {
              resultText = parsed.result;
            }
          } catch {
            // 忽略解析错误
          }
        }
      });

      // 处理错误
      claudeProcess.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      // 进程结束
      claudeProcess.on('close', async (code) => {
        console.log('[Chat] Process closed with code:', code);

        const finalMessage = assistantMessage || resultText;

        if (finalMessage) {
          const assistantMsg: ChatMessage = {
            id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            role: 'assistant',
            content: finalMessage,
            timestamp: Date.now()
          };
          history.push(assistantMsg);

          // 保存历史（保留最近100条）
          if (history.length > 100) {
            history = history.slice(-100);
          }
          await saveChatHistory(history);
        }

        resolve({
          success: true,
          response: finalMessage || 'No response',
          error: errorOutput || null,
          history: history.slice(-20)
        });
      });

      // 处理进程错误
      claudeProcess.on('error', (err) => {
        console.log('[Chat] Process error:', err);
        reject(err);
      });
    });
  });

  // 清空聊天历史
  fastify.delete('/chat/history', async (request, reply) => {
    await saveChatHistory([]);
    return { success: true };
  });
}
