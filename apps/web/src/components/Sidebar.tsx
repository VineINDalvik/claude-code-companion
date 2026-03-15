'use client';

import { useCompanionStore } from '@/lib/store';

type TabType = string;

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  collapsed?: boolean;
}

const NAV_ITEMS = [
  { id: 'chat', label: 'Chat', icon: '💬' },
  { id: 'terminal', label: 'Terminal', icon: '🖥️' },
  { id: 'dashboard', label: '监控', icon: '📊' },
  { id: 'agents', label: 'Agents', icon: '🤖' },
  { id: 'skills', label: 'Skills', icon: '⚡' },
  { id: 'community', label: '发现', icon: '🌐' },
  { id: 'settings', label: '设置', icon: '⚙️' },
] as const;

export function Sidebar({ activeTab, onTabChange, collapsed }: SidebarProps) {
  const { connected } = useCompanionStore();

  if (collapsed) return null;

  return (
    <aside className="w-16 border-r border-gray-700 bg-gray-900 flex flex-col">
      {/* Logo */}
      <div className="h-12 border-b border-gray-700 flex items-center justify-center">
        <span className="text-xl">🤖</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-1">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-center py-3 rounded-lg transition-colors ${
                  activeTab === item.id
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                }`}
                title={item.label}
              >
                <span className="text-lg">{item.icon}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* Status */}
      <div className="p-2 border-t border-gray-700 flex justify-center">
        <span className={`w-3 h-3 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`} />
      </div>
    </aside>
  );
}
