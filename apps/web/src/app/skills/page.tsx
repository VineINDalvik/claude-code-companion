'use client';

import { useState, useEffect } from 'react';

interface Skill {
  id: string;
  name: string;
  description: string;
  type: 'skill';
}

export function SkillsPage() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    // 动态确定后端 API URL
    const protocol = window.location.protocol;
    const hostname = window.location.hostname;
    const apiUrl = `${protocol}//${hostname}:3100/api/skills`;

    fetch(apiUrl)
      .then(res => res.json())
      .then(data => {
        setSkills(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch skills:', err);
        setLoading(false);
      });
  }, []);

  const filteredSkills = skills.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.description.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <span className="animate-pulse">Loading skills...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="flex gap-4">
        <input
          type="text"
          placeholder="Search skills..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-4 py-2 bg-secondary rounded border border-border focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      {/* Skills Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSkills.map(skill => (
          <div key={skill.id} className="card hover:border-primary/50 transition-colors cursor-pointer">
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚡</span>
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-primary">{skill.name}</h3>
                <p className="text-sm text-muted-foreground mt-1 line-clamp-3">
                  {skill.description}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <code className="text-xs bg-background/50 px-2 py-1 rounded">
                    /{skill.id}
                  </code>
                  <span className="text-xs text-muted-foreground">
                    Use with Claude Code
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredSkills.length === 0 && (
        <div className="text-center text-muted-foreground py-8">
          No skills found
        </div>
      )}
    </div>
  );
}
