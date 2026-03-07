'use client';

import { Sidebar } from '@/components/Sidebar';

export default function SettingsPage() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <header className="page-header">
          <h2 className="page-title">Settings</h2>
        </header>
        <div className="page-content">
          <div className="settings-section">
            <h3>Preferences</h3>
            <div className="form-group">
              <label>Theme</label>
              <select style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                <option>Light</option>
                <option>Dark</option>
                <option>System</option>
              </select>
            </div>
          </div>

          <div className="settings-section">
            <h3>Plugin Directory</h3>
            <div className="form-group">
              <label>Custom Plugin Path</label>
              <input 
                type="text" 
                placeholder="/path/to/plugins" 
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)' }}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
