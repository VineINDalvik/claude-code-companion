import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { readFile, writeFile } from 'fs/promises';
import { existsSync, mkdirSync } from 'fs';
import * as path from 'path';
import { homedir } from 'os';

interface Settings {
  model?: string;
  permissionMode?: string;
  cwd?: string;
  anthropicApiKey?: string;
  baseUrl?: string;
}

// Claude Code settings path
const CLAUDE_SETTINGS_PATH = path.join(homedir(), '.claude', 'settings.json');
// Companion settings path (for API key and other companion-specific settings)
const COMPANION_SETTINGS_PATH = path.join(homedir(), '.claude-companion', 'settings.json');

async function loadCompanionSettings(): Promise<Settings> {
  try {
    if (existsSync(COMPANION_SETTINGS_PATH)) {
      const content = await readFile(COMPANION_SETTINGS_PATH, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.error('Failed to load companion settings:', err);
  }
  return {};
}

async function saveCompanionSettings(settings: Settings) {
  const dir = path.join(homedir(), '.claude-companion');
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  await writeFile(COMPANION_SETTINGS_PATH, JSON.stringify(settings, null, 2));
}

export async function settingsRoutes(fastify: FastifyInstance) {
  // Get current settings
  fastify.get('/settings', async (request, reply) => {
    try {
      // Read Claude Code settings
      let claudeSettings: any = {};
      if (existsSync(CLAUDE_SETTINGS_PATH)) {
        const content = await readFile(CLAUDE_SETTINGS_PATH, 'utf-8');
        claudeSettings = JSON.parse(content);
      }

      // Read Companion settings
      const companionSettings = await loadCompanionSettings();

      // Get environment info
      const cwd = process.cwd();
      const env = process.env;

      return {
        model: claudeSettings.model || env.CLAUDE_MODEL || 'claude-sonnet-4-20250514',
        permissionMode: claudeSettings.permissionMode || 'default',
        cwd,
        anthropicApiKey: companionSettings.anthropicApiKey || env.ANTHROPIC_API_KEY || '',
        baseUrl: companionSettings.baseUrl || claudeSettings.env?.ANTHROPIC_BASE_URL || env.ANTHROPIC_BASE_URL || '',
        apiKeySource: env.ANTHROPIC_API_KEY ? 'environment' : companionSettings.anthropicApiKey ? 'companion' : '/login managed key',
        mcpServers: Object.entries(claudeSettings.mcpServers || {}).map(([name, config]: [string, any]) => ({
          name,
          status: 'connected'
        }))
      };
    } catch (err) {
      console.error('Failed to read settings:', err);
      return {
        model: 'claude-sonnet-4-20250514',
        permissionMode: 'default',
        cwd: process.cwd(),
        anthropicApiKey: '',
        baseUrl: '',
        apiKeySource: 'unknown',
        mcpServers: []
      };
    }
  });

  // Update settings
  fastify.put('/settings', async (
    request: FastifyRequest<{ Body: Settings }>,
    reply: FastifyReply
  ) => {
    try {
      const { model, permissionMode, cwd, anthropicApiKey, baseUrl } = request.body;

      // Read existing Claude Code settings
      let claudeSettings: any = {};
      if (existsSync(CLAUDE_SETTINGS_PATH)) {
        const content = await readFile(CLAUDE_SETTINGS_PATH, 'utf-8');
        claudeSettings = JSON.parse(content);
      }

      // Update Claude Code settings
      if (model) claudeSettings.model = model;
      if (permissionMode) claudeSettings.permissionMode = permissionMode;

      // Update env if baseUrl provided
      if (baseUrl) {
        if (!claudeSettings.env) claudeSettings.env = {};
        claudeSettings.env.ANTHROPIC_BASE_URL = baseUrl;
      }

      // Write Claude Code settings
      await writeFile(CLAUDE_SETTINGS_PATH, JSON.stringify(claudeSettings, null, 2));

      // Save Companion-specific settings (API key, etc)
      const companionSettings = await loadCompanionSettings();
      if (anthropicApiKey !== undefined) companionSettings.anthropicApiKey = anthropicApiKey;
      if (baseUrl !== undefined) companionSettings.baseUrl = baseUrl;
      await saveCompanionSettings(companionSettings);

      return { success: true, message: 'Settings updated' };
    } catch (err) {
      console.error('Failed to update settings:', err);
      return reply.status(500).send({ error: 'Failed to update settings' });
    }
  });

  // Get available models
  fastify.get('/settings/models', async (request, reply) => {
    return {
      models: [
        { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4 (Default)', description: 'Best balance of speed and intelligence' },
        { id: 'claude-opus-4-20250514', name: 'Claude Opus 4', description: 'Most intelligent, slower' },
        { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', description: 'Previous generation' },
        { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku', description: 'Fast and efficient' },
        { id: 'pub-glm-5', name: 'GLM-5 (Custom)', description: 'Custom model' },
      ]
    };
  });

  // Get list of available agents
  fastify.get('/settings/agents', async (request, reply) => {
    return {
      builtInAgents: [
        { id: 'bash', name: 'Bash', description: 'Command execution specialist' },
        { id: 'general-purpose', name: 'General Purpose', description: 'Multi-step tasks' },
        { id: 'explore', name: 'Explore', description: 'Codebase exploration' },
        { id: 'plan', name: 'Plan', description: 'Implementation planning' },
      ]
    };
  });
}
