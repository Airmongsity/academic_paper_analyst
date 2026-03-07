import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const COOKIES_FILE = path.join(DATA_DIR, 'ieee-cookies.json');
const COOKIE_EXPIRATION_HOURS = 12;
const REALISTIC_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36';

async function validateCookies(cookieString: string): Promise<boolean> {
    try {
        const response = await fetch('https://ieeexplore.ieee.org/Xplore/home.jsp', {
            headers: {
                'Cookie': cookieString,
                'User-Agent': REALISTIC_USER_AGENT,
            },
        });
        if (!response.ok) {
            return false; // Request failed, assume not logged in
        }
        const html = await response.text();

        // Find the xplGlobal metadata block
        const match = html.match(/xplGlobal.document.metadata\s*=\s*({[^;]+});/);
        if (!match || !match[1]) {
            return false; // Metadata block not found, assume not logged in
        }
        
        const metadata = JSON.parse(match[1]);
        
        // If userInfo.guest is true, we are not logged in with a real account.
        return metadata?.userInfo?.guest === false;

    } catch (error) {
        console.error("Cookie validation request failed:", error);
        return false; // On any error, assume not logged in
    }
}


export async function GET() {
  try {
    if (!fs.existsSync(COOKIES_FILE)) {
      return NextResponse.json({ loggedIn: false, message: 'No cookies file found.' });
    }

    const fileContent = fs.readFileSync(COOKIES_FILE, 'utf-8');
    const { timestamp, cookies } = JSON.parse(fileContent);

    const cookieDate = new Date(timestamp);
    const expirationDate = new Date(cookieDate.getTime() + COOKIE_EXPIRATION_HOURS * 60 * 60 * 1000);

    // 1. Basic time check
    if (new Date() > expirationDate) {
      return NextResponse.json({ loggedIn: false, message: 'Cookies have expired (older than 12 hours).' });
    }
    
    // 2. Active validation check
    const cookieString = cookies.map((cookie: any) => `${cookie.name}=${cookie.value}`).join('; ');
    const isValid = await validateCookies(cookieString);

    if (!isValid) {
        return NextResponse.json({ loggedIn: false, message: 'Session is no longer valid on IEEE.' });
    }

    return NextResponse.json({ loggedIn: true, message: 'Session is active and valid.' });

  } catch (err: unknown) {
    console.error('Check Cookies Error:', err);
    return NextResponse.json({ loggedIn: false, error: 'Failed to check cookie status.' }, { status: 500 });
  }
}
