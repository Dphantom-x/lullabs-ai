// Demo Test Runners — Full pipeline using the Director Agent
// Each runner produces all outputs and packages them into a ZIP for download.
// Uses storyDirector.js for coherent story planning + sequential illustration generation.

import { runDirectorAgent, generateIllustrationsSequentially } from './storyDirector';
import { analyzeDrawing } from './drawingAnalyzer';
import { analyzeHomework } from './homeworkAnalyzer';
import { generateLullabyPipeline } from './lullabyPipeline';
import { createPipelineLogger } from './pipelineLogger';
import { storyTemplates } from '../data/storyTemplates';
import { GEMINI_TEXT_MODEL, GEMINI_IMAGE_MODEL, LYRIA_LULLABY_MODEL } from './apiConfig';
import { discoverAgent, delegateTask } from '../agents/registry';
import JSZip from 'jszip';

// ===== Utility: load an image from public/ as a base64 data URL =====
async function loadPublicImage(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Failed to load image: ${path} (${response.status})`);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// ===== Utility: package all outputs into a downloadable ZIP =====
async function packageToZip(prefix, data) {
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const zip = new JSZip();
  const folder = zip.folder(`${prefix}-${ts}`);

  if (data.directorPlan) {
    folder.file('director-plan.json', JSON.stringify(data.directorPlan, null, 2));
  }
  if (data.storyData) {
    folder.file('story.json', JSON.stringify(data.storyData, null, 2));
  }
  if (data.homeworkAnalysis) {
    folder.file('homework-analysis.json', JSON.stringify(data.homeworkAnalysis, null, 2));
  }
  if (data.drawingAnalysis) {
    folder.file('drawing-analysis.json', JSON.stringify(data.drawingAnalysis, null, 2));
  }
  if (data.illustrations) {
    for (const [pageIdx, dataUrl] of data.illustrations) {
      if (dataUrl && dataUrl.startsWith('data:')) {
        const base64 = dataUrl.split(',')[1];
        folder.file(`page-${String(pageIdx + 1).padStart(2, '0')}.png`, base64, { base64: true });
      }
    }
  }
  if (data.lullaby) {
    if (data.lullaby.audioBase64) {
      folder.file('lullaby-audio.mp3', data.lullaby.audioBase64, { base64: true });
    }
    folder.file('lullaby-lyrics.json', JSON.stringify({
      title: data.lullaby.title,
      lyrics: data.lullaby.lyrics,
      durationSeconds: data.lullaby.durationSeconds,
      fadeStartTime: data.lullaby.fadeStartTime
    }, null, 2));
  }
  if (data.pipelineLog) {
    folder.file('pipeline-log.json', JSON.stringify(data.pipelineLog, null, 2));
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${prefix}-${ts}.zip`;
  a.click();
  URL.revokeObjectURL(url);
}

