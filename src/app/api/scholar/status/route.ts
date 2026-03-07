import { NextResponse } from 'next/server';

export async function GET() {
  const serpApiKey = process.env.SERPAPI_KEY;
  const serpConfigured = !!(serpApiKey && serpApiKey !== 'your_serpapi_key_here');
  
  const ieeeApiKey = process.env.IEEE_API_KEY;
  const ieeeConfigured = !!(ieeeApiKey && ieeeApiKey !== 'your_api_key_here');
  
  return NextResponse.json({ 
    serpApi: serpConfigured,
    ieeeApi: ieeeConfigured,
  });
}
