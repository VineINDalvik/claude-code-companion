import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { ResourceManager } from '../services/resourceManager';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs/promises';
import path from 'path';

interface ResourceBody {
  type: 'file' | 'directory' | 'url';
  path: string;
  name?: string;
  mimeType?: string;
  size?: number;
  thumbnailUrl?: string;
  publicUrl?: string;
  tags?: string[];
}

export async function resourcesRoutes(fastify: FastifyInstance) {
  // List all resources
  fastify.get('/resources', async (request, reply) => {
    const resourceManager = (fastify as any).resourceManager as ResourceManager;
    const { type, favorites, search } = request.query as any;

    const resources = await resourceManager.listResources({
      type,
      favoritesOnly: favorites === 'true',
      search
    });

    return resources;
  });

  // Add a resource
  fastify.post('/resources', async (
    request: FastifyRequest<{ Body: ResourceBody }>,
    reply: FastifyReply
  ) => {
    const resourceManager = (fastify as any).resourceManager as ResourceManager;
    const { type, path: resourcePath, name, mimeType, size, thumbnailUrl, publicUrl, tags } = request.body;

    const resource = await resourceManager.addResource({
      id: uuidv4(),
      type,
      path: resourcePath,
      name: name || path.basename(resourcePath),
      mimeType,
      size,
      thumbnailUrl,
      publicUrl,
      createdAt: Date.now(),
      isFavorite: false,
      tags: tags || []
    });

    return resource;
  });

  // Get resource by ID
  fastify.get('/resources/:id', async (request, reply) => {
    const resourceManager = (fastify as any).resourceManager as ResourceManager;
    const { id } = request.params as any;
    const resource = await resourceManager.getResource(id);

    if (!resource) {
      return reply.status(404).send({ error: 'Resource not found' });
    }

    return resource;
  });

  // Update resource
  fastify.patch('/resources/:id', async (
    request: FastifyRequest<{ Body: Partial<ResourceBody> & { isFavorite?: boolean } }>,
    reply: FastifyReply
  ) => {
    const resourceManager = (fastify as any).resourceManager as ResourceManager;
    const { id } = request.params as any;
    const updates = request.body;

    const resource = await resourceManager.updateResource(id, updates);

    if (!resource) {
      return reply.status(404).send({ error: 'Resource not found' });
    }

    return resource;
  });

  // Delete resource
  fastify.delete('/resources/:id', async (request, reply) => {
    const resourceManager = (fastify as any).resourceManager as ResourceManager;
    const { id } = request.params as any;
    await resourceManager.deleteResource(id);
    return { success: true };
  });

  // Toggle favorite
  fastify.post('/resources/:id/favorite', async (request, reply) => {
    const resourceManager = (fastify as any).resourceManager as ResourceManager;
    const { id } = request.params as any;
    const resource = await resourceManager.toggleFavorite(id);
    return resource;
  });

  // Generate @-path references for multiple files
  fastify.post('/resources/generate-paths', async (
    request: FastifyRequest<{ Body: { paths: string[], basePath?: string } }>,
    reply: FastifyReply
  ) => {
    const { paths, basePath } = request.body;

    const references = paths.map(p => {
      if (basePath && p.startsWith(basePath)) {
        const relativePath = p.slice(basePath.length);
        return `@${relativePath}`;
      }
      return `@${p}`;
    });

    return { references };
  });

  // Batch add resources
  fastify.post('/resources/batch', async (
    request: FastifyRequest<{ Body: { resources: ResourceBody[] } }>,
    reply: FastifyReply
  ) => {
    const resourceManager = (fastify as any).resourceManager as ResourceManager;
    const { resources } = request.body;

    const added = await resourceManager.batchAddResources(
      resources.map(r => ({
        id: uuidv4(),
        type: r.type,
        path: r.path,
        name: r.name || path.basename(r.path),
        mimeType: r.mimeType,
        size: r.size,
        thumbnailUrl: r.thumbnailUrl,
        publicUrl: r.publicUrl,
        createdAt: Date.now(),
        isFavorite: false,
        tags: r.tags || []
      }))
    );

    return { added };
  });
}
