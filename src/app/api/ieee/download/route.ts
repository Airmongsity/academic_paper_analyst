import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';

const DATA_DIR = path.join(process.cwd(), 'data');
const COOKIES_FILE = path.join(DATA_DIR, 'ieee-cookies.json');
const REALISTIC_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const docPath = searchParams.get('pdfUrl');

  if (!docPath) {
    return new NextResponse('Document URL is required.', { status: 400 });
  }

  if (!fs.existsSync(COOKIES_FILE)) {
    return new NextResponse('Not logged in. Please log in first.', { status: 401 });
  }
  const fileContent = fs.readFileSync(COOKIES_FILE, 'utf-8');
  const storedData = JSON.parse(fileContent);
  const cookies = storedData.cookies;

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ userAgent: REALISTIC_USER_AGENT });
    await context.addCookies(cookies);
    const page = await context.newPage();

    const fullDocUrl = `https://ieeexplore.ieee.org${docPath}`;
    console.log(`Navigating to document page: ${fullDocUrl}`);
    await page.goto(fullDocUrl, { waitUntil: 'networkidle', timeout: 60000 });

    const continueReadingButton = page.locator('text="Sign in to Continue Reading"');
    const isVisible = await continueReadingButton.isVisible({ timeout: 5000 }).catch(() => false);

    if (isVisible) {
        console.log('"Sign in to Continue Reading" button found. Clicking it...');
        await continueReadingButton.click();
        // After clicking, wait for the network to be idle again, assuming it loads more content
        await page.waitForLoadState('networkidle', { timeout: 30000});
    } else {
        console.log('No "Sign in to Continue Reading" button found. Assuming full text is loaded.');
    }

    // Now, wait for the final article container.
    const articleSelector = 'div#article';
    console.log(`Waiting for selector "${articleSelector}" to appear...`);
    await page.waitForSelector(articleSelector, { timeout: 30000 });

    const articleContainer = await page.locator(articleSelector);
    const articleHtml = await articleContainer.innerHTML();

    await browser.close();

    if (!articleHtml) {
        return new NextResponse('Could not extract article content even after interaction.', { status: 500 });
    }
    
    const finalHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Article View</title>
        <style>
          body { font-family: serif; line-height: 1.6; color: #1a1a1a; max-width: 800px; margin: 2rem auto; padding: 2rem; background-color: #fdfdfd; }
          h1, h2, h3 { color: #000; line-height: 1.2; }
          img { max-width: 100%; height: auto; }
          a { color: #005596; text-decoration: none; }
          .section { margin-bottom: 2rem; }
          .header.article-hdr h2 { font-size: 1.5em; border-bottom: 1px solid #ccc; padding-bottom: 0.5em; margin-bottom: 1em;}
        </style>
      </head>
      <body>
        ${articleHtml}
      </body>
      </html>
    `;

    return new NextResponse(finalHtml, {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    });

  } catch (err: unknown) {
    if (browser) {
      await browser.close();
    }
    console.error('Playwright final attempt error:', err);
    if (err instanceof Error && err.message.toLowerCase().includes('timeout')) {
      return new NextResponse('Timeout while waiting for article content to load after interaction.', { status: 504 });
    }
    return new NextResponse('An unexpected error occurred with Playwright during content retrieval.', { status: 500 });
  }
}