// =====================================================================
// DEMO 1: Forest Fairy + Handwashing Homework (No Drawing)
// Uses Director Agent for coherent story + sequential illustration gen
// =====================================================================
export async function runDemo1(onProgress) {
  const logger = createPipelineLogger();
  const results = { illustrations: new Map() };

  // A2A Agent Discovery Phase
  console.log('[A2A Pipeline] ========================================');
  console.log('[A2A Pipeline] Demo 1: Forest Fairy + Homework');
  console.log('[A2A Pipeline] Discovering specialist agents...');
  const director = discoverAgent('director');
  const vision = discoverAgent('vision');
  const illustration = discoverAgent('illustration');
  const audio = discoverAgent('audio');
  console.log('[A2A Pipeline] All agents discovered. Beginning orchestration.');
  console.log('[A2A Pipeline] ========================================');

  try {
    // ---- Step 1: Load & analyze homework image ----
    onProgress(2, 'Loading homework image...');
    const homeworkDataUrl = await loadPublicImage('/demo1 content/activity.jpg');

    onProgress(5, 'Analyzing homework...');
    delegateTask('Director Agent', 'Vision Agent', { type: 'analyzeHomework', input: { imageData: '[base64]' } });
    const hwStep = logger.startStep('homework_analysis', GEMINI_TEXT_MODEL);
    let homeworkAnalysis;
    try {
      homeworkAnalysis = await analyzeHomework(homeworkDataUrl);
      logger.endStep(hwStep, true);
      results.homeworkAnalysis = homeworkAnalysis;
      console.log('[Demo1] Homework analysis:', homeworkAnalysis);
    } catch (err) {
      logger.endStep(hwStep, false, err.message);
      throw new Error(`Homework analysis failed: ${err.message}`);
    }

    // ---- Step 2: Run Director Agent for complete story plan ----
    onProgress(10, 'Director planning the story...');
    delegateTask('Director Agent', 'Director Agent', { type: 'generateStoryPlan', input: { template: 'forest-fairy', curriculum: homeworkAnalysis.topic } });
    const template = storyTemplates.find(t => t.id === 'forest-fairy');
    const directorStep = logger.startStep('director_agent', GEMINI_TEXT_MODEL);
    let directorPlan;
    try {
      directorPlan = await runDirectorAgent({
        template,
        curriculum: {
          grade: 'Grade 1',
          subject: homeworkAnalysis.subject,
          topic: homeworkAnalysis.topic,
          keyConcepts: homeworkAnalysis.keyConcepts,
          summary: homeworkAnalysis.summary
        },
        characterAnalysis: null,  // No drawing for Demo 1
        childName: 'Emma',
        drawingName: null
      });
      logger.endStep(directorStep, true);
      results.directorPlan = directorPlan;
      results.storyData = directorPlan; // The plan IS the story data
      console.log('[Demo1] Director plan:', directorPlan.title, directorPlan.pages?.length, 'pages');
      console.log('[Demo1] Global style:', directorPlan.globalStyle);
      console.log('[Demo1] Characters:', directorPlan.characters);
    } catch (err) {
      logger.endStep(directorStep, false, err.message);
      throw new Error(`Director Agent failed: ${err.message}`);
    }

    // ---- Step 3: Generate illustrations SEQUENTIALLY ----
    delegateTask('Director Agent', 'Illustration Agent', { type: 'generateIllustrations', input: { pages: directorPlan.pages?.length } });
    onProgress(35, 'Painting page 1...');
    const illustrations = await generateIllustrationsSequentially(
      directorPlan,
      (pct, stage) => {
        onProgress(pct, stage);
        const stepName = stage.match(/page (\d+)/)?.[1];
        if (stepName) {
          const illStep = logger.startStep(`illustration_page_${stepName}`, GEMINI_IMAGE_MODEL);
          // We'll close this step when the next one starts or pipeline ends
          setTimeout(() => logger.endStep(illStep, true), 0);
        }
      },
      (pageIdx, imgUrl) => {
        results.illustrations.set(pageIdx, imgUrl);
      }
    );
    results.illustrations = illustrations;

    // ---- Step 4: Generate lullaby ----
    onProgress(82, 'Composing lullaby...');
    delegateTask('Director Agent', 'Audio Agent', { type: 'generateLullaby', input: { storySummary: directorPlan.lullabySummary } });
    const companionName = directorPlan.characters?.companion?.name || 'a forest creature';
    const lullabyStep = logger.startStep('lullaby_audio', LYRIA_LULLABY_MODEL);
    try {
      const lullaby = await generateLullabyPipeline(directorPlan, 'Emma', companionName);
      results.lullaby = lullaby;
      logger.endStep(lullabyStep, true);
      console.log('[Demo1] Lullaby generated:', lullaby.title);
    } catch (err) {
      logger.endStep(lullabyStep, false, err.message);
      console.warn('[Demo1] Lullaby generation failed:', err);
    }

    onProgress(95, 'Writing lyrics...');

    // ---- Step 5: Package and download ----
    onProgress(98, 'Packaging outputs...');
    results.pipelineLog = logger.getLog();
    await packageToZip('demo1', results);

    onProgress(100, 'Done! Downloading ZIP...');
    return results;

  } catch (err) {
    results.pipelineLog = logger.getLog();
    console.error('[Demo1] Pipeline error:', err);
    try { await packageToZip('demo1-partial', results); } catch (_) {}
    throw err;
  }
}

