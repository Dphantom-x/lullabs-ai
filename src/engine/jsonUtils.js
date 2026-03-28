// Robust JSON parsing utilities for Gemini API responses
// Gemini sometimes returns slightly malformed JSON even with responseMimeType: 'application/json'
// Common issues: unterminated strings, trailing commas, markdown code fences, extra whitespace

/**
 * Attempts to parse JSON from a Gemini response with multiple fallback strategies.
 * @param {string} rawText - The raw text from the API response
 * @param {object} fallback - Default object to return if all parsing fails
 * @returns {object} Parsed JSON object
 */
export function safeParseJSON(rawText, fallback = {}) {
  if (!rawText || typeof rawText !== 'string') {
    console.warn('[safeParseJSON] Empty or non-string input, returning fallback');
    return fallback;
  }

  // Strategy 1: Direct parse (works most of the time)
  try {
    return JSON.parse(rawText);
  } catch (e) {
    console.warn('[safeParseJSON] Direct parse failed:', e.message);
  }

  // Strategy 2: Strip markdown code fences (```json ... ```)
  let cleaned = rawText;
  cleaned = cleaned.replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/i, '');
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    console.warn('[safeParseJSON] After stripping fences:', e.message);
  }

  // Strategy 3: Extract JSON object from surrounding text
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]);
    } catch (e) {
      console.warn('[safeParseJSON] After extracting braces:', e.message);
      cleaned = jsonMatch[0];
    }
  }

  // Strategy 4: Fix common JSON issues
  let repaired = cleaned;
  // Remove trailing commas before } or ]
  repaired = repaired.replace(/,\s*([}\]])/g, '$1');
  // Fix unescaped newlines inside strings
  repaired = repaired.replace(/(?<=": "(?:[^"\\]|\\.)*)(\n)(?=(?:[^"\\]|\\.)*")/g, '\\n');
  // Try to close unterminated strings: find last " that doesn't close and add closing " and }
  try {
    return JSON.parse(repaired);
  } catch (e) {
    console.warn('[safeParseJSON] After basic repairs:', e.message);
  }

  // Strategy 5: Aggressive repair — try to fix unterminated strings
  // Find the last key-value pair that worked and reconstruct
  try {
    // Add closing characters progressively
    const closers = ['"', '"}', '"]', '"]}', '"}]'];
    for (const closer of closers) {
      try {
        return JSON.parse(repaired + closer);
      } catch (_) {}
      try {
        return JSON.parse(repaired + closer + '}');
      } catch (_) {}
    }
  } catch (_) {}

  // Strategy 6: Line-by-line extraction for simple key-value objects
  try {
    const obj = {};
    const kvPattern = /"(\w+)"\s*:\s*("(?:[^"\\]|\\.)*"|[\d.]+|\[(?:[^\]]*)\]|true|false|null)/g;
    let match;
    while ((match = kvPattern.exec(cleaned)) !== null) {
      const key = match[1];
      try {
        obj[key] = JSON.parse(match[2]);
      } catch (_) {
        // If the value itself is malformed, try trimming it
        const val = match[2].replace(/^"|"$/g, '');
        obj[key] = val;
      }
    }
    if (Object.keys(obj).length > 0) {
      console.log('[safeParseJSON] Recovered via regex extraction:', obj);
      return { ...fallback, ...obj };
    }
  } catch (_) {}

  console.error('[safeParseJSON] All strategies failed. Raw text:', rawText.substring(0, 300));
  return fallback;
}
