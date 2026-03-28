/**
 * Parses Lyria's raw lyrics text into timed lyrics array.
 *
 * Lyria returns lyrics in this format:
 *   [[A0]]
 *   [[B1]]
 *   [16.0:] Cold mountain peaks in the morning haze,
 *   [:] The knight rides forth through the silver maze,
 *   [[C2]]
 *   [48.0:] Upon the wind comes the dragon's breath!
 *
 * Section markers: [[A0]], [[B1]], [[C2]] etc.
 * Timestamps: [16.0:] = starts at 16.0 seconds
 * Continuation: [:] = continues from previous timestamp
 */

export function parseLyriaLyrics(rawText) {
  if (!rawText) return { lyrics: [], sections: [], raw: '' };

  const lines = rawText.split('\n');
  const lyrics = [];
  const sections = [];
  let lastTimestamp = 0;
  const LINE_DURATION_ESTIMATE = 4; // seconds per line when no timestamp

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Section marker: [[A0]], [[B1]], etc.
    const sectionMatch = trimmed.match(/^\[\[([A-Z]\d+)\]\]$/);
    if (sectionMatch) {
      sections.push({ marker: sectionMatch[1], atTime: lastTimestamp });
      continue;
    }

    // Timestamped lyric: [16.0:] text here
    const tsMatch = trimmed.match(/^\[(\d+(?:\.\d+)?):\]\s*(.*)$/);
    if (tsMatch) {
      const time = parseFloat(tsMatch[1]);
      const text = tsMatch[2].trim();
      if (text) {
        lyrics.push({ line: text, startTime: time });
        lastTimestamp = time;
      }
      continue;
    }

    // Continuation: [:] text here
    const contMatch = trimmed.match(/^\[:\]\s*(.*)$/);
    if (contMatch) {
      const text = contMatch[1].trim();
      if (text) {
        lastTimestamp += LINE_DURATION_ESTIMATE;
        lyrics.push({ line: text, startTime: lastTimestamp });
      }
      continue;
    }

    // Plain text line (no markers) — treat as continuation
    if (!trimmed.startsWith('[')) {
      lastTimestamp += LINE_DURATION_ESTIMATE;
      lyrics.push({ line: trimmed, startTime: lastTimestamp });
    }
  }

  // Estimate total duration: last timestamp + buffer
  const totalDuration = lyrics.length > 0
    ? lyrics[lyrics.length - 1].startTime + 10
    : 120;

  return {
    lyrics,
    sections,
    totalDuration,
    raw: rawText
  };
}
