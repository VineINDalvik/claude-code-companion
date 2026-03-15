'use client';

import { useState, useEffect } from 'react';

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
}

const CATEGORIES = ['全部', '开发', '分析', '设计', '创作', '安全', '优化', '管理'];

export function TemplateMarket({ onSelect, filterType }: {
  onSelect?: (template: Template) => void;
  filterType?: 'agent' | 'skill';
}) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    type: filterType || 'all',
    category: '全部',
    search: ''
  });
  const [creating, setCreating] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const hostname = window.location.hostname;
      // 同时获取内置模板和社区模板
      const [builtinRes, communityRes] = await Promise.all([
        fetch(`http://${hostname}:3100/api/templates`),
        fetch(`http://${hostname}:3100/api/community/templates`)
      ]);
      const builtinData = await builtinRes.json();
      const communityData = await communityRes.json();

      // 合并去重
      const allTemplates = [...(Array.isArray(builtinData) ? builtinData : []), ...(Array.isArray(communityData) ? communityData : [])];
      const seen = new Set<string>();
      const unique = allTemplates.filter(t => {
        if (seen.has(t.id)) return false;
        seen.add(t.id);
        return true;
      });

      setTemplates(unique);
    } catch (err) {
      console.error('Failed to load templates:', err);
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const createFromTemplate = async (template: Template) => {
    setCreating(template.id);
    try {
      const hostname = window.location.hostname;
      const res = await fetch(`http://${hostname}:3100/api/templates/${template.id}/create`, {
        method: 'POST'
      });
      const data = await res.json();

      if (data.success) {
        setMessage(`✅ ${template.name} 已添加到你的 ${data.type === 'agent' ? 'Agents' : 'Skills'}`);
        if (onSelect) {
          onSelect(template);
        }
      } else {
        setMessage(data.error || '创建失败');
      }
    } catch (err) {
      setMessage('创建失败');
    } finally {
      setCreating(null);
    }
    setTimeout(() => setMessage(null), 3000);
  };

  const filteredTemplates = templates.filter(t => {
    const typeFilter = filterType || filter.type;
    if (typeFilter !== 'all' && t.type !== typeFilter) return false;
    if (filter.category !== '全部' && t.category !== filter.category) return false;
    if (filter.search && !t.name.toLowerCase().includes(filter.search.toLowerCase()) &&
        !t.description.toLowerCase().includes(filter.search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {message && (
        <div className={`mx-3 mt-2 p-2 rounded text-sm text-center ${
          message.includes('✅') ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {message}
        </div>
      )}

      {/* 筛选栏 */}
      <div className="p-3 border-b border-gray-700 space-y-2">
        {/* 类型筛选 - 仅在未指定 filterType 时显示 */}
        {!filterType && (
          <div className="flex gap-1">
            {['all', 'agent', 'skill'].map(type => (
              <button key={type}
                onClick={() => setFilter({ ...filter, type })}
                className={`px-3 py-1 rounded text-sm ${
                  filter.type === type
                    ? type === 'agent' ? 'bg-blue-600 text-white' : type === 'skill' ? 'bg-purple-600 text-white' : 'bg-gray-600 text-white'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}>
                {type === 'all' ? '全部' : type === 'agent' ? '🤖 Agent' : '⚡ Skill'}
              </button>
            ))}
          </div>
        )}

        {/* 分类筛选 */}
        <div className="flex gap-1 flex-wrap">
          {CATEGORIES.map(cat => (
            <button key={cat}
              onClick={() => setFilter({ ...filter, category: cat })}
              className={`px-2 py-0.5 rounded text-xs ${
                filter.category === cat ? 'bg-gray-600 text-white' : 'bg-gray-800 text-gray-500 hover:bg-gray-700'
              }`}>
              {cat}
            </button>
          ))}
        </div>

        {/* 搜索 */}
        <input
          type="text"
          value={filter.search}
          onChange={(e) => setFilter({ ...filter, search: e.target.value })}
          placeholder="搜索模板..."
          className="w-full px-3 py-1.5 bg-gray-800 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none text-sm"
        />
      </div>

      {/* 模板列表 */}
      <div className="flex-1 overflow-auto p-2 space-y-2">
        {loading ? (
          <div className="text-center text-gray-400 py-8">加载中...</div>
        ) : filteredTemplates.length === 0 ? (
          <div className="text-center text-gray-400 py-8">没有匹配的模板</div>
        ) : (
          filteredTemplates.map(template => (
            <div key={template.id}
              className="p-3 bg-gray-800 rounded border border-gray-700 hover:border-gray-500">
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded flex items-center justify-center text-xl flex-shrink-0 ${
                  template.type === 'agent' ? 'bg-blue-600' : 'bg-purple-600'
                }`}>
                  {template.type === 'agent' ? '🤖' : '⚡'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-white text-sm">{template.name}</span>
                    <span className="text-xs bg-gray-700 text-gray-400 px-1.5 py-0.5 rounded">{template.category}</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{template.description}</p>

                  {/* 标签 */}
                  <div className="flex flex-wrap gap-1 mt-2">
                    {template.tags?.slice(0, 3).map(tag => (
                      <span key={tag} className="text-xs bg-gray-700/50 text-gray-500 px-1.5 py-0.5 rounded">#{tag}</span>
                    ))}
                  </div>

                  {/* 工具 */}
                  {template.tools && template.tools.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {template.tools.slice(0, 4).map(tool => (
                        <span key={tool} className="text-xs bg-gray-900 text-gray-500 px-1 py-0.5 rounded">{tool}</span>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => createFromTemplate(template)}
                  disabled={creating === template.id}
                  className={`px-3 py-1.5 rounded text-sm font-medium flex-shrink-0 ${
                    creating === template.id
                      ? 'bg-gray-600 text-gray-400'
                      : template.type === 'agent'
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'bg-purple-600 text-white hover:bg-purple-700'
                  }`}>
                  {creating === template.id ? '添加中...' : '+ 添加'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 底部说明 */}
      <div className="p-3 border-t border-gray-700 text-xs text-gray-500 text-center">
        💡 选择模板后点击"添加"，即可快速创建 Agent 或 Skill
      </div>
    </div>
  );
}
