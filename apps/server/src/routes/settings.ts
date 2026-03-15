import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { readFile, writeFile } from 'fs/promises';
import { existsSync } from 'fs';
import * as path from 'path';
import { homedir } from 'os';

interface Settings {
  model?: string;
  permissionMode?: string;
  cwd?: string;
}

// Claude Code settings path
const CLAUDE_SETTINGS_PATH = path.join(homedir(), '.claude', 'settings.json');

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

      // Get environment info
      const cwd = process.cwd();
      const env = process.env;

      return {
        model: claudeSettings.model || env.CLAUDE_MODEL || 'claude-sonnet-4-20250514',
        permissionMode: claudeSettings.permissionMode || 'default',
        cwd,
        apiKeySource: env.ANTHROPIC_API_KEY ? 'environment' : '/login managed key',
        mcpServers: Object.entries(claudeSettings.mcpServers || {}).map(([name, config]: [string, any]) => ({
          name,
          status: 'connected' // Assume connected if in config
        }))
      };
    } catch (err) {
      console.error('Failed to read settings:', err);
      return {
        model: 'claude-sonnet-4-20250514',
        permissionMode: 'default',
        cwd: process.cwd(),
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
      const { model, permissionMode, cwd } = request.body;

      // Read existing settings
      let settings: any = {};
      if (existsSync(CLAUDE_SETTINGS_PATH)) {
        const content = await readFile(CLAUDE_SETTINGS_PATH, 'utf-8');
        settings = JSON.parse(content);
      }

      // Update settings
      if (model) settings.model = model;
      if (permissionMode) settings.permissionMode = permissionMode;

      // Write back
      await writeFile(CLAUDE_SETTINGS_PATH, JSON.stringify(settings, null, 2));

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
      ]
    };
  });

  // Get list of available agents
  fastify.get('/settings/agents', async (request, reply) => {
    // Read from Claude Code's agent definitions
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
