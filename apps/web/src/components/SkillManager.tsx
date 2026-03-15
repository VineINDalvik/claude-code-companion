'use client';

import { useState, useEffect } from 'react';
import { TemplateMarket } from './TemplateMarket';

interface Skill {
  id: string;
  name: string;
  description: string;
  prompt: string;
  category: string;
  type: 'skill';
  isBuiltin?: boolean;
}

const CATEGORIES = [
  { id: 'development', label: '开发', icon: '💻' },
  { id: 'analysis', label: '分析', icon: '📊' },
  { id: 'automation', label: '自动化', icon: '⚡' },
  { id: 'creative', label: '创作', icon: '🎨' },
  { id: 'other', label: '其他', icon: '📦' },
];

export function SkillManager() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const emptySkill: Partial<Skill> = {
    name: '',
    description: '',
    prompt: '',
    category: 'development'
  };

  const [formData, setFormData] = useState<Partial<Skill>>(emptySkill);
  const [saving, setSaving] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);

  const loadSkills = async () => {
    setLoading(true);
    try {
      const hostname = window.location.hostname;
      const res = await fetch(`http://${hostname}:3100/api/skills`);
      const data = await res.json();
      setSkills(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load skills:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSkills();
  }, []);

  const saveSkill = async () => {
    if (!formData.name?.trim()) {
      setMessage('请输入名称');
      return;
    }

    setSaving(true);
    try {
      const hostname = window.location.hostname;

      if (editingSkill && !editingSkill.isBuiltin) {
        await fetch(`http://${hostname}:3100/api/skills/${editingSkill.id}`, { method: 'DELETE' });
      }

      const res = await fetch(`http://${hostname}:3100/api/skills/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (data.success) {
        setMessage(editingSkill ? '已更新！' : '创建成功！');
        setFormData(emptySkill);
        setEditingSkill(null);
        setShowEditor(false);
        loadSkills();
      } else {
        setMessage(data.error || '操作失败');
      }
    } catch (err) {
      setMessage('操作失败');
    } finally {
      setSaving(false);
    }
    setTimeout(() => setMessage(null), 3000);
  };

  const deleteSkill = async (skill: Skill) => {
    if (skill.isBuiltin) {
      setMessage('内置 Skill 不能删除');
      setTimeout(() => setMessage(null), 3000);
      return;
    }

    if (!confirm(`确定删除 "${skill.name}"？`)) return;

    try {
      const hostname = window.location.hostname;
      const res = await fetch(`http://${hostname}:3100/api/skills/${skill.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setMessage('已删除');
        loadSkills();
      } else {
        setMessage('删除失败');
      }
    } catch (err) {
      setMessage('删除失败');
    }
    setTimeout(() => setMessage(null), 3000);
  };

  const editSkill = (skill: Skill) => {
    setEditingSkill(skill);
    setFormData({
      name: skill.name,
      description: skill.description,
      prompt: skill.prompt,
      category: skill.category
    });
    setShowEditor(true);
  };

  const copyUsage = (skill: Skill) => {
    const usage = `/${skill.id}`;
    navigator.clipboard.writeText(usage);
    setCopiedId(skill.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredSkills = skills.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {message && (
        <div className={`mx-3 mt-2 p-2 rounded text-sm text-center ${
          message.includes('成功') || message.includes('更新') || message.includes('删除') || message.includes('已')
            ? 'bg-green-600 text-white'
            : 'bg-red-600 text-white'
        }`}>
          {message}
        </div>
      )}

      <div className="p-3 border-b border-gray-700">
        <div className="flex gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索 Skill..."
            className="flex-1 px-3 py-2 bg-gray-800 text-white rounded border border-gray-600 focus:border-purple-500 focus:outline-none text-sm"
          />
          <button
            onClick={() => setShowTemplates(!showTemplates)}
            className={`px-3 py-2 rounded text-sm font-medium ${showTemplates ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
          >
            📦 模板
          </button>
          <button
            onClick={() => {
              setEditingSkill(null);
              setFormData(emptySkill);
              setShowEditor(true);
              setShowTemplates(false);
            }}
            className="px-4 py-2 bg-purple-600 text-white rounded text-sm font-medium hover:bg-purple-700"
          >
            + 新建
          </button>
        </div>
      </div>

      {showTemplates ? (
        <TemplateMarket
          filterType="skill"
          onSelect={(template) => {
            if (template.type === 'skill') {
              loadSkills();
            }
          }}
        />
      ) : showEditor ? (
        <div className="flex-1 overflow-auto p-3 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">
              {editingSkill ? '编辑 Skill' : '创建 Skill'}
            </h3>
            <button onClick={() => { setShowEditor(false); setEditingSkill(null); }} className="text-gray-400 hover:text-white text-xl">✕</button>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">名称 *</label>
            <input
              type="text"
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="例如：代码审查"
              className="w-full px-3 py-2 bg-gray-800 text-white rounded border border-gray-600 focus:border-purple-500 focus:outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">描述</label>
            <textarea
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="这个 Skill 做什么？"
              className="w-full px-3 py-2 bg-gray-800 text-white rounded border border-gray-600 focus:border-purple-500 focus:outline-none text-sm"
              rows={2}
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">分类</label>
            <div className="flex flex-wrap gap-1">
              {CATEGORIES.map(cat => (
                <button key={cat.id} onClick={() => setFormData({ ...formData, category: cat.id })}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-xs ${
                    formData.category === cat.id ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}>
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">提示词</label>
            <textarea
              value={formData.prompt || ''}
              onChange={(e) => setFormData({ ...formData, prompt: e.target.value })}
              placeholder="输入提示词..."
              className="w-full px-3 py-2 bg-gray-800 text-white rounded border border-gray-600 focus:border-purple-500 focus:outline-none text-sm font-mono"
              rows={4}
            />
          </div>

          <button onClick={saveSkill} disabled={saving || !formData.name?.trim()}
            className="w-full py-2 bg-purple-600 text-white rounded font-medium hover:bg-purple-700 disabled:opacity-50 disabled:bg-gray-600 text-sm">
            {saving ? '保存中...' : (editingSkill ? '更新' : '创建')}
          </button>
        </div>
      ) : (
        <div className="flex-1 overflow-auto p-2 space-y-2">
          {loading ? (
            <div className="text-center text-gray-400 py-8">加载中...</div>
          ) : filteredSkills.length === 0 ? (
            <div className="text-center text-gray-400 py-8">暂无数据</div>
          ) : (
            filteredSkills.map(skill => (
              <div key={skill.id} className="p-3 bg-gray-800 rounded border border-gray-700">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded bg-purple-600 flex items-center justify-center text-xl flex-shrink-0">
                    ⚡
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white text-sm">{skill.name}</span>
                      {skill.isBuiltin && <span className="text-xs bg-gray-600 text-gray-300 px-1.5 py-0.5 rounded">内置</span>}
                    </div>
                    <p className="text-xs text-gray-400 mt-1 line-clamp-2">{skill.description}</p>

                    {/* 使用说明 */}
                    <div className="mt-2 p-2 bg-gray-900 rounded text-xs">
                      <div className="text-gray-500 mb-1">在 Terminal 中输入：</div>
                      <code className="text-purple-400 text-base">/{skill.id}</code>
                    </div>

                    {/* 分类 */}
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs bg-gray-700 text-purple-400 px-1.5 py-0.5 rounded">
                        {CATEGORIES.find(c => c.id === skill.category)?.label || '其他'}
                      </span>
                    </div>
                  </div>

                  {/* 操作按钮 */}
                  <div className="flex flex-col gap-1">
                    <button onClick={() => copyUsage(skill)}
                      className={`p-1.5 rounded text-sm ${copiedId === skill.id ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>
                      {copiedId === skill.id ? '✓' : '📋'}
                    </button>
                    <button onClick={() => editSkill(skill)}
                      className="p-1.5 rounded text-sm bg-gray-700 text-gray-300 hover:bg-gray-600">✏️</button>
                    {!skill.isBuiltin && (
                      <button onClick={() => deleteSkill(skill)}
                        className="p-1.5 rounded text-sm bg-gray-700 text-gray-300 hover:bg-red-600 hover:text-white">🗑️</button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
