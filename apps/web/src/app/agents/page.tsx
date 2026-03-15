'use client';

import { useState, useEffect } from 'react';

interface Agent {
  id: string;
  name: string;
  description: string;
  type: 'agent' | 'skill';
  tools?: string[];
}

export function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    // 动态确定后端 API URL
    const protocol = window.location.protocol;
    const hostname = window.location.hostname;
    const apiUrl = `${protocol}//${hostname}:3100/api/agents`;

    fetch(apiUrl)
      .then(res => res.json())
      .then(data => {
        setAgents(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch agents:', err);
        setLoading(false);
      });
  }, []);

  const filteredAgents = agents.filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.description.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <span className="animate-pulse">Loading agents...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="flex gap-4">
        <input
          type="text"
          placeholder="Search agents..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-4 py-2 bg-secondary rounded border border-border focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      {/* Agent Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredAgents.map(agent => (
          <div key={agent.id} className="card hover:border-primary/50 transition-colors">
            <div className="flex items-start gap-3">
              <span className="text-2xl">🤖</span>
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-primary">{agent.name}</h3>
                <p className="text-sm text-muted-foreground mt-1 line-clamp-3">
                  {agent.description}
                </p>
                {agent.tools && agent.tools.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {agent.tools.map(tool => (
                      <span
                        key={tool}
                        className="px-2 py-0.5 text-xs bg-primary/10 text-primary rounded"
                      >
                        {tool}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredAgents.length === 0 && (
        <div className="text-center text-muted-foreground py-8">
          No agents found
        </div>
      )}
    </div>
  );
}
