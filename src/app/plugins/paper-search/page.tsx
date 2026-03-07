'use client';

import { useState, useEffect } from 'react';
import { Sidebar } from '@/components/Sidebar';

interface IEEEStatus {
  loggedIn: boolean;
}

interface SearchResult {
  title: string;
  authors: string;
  year: number;
  abstract: string;
  pdfUrl?: string; // This will be the /document/ path
}

export default function PaperSearchPage() {
  const [status, setStatus] = useState<IEEEStatus>({ loggedIn: false });
  const [isLoginProcessActive, setIsLoginProcessActive] = useState(false);
  const [message, setMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const res = await fetch('/api/ieee/cookies');
      const data = await res.json();
      setStatus(data);
    } catch (err) {
      console.error('Failed to check status:', err);
      setStatus({ loggedIn: false });
    }
  };

  const handleBeginLogin = () => {
    setIsLoginProcessActive(true);
    setMessage('A browser window has opened. Please complete your login there. Once finished, click the "Capture Cookies" button below.');

    fetch('/api/ieee/begin-login')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setMessage('Cookies captured successfully!');
          setStatus({ loggedIn: true }); 
        } else {
          setMessage(`Login process ended: ${data.error || 'Unknown issue.'}`);
        }
      })
      .catch(err => {
        console.error('Begin login process failed:', err);
        setMessage('An error occurred starting the login process.');
      })
      .finally(() => {
        setIsLoginProcessActive(false);
      });
  };
  
  const handleCaptureCookies = async () => {
      setMessage("Sending capture signal...");
      try {
          const res = await fetch('/api/ieee/capture-cookies');
          const data = await res.json();
          if (data.success) {
              setMessage("Capture signal sent. Waiting for process to complete...");
          } else {
              setMessage("Failed to send capture signal.");
              setIsLoginProcessActive(false);
          }
      } catch (err) {
          setMessage("Error sending capture signal.");
          setIsLoginProcessActive(false);
      }
  };


  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    setMessage('');
    setResults([]);
    try {
      const res = await fetch('/api/ieee/search?q=' + encodeURIComponent(searchQuery));
      const data = await res.json();
      if (data.success) {
        setResults(data.results);
        if (data.results.length === 0) {
          setMessage('No papers found for your query.');
        }
      } else {
        setMessage(data.error || 'Search failed. Your session may have expired. Please try logging in again.');
      }
    } catch (err) {
      setMessage('Search request failed. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <header className="page-header">
          <h2 className="page-title">Paper Search - IEEE</h2>
        </header>
        <div className="page-content">
          <div className="settings-section">
            <h3>IEEE Account Status</h3>
            <div className="status-badge">
              <span className={status.loggedIn ? 'status-dot active' : 'status-dot'}></span>
              {status.loggedIn ? 'Logged In (Session Active)' : 'Not Logged In'}
            </div>
          </div>

          {!status.loggedIn && (
            <div className="settings-section">
              <h3>Manual-Assist Login</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
                {isLoginProcessActive 
                  ? 'Login in the new window. When you are done, click the capture button.'
                  : 'Start the login process. A new browser window will open.'
                }
              </p>
              
              {!isLoginProcessActive ? (
                <button 
                  className="btn" 
                  onClick={handleBeginLogin}
                >
                  Begin Institutional Login
                </button>
              ) : (
                <button 
                  className="btn"
                  onClick={handleCaptureCookies}
                >
                  I Have Logged In, Capture Cookies
                </button>
              )}
            </div>
          )}

          {status.loggedIn && (
            <>
              <div className="settings-section">
                <h3>Search Papers</h3>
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
                  <h3>Results</h3>
                  <div className="results-list">
                    {results.map((result, idx) => (
                      <div key={idx} className="result-card">
                        <h4>{result.title}</h4>
                        <p className="result-authors">{result.authors}</p>
                        <p className="result-year">{result.year}</p>
                        <p className="result-abstract">{result.abstract}</p>
                        {result.pdfUrl && (
                          <a 
                            href={`https://ieeexplore.ieee.org${result.pdfUrl}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="run-btn"
                            style={{ display: 'inline-block', textDecoration: 'none' }}
                          >
                            View on IEEE Xplore
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {message && (
            <div className="message-box" style={{ marginTop: '20px' }}>{message}</div>
          )}
        </div>
      </main>
    </div>
  );
}
