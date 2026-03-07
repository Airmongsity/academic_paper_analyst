import { NextResponse } from 'next/server';
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const COOKIES_FILE = path.join(DATA_DIR, 'ieee-cookies.json');
const SIGNAL_FILE = path.join(DATA_DIR, 'capture.signal');

// This function polls for the existence of the signal file
const waitForCaptureSignal = (timeout: number): Promise<void> => {
    return new Promise((resolve, reject) => {
        const startTime = Date.now();
        const interval = setInterval(() => {
            if (fs.existsSync(SIGNAL_FILE)) {
                clearInterval(interval);
                fs.unlinkSync(SIGNAL_FILE); // Clean up the signal file
                resolve();
            } else if (Date.now() - startTime > timeout) {
                clearInterval(interval);
                reject(new Error('Capture signal timed out.'));
            }
        }, 1000); // Check every second
    });
};

export async function GET() {
  // Clean up any old signal file before starting
  if (fs.existsSync(SIGNAL_FILE)) {
    fs.unlinkSync(SIGNAL_FILE);
  }
  
  let browser;
  try {
    console.log('Launching browser for manual login...');
    browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto('https://ieeexplore.ieee.org/Xplore/home.jsp');

    // The browser is now open. We wait for the user to log in and press the capture button.
    // The capture button will trigger another API route that creates the SIGNAL_FILE.
    await waitForCaptureSignal(300000); // 5 minute timeout

    console.log('Capture signal received. Capturing cookies...');
    const cookies = await context.cookies();
    
    fs.writeFileSync(COOKIES_FILE, JSON.stringify({ 
      cookies: cookies,
      timestamp: new Date().toISOString() 
    }));

    console.log('Cookies saved successfully.');
    
    await browser.close();
    
    return NextResponse.json({ success: true, message: 'Cookies captured successfully.' });

  } catch (error) {
    console.error('An error occurred during the login/capture process:', error);
    if (browser) {
      await browser.close();
    }
    // Clean up signal file on error too
    if (fs.existsSync(SIGNAL_FILE)) {
        fs.unlinkSync(SIGNAL_FILE);
    }
    if (error instanceof Error && error.message.includes('Timeout')) {
       return NextResponse.json({ success: false, error: 'Login process timed out. You did not click the capture button in time.' }, { status: 408 });
    }
    return NextResponse.json({ success: false, error: 'An unknown error occurred during the login process.' }, { status: 500 });
  }
}
