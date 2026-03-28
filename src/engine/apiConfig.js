export const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
export const GEMINI_TEXT_MODEL = 'gemini-2.5-flash';
export const GEMINI_IMAGE_MODEL = 'imagen-4.0-generate-001';
export const LYRIA_LULLABY_MODEL = 'lyria-3-pro-preview';
export const LYRIA_DANCE_MODEL = 'lyria-3-clip-preview';
export const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

export async function geminiCall(model, payload) {
  const response = await fetch(
    `${GEMINI_API_BASE}/models/${model}:generateContent?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }
  );
  if (!response.ok) {
    const err = await response.text();
    console.error(`Gemini API error (${model}):`, err);
    throw new Error(`API call failed: ${response.status} — ${err}`);
  }
  return response.json();
}

export async function imagenCall(prompt, options = {}) {
  const { aspectRatio = '3:4', numberOfImages = 1 } = options;
  const response = await fetch(
    `${GEMINI_API_BASE}/models/${GEMINI_IMAGE_MODEL}:predict?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        instances: [{ prompt }],
        parameters: {
          sampleCount: numberOfImages,
          aspectRatio,
          safetyFilterLevel: 'block_only_high'
        }
      })
    }
  );
  if (!response.ok) {
    const err = await response.text();
    console.error('Imagen API error:', err);
    throw new Error(`Imagen call failed: ${response.status}`);
  }
  const data = await response.json();
  const b64 = data.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) throw new Error('No image generated');
  return `data:image/png;base64,${b64}`;
}

export async function lyriaCall(model, prompt) {
  const response = await fetch(
    `${GEMINI_API_BASE}/models/${model}:generateContent?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ['AUDIO', 'TEXT']
        }
      })
    }
  );
  if (!response.ok) {
    const err = await response.text();
    console.error(`Lyria API error (${model}):`, err);
    throw new Error(`Lyria call failed: ${response.status}`);
  }
  const data = await response.json();
  // Audio may not be in parts[0] — iterate to find the inlineData part
  const parts = data.candidates?.[0]?.content?.parts || [];
  const audioPart = parts.find(p => p.inlineData);
  const textPart = parts.find(p => p.text);
  console.log(`[Lyria] Response parts: ${parts.length} total, audio: ${!!audioPart}, text: ${!!textPart}`);
  if (textPart) console.log('[Lyria] Text/lyrics returned:', textPart.text?.substring(0, 100));
  if (!audioPart?.inlineData) throw new Error('No audio generated');
  return {
    audio: audioPart.inlineData, // { mimeType, data (base64) }
    lyricsText: textPart?.text || null // raw lyrics with timestamps from Lyria
  };
}

export function base64ToBlob(base64, mimeType) {
  const byteCharacters = atob(base64);
  const byteNumbers = new Uint8Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  return new Blob([byteNumbers], { type: mimeType });
}
