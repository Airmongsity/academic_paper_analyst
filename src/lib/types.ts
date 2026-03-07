// Plugin types and interfaces

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  author?: string;
  entry?: string;      // Frontend entry component
  apiRoute?: string;   // Backend API route
  icon?: string;
}

export interface Plugin {
  manifest: PluginManifest;
  enabled: boolean;
}

// User types
export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
