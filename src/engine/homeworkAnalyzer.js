// Homework Analyzer — Uses Gemini Vision to extract curriculum info from homework images
// This is SEPARATE from drawingAnalyzer — homework analysis extracts CURRICULUM info
// (what subject/topic the worksheet teaches) while drawing analysis extracts CHARACTER info.
//
// WHAT THIS STEP DOES:
// 1. Receives the uploaded homework/worksheet image
// 2. Sends it to Gemini Vision (gemini-2.5-flash) with a prompt asking it to identify
//    the subject, topic, key concepts, and a summary of what the worksheet teaches
// 3. Returns structured data so the story generator knows what curriculum to weave in
//
// For the known Demo 1 worksheet: it's a life skills / hygiene worksheet about
// handwashing steps (sequencing activity — cut out action cards and glue in order).

import { geminiCall, GEMINI_TEXT_MODEL } from './apiConfig';
import { safeParseJSON } from './jsonUtils';

export async function analyzeHomework(imageBase64, mimeType = 'image/jpeg') {
  // Strip data URL prefix if present
  let base64Data = imageBase64;
  let resolvedMime = mimeType;
  if (typeof imageBase64 === 'string' && imageBase64.startsWith('data:')) {
    const match = imageBase64.match(/^data:([^;]+);base64,(.+)$/);
    if (match) {
      resolvedMime = match[1];
      base64Data = match[2];
    }
  }

  const result = await geminiCall(GEMINI_TEXT_MODEL, {
    contents: [{
      parts: [
        {
          inlineData: {
            mimeType: resolvedMime,
            data: base64Data
          }
        },
        {
          text: `Analyze this child's homework or worksheet image. Determine what it is teaching.

Respond with ONLY a JSON object (no markdown, no extra text) with these four fields:
- "subject": the school subject as a short string (examples: "Math", "Science", "Reading", "Life Skills", "Hygiene", "Art")
- "topic": the specific skill or topic being practiced as a short string (examples: "Telling Time", "Addition", "Handwashing", "Letter Sounds")
- "keyConcepts": an array of 3 to 6 short keyword strings found on the worksheet
- "summary": a two-sentence summary of what this worksheet is teaching the child

Example of valid output format:
{"subject":"Life Skills","topic":"Handwashing","keyConcepts":["wet hands","soap","scrub 20 seconds","rinse","dry"],"summary":"This worksheet teaches children the correct steps for washing their hands. Students cut out action cards and arrange them in the proper sequence."}`
        }
      ]
    }],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2,
      maxOutputTokens: 1024
    }
  });

  const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('No response from homework analysis');

  console.log('[HomeworkAnalyzer] Raw response:', rawText);

  const parsed = safeParseJSON(rawText, {
    subject: 'Life Skills',
    topic: 'General',
    keyConcepts: [],
    summary: 'Could not determine worksheet content.'
  });

  // Validate required fields exist
  if (!parsed.subject || !parsed.topic) {
    console.warn('[HomeworkAnalyzer] Missing fields, using partial result:', parsed);
  }

  return parsed;
}
