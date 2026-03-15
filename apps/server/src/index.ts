import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import multipart from '@fastify/multipart';
import { hooksRoutes } from './routes/hooks';
import { resourcesRoutes } from './routes/resources';
import { agentsRoutes } from './routes/agents';
import { chatRoutes } from './routes/chat';
import { terminalRoutes } from './routes/terminal';
import { settingsRoutes } from './routes/settings';
import { speechRoutes } from './routes/speech';
import { communityRoutes } from './routes/community';
import { setupWebSocket } from './websocket/handler';
import { PixelCharacterService } from './services/pixelCharacter';
import { ResourceManager } from './services/resourceManager';
import { PrismaClient } from '@prisma/client';
import { WebSocket } from 'ws';

// 全局 WebSocket 客户端集合
export const wsClients = new Set<WebSocket>();

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: `file:${process.cwd()}/../../prisma/companion.db`
    }
  }
});
const pixelCharacter = new PixelCharacterService();
const resourceManager = new ResourceManager(prisma);

async function main() {
  const fastify = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || 'info',
      transport: process.env.NODE_ENV !== 'production' ? {
        target: 'pino-pretty',
        options: {
          colorize: true
        }
      } : undefined
    }
  });

  // Register plugins
  await fastify.register(cors, {
    origin: true, // Allow all origins for development
    credentials: true
  });

  await fastify.register(websocket);
  await fastify.register(multipart);

  // Health check
  fastify.get('/health', async () => {
    return { status: 'ok', timestamp: Date.now() };
  });

  // API routes
  await fastify.register(async (instance, options) => {
    instance.decorate('pixelCharacter', pixelCharacter);
    instance.decorate('prisma', prisma);
    instance.decorate('resourceManager', resourceManager);

    instance.register(hooksRoutes);
    instance.register(resourcesRoutes);
    instance.register(agentsRoutes);
    instance.register(chatRoutes);
    instance.register(terminalRoutes);
    instance.register(settingsRoutes);
    instance.register(speechRoutes);
    instance.register(communityRoutes);
  }, { prefix: '/api' });

  // WebSocket setup
  setupWebSocket(fastify, pixelCharacter);

  // Start server
  try {
    const port = parseInt(process.env.PORT || '3100');
    await fastify.listen({ port, host: '0.0.0.0' });
    console.log(`🚀 Companion Server running at http://localhost:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

main().catch(console.error);
