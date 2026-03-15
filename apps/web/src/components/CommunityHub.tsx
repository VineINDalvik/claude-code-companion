'use client';

import { useState, useEffect } from 'react';

interface Source {
  id: string;
  name: string;
  description: string;
  type: 'github' | 'url' | 'builtin';
  repo?: string;
  enabled: boolean;
}

interface Template {
  id: string;
  name: string;
  type: 'agent' | 'skill';
  category: string;
  description: string;
  prompt: string;
  tools?: string[];
  tags: string[];
  author: string;
  source?: string;
}

export function CommunityHub() {
  const [sources, setSources] = useState<Source[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [filter, setFilter] = useState({ type: 'all', search: '' });

  const loadSources = async () => {
    setLoading(true);
    try {
      const hostname = window.location.hostname;
      const [sourcesRes, templatesRes] = await Promise.all([
        fetch(`http://${hostname}:3100/api/community/sources`),
        fetch(`http://${hostname}:3100/api/community/templates`),
      ]);
      const sourcesData = await sourcesRes.json();
      const templatesData = await templatesRes.json();
      setSources(Array.isArray(sourcesData) ? sourcesData : []);
      setTemplates(Array.isArray(templatesData) ? templatesData : []);
    } catch (err) {
      console.error('Failed to load community data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSources();
  }, []);

  const toggleSource = async (sourceId: string, enabled: boolean) => {
    try {
      const hostname = window.location.hostname;
      await fetch(`http://${hostname}:3100/api/community/sources/${sourceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled }),
      });
      loadSources();
    } catch (err) {
      setMessage('操作失败');
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const syncSource = async (sourceId: string) => {
    setSyncing(sourceId);
    try {
      const hostname = window.location.hostname;
      const res = await fetch(`http://${hostname}:3100/api/community/sources/${sourceId}/sync`, {
        method: 'POST',
      });
      const data = await res.json();
      setMessage(`✅ 同步完成，获取 ${data.count || 0} 个模板`);
      loadSources();
    } catch (err) {
      setMessage('同步失败');
    } finally {
      setSyncing(null);
    }
    setTimeout(() => setMessage(null), 3000);
  };

  const addTemplate = async (template: Template) => {
    setAdding(template.id);
    try {
      const hostname = window.location.hostname;
      const res = await fetch(`http://${hostname}:3100/api/templates/${template.id}/create`, {
        method: 'POST',
      });
      const data = await res.json();

      if (data.success) {
        setMessage(`✅ ${template.name} 已添加`);
      } else if (data.error?.includes('already exists')) {
        setMessage('⚠️ 已存在，无需重复添加');
      } else {
        setMessage(data.error || '添加失败');
      }
    } catch (err) {
      setMessage('添加失败');
    } finally {
      setAdding(null);
    }
    setTimeout(() => setMessage(null), 3000);
  };

  const filteredTemplates = templates.filter(t => {
    if (filter.type !== 'all' && t.type !== filter.type) return false;
    if (filter.search && !t.name.toLowerCase().includes(filter.search.toLowerCase()) &&
        !t.description.toLowerCase().includes(filter.search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {message && (
        <div className={`mx-3 mt-2 p-2 rounded text-sm text-center ${
          message.includes('✅') ? 'bg-green-600 text-white' : message.includes('⚠️') ? 'bg-yellow-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {message}
        </div>
      )}

      {/* 源管理 */}
      <div className="p-3 border-b border-gray-700">
        <h3 className="text-sm font-medium text-white mb-2">📡 社区源</h3>
        <div className="space-y-2">
          {sources.map(source => (
            <div key={source.id} className="flex items-center justify-between p-2 bg-gray-800 rounded">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-white">{source.name}</span>
                  {source.type === 'github' && <span className="text-xs text-gray-500">{source.repo}</span>}
                </div>
                <p className="text-xs text-gray-500">{source.description}</p>
              </div>
              <div className="flex items-center gap-2">
                {source.type !== 'builtin' && (
                  <button
                    onClick={() => syncSource(source.id)}
                    disabled={syncing === source.id}
                    className="px-2 py-1 text-xs bg-gray-700 text-gray-300 rounded hover:bg-gray-600 disabled:opacity-50"
                  >
                    {syncing === source.id ? '同步中...' : '🔄 同步'}
                  </button>
                )}
                <button
                  onClick={() => toggleSource(source.id, !source.enabled)}
                  className={`w-10 h-5 rounded-full relative transition-colors ${
                    source.enabled ? 'bg-green-600' : 'bg-gray-600'
                  }`}
                >
                  <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    source.enabled ? 'left-5' : 'left-0.5'
                  }`} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 添加自定义源 */}
      <div className="p-3 border-b border-gray-700">
        <h3 className="text-sm font-medium text-white mb-2">➕ 添加自定义源</h3>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="GitHub 仓库 (owner/repo) 或 JSON URL"
            className="flex-1 px-3 py-2 bg-gray-800 text-white rounded border border-gray-600 focus:border-green-500 focus:outline-none text-sm"
          />
          <button className="px-4 py-2 bg-green-600 text-white rounded text-sm hover:bg-green-700">
            添加
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-1">
          支持 GitHub 仓库或返回 JSON 数组的 URL
        </p>
      </div>

      {/* 模板列表 */}
      <div className="p-3 border-b border-gray-700">
        <div className="flex gap-2">
          <div className="flex gap-1">
            {['all', 'agent', 'skill'].map(type => (
              <button key={type}
                onClick={() => setFilter({ ...filter, type })}
                className={`px-3 py-1 rounded text-xs ${
                  filter.type === type
                    ? type === 'agent' ? 'bg-blue-600 text-white' : type === 'skill' ? 'bg-purple-600 text-white' : 'bg-gray-600 text-white'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}>
                {type === 'all' ? '全部' : type === 'agent' ? '🤖' : '⚡'}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={filter.search}
            onChange={(e) => setFilter({ ...filter, search: e.target.value })}
            placeholder="搜索..."
            className="flex-1 px-3 py-1 bg-gray-800 text-white rounded border border-gray-600 focus:border-green-500 focus:outline-none text-sm"
          />
        </div>
      </div>

      {/* 模板网格 */}
      <div className="flex-1 overflow-auto p-2">
        {loading ? (
          <div className="text-center text-gray-400 py-8">加载中...</div>
        ) : filteredTemplates.length === 0 ? (
          <div className="text-center text-gray-400 py-8">
            <p>暂无模板</p>
            <p className="text-xs mt-1">启用社区源并点击同步获取模板</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {filteredTemplates.map(template => (
              <div key={template.id}
                className="p-3 bg-gray-800 rounded border border-gray-700 hover:border-gray-500">
                <div className="flex items-start gap-2">
                  <div className={`w-8 h-8 rounded flex items-center justify-center text-base flex-shrink-0 ${
                    template.type === 'agent' ? 'bg-blue-600' : 'bg-purple-600'
                  }`}>
                    {template.type === 'agent' ? '🤖' : '⚡'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white text-sm truncate">{template.name}</span>
                      <span className="text-xs text-gray-500">{template.author}</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1 line-clamp-2">{template.description}</p>

                    <div className="flex flex-wrap gap-1 mt-2">
                      {template.tags?.slice(0, 3).map(tag => (
                        <span key={tag} className="text-xs bg-gray-700/50 text-gray-500 px-1.5 py-0.5 rounded">#{tag}</span>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => addTemplate(template)}
                    disabled={adding === template.id}
                    className={`px-3 py-1.5 rounded text-xs font-medium flex-shrink-0 ${
                      adding === template.id
                        ? 'bg-gray-600 text-gray-400'
                        : template.type === 'agent'
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-purple-600 text-white hover:bg-purple-700'
                    }`}>
                    {adding === template.id ? '...' : '+ 添加'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 底部说明 */}
      <div className="p-3 border-t border-gray-700 text-xs text-gray-500 text-center">
        💡 启用社区源后点击「同步」获取最新模板，一键添加到本地
      </div>
    </div>
  );
}
