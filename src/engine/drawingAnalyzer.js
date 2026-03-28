// Drawing Analyzer — Uses Gemini Vision to interpret kid drawings
import { geminiCall, GEMINI_TEXT_MODEL } from './apiConfig';
import { safeParseJSON } from './jsonUtils';

export async function analyzeDrawing(imageInput) {
  // Accept either a File object, a base64 string, or a data URL
  let base64Data;
  let mimeType = 'image/png';

  if (imageInput instanceof File) {
    mimeType = imageInput.type || 'image/png';
    base64Data = await fileToBase64(imageInput);
  } else if (typeof imageInput === 'string') {
    if (imageInput.startsWith('data:')) {
      // data URL — extract base64 and mime
      const match = imageInput.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        mimeType = match[1];
        base64Data = match[2];
      } else {
        throw new Error('Invalid data URL format');
      }
    } else {
      // raw base64 string
      base64Data = imageInput;
    }
  } else {
    throw new Error('imageInput must be a File, base64 string, or data URL');
  }

  const result = await geminiCall(GEMINI_TEXT_MODEL, {
    contents: [{
      parts: [
        {
          inlineData: {
            mimeType,
            data: base64Data
          }
        },
        {
          text: `Look at this child's drawing carefully. This drawing was made by a young child and will become a character in their bedtime story.

Describe:
1. What the drawing appears to depict (animal, person, creature, object)
2. The dominant colors used (be specific about each color)
3. Any distinctive features (wings, spots, hat, crown, stripes, etc.)
4. A whimsical character name inspired by the drawing (fun, easy to say, memorable)
5. A brief personality for this character (cheerful? brave? curious? shy?)
6. How this character could be a helpful companion in an adventure story

Return ONLY valid JSON:
{
  "depiction": "a colorful butterfly with rainbow wings",
  "colors": ["purple", "pink", "blue", "green", "yellow", "orange"],
  "features": ["curly antennae", "striped body", "glitter on wings", "smiling face"],
  "suggestedName": "Sparkle",
  "personality": "A cheerful and curious butterfly who loves exploring and always knows the way",
  "storyRole": "A magical companion who flutters ahead to scout the path and encourages the protagonist when challenges arise"
}`
        }
      ]
    }],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.8,
      maxOutputTokens: 512
    }
  });

  const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Could not analyze drawing');
  console.log('[DrawingAnalyzer] Raw response:', text);
  return safeParseJSON(text, {
    depiction: 'a colorful drawing',
    colors: ['colorful'],
    features: ['hand-drawn'],
    suggestedName: 'Sparkle',
    personality: 'A cheerful and curious companion',
    storyRole: 'A magical companion who helps the protagonist on their adventure'
  });
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      // Strip data URL prefix to get raw base64
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
