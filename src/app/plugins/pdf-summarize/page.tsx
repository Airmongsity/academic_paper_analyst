'use client';

import { useState, useEffect, useRef } from 'react';
import { Sidebar } from '@/components/Sidebar';

interface Status {
  configured: boolean;
}

const DEFAULT_PROMPT = `你是一位专业的学术论文分析师。请分析以下论文，并提供：
1. 简短摘要（2-3句话）
2. 关键发现（要点列出）
3. 主要贡献（要点列出）
4. 研究方法（简要说明）

论文标题：{filename}

论文内容：
{text}`;

export default function PdfSummarizePage() {
  const [status, setStatus] = useState<Status>({ configured: false });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedText, setParsedText] = useState<string>('');
  const [summary, setSummary] = useState<string>('');
  const [prompt, setPrompt] = useState<string>(DEFAULT_PROMPT);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState<'idle' | 'parsing' | 'ready' | 'summarizing' | 'done'>('idle');
  const [showPromptEditor, setShowPromptEditor] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const res = await fetch('/api/deepseek/status');
      const data = await res.json();
      setStatus(data);
    } catch (err) {
      console.error('Failed to check status:', err);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setStage('parsing');
      parsePdf(file);
    }
  };

  const parsePdf = async (file: File) => {
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/parse', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (data.success) {
        setParsedText(data.text);
        setStage('ready');
      } else {
        alert(`Parse failed: ${data.error}`);
        setStage('idle');
      }
    } catch (err) {
      console.error('Parse error:', err);
      alert('Failed to parse PDF.');
      setStage('idle');
    } finally {
      setLoading(false);
    }
  };

  const handleSummarize = async () => {
    if (!parsedText) return;

    setStage('summarizing');
    setLoading(true);

    try {
      const res = await fetch('/api/deepseek/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          text: parsedText,
          filename: selectedFile?.name,
          prompt: prompt
        }),
      });
      const data = await res.json();

      if (data.success) {
        setSummary(data.summary);
        setStage('done');
      } else {
        alert(`Summarize failed: ${data.error}`);
        setStage('ready');
      }
    } catch (err) {
      console.error('Summarize error:', err);
      alert('Failed to generate summary.');
      setStage('ready');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setParsedText('');
    setSummary('');
    setStage('idle');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleResetPrompt = () => {
    setPrompt(DEFAULT_PROMPT);
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <header className="page-header">
          <h2 className="page-title">PDF Summarize - DeepSeek</h2>
        </header>
        <div className="page-content">
          <div className="settings-section">
            <h3>DeepSeek API Status</h3>
            <div className="status-badge">
              <span className={status.configured ? 'status-dot active' : 'status-dot'}></span>
              {status.configured ? 'API Key Configured' : 'API Key Not Configured'}
            </div>
            {!status.configured && (
              <p style={{ color: 'var(--text-secondary)', marginTop: '12px' }}>
                Please set <code>DEEPSEEK_API_KEY</code> in <code>.env.local</code>.
              </p>
            )}
          </div>

          {status.configured && (
            <>
              <div className="settings-section">
                <h3>上传 PDF</h3>
                {stage === 'idle' && (
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf"
                    onChange={handleFileChange}
                    style={{ marginTop: '8px' }}
                  />
                )}

                {selectedFile && (
                  <div style={{ marginTop: '16px' }}>
                    <p><strong>文件:</strong> {selectedFile.name}</p>
                    <p><strong>大小:</strong> {(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                )}
              </div>

              {/* Prompt Editor */}
              <div className="settings-section">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3>分析 Prompt</h3>
                  <button 
                    className="btn btn-outline" 
                    onClick={() => setShowPromptEditor(!showPromptEditor)}
                    style={{ padding: '4px 12px', fontSize: '12px' }}
                  >
                    {showPromptEditor ? '收起' : '编辑'}
                  </button>
                </div>
                
                {showPromptEditor && (
                  <div style={{ marginTop: '12px' }}>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '8px' }}>
                      可用变量: <code>{'{filename}'}</code> (论文标题), <code>{'{text}'}</code> (论文内容)
                    </p>
                    <textarea
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      style={{
                        width: '100%',
                        height: '200px',
                        padding: '12px',
                        fontFamily: 'monospace',
                        fontSize: '13px',
                        borderRadius: '8px',
                        border: '1px solid var(--border)',
                        backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--text-primary)',
                      }}
                    />
                    <div style={{ marginTop: '8px', display: 'flex', gap: '8px' }}>
                      <button 
                        className="btn btn-outline" 
                        onClick={handleResetPrompt}
                        style={{ padding: '4px 12px', fontSize: '12px' }}
                      >
                        🔄 重置为默认
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {loading && (
                <div className="message-box" style={{ marginTop: '20px' }}>
                  {stage === 'parsing' ? '📄 正在解析 PDF...' : '🤔 正在生成摘要...'}
                </div>
              )}

              {stage === 'ready' && !loading && (
                <div className="settings-section">
                  <h3>PDF 文本已提取</h3>
                  <p style={{ color: 'var(--text-secondary)' }}>
                    已提取 {parsedText.length} 字符
                  </p>
                  <button 
                    className="btn" 
                    onClick={handleSummarize}
                    style={{ marginTop: '16px' }}
                  >
                    🤖 使用 DeepSeek 生成摘要
                  </button>
                </div>
              )}

              {stage === 'done' && summary && (
                <div className="results-section">
                  <h3>摘要结果</h3>
                  <div className="result-card">
                    <pre style={{ 
                      whiteSpace: 'pre-wrap', 
                      fontFamily: 'inherit',
                      fontSize: '14px',
                      lineHeight: '1.6'
                    }}>
{summary}
                    </pre>
                  </div>
                  <button 
                    className="btn btn-outline" 
                    onClick={handleReset}
                    style={{ marginTop: '16px' }}
                  >
                    🔄 处理另一个 PDF
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
