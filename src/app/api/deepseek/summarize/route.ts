import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { text, filename, prompt } = await request.json();

    if (!text) {
      return NextResponse.json({ success: false, error: 'No text provided.' }, { status: 400 });
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    
    if (!apiKey) {
      return NextResponse.json({ success: false, error: 'DeepSeek API key not configured.' }, { status: 401 });
    }

    // Default prompt in Chinese if not provided
    const defaultPrompt = `你是一位专业的学术论文分析师。请分析以下论文，并提供：
1. 简短摘要（2-3句话）
2. 关键发现（要点列出）
3. 主要贡献（要点列出）
4. 研究方法（简要说明）

论文标题：{filename}

论文内容：
{text}`;

    let finalPrompt = prompt || defaultPrompt;
    
    // Replace variables in prompt
    finalPrompt = finalPrompt.replace(/{filename}/g, filename || '未知')
                             .replace(/{text}/g, text);

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'user', content: finalPrompt }
        ],
        temperature: 0.7,
        max_tokens: 3000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`DeepSeek API failed: ${response.status}`, errorText);
      return NextResponse.json({ success: false, error: `API request failed: ${response.status}` }, { status: response.status });
    }

    const json = await response.json();
    const summary = json.choices?.[0]?.message?.content || 'No summary generated.';

    return NextResponse.json({ 
      success: true, 
      summary: summary,
      usage: json.usage
    });

  } catch (err) {
    console.error('DeepSeek error:', err);
    return NextResponse.json({ success: false, error: 'An unexpected error occurred.' }, { status: 500 });
  }
}
