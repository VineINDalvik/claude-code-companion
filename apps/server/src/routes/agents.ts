import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { readFile, writeFile } from 'fs/promises';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import * as path from 'path';
import { homedir } from 'os';
import { BUILTIN_TEMPLATES, createFromTemplate, Template } from '../templates/index';

interface Agent {
  id: string;
  name: string;
  description: string;
  systemPrompt?: string;
  tools: string[];
  avatar: string;
  color: string;
}

interface Skill {
  id: string;
  name: string;
  description: string;
  prompt: string;
  category: string;
}

// Custom agents storage path
const CUSTOM_AGENTS_PATH = path.join(homedir(), '.claude-companion', 'agents.json');
const CUSTOM_SKILLS_PATH = path.join(homedir(), '.claude-companion', 'skills.json');

// Ensure directory exists
const ensureDir = () => {
  const dir = path.join(homedir(), '.claude-companion');
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
};

// 同步到 Claude Code commands 目录
const syncToClaudeCode = async () => {
  const commandsDir = path.join(homedir(), '.claude', 'commands');
  if (!existsSync(commandsDir)) {
    mkdirSync(commandsDir, { recursive: true });
  }

  // 同步 Skills
  try {
    const skillsData = await readFile(CUSTOM_SKILLS_PATH, 'utf-8');
    const skills = JSON.parse(skillsData);
    for (const skill of skills) {
      if (skill.id) {
        const content = `---
description: ${skill.description}
---

${skill.prompt}`;
        writeFileSync(path.join(commandsDir, `${skill.id}.md`), content);
      }
    }
  } catch (e) {}

  // 同步 Agents
  try {
    const agentsData = await readFile(CUSTOM_AGENTS_PATH, 'utf-8');
    const agents = JSON.parse(agentsData);
    for (const agent of agents) {
      if (agent.id && agent.id !== 'test-agent') {
        const content = `---
description: 启动 ${agent.name} Agent - ${agent.description}
allowed-tools: [${(agent.tools || []).join(', ')}]
---

你现在是 **${agent.name}**。

${agent.description}

${agent.systemPrompt || ''}

请根据用户的请求执行任务。`;
        writeFileSync(path.join(commandsDir, `agent-${agent.id}.md`), content);
      }
    }
  } catch (e) {}
};

// 从 Claude Code commands 目录导入到 Companion
const syncFromClaudeCode = async () => {
  const commandsDir = path.join(homedir(), '.claude', 'commands');
  if (!existsSync(commandsDir)) {
    return { imported: 0, message: 'Commands directory not found' };
  }

  const files = require('fs').readdirSync(commandsDir).filter((f: string) => f.endsWith('.md'));
  let imported = 0;

  // 加载现有数据
  let existingAgents = await loadCustomAgents();
  let existingSkills = await loadCustomSkills();
  const existingAgentIds = new Set(existingAgents.map(a => a.id));
  const existingSkillIds = new Set(existingSkills.map(s => s.id));

  for (const file of files) {
    const filePath = path.join(commandsDir, file);
    const content = require('fs').readFileSync(filePath, 'utf-8');

    // 解析 frontmatter
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!frontmatterMatch) continue;

    const [, frontmatter, body] = frontmatterMatch;
    const descriptionMatch = frontmatter.match(/description:\s*(.+)/);
    const toolsMatch = frontmatter.match(/allowed-tools:\s*\[(.+)\]/);

    const name = file.replace('.md', '').replace(/^agent-/, '');
    const description = descriptionMatch ? descriptionMatch[1].trim() : '';

    // 判断是 Agent 还是 Skill
    if (file.startsWith('agent-')) {
      // Agent
      if (!existingAgentIds.has(name)) {
        existingAgents.push({
          id: name,
          name: name.replace(/-/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()),
          description: description.replace(/^启动\s*.+?\s*Agent\s*-\s*/, ''),
          systemPrompt: body.trim(),
          tools: toolsMatch ? toolsMatch[1].split(',').map((t: string) => t.trim()) : ['Read', 'Bash'],
          avatar: '🤖',
          color: '#6366f1'
        });
        imported++;
      }
    } else {
      // Skill
      if (!existingSkillIds.has(name)) {
        existingSkills.push({
          id: name,
          name: name.replace(/-/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()),
          description: description,
          prompt: body.trim(),
          category: 'other'
        });
        imported++;
      }
    }
  }

  // 保存
  await saveCustomAgents(existingAgents);
  await saveCustomSkills(existingSkills);

  return { imported, message: `Imported ${imported} new items from Claude Code` };
};

