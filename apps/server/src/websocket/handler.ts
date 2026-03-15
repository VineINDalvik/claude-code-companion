import { FastifyInstance } from 'fastify';
import { WebSocket } from 'ws';
import { PixelCharacterService } from '../services/pixelCharacter';
import { wsClients } from '../index';
import type { CharacterState } from '@claude-companion/shared';

export function setupWebSocket(
  fastify: FastifyInstance,
  pixelCharacter: PixelCharacterService
) {
  fastify.register(async function (fastify) {
    // @fastify/websocket v10: handler signature is (socket, request)
    fastify.get('/ws', { websocket: true }, (socket: WebSocket, request: any) => {
      console.log('[WebSocket] New connection from', request.ip);

      // 添加到全局客户端集合
      wsClients.add(socket as any);

      // Send initial state
      try {
        socket.send(JSON.stringify({
          type: 'state_change',
          payload: {
            state: pixelCharacter.getState(),
            history: pixelCharacter.getStateHistory().slice(-10)
          },
          timestamp: Date.now()
        }));
      } catch (e) {
        console.error('[WebSocket] Failed to send initial state:', e);
      }

      // Subscribe to state changes
      const unsubscribe = pixelCharacter.subscribe((state, reason) => {
        try {
          if (socket.readyState === 1) { // WebSocket.OPEN
            socket.send(JSON.stringify({
              type: 'state_change',
              payload: {
                state,
                reason
              },
              timestamp: Date.now()
            }));
          }
        } catch (e) {
          console.error('[WebSocket] Failed to send state change:', e);
        }
      });

      // Handle incoming messages
      socket.on('message', (data: Buffer) => {
        try {
          const message = JSON.parse(data.toString());

          // Handle different message types
          switch (message.type) {
            case 'ping':
              socket.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
              break;

            case 'get_state':
              socket.send(JSON.stringify({
                type: 'state_change',
                payload: {
                  state: pixelCharacter.getState(),
                  history: pixelCharacter.getStateHistory().slice(-10)
                },
                timestamp: Date.now()
              }));
              break;

            case 'set_state':
              if (['IDLE', 'WORKING', 'WAITING'].includes(message.payload?.state)) {
                pixelCharacter.setState(message.payload.state as CharacterState, message.payload.reason);
              }
              break;

            default:
              // Echo unknown messages for debugging
              socket.send(JSON.stringify({
                type: 'echo',
                payload: message,
                timestamp: Date.now()
              }));
          }
        } catch (error) {
          fastify.log.error({ error }, 'Failed to parse WebSocket message');
        }
      });

      // Handle connection close
      socket.on('close', () => {
        console.log('[WebSocket] Connection closed');
        wsClients.delete(socket as any);
        unsubscribe();
      });

      // Handle errors
      socket.on('error', (error: Error) => {
        fastify.log.error({ error }, 'WebSocket error');
        wsClients.delete(socket as any);
        unsubscribe();
      });
    });
  });
}
