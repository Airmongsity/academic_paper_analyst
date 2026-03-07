import { NextResponse } from 'next/server';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';

export async function POST(request: Request) {
  let tempFile = '';
  let scriptFile = '';
  
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided.' }, { status: 400 });
    }

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json({ success: false, error: 'Only PDF files are supported.' }, { status: 400 });
    }

    // Save uploaded file
    const tempDir = os.tmpdir();
    tempFile = path.join(tempDir, `pdf_${Date.now()}.pdf`);
    scriptFile = path.join(tempDir, `parse_${Date.now()}.py`);
    
    const arrayBuffer = await file.arrayBuffer();
    fs.writeFileSync(tempFile, Buffer.from(arrayBuffer));

    // Write Python script to file with UTF-8 encoding
    const pythonScript = `# -*- coding: utf-8 -*-
import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

import pdfplumber

pdf_path = r'${tempFile.replace(/\\/g, '\\\\')}'

try:
    with pdfplumber.open(pdf_path) as pdf:
        text = ''
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + '\\n\\n'
        if not text:
            text = '[No text layer found in PDF - may be scanned images]'
        print(text)
except Exception as e:
    print(f'ERROR: {str(e)}', file=sys.stderr)
    sys.exit(1)
`;
    fs.writeFileSync(scriptFile, pythonScript, 'utf8');

    const output = execSync(`python "${scriptFile}"`, { 
      encoding: 'utf8',
      timeout: 120000,
      maxBuffer: 20 * 1024 * 1024
    });

    // Clean up
    try { fs.unlinkSync(tempFile); } catch {}
    try { fs.unlinkSync(scriptFile); } catch {}

    if (output.startsWith('ERROR:')) {
      throw new Error(output);
    }

    const maxChars = 50000;
    let truncatedText = output;
    if (output.length > maxChars) {
      truncatedText = output.substring(0, maxChars) + '\n\n[... Truncated due to length ...]';
    }

    return NextResponse.json({ 
      success: true, 
      text: truncatedText,
      filename: file.name
    });

  } catch (err: any) {
    console.error('PDF parse error:', err.message);
    if (tempFile) {
      try { fs.unlinkSync(tempFile); } catch {}
    }
    if (scriptFile) {
      try { fs.unlinkSync(scriptFile); } catch {}
    }
    return NextResponse.json({ success: false, error: 'Failed to parse PDF: ' + err.message }, { status: 500 });
  }
}
