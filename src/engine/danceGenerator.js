// Dance Song Generator — Uses Lyria for energetic reward songs
const LYRIA_MODEL = 'lyria-3-clip-preview';
const GEMINI_MODEL = 'gemini-2.5-flash';

export async function generateDanceSong(apiKey, storyContext) {
  const { childName, topic, characterName } = storyContext;

  const prompt = `An energetic, fun children's dance song for a child named ${childName}.
The song celebrates completing a ${topic} lesson with their friend ${characterName}.
Style: upbeat, playful, children's pop with handclaps and fun sounds.
Tempo: 120 BPM, very danceable.
Duration: approximately 90 seconds.
Mood: celebratory, joyful, energetic — like a Just Dance kids track.`;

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
  if (!audioBytes) throw new Error('No dance song generated');

  const byteCharacters = atob(audioBytes);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const blob = new Blob([new Uint8Array(byteNumbers)], { type: 'audio/mp3' });
  const audioUrl = URL.createObjectURL(blob);

  return { audioUrl, audioBytes };
}

export async function generateDanceMovements(apiKey, audioBytes, durationSeconds) {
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
              text: `Listen to this energetic children's dance song and generate movement prompts synchronized to the beat.

Duration: ~${durationSeconds} seconds

Generate movement prompts every 5 seconds that:
- Are simple, fun actions kids can do (jump, spin, clap, wiggle, stomp, wave)
- Match the energy level of the music at each moment
- End with "YOU DID IT!" and "TAKE A BOW!"
- Include a relevant emoji for each movement

Output JSON:
{
  "movements": [
    { "text": "ACTION TEXT!", "startTime": 0, "duration": 5, "emoji": "emoji" }
  ],
  "lyrics": [
    { "line": "lyric text", "startTime": 0 }
  ]
}`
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
  if (!text) throw new Error('No movements generated');

  return JSON.parse(text);
}
