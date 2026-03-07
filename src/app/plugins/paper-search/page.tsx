'use client';

import { useState, useEffect } from 'react';
import { Sidebar } from '@/components/Sidebar';

interface Status {
  serpApi: boolean;
  ieeeApi: boolean;
  deepseekApi: boolean;
}

interface SearchResult {
  title: string;
  authors: string;
  year: number | null;
  summary: string;
  pdfUrl?: string;
  url?: string;
  citations?: number | null;
}

type SearchEngine = 'scholar' | 'ieee';

export default function PaperSearchPage() {
  const [status, setStatus] = useState<Status>({ serpApi: false, ieeeApi: false, deepseekApi: false });
  const [engine, setEngine] = useState<SearchEngine>('scholar');
  const [message, setMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [summarizingIdx, setSummarizingIdx] = useState<number | null>(null);
  const [summaries, setSummaries] = useState<{ [key: number]: string }>({});

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const [scholarRes, ieeeRes, deepseekRes] = await Promise.all([
        fetch('/api/scholar/status'),
        fetch('/api/ieee/status'),
        fetch('/api/deepseek/status')
      ]);
      
      const scholarData = await scholarRes.json();
      const ieeeData = await ieeeRes.json();
      const deepseekData = await deepseekRes.json();
      
      setStatus({
        serpApi: scholarData.serpApi || false,
        ieeeApi: ieeeData.ieeeApi || false,
        deepseekApi: deepseekData.configured || false,
      });
    } catch (err) {
      console.error('Failed to check status:', err);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    setMessage('');
    setResults([]);
    setSummaries({});
    
    const apiEndpoint = engine === 'scholar' ? '/api/scholar/search' : '/api/ieee/search';
    
    try {
      const res = await fetch(`${apiEndpoint}?q=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      
      if (data.success) {
        setResults(data.results);
        if (data.results.length === 0) {
          setMessage('No papers found for your query.');
        }
      } else {
        setMessage(data.error || 'Search failed.');
      }
    } catch (err) {
      setMessage('Search request failed. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  const handleAiSummary = async (result: SearchResult, idx: number) => {
    if (!result.pdfUrl) return;
    
    setSummarizingIdx(idx);
    setMessage('');
    
    try {
      const res = await fetch('/api/ai-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pdfUrl: result.pdfUrl }),
      });
      const data = await res.json();
      
      if (data.success) {
        setSummaries(prev => ({ ...prev, [idx]: data.summary }));
      } else {
        alert(`AI Summary failed: ${data.error}`);
      }
    } catch (err) {
      alert('Failed to generate AI summary.');
    } finally {
      setSummarizingIdx(null);
    }
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <header className="page-header">
          <h2 className="page-title">Paper Search</h2>
        </header>
        <div className="page-content">
          <div className="settings-section">
            <h3>API Status</h3>
            <div style={{ display: 'flex', gap: '16px', marginTop: '8px', flexWrap: 'wrap' }}>
              <div className="status-badge">
                <span className={status.serpApi ? 'status-dot active' : 'status-dot'}></span>
                Google Scholar (SerpApi): {status.serpApi ? 'Ready' : 'Not configured'}
              </div>
              <div className="status-badge">
                <span className={status.ieeeApi ? 'status-dot active' : 'status-dot'}></span>
                IEEE Xplore: {status.ieeeApi ? 'Ready' : 'Not configured'}
              </div>
              <div className="status-badge">
                <span className={status.deepseekApi ? 'status-dot active' : 'status-dot'}></span>
                DeepSeek (AI Summary): {status.deepseekApi ? 'Ready' : 'Not configured'}
              </div>
            </div>
            {!status.serpApi && !status.ieeeApi && (
              <p style={{ color: 'var(--text-secondary)', marginTop: '12px' }}>
                Please configure API keys in <code>.env.local</code>.
              </p>
            )}
          </div>

          <div className="settings-section">
            <h3>Search Papers</h3>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <button
                className={`btn ${engine === 'scholar' ? '' : 'btn-outline'}`}
                onClick={() => setEngine('scholar')}
                disabled={!status.serpApi}
              >
                Google Scholar
              </button>
              <button
                className={`btn ${engine === 'ieee' ? '' : 'btn-outline'}`}
                onClick={() => setEngine('ieee')}
                disabled={!status.ieeeApi}
              >
                IEEE Xplore
              </button>
            </div>
            <div className="search-box">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter keywords, paper title, or author..."
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                style={{ flex: 1, marginRight: '12px' }}
                disabled={searching}
              />
              <button 
                className="btn" 
                onClick={handleSearch}
                disabled={searching || !searchQuery.trim()}
                style={{ width: 'auto' }}
              >
                {searching ? 'Searching...' : 'Search'}
              </button>
            </div>
          </div>

          {results.length > 0 && (
            <div className="results-section">
              <h3>Results ({results.length})</h3>
              <div className="results-list">
                {results.map((result, idx) => (
                  <div key={idx} className="result-card">
                    <h4>{result.title}</h4>
                    <p className="result-authors">{result.authors}</p>
                    <p className="result-year">
                      {result.year && `📅 ${result.year}`}
                      {result.citations && ` • 📚 ${result.citations} citations`}
                    </p>
                    <p className="result-abstract">{result.summary}</p>
                    
                    {/* AI Summary Result */}
                    {summaries[idx] && (
                      <div style={{ 
                        marginTop: '12px', 
                        padding: '12px', 
                        backgroundColor: 'var(--bg-secondary)',
                        borderRadius: '8px',
                        border: '1px solid var(--border)'
                      }}>
                        <h5 style={{ margin: '0 0 8px 0', color: 'var(--accent)' }}>🤖 AI 摘要</h5>
                        <pre style={{ 
                          whiteSpace: 'pre-wrap', 
                          fontFamily: 'inherit',
                          fontSize: '13px',
                          margin: 0
                        }}>
{summaries[idx]}
                        </pre>
                      </div>
                    )}
                    
                    <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                      {result.url && (
                        <a 
                          href={result.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="run-btn"
                          style={{ display: 'inline-block', textDecoration: 'none' }}
                        >
                          🔗 View Source
                        </a>
                      )}
                      {result.pdfUrl && (
                        <>
                          <a 
                            href={result.pdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="run-btn"
                            style={{ display: 'inline-block', textDecoration: 'none' }}
                          >
                            👁 View PDF
                          </a>
                          <a 
                            href={`/api/download?url=${encodeURIComponent(result.pdfUrl)}&filename=${encodeURIComponent(result.title.substring(0, 50))}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="run-btn"
                            style={{ display: 'inline-block', textDecoration: 'none', backgroundColor: '#2e7d32' }}
                          >
                            ⬇ Download
                          </a>
                          {status.deepseekApi && (
                            <button 
                              className="run-btn"
                              onClick={() => handleAiSummary(result, idx)}
                              disabled={summarizingIdx !== null}
                              style={{ backgroundColor: '#7b1fa2', cursor: summarizingIdx !== null ? 'wait' : 'pointer' }}
                            >
                              {summarizingIdx === idx ? '🤔 Processing...' : '🤖 AI Summary'}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {message && (
            <div className="message-box" style={{ marginTop: '20px' }}>{message}</div>
          )}
        </div>
      </main>
    </div>
  );
}
