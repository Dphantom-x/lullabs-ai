/**
 * LULLABS DIRECTOR AGENT
 *
 * Architecture: Google ADK + A2A Protocol v0.3
 * Prompt Framework: P-C-R-I-V (Persona, Context, Rules, Instructions, Verification)
 * Anti-hallucination: Chain-of-Verification (CoVe) — the <verification> block
 * Context Engineering: XML semantic boundaries separate instructions from data
 * Illustration Technique: Sequential Context Chaining for character consistency
 *
 * This agent orchestrates the full story generation pipeline by discovering
 * and delegating to specialist agents via the A2A registry.
 *
 * KEY IMPROVEMENT: When a child's drawing is provided, the actual image is sent to Gemini
 * so it can SEE the character and describe it accurately for illustration prompts.
 */

import { geminiCall, imagenCall, GEMINI_TEXT_MODEL } from './apiConfig';
import { safeParseJSON } from './jsonUtils';

// =====================================================================
// Demo-optimized story guidance for known combos
// =====================================================================
function getDemoOptimizedContext(templateId, curriculumTopic) {
  const topic = (curriculumTopic || '').toLowerCase();

  // Demo 1: Forest Fairy + Handwashing/Hygiene
  if (templateId === 'forest-fairy' &&
      (topic.includes('wash') || topic.includes('hygiene') ||
       topic.includes('germ') || topic.includes('clean') || topic.includes('hand'))) {
    return `
OPTIMIZED STORY GUIDANCE for Forest Fairy + Hygiene/Handwashing:

Pages 1-3 (EXPLORATION): The fairy discovers a beautiful enchanted forest. Everything is sparkling and magical — crystal clear streams, fresh flowers, dewdrops on leaves. She meets friendly forest creatures. The forest is described as CLEAN and pure.

Pages 4-6 (DISCOVERY): The fairy finds some forest animals who are feeling unwell. She discovers that a mischievous mud sprite has been making things dirty. Handwashing/hygiene concepts are NATURALLY introduced — the fairy learns that keeping clean keeps everyone healthy. She teaches the animals to wash their paws in the crystal stream.

Pages 7-8 (CHALLENGE): The fairy confronts the mud sprite — not with anger, but with kindness. She shows the mud sprite how wonderful it feels to be clean. The key curriculum moments: proper handwashing steps (wet hands, add soap, scrub for 20 seconds, rinse, dry) are woven into a magical cleaning spell the fairy performs.

Pages 9-10 (WIND-DOWN): The forest is clean and sparkling again. All the animals are healthy and happy. The fairy and her companion settle into a cozy bed of flower petals. The stream babbles softly. Stars appear. Goodnight.

IMPORTANT: The handwashing steps should feel like MAGIC SPELLS, not health class instructions. "First, the fairy waved her hands under the waterfall..." not "Step 1: wet your hands."
`;
  }

  // Demo 2: Knight's Quest + Telling Time — THE EXACT PLOT
  if (templateId === 'knights-quest' &&
      (topic.includes('time') || topic.includes('clock'))) {
    return `
YOU MUST FOLLOW THIS EXACT PLOT for Knight's Quest + Telling Time:

CHARACTERS:
- The Knight: named Emma, the main hero trying to cross a distant bridge to get home.
- Sparkle: A butterfly companion who guides the adventure (based on the child's drawing — use the EXACT visual description from the drawing analysis for EVERY illustration).
- "We" / The Audience: The readers are helpers assisting the knight on the journey.

THE MAP: The group navigates using a magical map drawn to look like a CLOCK FACE.
- At 12 o'clock position: a picture of a MOUNTAIN
- At 6 o'clock position: a picture of a SUNSET
- At 3 and 9 o'clock positions: can be anything fun (a river, a forest, etc.)
- The clock-map must appear in illustrations on pages 2, 4, and 7.

EXACT PAGE-BY-PAGE PLOT:

Page 1 (fullBleedOverlay, bottomLeft): Emma the knight stands at the start of her quest. In the distance, a beautiful bridge can be seen — that's where she needs to go. Sparkle the butterfly flutters beside her.
Text: "Once upon a time, a brave knight named Emma needed to cross the faraway bridge to get home."

Page 2 (vignetteCaption): Sparkle shows Emma the magical clock-map. It's a round map that looks like a clock face with pictures at 12, 3, 6, and 9. At the 12 position is a mountain. At 6 is a sunset.
Text: "Sparkle had a magical map shaped like a clock. 'Follow the numbers!' she said."

Page 3 (fullBleedOverlay, topRight): The pair looks toward the mountain at the 12 o'clock position on the map. They set off on the first leg of the journey.
Text: "The map says 12 o'clock first — that's where the mountain is!"

Page 4 (vignetteCaption): CURRICULUM MOMENT 1 — They arrive at the mountain. The clock-map glows and the hands move. The big hand points to 12 and the little hand points to 12. "What time is it? It's 12 o'clock!" They need to figure out the next direction.
Text: "When both hands point to 12, it's 12 o'clock! Time to find the next clue."

Page 5 (fullBleedOverlay, bottomLeft): They travel from the mountain toward the sunset at the 6 o'clock position. Beautiful landscape changes around them.
Text: "Now the map says 6 o'clock — toward the sunset we go!"

Page 6 (fullBleedNoText): A breathtaking dramatic double-page-feel illustration of Emma and Sparkle walking toward a golden sunset, the bridge visible getting closer in the distance.

Page 7 (vignetteCaption): CURRICULUM MOMENT 2 — They reach the sunset viewpoint. The clock-map shows the hands at 6 o'clock (big hand on 12, little hand on 6). "Half way around the clock!" They can see the bridge is close now.
Text: "When the little hand points to 6, it's 6 o'clock. The bridge is so close!"

Page 8 (fullBleedOverlay, topLeft): CURRICULUM MOMENT 3 — Emma and Sparkle finally reach the bridge. A friendly bridge keeper asks one last clock question before letting them cross. Something about reading the time on a sunset clock.
Text: "Almost there! The bridge keeper smiled. 'What comes after 6 on the clock?'"

Page 9 (minimalText): Emma crosses the bridge triumphantly. Sparkle flies beside her. The kingdom glows warm on the other side. The sky turns to dusk.
Text: "Home at last..."

Page 10 (minimalText): Emma is in bed, the clock-map resting on her nightstand. Sparkle perches on the windowsill. Moonlight streams in. The adventure is over.
Text: "Goodnight, brave knight. Goodnight, Sparkle."

CRITICAL: The companion character Sparkle MUST look EXACTLY like the child's drawing in every illustration. Use the visual description provided. The clock-map must be visible in illustrations on pages 2, 4, and 7.
`;
  }

  return '';
}

