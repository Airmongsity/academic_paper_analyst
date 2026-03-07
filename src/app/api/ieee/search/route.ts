import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const COOKIES_FILE = path.join(DATA_DIR, 'ieee-cookies.json');

function getCookieString(): string | null {
  if (!fs.existsSync(COOKIES_FILE)) {
    return null;
  }
  try {
    const fileContent = fs.readFileSync(COOKIES_FILE, 'utf-8');
    const storedData = JSON.parse(fileContent);
    const cookies = storedData.cookies;
    if (Array.isArray(cookies)) {
      return cookies.map((cookie: any) => `${cookie.name}=${cookie.value}`).join('; ');
    }
    return null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');

  if (!query) {
    return NextResponse.json({ success: false, error: 'Search query is required.' }, { status: 400 });
  }

  const cookieString = getCookieString();
  if (!cookieString) {
    return NextResponse.json({ success: false, error: 'You are not logged in. Please log in first.' }, { status: 401 });
  }

  const searchUrl = 'https://ieeexplore.ieee.org/rest/search';
  const requestBody = {
    action: 'search',
    rows: '10',
    highlight: true,
    sortField: 'relevance',
    matchNumbers: true,
    imageType: true,
    queryText: query,
  };

  try {
    const response = await fetch(searchUrl, {
      method: 'POST',
      headers: {
        'Cookie': cookieString,
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/plain, */*',
        'Referer': 'https://ieeexplore.ieee.org/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
        const errorText = await response.text();
        console.error(`IEEE search failed with status: ${response.status}`, errorText);
        return NextResponse.json({ success: false, error: `Search failed: Server responded with status ${response.status}.` }, { status: response.status });
    }

    const responseText = await response.text();
    let json;

    try {
      json = JSON.parse(responseText);
    } catch (e) {
      console.error('IEEE search did not return valid JSON. Response text:', responseText);
      if (responseText.toLowerCase().includes('sign in') || responseText.toLowerCase().includes('login')) {
        return NextResponse.json({ success: false, error: 'Search failed. Your session may have expired. Please log in again.' }, { status: 401 });
      }
      return NextResponse.json({ success: false, error: 'Could not parse search results from IEEE.' }, { status: 500 });
    }

    const results = (json.records || []).map((record: any) => {
      const articleNumber = record.articleNumber;
      // Provide the /document/ URL for the frontend to link to directly.
      const documentUrl = articleNumber ? `/document/${articleNumber}/` : null;

      return {
        title: record.articleTitle || record.title || '',
        authors: record.authors?.map((a: any) => a.preferredName || a.name).join(', ') || '',
        year: parseInt(record.publicationYear) || new Date().getFullYear(),
        abstract: record.abstract || '',
        pdfUrl: documentUrl,
      };
    }).filter((result: any) => result.pdfUrl);

    return NextResponse.json({ success: true, results });

  } catch (err: unknown) {
    console.error('An unexpected error occurred during IEEE search:', err);
    return NextResponse.json({ success: false, error: 'An unexpected error occurred during search.' }, { status: 500 });
  }
}
