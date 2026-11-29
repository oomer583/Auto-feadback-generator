import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

export const ai = new OpenAI({
  apiKey: process.env.AI_API_KEY,
  baseURL: process.env.AI_BASE_URL,
});

export const AI_MODEL = process.env.AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

export async function askJson<T>(systemPrompt: string, userPrompt: string): Promise<T> {
  const res = await ai.chat.completions.create({
    model: AI_MODEL,
    temperature: 0.2,
    messages: [
      {
        role: 'system',
        content: ${systemPrompt}\n\nIMPORTANT: Return ONLY valid JSON. No markdown blocks, no extra explanation.,
      },
      { role: 'user', content: userPrompt },
    ],
  });

  const raw = res.choices[0]?.message?.content || '{}';
  const cleaned = raw.replace(/^`json\s*/i, '').replace(/`\s*$/i, '').trim();
  return JSON.parse(cleaned) as T;
}
