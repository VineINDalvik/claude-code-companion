import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { WebSocket } from 'ws';
import { spawn, ChildProcess } from 'child_process';
import * as path from 'path';

interface TerminalSession {
  process: ChildProcess;
  socket: WebSocket;
  workingDir: string;
}

const sessions = new Map<string, TerminalSession>();

export async function terminalRoutes(fastify: FastifyInstance) {
  fastify.post('/terminal/create', async (request: FastifyRequest, reply: FastifyReply) => {
    const body = request.body as { workingDir?: string };
    const sessionId = `term_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const workingDir = body?.workingDir || process.env.HOME || process.cwd();

    return { sessionId, workingDir, message: 'Terminal session created.' };
  });

  // WebSocket 终端接口 - 使用 Python PTY
  fastify.get('/terminal/:sessionId', { websocket: true }, (socket: WebSocket, request: any) => {
    const sessionId = (request.params as { sessionId: string }).sessionId;
    const query = request.query as { workingDir?: string; autoStart?: string };
    const workingDir = query.workingDir || process.env.HOME || process.cwd();
    const autoStart = query.autoStart !== 'false';

    console.log(`[Terminal] New PTY connection: ${sessionId}`);

    let ptyProcess: ChildProcess | null = null;

    try {
      const ptyScript = path.join(process.cwd(), 'pty-server.py');
      console.log('[Terminal] PTY script:', ptyScript);

      ptyProcess = spawn('python3', [ptyScript, workingDir], {
        cwd: workingDir,
        env: {
          ...process.env,
          TERM: 'xterm-256color',
          COLORTERM: 'truecolor',
        },
        stdio: ['pipe', 'pipe', 'pipe']
      });

      sessions.set(sessionId, { process: ptyProcess, socket, workingDir });

      // stdout = 原始 PTY 输出，直接发送给前端
      ptyProcess.stdout?.on('data', (data: Buffer) => {
        const output = data.toString('utf-8');
        console.log('[Terminal] stdout length:', data.length, 'bytes');
        console.log('[Terminal] socket readyState:', socket.readyState);
        console.log('[Terminal] output preview:', JSON.stringify(output.substring(0, 200)));
        if (socket.readyState === 1) {
          const msg = JSON.stringify({
            type: 'output',
            data: output
          });
          socket.send(msg);
          console.log('[Terminal] Sent output to client, msg length:', msg.length);
        } else {
          console.log('[Terminal] Socket not ready, state:', socket.readyState);
        }
      });

      // stderr = JSON 控制消息
      ptyProcess.stderr?.on('data', (data: Buffer) => {
        const text = data.toString();
        console.log('[Terminal] stderr:', text.trim());
        try {
          const msg = JSON.parse(text);
          console.log('[Terminal] Control:', msg.type);

          if (msg.type === 'ready') {
            const stdin = ptyProcess?.stdin;
            if (stdin) {
              setTimeout(() => {
                console.log('[Terminal] Auto-confirming safety check');
                stdin.write(JSON.stringify({ type: 'input', data: '\n' }) + '\n');
              }, 1500);
            }
          }

          if (socket.readyState === 1) {
            socket.send(JSON.stringify(msg));
          }
        } catch (e) {
          // 可能是多行输出，尝试按行解析
          const lines = text.split('\n').filter(l => l.trim());
          for (const line of lines) {
            try {
              const msg = JSON.parse(line);
              if (socket.readyState === 1) {
                socket.send(JSON.stringify(msg));
              }
            } catch {}
          }
        }
      });

      ptyProcess.on('close', (code) => {
        console.log(`[Terminal] PTY exited: ${code}`);
        sessions.delete(sessionId);
      });

      ptyProcess.on('error', (err) => {
        console.error('[Terminal] PTY error:', err);
        socket.send(JSON.stringify({ type: 'error', message: err.message }));
      });

    } catch (error: any) {
      console.error('[Terminal] Failed:', error);
      socket.send(JSON.stringify({ type: 'error', message: error.message }));
      return;
    }

    // WebSocket 消息 -> PTY stdin
    socket.on('message', (data: Buffer) => {
      try {
        const msg = JSON.parse(data.toString());
        console.log('[Terminal] WS received:', msg.type, msg.data?.substring(0, 30));

        if (msg.type === 'input' && ptyProcess?.stdin) {
          const jsonLine = JSON.stringify(msg) + '\n';
          const written = ptyProcess.stdin.write(jsonLine);
          console.log('[Terminal] Wrote to PTY stdin, bytes written:', written ? jsonLine.length : 0);
        }
      } catch (e) {
        console.error('[Terminal] Parse error:', e);
      }
    });

    socket.on('close', () => {
      console.log(`[Terminal] Connection closed: ${sessionId}`);
      ptyProcess?.kill();
      sessions.delete(sessionId);
    });

    socket.on('error', (error) => {
      console.error('[Terminal] WS error:', error);
      ptyProcess?.kill();
      sessions.delete(sessionId);
    });
  });

  fastify.get('/terminal/sessions', async () => {
    return { sessions: Array.from(sessions.keys()).map(id => ({ id, workingDir: sessions.get(id)?.workingDir })) };
  });
}
