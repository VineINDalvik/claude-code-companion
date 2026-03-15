// 社区模板源 - 从外部平台获取 Agent 和 Skill

import fetch from 'node-fetch';
import { Template } from './index';

export interface CommunitySource {
  id: string;
  name: string;
  description: string;
  type: 'github' | 'url' | 'builtin';
  url?: string;
  repo?: string;  // GitHub repo: owner/repo
  path?: string;  // Path within repo
  enabled: boolean;
  lastSync?: number;
  templates?: Template[];
}

// 预定义的社区源
export const DEFAULT_SOURCES: CommunitySource[] = [
  {
    id: 'builtin',
    name: '内置模板库',
    description: 'Claude Companion 精选的高质量模板',
    type: 'builtin',
    enabled: true,
  },
  {
    id: 'anthropic-official',
    name: 'Anthropic 官方示例',
    description: 'Claude Code 官方提供的 Skill 示例',
    type: 'github',
    repo: 'anthropics/claude-code',
    path: '.claude/commands',
    enabled: true,
  },
  {
    id: 'agency-agents',
    name: 'Agency Agents',
    description: '高质量的 Agent 集合，包含工程、设计、营销等多个领域',
    type: 'github',
    repo: 'msitarzewski/agency-agents',
    enabled: true,
  },
  {
    id: 'cline-workflows',
    name: 'Cline Workflows',
    description: 'Cline 社区的工作流模板',
    type: 'github',
    repo: 'cline/prompts',
    path: 'workflows',
    enabled: false,
  },
];

// GitHub API 缓存
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 1000 * 60 * 30; // 30 分钟

// 从 GitHub 获取模板
export async function fetchFromGitHub(source: CommunitySource): Promise<Template[]> {
  if (!source.repo) return [];

  const cacheKey = `github:${source.repo}:${source.path || ''}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  try {
    // GitHub Token 避免 API 限流
    const githubToken = process.env.GITHUB_TOKEN;
    const headers: Record<string, string> = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'Claude-Companion/1.0',
    };
    if (githubToken) {
      headers['Authorization'] = `token ${githubToken}`;
    }

    // 获取仓库内容
    let apiUrl = source.path
      ? `https://api.github.com/repos/${source.repo}/contents/${source.path}`
      : `https://api.github.com/repos/${source.repo}/contents`;

    const res = await fetch(apiUrl, { headers });

    if (!res.ok) {
      console.error(`GitHub API error: ${res.status} ${res.statusText}`);
      return [];
    }

    const files = await res.json();
    const templates: Template[] = [];
    const allFiles: { name: string; download_url: string }[] = [];

    // 如果是目录，收集所有 .md 文件（包括子目录）
    if (Array.isArray(files)) {
      for (const item of files) {
        if (item.type === 'file' && item.name.endsWith('.md')) {
          allFiles.push({ name: item.name, download_url: item.download_url });
        } else if (item.type === 'dir' && !source.path) {
          // 如果没有指定路径，递归获取子目录内容
          try {
            const subRes = await fetch(
              `https://api.github.com/repos/${source.repo}/contents/${item.path}`,
              { headers }
            );
            if (subRes.ok) {
              const subFiles = await subRes.json();
              if (Array.isArray(subFiles)) {
                for (const subFile of subFiles) {
                  if (subFile.type === 'file' && subFile.name.endsWith('.md')) {
                    allFiles.push({ name: subFile.name, download_url: subFile.download_url });
                  }
                }
              }
            }
          } catch (e) {
            console.error(`Failed to fetch subdir ${item.path}:`, e);
          }
        }
      }
    } else if (files.type === 'file') {
      allFiles.push({ name: files.name, download_url: files.download_url });
    }

    console.log(`[Community] Found ${allFiles.length} .md files in ${source.repo}`);

    // 解析 .md 文件
    for (const file of allFiles.slice(0, 30)) { // 限制数量
      try {
        const contentRes = await fetch(file.download_url);
        const content = await contentRes.text();

        const parsed = parseMarkdownTemplate(content, file.name, source);
        if (parsed) {
          templates.push(parsed);
        }
      } catch (e) {
        console.error(`Failed to parse ${file.name}:`, e);
      }
    }

    cache.set(cacheKey, { data: templates, timestamp: Date.now() });
    console.log(`[Community] Fetched ${templates.length} templates from ${source.repo}`);
    return templates;
  } catch (error) {
    console.error('Failed to fetch from GitHub:', error);
    return [];
  }
}

