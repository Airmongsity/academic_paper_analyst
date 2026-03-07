import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const SIGNAL_FILE = path.join(DATA_DIR, 'capture.signal');

export async function GET() {
  try {
    // Create the signal file to notify the begin-login process
    fs.writeFileSync(SIGNAL_FILE, 'capture');
    console.log('Capture signal sent.');
    return NextResponse.json({ success: true, message: 'Capture signal sent.' });
  } catch (error) {
    console.error('Failed to send capture signal:', error);
    return NextResponse.json({ success: false, error: 'Failed to send capture signal.' }, { status: 500 });
  }
}
