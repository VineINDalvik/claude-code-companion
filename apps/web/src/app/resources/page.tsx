'use client';

import { useState, useEffect, useCallback } from 'react';
import { ResourceDropZone } from '@/components/ResourceDropZone';
import type { ResourceItem } from '@claude-companion/shared';

export function ResourcesPage() {
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'file' | 'directory' | 'url'>('all');
  const [search, setSearch] = useState('');
  const [showDropZone, setShowDropZone] = useState(false);

  const fetchResources = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filter !== 'all') params.append('type', filter);
      if (search) params.append('search', search);

      const res = await fetch(`/api/resources?${params}`);
      const data = await res.json();
      setResources(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch resources:', err);
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    fetchResources();
  }, [fetchResources]);

  const toggleFavorite = async (id: string) => {
    try {
      await fetch(`/api/resources/${id}/favorite`, { method: 'POST' });
      fetchResources();
    } catch (err) {
      console.error('Failed to toggle favorite:', err);
    }
  };

  const deleteResource = async (id: string) => {
    try {
      await fetch(`/api/resources/${id}`, { method: 'DELETE' });
      fetchResources();
    } catch (err) {
      console.error('Failed to delete resource:', err);
    }
  };

  const copyPath = async (path: string) => {
    await navigator.clipboard.writeText(`@${path}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <span className="animate-pulse">Loading resources...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Actions */}
      <div className="flex flex-wrap gap-4">
        <input
          type="text"
          placeholder="Search resources..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[200px] px-4 py-2 bg-secondary rounded border border-border focus:outline-none focus:ring-1 focus:ring-primary"
        />

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as any)}
          className="px-4 py-2 bg-secondary rounded border border-border focus:outline-none focus:ring-1 focus:ring-primary"
        >
          <option value="all">All Types</option>
          <option value="file">Files</option>
          <option value="directory">Directories</option>
          <option value="url">URLs</option>
        </select>

        <button
          onClick={() => setShowDropZone(!showDropZone)}
          className="btn btn-primary"
        >
          {showDropZone ? 'Hide Drop Zone' : 'Add Resources'}
        </button>
      </div>

      {/* Drop Zone */}
      {showDropZone && (
        <ResourceDropZone />
      )}

      {/* Resources Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {resources.map(resource => (
          <div
            key={resource.id}
            className="card hover:border-primary/50 transition-colors group"
          >
            {/* Thumbnail */}
            {resource.thumbnailUrl && (
              <div className="mb-3 aspect-video bg-secondary rounded overflow-hidden">
                <img
                  src={resource.thumbnailUrl}
                  alt={resource.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Info */}
            <div className="flex items-start gap-2">
              <span className="text-lg">
                {resource.type === 'file' ? '📄' :
                 resource.type === 'directory' ? '📁' : '🔗'}
              </span>
              <div className="flex-1 min-w-0">
                <h3 className="font-medium truncate">{resource.name}</h3>
                <p className="text-xs text-muted-foreground truncate">
                  {resource.path}
                </p>
              </div>
              {resource.isFavorite && (
                <span className="text-yellow-500">★</span>
              )}
            </div>

            {/* Tags */}
            {resource.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {resource.tags.map(tag => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 text-xs bg-primary/10 text-primary rounded"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="mt-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => copyPath(resource.path)}
                className="btn btn-secondary text-xs flex-1"
              >
                Copy Path
              </button>
              <button
                onClick={() => toggleFavorite(resource.id)}
                className="btn btn-secondary text-xs"
              >
                {resource.isFavorite ? 'Unfavorite' : 'Favorite'}
              </button>
              <button
                onClick={() => deleteResource(resource.id)}
                className="btn text-xs text-red-400 hover:bg-red-500/10"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {resources.length === 0 && (
        <div className="text-center text-muted-foreground py-12">
          <span className="text-4xl mb-4 block">📁</span>
          <p>No resources yet</p>
          <p className="text-sm mt-1">Click "Add Resources" to get started</p>
        </div>
      )}
    </div>
  );
}