// 解析 Markdown 模板
function parseMarkdownTemplate(content: string, filename: string, source: CommunitySource): Template | null {
  // 解析 frontmatter
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!frontmatterMatch) return null;

  const [, frontmatter, body] = frontmatterMatch;

  // 提取字段 - 支持多种格式
  // 格式1: Claude Code 格式
  const descriptionMatch = frontmatter.match(/description:\s*["']?(.+?)["']?(?:\n|$)/);
  const toolsMatch = frontmatter.match(/allowed-tools:\s*\[(.+)\]/);
  const tagsMatch = frontmatter.match(/tags:\s*\[(.+)\]/);

  // 格式2: Agency Agents 格式
  const nameMatch2 = frontmatter.match(/^name:\s*(.+)$/m);
  const descriptionMatch2 = frontmatter.match(/^description:\s*(.+)$/m);
  const colorMatch = frontmatter.match(/^color:\s*(.+)$/m);
  const emojiMatch = frontmatter.match(/^emoji:\s*(.+)$/m);

  // 确定使用哪种格式
  let name: string, description: string, tools: string[], tags: string[];
  const id = filename.replace('.md', '').replace(/^(agent|skill)-/, '');

  if (nameMatch2) {
    // Agency Agents 格式
    name = nameMatch2[1].trim();
    description = descriptionMatch2?.[1]?.trim() || '';
    tools = ['Read', 'Bash', 'Edit', 'Glob', 'Grep']; // 默认工具
    tags = ['agent', source.repo?.split('/')[1] || 'community'];
  } else {
    // Claude Code 格式
    name = id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    description = descriptionMatch?.[1]?.trim().replace(/["']/g, '') || '';
    tools = toolsMatch?.[1]?.split(',').map((t: string) => t.trim()) || [];
    tags = tagsMatch?.[1]?.split(',').map((t: string) => t.trim().replace(/["']/g, '')) || [];
  }

  // 判断是 Agent 还是 Skill
  const isAgent = filename.includes('agent') ||
                  body.includes('你现在是') ||
                  body.includes('You are now') ||
                  body.includes('You are **') ||
                  !!nameMatch2; // agency-agents 全部是 agent

  // 从 body 提取名称（如果 frontmatter 没有）
  if (!name || name === id.replace(/-/g, ' ')) {
    const bodyNameMatch = body.match(/\*\*(.+?)\*\*/);
    const titleMatch = body.match(/^#\s+(.+)$/m);
    name = bodyNameMatch?.[1] || titleMatch?.[1] || id.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  return {
    id: isAgent ? `agent-${id}` : `skill-${id}`,
    name,
    type: isAgent ? 'agent' : 'skill',
    category: guessCategory(body, tags, name),
    description: description || `${source.name} 提供的模板`,
    prompt: body.trim(),
    tools,
    tags: tags.length > 0 ? tags : [isAgent ? 'agent' : 'skill'],
    author: source.name,
    source: source.url || `https://github.com/${source.repo}`,
  };
}

// 根据内容猜测分类
function guessCategory(content: string, tags: string[], name: string): string {
  const lowerContent = content.toLowerCase();
  const lowerName = name.toLowerCase();
  const lowerTags = tags.map(t => t.toLowerCase());

  // 根据名称判断
  if (lowerName.includes('test')) return '测试';
  if (lowerName.includes('security')) return '安全';
  if (lowerName.includes('design')) return '设计';
  if (lowerName.includes('market') || lowerName.includes('sale')) return '营销';
  if (lowerName.includes('data')) return '分析';
  if (lowerName.includes('doc')) return '创作';

  // 根据标签判断
  if (lowerTags.includes('test') || lowerContent.includes('test')) return '测试';
  if (lowerTags.includes('security') || lowerContent.includes('security')) return '安全';
  if (lowerTags.includes('performance') || lowerContent.includes('optimization')) return '优化';
  if (lowerTags.includes('doc') || lowerContent.includes('documentation')) return '创作';
  if (lowerTags.includes('pr') || lowerTags.includes('review') || lowerContent.includes('pull request')) return '开发';
  if (lowerTags.includes('git') || lowerTags.includes('commit')) return '开发';
  if (lowerTags.includes('ci') || lowerTags.includes('cd') || lowerContent.includes('pipeline')) return '开发';

  return '开发';
}

// 从 URL 获取模板列表
export async function fetchFromUrl(url: string): Promise<Template[]> {
  try {
    const res = await fetch(url);
    const data = await res.json();

    if (Array.isArray(data)) {
      return data.filter(t => t.id && t.name && t.type);
    }

    return [];
  } catch (error) {
    console.error('Failed to fetch from URL:', error);
    return [];
  }
}

// 获取所有启用的社区源
export async function fetchAllSources(sources: CommunitySource[]): Promise<{
  source: CommunitySource;
  templates: Template[];
}[]> {
  const results = [];

  for (const source of sources) {
    if (!source.enabled) continue;

    let templates: Template[] = [];

    switch (source.type) {
      case 'builtin':
        // 内置模板在另一个文件中
        break;
      case 'github':
        templates = await fetchFromGitHub(source);
        break;
      case 'url':
        if (source.url) {
          templates = await fetchFromUrl(source.url);
        }
        break;
    }

    results.push({ source, templates });
  }

  return results;
}
