'use client';

import { useState, useRef } from 'react';

interface Skill {
  id: string;
  name: string;
  description: string;
  prompt: string;
  category: string;
}

const CATEGORIES = [
  { id: 'development', label: '开发', icon: '💻' },
  { id: 'analysis', label: '分析', icon: '📊' },
  { id: 'automation', label: '自动化', icon: '⚡' },
  { id: 'creative', label: '创作', icon: '🎨' },
  { id: 'other', label: '其他', icon: '📦' },
];

export function SkillCreator() {
  const [skill, setSkill] = useState<Partial<Skill>>({
    name: '',
    description: '',
    prompt: '',
    category: 'development'
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // 语音录制
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await transcribeAudio(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording:', err);
      setMessage('无法访问麦克风');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const transcribeAudio = async (audioBlob: Blob) => {
    try {
      setMessage('正在转录语音...');

      // 发送到后端进行转录
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');

      const protocol = window.location.protocol;
      const hostname = window.location.hostname;
      const res = await fetch(`${protocol}//${hostname}:3100/api/speech/transcribe`, {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (data.text) {
        // 将转录文本添加到提示词
        setSkill(prev => ({
          ...prev,
          prompt: prev.prompt ? prev.prompt + '\n\n' + data.text : data.text
        }));
        setMessage('语音已转录！');
      } else {
        setMessage('转录失败');
      }
    } catch (err) {
      console.error('Transcription failed:', err);
      setMessage('转录失败');
    }
    setTimeout(() => setMessage(null), 3000);
  };

  const saveSkill = async () => {
    if (!skill.name?.trim()) {
      setMessage('请输入 Skill 名称');
      return;
    }

    setSaving(true);
    try {
      const protocol = window.location.protocol;
      const hostname = window.location.hostname;
      const res = await fetch(`${protocol}//${hostname}:3100/api/skills/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(skill)
      });
      const data = await res.json();
      if (data.success) {
        setMessage('Skill 创建成功！');
        setSkill({ name: '', description: '', prompt: '', category: 'development' });
      } else {
        setMessage(data.error || '创建失败');
      }
    } catch (err) {
      setMessage('创建失败');
    } finally {
      setSaving(false);
    }
    setTimeout(() => setMessage(null), 3000);
  };

  return (
    <div className="p-4 space-y-6">
      <h2 className="text-xl font-semibold">⚡ 创建新 Skill</h2>

      {message && (
        <div className={`p-3 rounded ${
          message.includes('成功') || message.includes('转录')
            ? 'bg-green-500/20 text-green-400'
            : message.includes('访问') || message.includes('失败')
              ? 'bg-red-500/20 text-red-400'
              : 'bg-yellow-500/20 text-yellow-400'
        }`}>
          {message}
        </div>
      )}

      {/* 名称 */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">名称 *</label>
        <input
          type="text"
          value={skill.name || ''}
          onChange={(e) => setSkill({ ...skill, name: e.target.value })}
          placeholder="例如：代码审查"
          className="w-full p-2 bg-secondary rounded border border-border"
        />
      </div>

      {/* 描述 */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">描述</label>
        <textarea
          value={skill.description || ''}
          onChange={(e) => setSkill({ ...skill, description: e.target.value })}
          placeholder="这个 Skill 做什么？"
          className="w-full p-2 bg-secondary rounded border border-border"
          rows={2}
        />
      </div>

      {/* 分类 */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">分类</label>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSkill({ ...skill, category: cat.id })}
              className={`flex items-center gap-1 px-3 py-1 rounded ${
                skill.category === cat.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary'
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 提示词（支持语音输入） */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-sm font-medium">提示词</label>
          <button
            onClick={isRecording ? stopRecording : startRecording}
            className={`flex items-center gap-1 px-3 py-1 rounded text-sm ${
              isRecording
                ? 'bg-red-500 text-white animate-pulse'
                : 'bg-secondary hover:bg-secondary/80'
            }`}
          >
            {isRecording ? '⏹️ 停止录音' : '🎤 语音输入'}
          </button>
        </div>
        <textarea
          value={skill.prompt || ''}
          onChange={(e) => setSkill({ ...skill, prompt: e.target.value })}
          placeholder="输入提示词，或点击语音按钮使用语音输入..."
          className="w-full p-2 bg-secondary rounded border border-border font-mono text-sm"
          rows={6}
        />
        {isRecording && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            正在录音...
          </div>
        )}
      </div>

      {/* 创建按钮 */}
      <button
        onClick={saveSkill}
        disabled={saving || !skill.name?.trim()}
        className="w-full py-2 bg-primary text-primary-foreground rounded disabled:opacity-50"
      >
        {saving ? '创建中...' : '创建 Skill'}
      </button>
    </div>
  );
}
