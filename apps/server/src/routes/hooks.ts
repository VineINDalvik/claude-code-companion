import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { v4 as uuidv4 } from 'uuid';
import { wsClients } from '../index';

interface PreToolUseBody {
  tool_name: string;
  tool_input: Record<string, unknown>;
  session_id?: string;
}

interface PostToolUseBody {
  tool_name: string;
  tool_input: Record<string, unknown>;
  tool_result: unknown;
  session_id?: string;
}

interface NotificationBody {
  notification: string;
  session_id?: string;
}

// 广播到所有 WebSocket 客户端
function broadcastToClients(message: object) {
  const data = JSON.stringify(message);
  wsClients.forEach((client) => {
    try {
      if ((client as any).readyState === 1) { // WebSocket.OPEN
        client.send(data);
      }
    } catch (e) {
      console.error('[Broadcast] Failed to send:', e);
    }
  });
}

export async function hooksRoutes(fastify: FastifyInstance) {
  // Pre-tool hook - called before Claude executes a tool
  fastify.post('/hooks/pre-tool', async (
    request: FastifyRequest<{ Body: PreToolUseBody }>,
    reply: FastifyReply
  ) => {
    try {
      const { tool_name, tool_input, session_id } = request.body;
      const pixelCharacter = (fastify as any).pixelCharacter;
      const prisma = (fastify as any).prisma;

      const toolCallId = uuidv4();
      const sessionId = session_id || uuidv4();

      console.log(`[Hook] Pre-tool: ${tool_name}`, tool_input);

      // Transition to WORKING state
      pixelCharacter.setState('WORKING', `Using tool: ${tool_name}`);

      // Broadcast to WebSocket clients
      broadcastToClients({
        type: 'tool_start',
        payload: {
          id: toolCallId,
          tool: tool_name,  // 改为 tool，与前端一致
          toolName: tool_name,
          input: tool_input,  // 改为 input
          parameters: tool_input,
          startTime: Date.now(),
          status: 'running',
          sessionId
        },
        timestamp: Date.now()
      });

      // Also broadcast state change
      broadcastToClients({
        type: 'state_change',
        payload: {
          state: 'WORKING',
          reason: `Using tool: ${tool_name}`
        },
        timestamp: Date.now()
      });

      // Store tool call in database (optional)
      try {
        await prisma.toolCall.create({
          data: {
            id: toolCallId,
            toolName: tool_name,
            parameters: JSON.stringify(tool_input),
            status: 'running',
            startTime: Date.now(),
            sessionId
          }
        });
      } catch (dbError) {
        console.error('[Hook] DB error:', dbError);
      }

      return { success: true, toolCallId, sessionId };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({ error: 'Failed to process pre-tool hook' });
    }
  });

  // Post-tool hook - called after Claude executes a tool
  fastify.post('/hooks/post-tool', async (
    request: FastifyRequest<{ Body: PostToolUseBody }>,
    reply: FastifyReply
  ) => {
    try {
      const { tool_name, tool_input, tool_result, session_id } = request.body;
      const pixelCharacter = (fastify as any).pixelCharacter;

      console.log(`[Hook] Post-tool: ${tool_name}`);

      // Check if waiting for user input (AskUserQuestion tool)
      const isWaitingTool = ['AskUserQuestion', 'ask_user'].includes(tool_name);

      let newState = 'IDLE';
      let reason = 'Tool completed';

      if (isWaitingTool) {
        newState = 'WAITING';
        reason = 'Waiting for user input';
        pixelCharacter.setState('WAITING', reason);
      } else {
        pixelCharacter.setState('IDLE', reason);
      }

      // Broadcast to WebSocket clients
      broadcastToClients({
        type: 'tool_end',
        payload: {
          tool: tool_name,  // 改为 tool
          toolName: tool_name,
          input: tool_input,
          parameters: tool_input,
          result: typeof tool_result === 'string' ? tool_result : JSON.stringify(tool_result),
          endTime: Date.now(),
          status: 'completed',
          sessionId: session_id
        },
        timestamp: Date.now()
      });

      // Broadcast state change
      broadcastToClients({
        type: 'state_change',
        payload: {
          state: newState,
          reason
        },
        timestamp: Date.now()
      });

      return { success: true };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({ error: 'Failed to process post-tool hook' });
    }
  });

  // Notification hook - called for Claude notifications
  fastify.post('/hooks/notification', async (
    request: FastifyRequest<{ Body: NotificationBody }>,
    reply: FastifyReply
  ) => {
    try {
      const { notification } = request.body;

      console.log(`[Hook] Notification:`, notification);

      // Broadcast notification to WebSocket clients
      broadcastToClients({
        type: 'notification',
        payload: {
          message: notification,
          level: 'info'
        },
        timestamp: Date.now()
      });

      return { success: true };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({ error: 'Failed to process notification' });
    }
  });

  // Get recent tool calls
  fastify.get('/hooks/tools/recent', async (request, reply) => {
    const prisma = (fastify as any).prisma;
    const limit = parseInt((request.query as any).limit || '20');

    try {
      const tools = await prisma.toolCall.findMany({
        take: limit,
        orderBy: { startTime: 'desc' }
      });

      return tools.map((t: any) => ({
        ...t,
        parameters: JSON.parse(t.parameters),
        result: t.result ? JSON.parse(t.result) : null
      }));
    } catch (error) {
      return [];
    }
  });
}
