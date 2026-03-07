import { NextResponse } from 'next/server';

export async function GET() {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  const isConfigured = !!(apiKey && apiKey.length > 0);
  
  return NextResponse.json({ 
    configured: isConfigured,
  });
}