// =====================================================================
// DEMO 2: Knight's Quest + Telling Time + Butterfly Drawing
// Uses Director Agent + drawing analysis + sequential illustration gen
// =====================================================================
export async function runDemo2(onProgress) {
  const logger = createPipelineLogger();
  const results = { illustrations: new Map() };

  // A2A Agent Discovery Phase
  console.log('[A2A Pipeline] ========================================');
  console.log('[A2A Pipeline] Demo 2: Knight\'s Quest + Drawing');
  console.log('[A2A Pipeline] Discovering specialist agents...');
  discoverAgent('director');
  discoverAgent('vision');
  discoverAgent('illustration');
  discoverAgent('audio');
  console.log('[A2A Pipeline] All agents discovered. Beginning orchestration.');
  console.log('[A2A Pipeline] ========================================');

  try {
    // ---- Step 1: Load & analyze drawing ----
    onProgress(2, "Loading Emma's drawing...");
    const drawingDataUrl = await loadPublicImage('/demo2 content/drawing.png');

    onProgress(5, "Analyzing Emma's drawing...");
    delegateTask('Director Agent', 'Vision Agent', { type: 'analyzeDrawing', input: { imageData: '[base64]' } });
    const drawStep = logger.startStep('drawing_analysis', GEMINI_TEXT_MODEL);
    let drawingAnalysis;
    try {
      drawingAnalysis = await analyzeDrawing(drawingDataUrl);
      logger.endStep(drawStep, true);
      results.drawingAnalysis = drawingAnalysis;
      console.log('[Demo2] Drawing analysis:', drawingAnalysis);
    } catch (err) {
      logger.endStep(drawStep, false, err.message);
      throw new Error(`Drawing analysis failed: ${err.message}`);
    }

    // ---- Step 2: Run Director Agent (with actual drawing image) ----
    onProgress(10, 'Director planning the story...');
    delegateTask('Director Agent', 'Director Agent', { type: 'generateStoryPlan', input: { template: 'knights-quest', curriculum: 'Telling Time' } });
    const template = storyTemplates.find(t => t.id === 'knights-quest');
    const characterName = drawingAnalysis.suggestedName || 'Sparkle';

    const directorStep = logger.startStep('director_agent', GEMINI_TEXT_MODEL);
    let directorPlan;
    try {
      directorPlan = await runDirectorAgent({
        template,
        curriculum: {
          grade: 'Grade 2',
          subject: 'Math',
          topic: 'Telling Time'
        },
        characterAnalysis: drawingAnalysis,
        childName: 'Emma',
        drawingName: characterName,
        drawingImageBase64: drawingDataUrl  // Send the actual drawing image so Gemini can SEE it
      });
      logger.endStep(directorStep, true);
      results.directorPlan = directorPlan;
      results.storyData = directorPlan;
      console.log('[Demo2] Director plan:', directorPlan.title, directorPlan.pages?.length, 'pages');
      console.log('[Demo2] Global style:', directorPlan.globalStyle);
      console.log('[Demo2] Characters:', directorPlan.characters);
    } catch (err) {
      logger.endStep(directorStep, false, err.message);
      throw new Error(`Director Agent failed: ${err.message}`);
    }

    // ---- Step 3: Generate illustrations SEQUENTIALLY ----
    delegateTask('Director Agent', 'Illustration Agent', { type: 'generateIllustrations', input: { pages: directorPlan.pages?.length } });
    onProgress(35, 'Painting page 1...');
    const illustrations = await generateIllustrationsSequentially(
      directorPlan,
      (pct, stage) => {
        onProgress(pct, stage);
      },
      (pageIdx, imgUrl) => {
        results.illustrations.set(pageIdx, imgUrl);
      }
    );
    results.illustrations = illustrations;

    // ---- Step 4: Generate lullaby ----
    onProgress(82, 'Composing lullaby...');
    delegateTask('Director Agent', 'Audio Agent', { type: 'generateLullaby', input: { storySummary: directorPlan.lullabySummary } });
    const lullabyStep = logger.startStep('lullaby_audio', LYRIA_LULLABY_MODEL);
    try {
      const lullaby = await generateLullabyPipeline(directorPlan, 'Emma', characterName);
      results.lullaby = lullaby;
      logger.endStep(lullabyStep, true);
      console.log('[Demo2] Lullaby generated:', lullaby.title);
    } catch (err) {
      logger.endStep(lullabyStep, false, err.message);
      console.warn('[Demo2] Lullaby generation failed:', err);
    }

    onProgress(95, 'Writing lyrics...');

    // ---- Step 5: Package and download ----
    onProgress(98, 'Packaging outputs...');
    results.pipelineLog = logger.getLog();
    await packageToZip('demo2', results);

    onProgress(100, 'Done! Downloading ZIP...');
    return results;

  } catch (err) {
    results.pipelineLog = logger.getLog();
    console.error('[Demo2] Pipeline error:', err);
    try { await packageToZip('demo2-partial', results); } catch (_) {}
    throw err;
  }
}
