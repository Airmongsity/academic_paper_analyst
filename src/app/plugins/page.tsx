'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/Sidebar';

interface Plugin {
  id: string;
  name: string;
  description: string;
  version: string;
  enabled: boolean;
  icon: string;
  hasPage: boolean;
}

const defaultPlugins: Plugin[] = [
  {
    id: 'paper-search',
    name: 'Paper Search',
    description: 'Search research papers from IEEE, arXiv, Semantic Scholar',
    version: '1.0.0',
    enabled: true,
    icon: '📚',
    hasPage: true,
  },
  {
    id: 'summarizer',
    name: 'Summarizer',
    description: 'Generate AI-powered summaries of research papers',
    version: '1.0.0',
    enabled: false,
    icon: '📝',
    hasPage: false,
  },
  {
    id: 'library',
    name: 'Library',
    description: 'Manage your personal paper collection',
    version: '1.0.0',
    enabled: false,
    icon: '📂',
    hasPage: false,
  },
  {
    id: 'research-assistant',
    name: 'Research Assistant',
    description: 'AI-powered research analysis and insights',
    version: '1.0.0',
    enabled: false,
    icon: '🔍',
    hasPage: false,
  },
];

export default function PluginsPage() {
  const router = useRouter();
  const [plugins, setPlugins] = useState<Plugin[]>(defaultPlugins);

  const togglePlugin = (id: string) => {
    setPlugins(plugins.map(p => 
      p.id === id ? { ...p, enabled: !p.enabled } : p
    ));
  };

  const runPlugin = (id: string) => {
    if (id === 'paper-search') {
      router.push('/plugins/paper-search');
    } else {
      alert('This plugin is not yet available');
    }
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <header className="page-header">
          <h2 className="page-title">Plugins</h2>
        </header>
        <div className="page-content">
          <div className="plugins-grid">
            {plugins.map(plugin => (
              <div key={plugin.id} className={`plugin-card ${plugin.enabled ? 'enabled' : ''}`}>
                <div className="plugin-header">
                  <span className="plugin-icon">{plugin.icon}</span>
                  <div className="plugin-toggle">
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={plugin.enabled}
                        onChange={() => togglePlugin(plugin.id)}
                      />
                      <span className="slider"></span>
                    </label>
                  </div>
                </div>
                <h3>{plugin.name}</h3>
                <p>{plugin.description}</p>
                <div className="plugin-footer">
                  <span className="plugin-version">v{plugin.version}</span>
                  {plugin.hasPage && plugin.enabled && (
                    <button 
                      className="run-btn"
                      onClick={() => runPlugin(plugin.id)}
                    >
                      Run ▶
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
