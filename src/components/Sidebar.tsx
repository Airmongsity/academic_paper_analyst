'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Sidebar() {
  const pathname = usePathname();
  
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: '🏠', path: '/' },
    { id: 'plugins', name: 'Plugins', icon: '🔌', path: '/plugins' },
    { id: 'settings', name: 'Settings', icon: '⚙️', path: '/settings' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h1>Academic Hub</h1>
      </div>
      
      <nav className="sidebar-nav">
        <div className="nav-section">
          <div className="nav-section-title">Menu</div>
          {menuItems.map(item => (
            <Link
              key={item.id}
              href={item.path}
              className={`nav-item ${pathname === item.path ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </Link>
          ))}
        </div>
      </nav>
    </aside>
  );
}
