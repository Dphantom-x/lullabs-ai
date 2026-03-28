// Story Generation Engine — Gemini API Pipeline
// Uses central apiConfig for all API calls

import { geminiCall, imagenCall, GEMINI_TEXT_MODEL } from './apiConfig';
import { safeParseJSON } from './jsonUtils';

const STORY_SYSTEM_PROMPT = `You are a master children's storybook author for Lullabs. You create bedtime stories that feel like real published picture books — like Goodnight Moon by Margaret Wise Brown or Caperucita Roja.

CRITICAL RULES:
1. The story must weave the educational curriculum topic NATURALLY into the narrative. Never make it feel like a textbook. The learning happens through the adventure, not alongside it.
2. The child's drawing MUST appear as a named character companion throughout the story. This character appears on at least 5 of the 10-12 pages. Reference the character's visual features (colors, shape, personality) that were identified from the drawing analysis.
3. Each page gets ONE of these layout types — alternate between them for visual rhythm, NEVER use the same layout twice in a row:
   - "fullBleedOverlay": The illustration covers the entire page. Text is overlaid in a corner (specify which corner). Best for dramatic or immersive moments.
   - "vignetteCaption": A centered illustration on a light/cream background with text below. Best for quiet character moments or introducing new elements.
   - "fullBleedNoText": Pure illustration, no words. Best for dramatic reveals or emotional pauses. Use 1-2 of these per story.
   - "minimalText": Mostly empty/light page with just a short poetic line. Best for wind-down moments near the end.
4. Text should be SHORT — 1-3 sentences per page maximum. This is a picture book, not a novel. Some pages can have just 3-5 words.
5. The mood must progress: adventurous → exciting → warm → cozy → sleepy. The last 2-3 pages should make the reader feel drowsy.
6. The story has exactly 3 curriculum integration points where the educational concept naturally appears as a challenge or discovery within the adventure.

OUTPUT FORMAT — Return ONLY valid JSON, no markdown:
{
  "title": "string",
  "pages": [
    {
      "pageNumber": 1,
      "layout": "fullBleedOverlay" | "vignetteCaption" | "fullBleedNoText" | "minimalText",
      "textPosition": "topLeft" | "bottomLeft" | "bottomRight" | "topRight" | "center",
      "textColor": "#hex color that contrasts with the illustration",
      "text": "The story text for this page (short!)",
      "illustrationPrompt": "Detailed prompt for Imagen to generate this page's illustration. Include style: 'warm watercolor children's book illustration, soft edges, dreamlike quality'. Include specific scene details, characters, lighting, and mood.",
      "hasCharacterDrawing": true or false,
      "curriculumMoment": true or false,
      "isLastPage": false
    }
  ],
  "lullabySummary": "A 2-3 sentence summary of the story for the lullaby generator to reference"
}`;

export async function generateStoryText(input) {
  const { template, curriculum, character, childName, drawingName } = input;

  const characterDesc = character
    ? `The child drew: ${character.depiction}. Colors: ${character.colors?.join(', ')}. Features: ${character.features?.join(', ')}. This character is named "${drawingName || character.suggestedName}" — ${character.personality}. In the story, ${character.storyRole}.`
    : `The child's companion is a magical butterfly named "${drawingName || 'Sparkle'}" with shimmering rainbow wings and a cheerful personality who flutters ahead to scout the path.`;

  const userPrompt = `Create a 10-page bedtime story using these parameters:

Story Template: ${template.title}
Setting: ${template.setting}
Protagonist: ${template.protagonist}, named ${childName}
Companion Character (from child's drawing): ${characterDesc}

Curriculum Subject: ${curriculum.subject}
Curriculum Topic: ${curriculum.topic}
Grade Level: ${curriculum.grade}

The story must naturally teach ${curriculum.topic} concepts through 3 challenges in the adventure.
The companion character should appear on at least 5 pages.
End with a peaceful, sleepy wind-down using these beats: ${template.windDown?.join(', ') || 'resting under the stars, drifting to sleep'}.
Mood progression: ${template.moodProgression?.join(' → ') || 'curious → adventurous → determined → triumphant → peaceful → sleepy'}.`;

  const result = await geminiCall(GEMINI_TEXT_MODEL, {
    contents: [{ parts: [{ text: userPrompt }] }],
    systemInstruction: { parts: [{ text: STORY_SYSTEM_PROMPT }] },
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.9,
      maxOutputTokens: 8192
    }
  });

  const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('No story generated');
  console.log('[StoryGenerator] Raw response length:', text.length);

  const parsed = safeParseJSON(text, null);
  if (!parsed || !parsed.pages) throw new Error('Story JSON parsing failed — no pages array');

  // Ensure the last page is marked
  if (parsed.pages?.length > 0) {
    parsed.pages.forEach((p, i) => {
      p.isLastPage = i === parsed.pages.length - 1;
      p.hasInteraction = false; // bedtime mode never has interactions
    });
  }

  return parsed;
}

export async function generateIllustration(illustrationPrompt, characterDescription) {
  const stylePrefix = "Children's book illustration in warm watercolor style, soft edges, dreamlike quality, gentle lighting. ";
  let prompt = stylePrefix + illustrationPrompt;

  if (characterDescription) {
    prompt += ` Include a ${characterDescription} as a prominent character in the scene.`;
  }

  return imagenCall(prompt, { aspectRatio: '3:4' });
}
