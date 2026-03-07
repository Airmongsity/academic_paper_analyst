import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const COOKIES_FILE = path.join(DATA_DIR, 'ieee-cookies.json');

export async function GET() {
  const apiKey = process.env.IEEE_API_KEY;
  const isConfigured = !!(apiKey && apiKey !== 'your_api_key_here');
  
  // Also check legacy cookie-based login
  const hasCookies = fs.existsSync(COOKIES_FILE);
  
  return NextResponse.json({ 
    configured: isConfigured,
    hasLegacyCookies: hasCookies,
  });
}
