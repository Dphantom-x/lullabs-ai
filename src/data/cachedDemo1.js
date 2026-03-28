/**
 * Cached Demo 1 — Forest Fairy + Handwashing Homework
 *
 * When the user selects "Forest Fairy" template with "Upload Homework" mode,
 * this pre-generated story is loaded instead of calling APIs.
 *
 * To populate: run Demo 1 from the test panel, unzip the output,
 * and place files in public/cached-demo1/:
 *   - director-plan.json  (the full story plan)
 *   - page-01.png through page-10.png (illustrations)
 *   - lullaby-audio.mp3 (the lullaby)
 *   - lullaby-lyrics.json (lyrics with timestamps)
 *
 * This file provides the loader that reads those assets.
 */

const CACHE_BASE = '/cached-demo1';

export async function loadCachedDemo1() {
  console.log('[CachedDemo1] Loading pre-generated assets...');

  // Load director plan
  let storyData;
  try {
    const resp = await fetch(`${CACHE_BASE}/director-plan.json`);
    if (!resp.ok) throw new Error(`director-plan.json: ${resp.status}`);
    storyData = await resp.json();
    console.log('[CachedDemo1] Story loaded:', storyData.title, storyData.pages?.length, 'pages');
  } catch (err) {
    console.error('[CachedDemo1] Failed to load director-plan.json:', err.message);
    return null;
  }

  // Ensure pages have required fields
  storyData.pages?.forEach((p, i) => {
    p.pageNumber = p.pageNumber || i + 1;
    p.layout = p.layout || 'fullBleedOverlay';
    p.textPosition = p.textPosition || 'bottomLeft';
    p.textColor = p.textColor || '#FFF8E7';
    p.text = p.text || '';
    p.isLastPage = i === storyData.pages.length - 1;
    p.hasInteraction = false;
  });
  storyData.id = 'cached-demo1';

  // Load illustrations
  const illustrations = new Map();
  for (let i = 0; i < (storyData.pages?.length || 10); i++) {
    const num = String(i + 1).padStart(2, '0');
    const url = `${CACHE_BASE}/page-${num}.png`;
    try {
      const resp = await fetch(url, { method: 'HEAD' });
      if (resp.ok) {
        illustrations.set(i, url);
        console.log(`[CachedDemo1] Page ${i + 1} illustration found`);
      }
    } catch {
      // Image not available — will show placeholder
    }
  }

  // Load lullaby audio
  let lullaby = null;
  try {
    const audioResp = await fetch(`${CACHE_BASE}/lullaby-audio.mp3`, { method: 'HEAD' });
    if (audioResp.ok) {
      let lyrics = null;
      try {
        const lyricsResp = await fetch(`${CACHE_BASE}/lullaby-lyrics.json`);
        if (lyricsResp.ok) lyrics = await lyricsResp.json();
      } catch { /* no lyrics file */ }

      lullaby = {
        id: 'cached-demo1-lullaby',
        title: lyrics?.title || "Forest Fairy's Lullaby",
        audioUrl: `${CACHE_BASE}/lullaby-audio.mp3`,
        durationSeconds: lyrics?.durationSeconds || 120,
        lyrics: lyrics?.lyrics || [],
        fadeStartTime: lyrics?.fadeStartTime || 85,
        storySummary: storyData.lullabySummary || 'a story about a forest fairy',
      };
      console.log('[CachedDemo1] Lullaby loaded:', lullaby.title);
    }
  } catch {
    console.log('[CachedDemo1] No lullaby audio found');
  }

  return { storyData, illustrations, lullaby };
}

/**
 * Detect if the current input matches the cached demo 1 combo.
 */
export function isCachedDemo1Combo(templateId, topicMode) {
  return templateId === 'forest-fairy' && topicMode === 'upload';
}
