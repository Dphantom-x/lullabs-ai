import { geminiCall, API_KEY, GEMINI_TEXT_MODEL } from './apiConfig';

export async function testApiConnection() {
  console.log('[Lullabs] Testing API connection...');
  console.log('[Lullabs] API Key present:', !!API_KEY && API_KEY !== 'your-api-key-here');

  if (!API_KEY || API_KEY === 'your-api-key-here') {
    return { success: false, error: 'No API key set. Add VITE_GEMINI_API_KEY to .env file.' };
  }

  try {
    const start = performance.now();
    const result = await geminiCall(GEMINI_TEXT_MODEL, {
      contents: [{ parts: [{ text: 'Say "Lullabs connection OK" and nothing else.' }] }],
      generationConfig: { maxOutputTokens: 20 }
    });
    const elapsed = Math.round(performance.now() - start);
    const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
    console.log(`[Lullabs] API response in ${elapsed}ms:`, text);
    return { success: true, response: text, latencyMs: elapsed };
  } catch (err) {
    console.error('[Lullabs] API test failed:', err);
    return { success: false, error: err.message };
  }
}