// Built-in agents from Claude Code
const BUILTIN_AGENTS = [
  {
    id: 'bash',
    name: 'Bash',
    description: 'Command execution specialist for running bash commands. Use this for git operations, command execution, and other terminal tasks.',
    type: 'agent' as const,
    tools: ['Bash']
  },
  {
    id: 'general-purpose',
    name: 'General Purpose',
    description: 'General-purpose agent for researching complex questions, searching for code, and executing multi-step tasks.',
    type: 'agent' as const,
    tools: ['Read', 'Grep', 'Glob', 'WebFetch', 'WebSearch', 'Bash', 'Write', 'Edit']
  },
  {
    id: 'explore',
    name: 'Explore',
    description: 'Fast agent specialized for exploring codebases. Use when you need to quickly find files by patterns, search code for keywords, or answer questions about the codebase.',
    type: 'agent' as const,
    tools: ['Glob', 'Grep', 'Read', 'WebFetch', 'WebSearch']
  },
  {
    id: 'plan',
    name: 'Plan',
    description: 'Software architect agent for designing implementation plans. Returns step-by-step plans, identifies critical files and considers architectural trade-offs.',
    type: 'agent' as const,
    tools: ['Glob', 'Grep', 'Read', 'WebFetch', 'WebSearch']
  }
];

// Built-in skills from Claude Code
const BUILTIN_SKILLS = [
  { id: 'commit', name: 'Create Git Commit', description: 'Create a new git commit with a message describing the staged changes.', type: 'skill' as const },
  { id: 'review-pr', name: 'Review Pull Request', description: 'Review a pull request and provide feedback on the changes.', type: 'skill' as const },
];

