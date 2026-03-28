// Lullaby Generation Pipeline — 3 sequential steps
// Step 1: Generate lullaby audio with Lyria → store blob in audioStore
// Step 2: Generate lyrics from audio with Gemini
// Step 3: Configure audio fade

import { lyriaCall, geminiCall, base64ToBlob, LYRIA_LULLABY_MODEL, GEMINI_TEXT_MODEL } from './apiConfig';
import { safeParseJSON } from './jsonUtils';
import { storeLullabyAudio } from './audioStore';

export async function generateLullabyPipeline(storyData, childName, characterName) {
  const storySummary = storyData.lullabySummary || `a story called "${storyData.title}"`;
  const log = [];
  const logStep = (msg) => { log.push(`[${new Date().toISOString()}] ${msg}`); console.log('[Lullaby]', msg); };

  // ===== STEP 1: Generate lullaby audio =====
  logStep('Step 1: Generating lullaby audio with Lyria...');
  const audioPrompt = `A gentle, soothing children's lullaby. Soft female vocals, acoustic guitar and music box accompaniment. Tempo: 80 BPM in 3/4 time (waltz rhythm). The song should reference ${storySummary} and the character ${characterName}. Duration: 2 minutes. Style: warm, safe, sleepy. The melody should use a pentatonic scale with stepwise motion. Structure: verse-chorus-verse-chorus-gentle outro.`;

  let lyriaResult;
  try {
    console.log(`[Lullaby] Calling Lyria model: ${LYRIA_LULLABY_MODEL}`);
    lyriaResult = await lyriaCall(LYRIA_LULLABY_MODEL, audioPrompt);
    logStep(`Step 1 complete. Audio mime: ${lyriaResult.audio.mimeType}, data length: ${lyriaResult.audio.data?.length || 0}`);
    if (lyriaResult.lyricsText) logStep(`Step 1 also returned lyrics text (${lyriaResult.lyricsText.length} chars)`);
  } catch (err) {
    logStep(`Step 1 FAILED: ${err.message}`);
    console.error('[Lullaby] Lyria call failed:', err);
    throw err;
  }

  const audioData = lyriaResult.audio;
  if (!audioData.data) {
    throw new Error('Lyria returned empty audio data');
  }

  // Store the blob DIRECTLY in the module-level audio store — not in React state
  const mime = audioData.mimeType || 'audio/mpeg';
  const audioBlob = base64ToBlob(audioData.data, mime);
  const audioUrl = storeLullabyAudio(audioBlob, { mime, characterName });
  logStep(`Step 1 stored. Blob size: ${audioBlob.size} bytes, URL: ${audioUrl}`);

  // Keep base64 for ZIP download only
  const audioBase64ForZip = audioData.data;

  // ===== STEP 2: Generate lyrics from the audio =====
  logStep('Step 2: Generating synchronized lyrics from audio...');
  let lyricsData;
  try {
    const lyricsResult = await geminiCall(GEMINI_TEXT_MODEL, {
      contents: [{
        parts: [
          {
            inlineData: {
              mimeType: mime,
              data: audioData.data
            }
          },
          {
            text: `Listen to this lullaby. It was created for a bedtime story about ${storySummary} featuring a character named ${characterName}, for a child named ${childName}.

Write the lyrics for this song. The lyrics should:
- Reference the story events and character by name
- Use AABB rhyme scheme (couplets)
- Be simple enough for a parent to sing along
- Have a repeating chorus
- End with a 'goodnight' verse

Also estimate the timing of each line based on the melody.

Return ONLY valid JSON:
{
  "title": "string",
  "lyrics": [
    { "line": "string", "startTime": number_in_seconds }
  ],
  "totalDuration": number_in_seconds
}`
          }
        ]
      }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.7,
        maxOutputTokens: 2048
      }
    });

    const lyricsText = lyricsResult.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!lyricsText) throw new Error('No lyrics text in response');
    lyricsData = safeParseJSON(lyricsText, null);
    if (!lyricsData || !lyricsData.lyrics) throw new Error('Lyrics JSON parsing failed');
    logStep(`Step 2 complete. ${lyricsData.lyrics?.length} lyric lines generated.`);
  } catch (err) {
    logStep(`Step 2 FAILED: ${err.message}. Using fallback lyrics.`);
    lyricsData = {
      title: `${characterName}'s Lullaby`,
      lyrics: [
        { line: `Close your eyes, dear ${childName},`, startTime: 0 },
        { line: 'the stars are shining bright.', startTime: 8 },
        { line: `${characterName} is here beside you,`, startTime: 16 },
        { line: 'to watch you through the night.', startTime: 24 },
        { line: '', startTime: 32 },
        { line: 'The adventure is over now,', startTime: 36 },
        { line: 'the kingdom sleeps in peace.', startTime: 44 },
        { line: 'Dream of magic, dream of friends,', startTime: 52 },
        { line: 'let your worries cease.', startTime: 60 },
        { line: '', startTime: 68 },
        { line: `Goodnight, ${childName}... goodnight...`, startTime: 72 }
      ],
      totalDuration: 120
    };
  }

  // ===== STEP 3: Configure fade =====
  const totalDuration = lyricsData.totalDuration || 120;
  const fadeStartTime = totalDuration - 35;
  logStep(`Step 3: Fade configured at ${fadeStartTime}s of ${totalDuration}s total.`);

  // audioData.data is NOT stored here — the blob is in audioStore
  // audioBase64ForZip is only used for ZIP downloads
  return {
    id: `lullaby-${Date.now()}`,
    title: lyricsData.title || `${characterName}'s Lullaby`,
    audioUrl, // blob URL from audioStore
    audioBase64: audioBase64ForZip, // only for ZIP download, NOT for playback
    audioMimeType: mime,
    durationSeconds: totalDuration,
    lyrics: lyricsData.lyrics,
    storySummary,
    fadeStartTime,
    log
  };
}
