// Lullaby Generation Engine
// Step 1: Generate audio with Lyria (lyria-3-pro-preview)
// Step 2: Generate lyrics with Gemini from the audio + story context (separate model)

const LYRIA_MODEL = 'lyria-3-pro-preview';
const GEMINI_MODEL = 'gemini-2.5-flash';

export async function generateLullabyAudio(apiKey, storyContext) {
  const { childName, storySummary, characterName } = storyContext;

  const prompt = `A gentle, soothing lullaby for a child named ${childName}.
The lullaby references a bedtime story about ${storySummary}.
Features ${characterName} as a companion character.
Style: soft acoustic lullaby with gentle piano and music box.
Tempo: slow, 60-70 BPM.
Mood: calming, warm, peaceful, sleepy.
Duration: approximately 2 minutes.
The melody should gradually become softer and slower toward the end.`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${LYRIA_MODEL}:generateContent?key=${apiKey}`,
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

  const data = await response.json();
  const parts = data.candidates?.[0]?.content?.parts || [];
  const audioPart = parts.find(p => p.inlineData);
  const audioBytes = audioPart?.inlineData?.data;
  if (!audioBytes) throw new Error('No lullaby audio generated');

  const audioBlob = base64ToBlob(audioBytes, 'audio/mp3');
  const audioUrl = URL.createObjectURL(audioBlob);

  return { audioUrl, audioBytes };
}

export async function generateLyricsFromAudio(apiKey, audioBytes, storyContext) {
  const { childName, storySummary, characterName } = storyContext;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            {
              inlineData: {
                mimeType: 'audio/mp3',
                data: audioBytes
              }
            },
            {
              text: `Listen to this lullaby audio and generate synchronized lyrics for it.

Context: This lullaby was written for a child named ${childName}, based on a bedtime story about ${storySummary}, featuring a character called ${characterName}.

Generate lyrics that:
- Match the rhythm and melody of the audio
- Reference the story characters and events
- Include the child's name
- Use simple, soothing words
- End with a goodnight message

Output a JSON object with:
- "title": the lullaby title
- "durationSeconds": estimated total duration
- "fadeStartTime": when fade should begin (about 30 seconds before end)
- "lyrics": array of { "line": string, "startTime": number } objects

Include empty lines between verses with their timing.`
            }
          ]
        }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.7,
          maxOutputTokens: 2048
        }
      })
    }
  );

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('No lyrics generated');

  return JSON.parse(text);
}

function base64ToBlob(base64, mimeType) {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  return new Blob([new Uint8Array(byteNumbers)], { type: mimeType });
}