async function loadCustomAgents(): Promise<Agent[]> {
  try {
    if (existsSync(CUSTOM_AGENTS_PATH)) {
      const content = await readFile(CUSTOM_AGENTS_PATH, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.error('Failed to load custom agents:', err);
  }
  return [];
}

async function saveCustomAgents(agents: Agent[]) {
  ensureDir();
  await writeFile(CUSTOM_AGENTS_PATH, JSON.stringify(agents, null, 2));
  syncToClaudeCode(); // 自动同步到 Claude Code
}

async function loadCustomSkills(): Promise<Skill[]> {
  try {
    if (existsSync(CUSTOM_SKILLS_PATH)) {
      const content = await readFile(CUSTOM_SKILLS_PATH, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.error('Failed to load custom skills:', err);
  }
  return [];
}

async function saveCustomSkills(skills: Skill[]) {
  ensureDir();
  await writeFile(CUSTOM_SKILLS_PATH, JSON.stringify(skills, null, 2));
  syncToClaudeCode(); // 自动同步到 Claude Code
}

export async function agentsRoutes(fastify: FastifyInstance) {
  // List all agents (built-in + custom)
  fastify.get('/agents', async (request, reply) => {
    const customAgents = await loadCustomAgents();
    return [...BUILTIN_AGENTS, ...customAgents.map(a => ({ ...a, type: 'agent' as const }))];
  });

  // List all skills (built-in + custom)
  fastify.get('/skills', async (request, reply) => {
    const customSkills = await loadCustomSkills();
    return [...BUILTIN_SKILLS, ...customSkills.map(s => ({ ...s, type: 'skill' as const }))];
  });

  // Get combined list
  fastify.get('/all', async (request, reply) => {
    const customAgents = await loadCustomAgents();
    const customSkills = await loadCustomSkills();
    return {
      agents: [...BUILTIN_AGENTS, ...customAgents.map(a => ({ ...a, type: 'agent' as const }))],
      skills: [...BUILTIN_SKILLS, ...customSkills.map(s => ({ ...s, type: 'skill' as const }))]
    };
  });

  // Create new agent
  fastify.post('/agents/create', async (
    request: FastifyRequest<{ Body: Partial<Agent> }>,
    reply: FastifyReply
  ) => {
    const { name, description, systemPrompt, tools, avatar, color } = request.body;

    if (!name?.trim()) {
      return reply.status(400).send({ error: 'Name is required' });
    }

    const customAgents = await loadCustomAgents();

    // 生成 ID：尝试用英文名，否则用时间戳
    let id = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    if (!id) {
      id = `agent-${Date.now()}`;
    }
    // 确保 ID 唯一
    if (customAgents.some(a => a.id === id)) {
      id = `${id}-${Date.now()}`;
    }

    const newAgent: Agent = {
      id,
      name: name.trim(),
      description: description || '',
      systemPrompt,
      tools: tools || ['Read', 'Bash'],
      avatar: avatar || '🤖',
      color: color || '#6366f1'
    };

    customAgents.push(newAgent);
    await saveCustomAgents(customAgents);

    return { success: true, agent: newAgent };
  });

  // Create new skill
  fastify.post('/skills/create', async (
    request: FastifyRequest<{ Body: Partial<Skill> }>,
    reply: FastifyReply
  ) => {
    const { name, description, prompt, category } = request.body;

    if (!name?.trim()) {
      return reply.status(400).send({ error: 'Name is required' });
    }

    const customSkills = await loadCustomSkills();

    // 生成 ID
    let id = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    if (!id) {
      id = `skill-${Date.now()}`;
    }
    if (customSkills.some(s => s.id === id)) {
      id = `${id}-${Date.now()}`;
    }

    const newSkill: Skill = {
      id,
      name: name.trim(),
      description: description || '',
      prompt: prompt || '',
      category: category || 'other'
    };

    customSkills.push(newSkill);
    await saveCustomSkills(customSkills);

    return { success: true, skill: newSkill };
  });

  // Delete custom agent
  fastify.delete('/agents/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const customAgents = await loadCustomAgents();
    const filtered = customAgents.filter(a => a.id !== id);
    await saveCustomAgents(filtered);
    return { success: true };
  });

  // Delete custom skill
  fastify.delete('/skills/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const customSkills = await loadCustomSkills();
    const filtered = customSkills.filter(s => s.id !== id);
    await saveCustomSkills(filtered);
    return { success: true };
  });

  // Get specific agent/skill by ID
  fastify.get('/:type/:id', async (request, reply) => {
    const { type, id } = request.params as { type: string; id: string };

    if (type === 'agent') {
      const builtin = BUILTIN_AGENTS.find(a => a.id === id);
      if (builtin) return builtin;

      const customAgents = await loadCustomAgents();
      const custom = customAgents.find(a => a.id === id);
      if (custom) return { ...custom, type: 'agent' };

      return reply.status(404).send({ error: 'Agent not found' });
    } else if (type === 'skill') {
      const builtin = BUILTIN_SKILLS.find(s => s.id === id);
      if (builtin) return builtin;

      const customSkills = await loadCustomSkills();
      const custom = customSkills.find(s => s.id === id);
      if (custom) return { ...custom, type: 'skill' };

      return reply.status(404).send({ error: 'Skill not found' });
    }

    return reply.status(400).send({ error: 'Invalid type. Use "agent" or "skill".' });
  });

  // ========== 模板 API ==========

  // 获取所有模板
  fastify.get('/templates', async (request, reply) => {
    const { type, category } = request.query as { type?: string; category?: string };

    let templates = BUILTIN_TEMPLATES;

    if (type) {
      templates = templates.filter(t => t.type === type);
    }
    if (category) {
      templates = templates.filter(t => t.category === category);
    }

    return templates;
  });

  // 获取单个模板
  fastify.get('/templates/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const template = BUILTIN_TEMPLATES.find(t => t.id === id);

    if (!template) {
      return reply.status(404).send({ error: 'Template not found' });
    }

    return template;
  });

  // 从模板创建 Agent/Skill
  fastify.post('/templates/:id/create', async (request, reply) => {
    const { id } = request.params as { id: string };
    const template = BUILTIN_TEMPLATES.find(t => t.id === id);

    if (!template) {
      return reply.status(404).send({ error: 'Template not found' });
    }

    const data = createFromTemplate(template);

    if (template.type === 'agent') {
      const customAgents = await loadCustomAgents();

      // 检查是否已存在
      if (customAgents.some(a => a.id === data.id)) {
        return reply.status(400).send({ error: 'Agent already exists' });
      }

      const newAgent: Agent = {
        id: data.id,
        name: data.name,
        description: data.description,
        systemPrompt: data.systemPrompt,
        tools: data.tools,
        avatar: '🤖',
        color: '#6366f1'
      };

      customAgents.push(newAgent);
      await saveCustomAgents(customAgents);

      return { success: true, agent: newAgent, type: 'agent' };
    } else {
      const customSkills = await loadCustomSkills();

      if (customSkills.some(s => s.id === data.id)) {
        return reply.status(400).send({ error: 'Skill already exists' });
      }

      const newSkill: Skill = {
        id: data.id,
        name: data.name,
        description: data.description,
        prompt: data.prompt || '',
        category: data.category
      };

      customSkills.push(newSkill);
      await saveCustomSkills(customSkills);

      return { success: true, skill: newSkill, type: 'skill' };
    }
  });

  // 同步（从 Claude Code 导入）
  fastify.post('/sync', async (request, reply) => {
    const result = await syncFromClaudeCode();
    return result;
  });
}
