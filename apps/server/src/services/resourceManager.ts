import { PrismaClient } from '@prisma/client';
import type { ResourceItem } from '@claude-companion/shared';

interface ListOptions {
  type?: string;
  favoritesOnly?: boolean;
  search?: string;
}

export class ResourceManager {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async addResource(resource: ResourceItem): Promise<ResourceItem> {
    const created = await this.prisma.resource.create({
      data: {
        id: resource.id,
        type: resource.type,
        path: resource.path,
        name: resource.name,
        mimeType: resource.mimeType,
        size: resource.size,
        thumbnailUrl: resource.thumbnailUrl,
        publicUrl: resource.publicUrl,
        isFavorite: resource.isFavorite,
        tags: resource.tags.join(',')
      }
    });

    return this.toResourceItem(created);
  }

  async batchAddResources(resources: ResourceItem[]): Promise<ResourceItem[]> {
    for (const r of resources) {
      await this.prisma.resource.upsert({
        where: { id: r.id },
        create: {
          id: r.id,
          type: r.type,
          path: r.path,
          name: r.name,
          mimeType: r.mimeType,
          size: r.size,
          thumbnailUrl: r.thumbnailUrl,
          publicUrl: r.publicUrl,
          isFavorite: r.isFavorite,
          tags: r.tags.join(',')
        },
        update: {
          name: r.name,
          mimeType: r.mimeType,
          size: r.size,
          thumbnailUrl: r.thumbnailUrl,
          publicUrl: r.publicUrl,
          isFavorite: r.isFavorite,
          tags: r.tags.join(',')
        }
      });
    }

    return resources;
  }

  async getResource(id: string): Promise<ResourceItem | null> {
    const resource = await this.prisma.resource.findUnique({
      where: { id }
    });

    return resource ? this.toResourceItem(resource) : null;
  }

  async listResources(options: ListOptions = {}): Promise<ResourceItem[]> {
    const { type, favoritesOnly, search } = options;

    const where: any = {};

    if (type) {
      where.type = type;
    }

    if (favoritesOnly) {
      where.isFavorite = true;
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { path: { contains: search } }
      ];
    }

    const resources = await this.prisma.resource.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });

    return resources.map(r => this.toResourceItem(r));
  }

  async updateResource(id: string, updates: Partial<ResourceItem>): Promise<ResourceItem | null> {
    const data: any = {};

    if (updates.name !== undefined) data.name = updates.name;
    if (updates.mimeType !== undefined) data.mimeType = updates.mimeType;
    if (updates.size !== undefined) data.size = updates.size;
    if (updates.thumbnailUrl !== undefined) data.thumbnailUrl = updates.thumbnailUrl;
    if (updates.publicUrl !== undefined) data.publicUrl = updates.publicUrl;
    if (updates.isFavorite !== undefined) data.isFavorite = updates.isFavorite;
    if (updates.tags !== undefined) data.tags = updates.tags.join(',');

    const resource = await this.prisma.resource.update({
      where: { id },
      data
    });

    return this.toResourceItem(resource);
  }

  async deleteResource(id: string): Promise<void> {
    await this.prisma.resource.delete({
      where: { id }
    });
  }

  async toggleFavorite(id: string): Promise<ResourceItem | null> {
    const resource = await this.prisma.resource.findUnique({
      where: { id }
    });

    if (!resource) return null;

    const updated = await this.prisma.resource.update({
      where: { id },
      data: { isFavorite: !resource.isFavorite }
    });

    return this.toResourceItem(updated);
  }

  async findByPath(path: string): Promise<ResourceItem | null> {
    const resource = await this.prisma.resource.findUnique({
      where: { path }
    });

    return resource ? this.toResourceItem(resource) : null;
  }

  async getFavorites(): Promise<ResourceItem[]> {
    return this.listResources({ favoritesOnly: true });
  }

  private toResourceItem(r: any): ResourceItem {
    return {
      id: r.id,
      type: r.type,
      path: r.path,
      name: r.name,
      mimeType: r.mimeType || undefined,
      size: r.size || undefined,
      thumbnailUrl: r.thumbnailUrl || undefined,
      publicUrl: r.publicUrl || undefined,
      createdAt: r.createdAt.getTime(),
      isFavorite: r.isFavorite,
      tags: r.tags ? r.tags.split(',').filter(Boolean) : []
    };
  }
}