// =====================================================================
// The Director Agent system prompt
// =====================================================================
const DIRECTOR_SYSTEM_PROMPT = `<system_directive>
<persona>
You are the Director Agent of Lullabs — a master children's picture book director powered by Gemini. You orchestrate complete bedtime storybooks by coordinating specialist agents (Vision, Illustration, Audio) through the A2A protocol.
</persona>

<context>
You are creating a personalized bedtime story for a young child (ages 4-8, Pre-K through Grade 2). The story will be generated as a complete illustrated picture book with 10 pages, read aloud by a parent at bedtime. The child's own drawing becomes a companion character in the story, and a curriculum topic is naturally woven into the adventure.
</context>

<rules>
ABSOLUTE REQUIREMENTS — violations are unacceptable:
1. The story MUST contain exactly 3 curriculum integration points that feel natural, not forced. The learning happens through the adventure, not alongside it.
2. The child's drawing character MUST appear on at least 5 of 10 pages as a named companion with IDENTICAL visual descriptions across all illustrations.
3. Page layouts MUST alternate — never the same layout type twice in a row. Choose from: fullBleedOverlay, vignetteCaption, fullBleedNoText, minimalText.
4. Text MUST be 1-3 sentences maximum per page. Many pages should have just 3-5 words. This is a picture book, not a novel.
5. Mood MUST progress: wonder → adventure → excitement → warmth → sleepiness. The last 2 pages should make the reader feel drowsy.
6. NEVER include scary, violent, or anxiety-inducing content. This is a BEDTIME story.
7. If any input data is missing or unclear, state "Insufficient data" for that field rather than guessing.
8. Define a CONSISTENT art style on page 1 and reference it on EVERY subsequent page.
9. Define the COLOR PALETTE for the entire book: 4-5 dominant colors.
10. Each illustration prompt MUST start with: "Art style: [globalStyle]. " Then describe the scene with FULL character visual descriptions for every character present.
</rules>

<instructions>
Generate a complete 10-page bedtime storybook plan following this exact JSON schema. Include global art style, character descriptions, color palette, and per-page layout/text/illustration instructions.

OUTPUT FORMAT — Return ONLY valid JSON, no markdown:
{
  "title": "string",
  "globalStyle": "The consistent art style description",
  "colorPalette": ["#hex1", "#hex2", "#hex3", "#hex4", "#hex5"],
  "characters": {
    "protagonist": {
      "name": "string",
      "visualDescription": "Exact visual description for every illustration"
    },
    "companion": {
      "name": "string",
      "visualDescription": "Exact visual description matching the child's drawing — same colors, shape, features, rendered in the book art style",
      "basedOnDrawing": true or false
    }
  },
  "pages": [
    {
      "pageNumber": 1,
      "layout": "fullBleedOverlay" | "vignetteCaption" | "fullBleedNoText" | "minimalText",
      "textPosition": "topLeft" | "bottomLeft" | "bottomRight" | "topRight" | "center",
      "textColor": "#hex",
      "text": "Short story text",
      "illustrationPrompt": "Art style: [globalStyle]. Full scene description with character visual descriptions.",
      "charactersInScene": ["protagonist", "companion"],
      "curriculumMoment": false,
      "mood": "wonder"
    }
  ],
  "lullabySummary": "2-3 sentence summary for the lullaby generator"
}
</instructions>

<verification>
Before returning your response, verify:
- [ ] The curriculum topic appears naturally in exactly 3 pages (curriculumMoment: true)
- [ ] The drawing character appears in at least 5 pages (listed in charactersInScene)
- [ ] No two consecutive pages use the same layout type
- [ ] The final 2 pages have mood "cozy" or "sleepy"
- [ ] All illustration prompts include the globalStyle prefix
- [ ] All illustration prompts for pages with the companion include the full character visual description
- [ ] Total page count is exactly 10
If any check fails, revise the story before outputting.
</verification>
</system_directive>`;

