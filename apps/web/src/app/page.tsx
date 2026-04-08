'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useCompanionStore } from '@/lib/store';
import { ChatInterface } from '@/components/ChatInterface';
import { Sidebar } from '@/components/Sidebar';
import { AgentManager } from '@/components/AgentManager';
import { SkillManager } from '@/components/SkillManager';
import { PixelOffice } from '@/components/PixelOffice';

// 动态导入 Terminal 组件，禁用 SSR
const Terminal = dynamic(
  () => import('@/components/Terminal').then(mod => mod.Terminal),
  { ssr: false, loading: () => <div className="flex items-center justify-center h-full text-gray-400">Loading Terminal...</div> }
);

type TabType = 'monitor' | 'chat' | 'terminal' | 'agents' | 'skills';

const NAV_ITEMS = [
  { id: 'monitor', label: '监控', icon: '📊' },
  { id: 'chat', label: 'Chat', icon: '💬' },
  { id: 'terminal', label: 'Terminal', icon: '🖥️' },
  { id: 'agents', label: 'Agents', icon: '🤖' },
  { id: 'skills', label: 'Skills', icon: '⚡' },
] as const;

export default function Dashboard() {
  const { characterState, connect, disconnect } = useCompanionStore();
  const [activeTab, setActiveTab] = useState<TabType>('monitor');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // 检测是否是手机
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth < 768) {
        setSidebarCollapsed(true);
      }
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return (
    <div className="flex h-screen bg-gray-900">
      {/* 左侧 Sidebar - 桌面端显示 */}
      {!isMobile && (
        <Sidebar activeTab={activeTab} onTabChange={(tab) => setActiveTab(tab as TabType)} collapsed={sidebarCollapsed} />
      )}

      {/* 主内容区域 */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* 顶部栏 */}
        <header className="h-12 border-b border-gray-700 flex items-center justify-between px-3 bg-gray-800 flex-shrink-0">
          <div className="flex items-center gap-2">
            {!isMobile && (
              <button
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="p-2 text-gray-400 hover:text-white"
              >
                {sidebarCollapsed ? '☰' : '✕'}
              </button>
            )}
            <span className="text-white font-medium">
              {activeTab === 'monitor' && '任务监控'}
              {activeTab === 'chat' && 'Claude Code Chat'}
              {activeTab === 'terminal' && 'Terminal'}
              {activeTab === 'agents' && 'Agents'}
              {activeTab === 'skills' && 'Skills'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${
              characterState === 'IDLE' ? 'bg-green-500' :
              characterState === 'WORKING' ? 'bg-yellow-500' :
              'bg-blue-500'
            }`} />
          </div>
        </header>

        {/* 内容区域 - 保持所有组件挂载，手机端留出底部导航空间 */}
        <div className={`flex-1 overflow-hidden relative ${isMobile ? 'pb-14' : ''}`}>
          <div className={`absolute inset-0 ${activeTab === 'monitor' ? 'visible' : 'invisible'}`}>
            <PixelOffice />
          </div>
          <div className={`absolute inset-0 ${activeTab === 'chat' ? 'visible' : 'invisible'}`}>
            <ChatInterface workingDir="/Users/vinexio" />
          </div>
          <div className={`absolute inset-0 ${activeTab === 'terminal' ? 'visible' : 'invisible'}`}>
            <Terminal workingDir="/Users/vinexio" />
          </div>
          <div className={`absolute inset-0 ${activeTab === 'agents' ? 'visible' : 'invisible'}`}>
            <AgentManager />
          </div>
          <div className={`absolute inset-0 ${activeTab === 'skills' ? 'visible' : 'invisible'}`}>
            <SkillManager />
          </div>
        </div>

        {/* 底部导航 - 手机端固定悬浮 */}
        {isMobile && (
          <nav className="fixed bottom-0 left-0 right-0 h-14 bg-gray-900/95 backdrop-blur-sm border-t border-gray-700/50 flex items-center justify-around px-1 z-50">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-lg transition-colors ${
                  activeTab === item.id
                    ? 'text-blue-400 bg-blue-400/10'
                    : 'text-gray-400'
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                <span className="text-[10px] mt-0.5">{item.label}</span>
              </button>
            ))}
          </nav>
        )}
      </main>
    </div>
  );
}
