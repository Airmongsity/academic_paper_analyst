import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');

  if (!query) {
    return NextResponse.json({ success: false, error: 'Search query is required.' }, { status: 400 });
  }

  const apiKey = process.env.SERPAPI_KEY;
  
  if (!apiKey || apiKey === 'your_serpapi_key_here') {
    return NextResponse.json({ success: false, error: 'SerpApi key not configured. Please set SERPAPI_KEY in .env.local' }, { status: 401 });
  }

  const serpApiUrl = `https://serpapi.com/search?engine=google_scholar&q=${encodeURIComponent(query)}&num=10&api_key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(serpApiUrl);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`SerpApi failed with status: ${response.status}`, errorText);
      return NextResponse.json({ success: false, error: `API request failed: ${response.status}` }, { status: response.status });
    }

    const json = await response.json();
    
    const results = (json.organic_results || []).map((result: any) => {
      let pdfUrl = null;
      
      // Try to find PDF in resources array
      if (result.resources && Array.isArray(result.resources)) {
        for (const r of result.resources) {
          if (r.file_format?.toLowerCase() === 'pdf' || r.link?.toLowerCase()?.endsWith('.pdf')) {
            pdfUrl = r.link;
            break;
          }
        }
      }
      
      // Try inline_links
      if (!pdfUrl && result.inline_links?.pdf_link) {
        pdfUrl = result.inline_links.pdf_link;
      }
      
      // Fallback: check if link ends with .pdf
      if (!pdfUrl && result.link?.toLowerCase()?.endsWith('.pdf')) {
        pdfUrl = result.link;
      }

      return {
        title: result.title || '',
        authors: result.publication_info?.authors?.map((a: any) => a.name).join(', ') || '',
        year: result.publication_info?.year || null,
        summary: result.snippet || '',
        pdfUrl: pdfUrl,
        url: result.link || '',
        citations: result.cited_by?.value || null,
      };
    });

    return NextResponse.json({ success: true, results });

  } catch (err: unknown) {
    console.error('SerpApi error:', err);
    return NextResponse.json({ success: false, error: 'An unexpected error occurred.' }, { status: 500 });
  }
}
