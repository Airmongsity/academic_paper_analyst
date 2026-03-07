import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');

  if (!query) {
    return NextResponse.json({ success: false, error: 'Search query is required.' }, { status: 400 });
  }

  const apiKey = process.env.IEEE_API_KEY;
  
  if (!apiKey || apiKey === 'your_api_key_here') {
    return NextResponse.json({ success: false, error: 'IEEE API key not configured. Please set IEEE_API_KEY in .env.local' }, { status: 401 });
  }

  const ieeeUrl = `https://ieeexploreapi.ieee.org/api/v1/search/articles?apikey=${encodeURIComponent(apiKey)}&max_records=10&article_number=&abstract=&start_year=&end_year=&publisher_id=&sort_field=relevance&sort_order=desc`;

  const requestBody = {
    query: query,
    max_records: 10,
    sort_field: "relevance",
    sort_order: "desc"
  };

  try {
    const response = await fetch(ieeeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`IEEE API failed with status: ${response.status}`, errorText);
      return NextResponse.json({ success: false, error: `API request failed: ${response.status}` }, { status: response.status });
    }

    const json = await response.json();
    
    const results = (json.articles || []).map((article: any) => {
      return {
        title: article.title || '',
        authors: article.authors?.map((a: any) => a.full_name || a.name).join(', ') || '',
        year: parseInt(article.year) || new Date().getFullYear(),
        abstract: article.abstract || '',
        pdfUrl: article.article_url ? `/document/${article.article_number}/` : null,
        doi: article.doi || '',
      };
    });

    return NextResponse.json({ success: true, results });

  } catch (err: unknown) {
    console.error('IEEE API error:', err);
    return NextResponse.json({ success: false, error: 'An unexpected error occurred.' }, { status: 500 });
  }
}
