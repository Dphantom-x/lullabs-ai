/**
 * Cached Demo 2 — Knight's Quest + Telling Time + Drawing
 *
 * Triggered when: template=knights-quest, topic mode=pick,
 * grade=Grade 3 (or any), subject=Math, topic=Telling Time,
 * and a drawing is selected/uploaded.
 *
 * To populate: run Demo 2 from the test panel, unzip the output,
 * and place files in public/cached-demo2/:
 *   - director-plan.json
 *   - page-01.png through page-10.png
 *   - lullaby-audio.mp3
 *   - lullaby-lyrics.json
 */

const CACHE_BASE = '/cached-demo2';

export async function loadCachedDemo2() {
  console.log('[CachedDemo2] Loading pre-generated assets...');

  let storyData;
  try {
    const resp = await fetch(`${CACHE_BASE}/director-plan.json`);
    if (!resp.ok) throw new Error(`director-plan.json: ${resp.status}`);
    storyData = await resp.json();
    console.log('[CachedDemo2] Story loaded:', storyData.title, storyData.pages?.length, 'pages');
  } catch (err) {
    console.error('[CachedDemo2] Failed to load director-plan.json:', err.message);
    return null;
  }

  storyData.pages?.forEach((p, i) => {
    p.pageNumber = p.pageNumber || i + 1;
    p.layout = p.layout || 'fullBleedOverlay';
    p.textPosition = p.textPosition || 'bottomLeft';
    p.textColor = p.textColor || '#FFF8E7';
    p.text = p.text || '';
    p.isLastPage = i === storyData.pages.length - 1;
    p.hasInteraction = false;
  });
  storyData.id = 'cached-demo2';

  const illustrations = new Map();
  for (let i = 0; i < (storyData.pages?.length || 10); i++) {
    const num = String(i + 1).padStart(2, '0');
    const url = `${CACHE_BASE}/page-${num}.png`;
    try {
      const resp = await fetch(url, { method: 'HEAD' });
      if (resp.ok) {
        illustrations.set(i, url);
        console.log(`[CachedDemo2] Page ${i + 1} illustration found`);
      }
    } catch { /* not available */ }
  }

  let lullaby = null;
  try {
    const audioResp = await fetch(`${CACHE_BASE}/lullaby-audio.mp3`, { method: 'HEAD' });
    if (audioResp.ok) {
      let lyrics = null;
      try {
        const lyricsResp = await fetch(`${CACHE_BASE}/lullaby-lyrics.json`);
        if (lyricsResp.ok) lyrics = await lyricsResp.json();
      } catch { /* no lyrics */ }

      lullaby = {
        id: 'cached-demo2-lullaby',
        title: lyrics?.title || "Sparkle's Lullaby",
        audioUrl: `${CACHE_BASE}/lullaby-audio.mp3`,
        durationSeconds: lyrics?.durationSeconds || 120,
        lyrics: lyrics?.lyrics || [],
        fadeStartTime: lyrics?.fadeStartTime || 85,
        storySummary: storyData.lullabySummary || "a story about a knight and telling time",
      };
      console.log('[CachedDemo2] Lullaby loaded:', lullaby.title);
    }
  } catch {
    console.log('[CachedDemo2] No lullaby audio found');
  }

  return { storyData, illustrations, lullaby };
}

export function isCachedDemo2Combo(templateId, topicMode, topic) {
  return templateId === 'knights-quest' && topicMode === 'pick' && topic?.toLowerCase().includes('telling time');
}
