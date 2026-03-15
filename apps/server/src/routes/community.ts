import { FastifyInstance } from 'fastify';
import { readFile, writeFile } from 'fs/promises';
import { existsSync } from 'fs';
import * as path from 'path';
import { homedir } from 'os';
import { BUILTIN_TEMPLATES, Template } from '../templates/index';
import { DEFAULT_SOURCES, CommunitySource, fetchFromGitHub, fetchFromUrl } from '../templates/community';

const SOURCES_PATH = path.join(homedir(), '.claude-companion', 'community-sources.json');

async function loadSources(): Promise<CommunitySource[]> {
  try {
    if (existsSync(SOURCES_PATH)) {
      const content = await readFile(SOURCES_PATH, 'utf-8');
      const saved = JSON.parse(content);
      // 合并默认源和保存的源
      const defaultIds = new Set(DEFAULT_SOURCES.map(s => s.id));
      const customSources = saved.filter((s: CommunitySource) => !defaultIds.has(s.id));
      return [...DEFAULT_SOURCES.map(ds => {
        const savedSource = saved.find((s: CommunitySource) => s.id === ds.id);
        return savedSource ? { ...ds, enabled: savedSource.enabled } : ds;
      }), ...customSources];
    }
  } catch (err) {
    console.error('Failed to load sources:', err);
  }
  return DEFAULT_SOURCES;
}

async function saveSources(sources: CommunitySource[]) {
  const dir = path.join(homedir(), '.claude-companion');
  if (!existsSync(dir)) {
    require('fs').mkdirSync(dir, { recursive: true });
  }
  await writeFile(SOURCES_PATH, JSON.stringify(sources, null, 2));
}

export async function communityRoutes(fastify: FastifyInstance) {
  // 获取所有社区源
  fastify.get('/community/sources', async (request, reply) => {
    return loadSources();
  });

  // 更新源状态
  fastify.patch('/community/sources/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const { enabled } = request.body as { enabled: boolean };

    const sources = await loadSources();
    const source = sources.find(s => s.id === id);

    if (!source) {
      return reply.status(404).send({ error: 'Source not found' });
    }

    source.enabled = enabled;
    await saveSources(sources);

    return { success: true };
  });

  // 同步单个源
  fastify.post('/community/sources/:id/sync', async (request, reply) => {
    const { id } = request.params as { id: string };
    const sources = await loadSources();
    const source = sources.find(s => s.id === id);

    if (!source) {
      return reply.status(404).send({ error: 'Source not found' });
    }

    let templates: Template[] = [];

    try {
      switch (source.type) {
        case 'github':
          templates = await fetchFromGitHub(source);
          break;
        case 'url':
          if (source.url) {
            templates = await fetchFromUrl(source.url);
          }
          break;
        case 'builtin':
          templates = BUILTIN_TEMPLATES;
          break;
      }

      return { success: true, count: templates.length, templates };
    } catch (err) {
      console.error('Sync failed:', err);
      return reply.status(500).send({ error: 'Sync failed' });
    }
  });

  // 获取所有启用的社区模板
  fastify.get('/community/templates', async (request, reply) => {
    const sources = await loadSources();
    const allTemplates: Template[] = [...BUILTIN_TEMPLATES];

    for (const source of sources) {
      if (!source.enabled || source.type === 'builtin') continue;

      try {
        let templates: Template[] = [];

        switch (source.type) {
          case 'github':
            templates = await fetchFromGitHub(source);
            break;
          case 'url':
            if (source.url) {
              templates = await fetchFromUrl(source.url);
            }
            break;
        }

        allTemplates.push(...templates);
      } catch (err) {
        console.error(`Failed to fetch from ${source.id}:`, err);
      }
    }

    // 去重
    const seen = new Set<string>();
    const unique = allTemplates.filter(t => {
      if (seen.has(t.id)) return false;
      seen.add(t.id);
      return true;
    });

    return unique;
  });

  // 添加自定义源
  fastify.post('/community/sources', async (request, reply) => {
    const { type, url, repo, name, description } = request.body as {
      type: 'github' | 'url';
      url?: string;
      repo?: string;
      name?: string;
      description?: string;
    };

    if (!type || (type === 'github' && !repo) || (type === 'url' && !url)) {
      return reply.status(400).send({ error: 'Missing required fields' });
    }

    const sources = await loadSources();
    const id = type === 'github'
      ? `custom-github-${Date.now()}`
      : `custom-url-${Date.now()}`;

    const newSource: CommunitySource = {
      id,
      name: name || (type === 'github' ? repo : url),
      description: description || '用户添加的源',
      type,
      url,
      repo,
      enabled: true,
    };

    sources.push(newSource);
    await saveSources(sources);

    return { success: true, source: newSource };
  });

  // 删除自定义源
  fastify.delete('/community/sources/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    // 不允许删除默认源
    if (DEFAULT_SOURCES.some(s => s.id === id)) {
      return reply.status(400).send({ error: 'Cannot delete default source' });
    }

    const sources = await loadSources();
    const filtered = sources.filter(s => s.id !== id);
    await saveSources(filtered);

    return { success: true };
  });
}
