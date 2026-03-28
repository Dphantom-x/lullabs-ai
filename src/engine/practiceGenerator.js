// Practice Lesson Generator — Uses Gemini to create interactive lessons
const GEMINI_MODEL = 'gemini-2.5-flash';

export async function generatePracticeLesson(apiKey, input) {
  const { curriculum, childName, characterName } = input;

  const prompt = `Create a 10-page interactive practice lesson for a child named ${childName}.

Subject: ${curriculum.subject}
Topic: ${curriculum.topic}
Grade: ${curriculum.grade}
Companion Character: ${characterName}

Structure:
- Pages 1, 3, 5, 7: Story narrative (no interaction)
- Pages 2, 4, 6, 8, 9: Interactive challenge pages
- Page 10: Celebration page

For interactive pages, alternate between:
- "multipleChoice" (3 options, one correct)
- "voice" (spoken answer)

Each challenge should progressively increase in difficulty.

Output JSON:
{
  "title": "lesson title",
  "pages": [
    {
      "pageNumber": number,
      "illustrationPrompt": "bright, playful illustration description",
      "text": "story or instruction text",
      "isLastPage": boolean,
      "hasInteraction": boolean,
      "interactionType": "multipleChoice" | "voice" | null,
      "interactionData": {
        "question": "the question",
        "correctAnswer": "answer",
        "options": ["opt1", "opt2", "opt3"] (for multipleChoice),
        "acceptableAnswers": ["ans1", "ans2"] (for voice),
        "hint": "helpful hint"
      } | null,
      "isCelebration": boolean
    }
  ]
}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.8,
          maxOutputTokens: 4096
        }
      })
    }
  );

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('No practice lesson generated');

  return JSON.parse(text);
}