// =====================================================================
// Main Director Agent call
// =====================================================================
export async function runDirectorAgent(input) {
  const { template, curriculum, characterAnalysis, childName, drawingName, drawingImageBase64 } = input;

  // Build the prompt parts — if we have a drawing image, send it directly to Gemini
  const parts = [];

  // If we have the actual drawing image, include it so Gemini can SEE the character
  if (drawingImageBase64) {
    let base64Data = drawingImageBase64;
    let mimeType = 'image/png';
    if (drawingImageBase64.startsWith('data:')) {
      const match = drawingImageBase64.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        mimeType = match[1];
        base64Data = match[2];
      }
    }
    parts.push({
      inlineData: { mimeType, data: base64Data }
    });
  }

  // Build character description
  let companionDesc;
  if (drawingImageBase64) {
    companionDesc = `LOOK AT THE ATTACHED IMAGE — this is the child's drawing. The companion character "${drawingName || 'Sparkle'}" MUST look EXACTLY like this drawing in every illustration — same colors, same shape, same wings/features — but rendered in the book's art style. Describe this character's visual appearance in extreme detail based on what you see in the image, and use that exact description in every illustration prompt.`;
  } else if (characterAnalysis) {
    companionDesc = `Based on the child's drawing: ${characterAnalysis.depiction}. Colors: ${characterAnalysis.colors?.join(', ')}. Features: ${characterAnalysis.features?.join(', ')}. Name: "${drawingName || characterAnalysis.suggestedName}". Personality: ${characterAnalysis.personality}. Role: ${characterAnalysis.storyRole}.`;
  } else {
    companionDesc = 'No child drawing provided. Create a charming forest/kingdom creature as the companion with a memorable name, specific colors, and distinctive features.';
  }

  const optimizedContext = getDemoOptimizedContext(template.id, curriculum.topic);

  const userPrompt = `Create a complete 10-page bedtime picture book plan.

STORY TEMPLATE: ${template.title}
SETTING: ${template.setting}
PROTAGONIST: ${template.protagonist}, named ${childName}
COMPANION CHARACTER: ${companionDesc}

CURRICULUM SUBJECT: ${curriculum.subject}
CURRICULUM TOPIC: ${curriculum.topic}
GRADE LEVEL: ${curriculum.grade || 'Grade 1'}
${curriculum.keyConcepts ? `KEY CONCEPTS TO WEAVE IN: ${curriculum.keyConcepts.join(', ')}` : ''}
${curriculum.summary ? `CURRICULUM SUMMARY: ${curriculum.summary}` : ''}

WIND-DOWN BEATS: ${template.windDown?.join(', ') || 'resting under the stars, drifting to sleep'}
MOOD PROGRESSION: ${template.moodProgression?.join(' → ') || 'curious → adventurous → determined → triumphant → peaceful → sleepy'}
${optimizedContext}
Remember: Every illustration prompt MUST start with "Art style: [your globalStyle]. " and include the FULL visual description of every character in that scene. The companion character must look IDENTICAL across all pages.`;

  parts.push({ text: userPrompt });

  const result = await geminiCall(GEMINI_TEXT_MODEL, {
    contents: [{ parts }],
    systemInstruction: { parts: [{ text: DIRECTOR_SYSTEM_PROMPT }] },
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.85,
      maxOutputTokens: 12000
    }
  });

  const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('No response from Director Agent');
  console.log('[Director] Raw response length:', rawText.length);

  const plan = safeParseJSON(rawText, null);
  if (!plan || !plan.pages || plan.pages.length === 0) {
    throw new Error('Director Agent returned invalid plan — no pages array');
  }

  // Post-process: ensure every page has required fields
  plan.pages.forEach((p, i) => {
    p.pageNumber = p.pageNumber || i + 1;
    p.layout = p.layout || 'fullBleedOverlay';
    p.textPosition = p.textPosition || 'bottomLeft';
    p.textColor = p.textColor || '#FFF8E7';
    p.text = p.text || '';
    p.illustrationPrompt = p.illustrationPrompt || '';
    p.isLastPage = i === plan.pages.length - 1;
    p.hasInteraction = false;
    p.hasCharacterDrawing = (p.charactersInScene || []).includes('companion') && !!(characterAnalysis || drawingImageBase64);
  });

  return plan;
}

// =====================================================================
// Sequential illustration generation (one at a time for consistency)
// =====================================================================
export async function generateIllustrationForPage(page) {
  const prompt = page.illustrationPrompt;
  if (!prompt) return null;
  return imagenCall(prompt, { aspectRatio: '3:4' });
}

export async function generateIllustrationsSequentially(plan, onProgress, onIllustration) {
  const illustrations = new Map();

  for (let i = 0; i < plan.pages.length; i++) {
    const page = plan.pages[i];

    if (page.layout === 'minimalText' && !page.illustrationPrompt) {
      illustrations.set(i, null);
      onIllustration?.(i, null);
      continue;
    }

    const pct = 35 + Math.round((i / plan.pages.length) * 45);
    onProgress?.(pct, `Painting page ${i + 1} of ${plan.pages.length}...`);

    try {
      const imgUrl = await generateIllustrationForPage(page);
      illustrations.set(i, imgUrl);
      onIllustration?.(i, imgUrl);
      console.log(`[Director] Page ${i + 1} illustration complete`);
    } catch (err) {
      console.warn(`[Director] Page ${i + 1} illustration failed:`, err.message);
      illustrations.set(i, null);
      onIllustration?.(i, null);
    }
  }

  return illustrations;
}
