import { NextResponse } from 'next/server';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';

function fixArxivUrl(url: string): string {
  if (url.includes('arxiv.org/abs/')) {
    const arxivId = url.split('/abs/')[1]?.split('?')[0];
    if (arxivId) {
      return `https://arxiv.org/pdf/${arxivId}.pdf`;
    }
  }
  if (url.includes('arxiv.org/pdf/') && !url.endsWith('.pdf')) {
    return url + '.pdf';
  }
  return url;
}

async function parsePdfToText(pdfUrl: string): Promise<string> {
  const tempDir = os.tmpdir();
  const timestamp = Date.now();
  const scriptFile = path.join(tempDir, `fetch_${timestamp}.py`);
  const outputFile = path.join(tempDir, `output_${timestamp}.txt`);
  const tempPdf = path.join(tempDir, `temp_${timestamp}.pdf`);
  
  const fixedUrl = fixArxivUrl(pdfUrl);
  console.log('Processing:', fixedUrl);
  
  const escapedPdfUrl = fixedUrl.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const escapedOutputFile = outputFile.replace(/\\/g, '\\\\');
  const escapedTempPdf = tempPdf.replace(/\\/g, '\\\\');
  
  const pythonScript = `# -*- coding: utf-8 -*-
import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

import requests
import pdfplumber
import os

pdf_url = "${escapedPdfUrl}"
output_txt = r"${escapedOutputFile}"
temp_pdf = r"${escapedTempPdf}"

try:
    print('Downloading...')
    session = requests.Session()
    session.headers.update({
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    })
    
    resp = session.get(pdf_url, timeout=60, allow_redirects=True, stream=True)
    print(f'Status: {resp.status_code}, Type: {resp.headers.get("Content-Type", "")}')
    
    if resp.status_code != 200:
        print(f"ERROR: {resp.status_code}")
        sys.exit(1)
    
    if 'html' in resp.headers.get('Content-Type', '').lower():
        print('ERROR: Got HTML')
        sys.exit(1)
    
    with open(temp_pdf, 'wb') as f:
        for chunk in resp.iter_content(chunk_size=8192):
            f.write(chunk)
    
    if os.path.getsize(temp_pdf) < 1000:
        print('ERROR: File too small')
        sys.exit(1)
    
    with open(temp_pdf, 'rb') as f:
        if f.read(5) != b'%PDF-':
            print('ERROR: Not PDF')
            sys.exit(1)
    
    print('Extracting text + images...')
    text = ''
    image_count = 0
    
    with pdfplumber.open(temp_pdf) as pdf:
        print(f'Pages: {len(pdf.pages)}')
        for i, page in enumerate(pdf.pages):
            # Extract text
            page_text = page.extract_text()
            if page_text:
                text += page_text + '\\n\\n'
            
            # Check for images
            images = page.images
            if images:
                image_count += len(images)
                text += f'[此处有 {len(images)} 张图片/图表]\\n\\n'
    
    if not text.strip():
        text = '[No text layer found - 可能是扫描版图片]'
    elif image_count > 0:
        text = f'[共检测到 {image_count} 张图片/图表]\\n\\n' + text
    
    with open(output_txt, 'w', encoding='utf-8') as f:
        f.write(text)
    
    os.remove(temp_pdf)
    print('Done!')
    
except Exception as e:
    print(f'ERROR: {str(e)}')
    import traceback
    traceback.print_exc()
    sys.exit(1)
`;
  
  fs.writeFileSync(scriptFile, pythonScript, 'utf8');
  
  try {
    execSync(`python "${scriptFile}"`, { 
      encoding: 'utf8',
      timeout: 180000,
      maxBuffer: 20 * 1024 * 1024
    });
  } catch {}
  
  let result = '';
  try {
    result = fs.readFileSync(outputFile, 'utf8');
  } catch {}
  
  for (const f of [scriptFile, outputFile, tempPdf]) {
    try { fs.unlinkSync(f); } catch {}
  }
  
  return result;
}

export async function POST(request: Request) {
  try {
    const { pdfUrl, prompt } = await request.json();

    if (!pdfUrl) {
      return NextResponse.json({ success: false, error: 'PDF URL is required.' }, { status: 400 });
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ success: false, error: 'DeepSeek API key not configured.' }, { status: 401 });
    }

    const text = await parsePdfToText(pdfUrl);
    
    if (!text || text.includes('[No text layer found]') || text.length < 20) {
      return NextResponse.json({ 
        success: false, 
        error: '⚠️ 该PDF无法提取文本。请使用"PDF Summarize"插件手动处理。' 
      }, { status: 400 });
    }

    const defaultPrompt = `你是一位专业的学术论文分析师。请分析以下论文，并提供：
1. 简短摘要（2-3句话）
2. 关键发现（要点列出）
3. 主要贡献（要点列出）

注意：论文中可能包含图片/图表，用 "[此处有 X 张图片/图表]" 标记，这可能是重要的图表或数据，请根据上下文推断其可能的内容。

论文内容：
${text}`;

    const finalPrompt = prompt || defaultPrompt;

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: finalPrompt }],
        temperature: 0.7,
        max_tokens: 3000,
      }),
    });

    if (!response.ok) {
      return NextResponse.json({ success: false, error: `API错误: ${response.status}` }, { status: response.status });
    }

    const json = await response.json();
    const summary = json.choices?.[0]?.message?.content || 'No summary generated.';

    return NextResponse.json({ 
      success: true, 
      summary: summary,
      extractedTextLength: text.length
    });

  } catch (err: any) {
    console.error('AI Summary error:', err.message);
    return NextResponse.json({ success: false, error: '处理失败: ' + err.message }, { status: 500 });
  }
}
