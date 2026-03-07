'use client';

import { useState } from 'react';
import { Sidebar } from '@/components/Sidebar';

export default function Home() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <header className="page-header">
          <h2 className="page-title">Dashboard</h2>
        </header>
        <div className="page-content">
          <DashboardContent />
        </div>
      </main>
    </div>
  );
}

function DashboardContent() {
  return (
    <div className="dashboard-grid">
      <div className="card">
        <div className="card-icon">📚</div>
        <h3>Paper Search</h3>
        <p>Search and discover research papers from IEEE, arXiv, Semantic Scholar</p>
        <span className="card-action">Coming soon →</span>
      </div>
      
      <div className="card">
        <div className="card-icon">📝</div>
        <h3>Summarizer</h3>
        <p>Generate concise summaries of research papers</p>
        <span className="card-action">Coming soon →</span>
      </div>
      
      <div className="card">
        <div className="card-icon">📂</div>
        <h3>Library</h3>
        <p>Manage your personal collection of papers</p>
        <span className="card-action">Coming soon →</span>
      </div>
      
      <div className="card">
        <div className="card-icon">🔍</div>
        <h3>Research Assistant</h3>
        <p>AI-powered research assistance and analysis</p>
        <span className="card-action">Coming soon →</span>
      </div>
    </div>
  );
}
