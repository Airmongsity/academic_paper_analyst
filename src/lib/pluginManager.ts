// Plugin Manager - Core system for loading and managing plugins

import { Plugin, PluginManifest } from './types';

// Registry of loaded plugins
const plugins: Map<string, Plugin> = new Map();

// Built-in plugins (core features)
const builtInPlugins: PluginManifest[] = [
  {
    id: 'dashboard',
    name: 'Dashboard',
    version: '1.0.0',
    description: 'Main dashboard view',
    icon: '📊',
  },
  {
    id: 'settings',
    name: 'Settings',
    version: '1.0.0',
    description: 'Application settings',
    icon: '⚙️',
  },
];

// Initialize built-in plugins
export function initializePlugins(): void {
  builtInPlugins.forEach(manifest => {
    plugins.set(manifest.id, { manifest, enabled: true });
  });
}

// Get all plugins
export function getPlugins(): Plugin[] {
  return Array.from(plugins.values());
}

// Get enabled plugins
export function getEnabledPlugins(): Plugin[] {
  return getPlugins().filter(p => p.enabled);
}

// Get plugin by ID
export function getPlugin(id: string): Plugin | undefined {
  return plugins.get(id);
}

// Enable/Disable plugin
export function setPluginEnabled(id: string, enabled: boolean): boolean {
  const plugin = plugins.get(id);
  if (!plugin) return false;
  plugin.enabled = enabled;
  return true;
}

// Register a new plugin
export function registerPlugin(manifest: PluginManifest): boolean {
  if (plugins.has(manifest.id)) {
    console.warn(`Plugin ${manifest.id} already registered`);
    return false;
  }
  plugins.set(manifest.id, { manifest, enabled: true });
  return true;
}

// Get plugin list for client
export function getPluginList(): PluginManifest[] {
  return getEnabledPlugins().map(p => p.manifest);
}
