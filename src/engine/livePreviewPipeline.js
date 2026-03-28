/**
 * Live Preview Pipeline — Progressive generation for the test panel
 *
 * Unlike the demo test runners (which generate everything then download a ZIP),
 * this pipeline yields results progressively:
 * 1. Analyze inputs → Director Agent plans story
 * 2. Generate page 1 illustration → RETURN EARLY (dismiss loading screen)
 * 3. Generate remaining illustrations in background
 * 4. Generate lullaby in background
 */

import { runDirectorAgent, generateIllustrationForPage } from './storyDirector';
import { analyzeDrawing } from './drawingAnalyzer';
import { analyzeHomework } from './homeworkAnalyzer';
import { generateLullabyPipeline } from './lullabyPipeline';
import { storyTemplates } from '../data/storyTemplates';
import { discoverAgent, delegateTask } from '../agents/registry';

async function loadPublicImage(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Failed to load image: ${path}`);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Run the live preview pipeline for Demo 1 (Forest Fairy + Homework)
 * Returns early with story + page 1 illustration. Background tasks continue.
 */
export async function runLivePreviewDemo1(onProgress, onFirstPageReady, onIllustration, onLullabyReady) {
  console.log('[A2A Pipeline] ========================================');
  console.log('[A2A Pipeline] Live Preview Demo 1: Forest Fairy + Homework');
  discoverAgent('director');
  discoverAgent('vision');
  discoverAgent('illustration');
  discoverAgent('audio');
  console.log('[A2A Pipeline] ========================================');

  // Step 1: Analyze homework
  onProgress(5, 'Analyzing homework...');
  delegateTask('Director Agent', 'Vision Agent', { type: 'analyzeHomework', input: { imageData: '[base64]' } });
  const homeworkDataUrl = await loadPublicImage('/demo1 content/activity.jpg');
  const homeworkAnalysis = await analyzeHomework(homeworkDataUrl);

  // Step 2: Director Agent plans story
  onProgress(15, 'Director planning the story...');
  delegateTask('Director Agent', 'Director Agent', { type: 'generateStoryPlan', input: { template: 'forest-fairy' } });
  const template = storyTemplates.find(t => t.id === 'forest-fairy');
  const directorPlan = await runDirectorAgent({
    template,
    curriculum: {
      grade: 'Grade 1',
      subject: homeworkAnalysis.subject,
      topic: homeworkAnalysis.topic,
      keyConcepts: homeworkAnalysis.keyConcepts,
      summary: homeworkAnalysis.summary
    },
    characterAnalysis: null,
    childName: 'Emma',
    drawingName: null
  });

  // Step 3: Generate page 1 illustration
  onProgress(30, 'Painting page 1...');
  delegateTask('Director Agent', 'Illustration Agent', { type: 'generateIllustration', input: { page: 1 } });
  const illustrations = new Map();
  try {
    console.log('[LivePreview D1] Generating page 1. Prompt:', directorPlan.pages[0]?.illustrationPrompt?.substring(0, 100));
    const page1Img = await generateIllustrationForPage(directorPlan.pages[0]);
    console.log('[LivePreview D1] Page 1 result:', page1Img ? `OK (${page1Img.length} chars)` : 'NULL');
    if (page1Img) illustrations.set(0, page1Img);
  } catch (err) {
    console.error('[LivePreview D1] Page 1 illustration FAILED:', err.message);
  }

  // RETURN EARLY — dismiss loading, show reader
  console.log('[LivePreview D1] Dismissing loading. Illustrations ready:', illustrations.size);
  onProgress(40, 'Opening story...');
  onFirstPageReady({
    storyData: directorPlan,
    illustrations,
    lullaby: null
  });

  // Step 4: Generate remaining illustrations in background
  for (let i = 1; i < directorPlan.pages.length; i++) {
    try {
      const img = await generateIllustrationForPage(directorPlan.pages[i]);
      if (img) {
        illustrations.set(i, img);
        onIllustration(i, img);
        console.log(`[LivePreview D1] Page ${i + 1} illustration ready`);
      }
    } catch (err) {
      console.warn(`[LivePreview D1] Page ${i + 1} failed:`, err.message);
    }
  }

  // Step 5: Generate lullaby in background
  delegateTask('Director Agent', 'Audio Agent', { type: 'generateLullaby', input: { storySummary: directorPlan.lullabySummary } });
  try {
    const companionName = directorPlan.characters?.companion?.name || 'a forest creature';
    const lullaby = await generateLullabyPipeline(directorPlan, 'Emma', companionName);
    onLullabyReady(lullaby);
  } catch (err) {
    console.warn('[LivePreview] Lullaby failed:', err.message);
  }
}

/**
 * Run the live preview pipeline for Demo 2 (Knight's Quest + Drawing)
 */
export async function runLivePreviewDemo2(onProgress, onFirstPageReady, onIllustration, onLullabyReady) {
  console.log('[A2A Pipeline] ========================================');
  console.log('[A2A Pipeline] Live Preview Demo 2: Knight\'s Quest + Drawing');
  discoverAgent('director');
  discoverAgent('vision');
  discoverAgent('illustration');
  discoverAgent('audio');
  console.log('[A2A Pipeline] ========================================');

  // Step 1: Analyze drawing
  onProgress(5, "Analyzing Emma's drawing...");
  delegateTask('Director Agent', 'Vision Agent', { type: 'analyzeDrawing', input: { imageData: '[base64]' } });
  const drawingDataUrl = await loadPublicImage('/demo2 content/drawing.png');
  const drawingAnalysis = await analyzeDrawing(drawingDataUrl);
  const characterName = drawingAnalysis.suggestedName || 'Sparkle';

  // Step 2: Director Agent plans story
  onProgress(15, 'Director planning the story...');
  delegateTask('Director Agent', 'Director Agent', { type: 'generateStoryPlan', input: { template: 'knights-quest' } });
  const template = storyTemplates.find(t => t.id === 'knights-quest');
  const directorPlan = await runDirectorAgent({
    template,
    curriculum: { grade: 'Grade 2', subject: 'Math', topic: 'Telling Time' },
    characterAnalysis: drawingAnalysis,
    childName: 'Emma',
    drawingName: characterName,
    drawingImageBase64: drawingDataUrl
  });

  // Step 3: Generate page 1 illustration
  onProgress(30, 'Painting page 1...');
  delegateTask('Director Agent', 'Illustration Agent', { type: 'generateIllustration', input: { page: 1 } });
  const illustrations = new Map();
  try {
    console.log('[LivePreview D2] Generating page 1. Prompt:', directorPlan.pages[0]?.illustrationPrompt?.substring(0, 100));
    const page1Img = await generateIllustrationForPage(directorPlan.pages[0]);
    console.log('[LivePreview D2] Page 1 result:', page1Img ? `OK (${page1Img.length} chars)` : 'NULL');
    if (page1Img) illustrations.set(0, page1Img);
  } catch (err) {
    console.error('[LivePreview D2] Page 1 illustration FAILED:', err.message);
  }

  // RETURN EARLY — dismiss loading, show reader
  console.log('[LivePreview D2] Dismissing loading. Illustrations ready:', illustrations.size);
  onProgress(40, 'Opening story...');
  onFirstPageReady({
    storyData: directorPlan,
    illustrations,
    lullaby: null
  });

  // Step 4: Generate remaining illustrations in background
  for (let i = 1; i < directorPlan.pages.length; i++) {
    try {
      const img = await generateIllustrationForPage(directorPlan.pages[i]);
      if (img) {
        illustrations.set(i, img);
        onIllustration(i, img);
        console.log(`[LivePreview D2] Page ${i + 1} illustration ready`);
      }
    } catch (err) {
      console.warn(`[LivePreview D2] Page ${i + 1} failed:`, err.message);
    }
  }

  // Step 5: Generate lullaby in background
  delegateTask('Director Agent', 'Audio Agent', { type: 'generateLullaby', input: { storySummary: directorPlan.lullabySummary } });
  try {
    const lullaby = await generateLullabyPipeline(directorPlan, 'Emma', characterName);
    onLullabyReady(lullaby);
  } catch (err) {
    console.warn('[LivePreview] Lullaby failed:', err.message);
  }
}
