// Lullaby generation parameters — for the Gemini/Lyria pipeline
export const lullabySpecs = {
  style: 'gentle lullaby, acoustic, warm',
  tempo: 'slow, 60-70 BPM',
  instruments: 'soft piano, gentle guitar, music box, light strings',
  mood: 'calming, sleepy, warm, safe',
  duration: '2-3 minutes',
  fadeOut: 'gradual volume fade over last 30-45 seconds',
  vocals: 'soft female voice, gentle and warm',
  structure: 'verse-chorus-verse-chorus-outro',
  lyricGuidelines: [
    'Reference the story characters and events',
    'Include the child\'s name',
    'Use simple, soothing words',
    'End with a goodnight message',
    'Keep lines short (6-10 words)',
    'Use gentle rhymes'
  ]
};

// System prompt for generating lullaby lyrics from audio
export const lyricsFromAudioPrompt = `You are a lullaby lyrics transcriber. Listen to this lullaby audio and produce accurate, synchronized lyrics.

Output format: A JSON array of objects, each with:
- "line": the lyric text
- "startTime": approximate start time in seconds

Keep lines short and clear. Include empty lines between verses with their timing.
If the audio is instrumental, create gentle complementary lyrics that match the melody's rhythm and mood.`;
