'use client';

import { useState, useCallback } from 'react';
import { useCompanionStore } from '@/lib/store';
import type { ResourceItem } from '@claude-companion/shared';

export function ResourceDropZone() {
  const [isDragging, setIsDragging] = useState(false);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [basePath, setBasePath] = useState('');

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const items = e.dataTransfer.items;
    const newResources: ResourceItem[] = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) {
          // For web, we can't get the full path, so we use the name
          // In a real implementation, this would need native file API
          const resource: ResourceItem = {
            id: `local-${Date.now()}-${i}`,
            type: 'file',
            path: file.name,
            name: file.name,
            mimeType: file.type,
            size: file.size,
            createdAt: Date.now(),
            isFavorite: false,
            tags: []
          };

          // Create thumbnail for images
          if (file.type.startsWith('image/')) {
            resource.thumbnailUrl = URL.createObjectURL(file);
          }

          newResources.push(resource);
        }
      }
    }

    setResources(prev => [...prev, ...newResources]);
  }, []);

  const generateReferences = useCallback(() => {
    return resources.map(r => {
      if (basePath && r.path.startsWith(basePath)) {
        return `@${r.path.slice(basePath.length)}`;
      }
      return `@${r.path}`;
    });
  }, [resources, basePath]);

  const copyReferences = useCallback(async () => {
    const refs = generateReferences();
    await navigator.clipboard.writeText(refs.join('\n'));
  }, [generateReferences]);

  const removeResource = useCallback((id: string) => {
    setResources(prev => prev.filter(r => r.id !== id));
  }, []);

  return (
    <div
      className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
        isDragging
          ? 'border-primary bg-primary/10'
          : 'border-border hover:border-muted-foreground'
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="mb-4">
        <span className="text-4xl">📁</span>
      </div>
      <p className="text-muted-foreground mb-2">
        Drag and drop files here
      </p>
      <p className="text-xs text-muted-foreground">
        Supports multiple files and folders
      </p>

      {/* Base path input */}
      <div className="mt-4">
        <input
          type="text"
          placeholder="Base path (optional, e.g., /Users/username/project)"
          value={basePath}
          onChange={(e) => setBasePath(e.target.value)}
          className="w-full px-3 py-2 bg-secondary rounded border border-border text-sm focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      {/* Dropped resources */}
      {resources.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">Added Resources ({resources.length})</h4>
            <button
              onClick={copyReferences}
              className="btn btn-primary text-xs"
            >
              Copy All References
            </button>
          </div>

          <div className="max-h-48 overflow-auto space-y-1">
            {resources.map((resource) => (
              <div
                key={resource.id}
                className="flex items-center gap-2 p-2 bg-secondary/50 rounded text-sm"
              >
                {resource.thumbnailUrl && (
                  <img
                    src={resource.thumbnailUrl}
                    alt={resource.name}
                    className="w-8 h-8 object-cover rounded"
                  />
                )}
                <span className="flex-1 truncate">{resource.name}</span>
                <code className="text-xs text-muted-foreground bg-background/50 px-2 py-1 rounded">
                  @{resource.path}
                </code>
                <button
                  onClick={() => removeResource(resource.id)}
                  className="text-red-400 hover:text-red-300"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
