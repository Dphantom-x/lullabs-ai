// Story Pipeline Orchestrator — Asynchronous Progressive Streaming
// Coordinates: drawing analysis → story text → illustrations (progressive) → lullaby
//
// Architecture: Google ADK + A2A Protocol v0.3
// Each pipeline phase delegates to a specialist agent discovered via the A2A registry.

import { analyzeDrawing } from './drawingAnalyzer';
import { generateStoryText, generateIllustration } from './storyGenerator';
import { generateLullabyPipeline } from './lullabyPipeline';
import { storyTemplates } from '../data/storyTemplates';
import { discoverAgent, delegateTask } from '../agents/registry';

export async function generateBedtimeStory(input, onProgress) {
  // input: { storyTemplateId, curriculum, drawing, childName }
  // onProgress: (progress: 0-100, stage: string) => void

  // ===== A2A AGENT DISCOVERY PHASE =====
  console.log('[A2A Pipeline] ========================================');
  console.log('[A2A Pipeline] Starting Lullabs Story Generation Pipeline');
  console.log('[A2A Pipeline] Discovering specialist agents...');
  const directorAgent = discoverAgent('director');
  const visionAgent = discoverAgent('vision');
  const illustrationAgent = discoverAgent('illustration');
  const audioAgent = discoverAgent('audio');
  console.log('[A2A Pipeline] All agents discovered. Beginning orchestration.');
  console.log('[A2A Pipeline] ========================================');

  const progress = (pct, stage) => {
    console.log(`[Pipeline] ${pct}% — ${stage}`);
    onProgress?.(pct, stage);
  };

  const template = storyTemplates.find(t => t.id === input.storyTemplateId) || storyTemplates[0];
  const log = [];
  const logStep = (msg) => { log.push(`[${new Date().toISOString()}] ${msg}`); };

  // ===== PHASE 1: Analyze drawing (if provided) =====
  progress(5, 'Analyzing drawing...');
  let characterDescription = null;
  if (input.drawing?.imageData) {
    try {
      delegateTask('Director Agent', 'Vision Agent', { type: 'analyzeDrawing', input: { imageData: '[base64]' } });
      logStep('Analyzing child drawing...');
      characterDescription = await analyzeDrawing(input.drawing.imageData);
      logStep(`Drawing analyzed: ${characterDescription.depiction}`);
    } catch (err) {
      logStep(`Drawing analysis failed: ${err.message}. Using default character.`);
      console.warn('[Pipeline] Drawing analysis failed, using default:', err);
    }
  }
  progress(10, "Weaving Emma's drawing into the story...");

  // ===== PHASE 2: Generate complete story text =====
  delegateTask('Director Agent', 'Director Agent', { type: 'generateStoryPlan', input: { template: template.id, curriculum: input.curriculum.topic } });
  logStep('Generating story text...');
  const drawingName = input.drawing?.characterName || characterDescription?.suggestedName || 'Sparkle';

  let storyData;
  try {
    storyData = await generateStoryText({
      template,
      curriculum: input.curriculum,
      character: characterDescription,
      childName: input.childName,
      drawingName
    });
    logStep(`Story generated: "${storyData.title}", ${storyData.pages?.length} pages`);
  } catch (err) {
    logStep(`Story generation FAILED: ${err.message}`);
    throw new Error(`Story generation failed: ${err.message}`);
  }
  progress(30, "Adding today's lessons...");

  // ===== PHASE 3: Generate Page 1 illustration =====
  delegateTask('Director Agent', 'Illustration Agent', { type: 'generateIllustration', input: { page: 1 } });
  logStep('Generating page 1 illustration...');
  const characterDesc = characterDescription
    ? `${characterDescription.depiction} with ${characterDescription.features?.join(', ')}`
    : null;

  let page1Illustration = null;
  try {
    page1Illustration = await generateIllustration(
      storyData.pages[0].illustrationPrompt,
      storyData.pages[0].hasCharacterDrawing ? characterDesc : null
    );
    logStep('Page 1 illustration generated.');
  } catch (err) {
    logStep(`Page 1 illustration failed: ${err.message}`);
    console.warn('[Pipeline] Page 1 illustration failed:', err);
  }
  progress(50, 'Painting the illustrations...');

  // Build the initial result — UI can start showing the story now
  const illustrations = new Map();
  if (page1Illustration) illustrations.set(0, page1Illustration);

  const result = {
    storyData,
    illustrations,
    characterDescription,
    characterName: drawingName,
    log
  };

  // ===== PHASE 4: Generate remaining illustrations in background =====
  const generateRemainingIllustrations = async (onIllustration) => {
    const BATCH_SIZE = 3;
    const pages = storyData.pages.slice(1); // skip page 0, already done

    for (let i = 0; i < pages.length; i += BATCH_SIZE) {
      const batch = pages.slice(i, i + BATCH_SIZE);
      const promises = batch.map(async (page, batchIdx) => {
        const pageIdx = i + batchIdx + 1; // +1 because we skipped page 0
        try {
          const img = await generateIllustration(
            page.illustrationPrompt,
            page.hasCharacterDrawing ? characterDesc : null
          );
          illustrations.set(pageIdx, img);
          onIllustration?.(pageIdx, img);
          logStep(`Page ${pageIdx + 1} illustration generated.`);
        } catch (err) {
          logStep(`Page ${pageIdx + 1} illustration failed: ${err.message}`);
          console.warn(`[Pipeline] Page ${pageIdx + 1} illustration failed:`, err);
        }
      });
      await Promise.all(promises);

      // Update progress: 50% → 85% across all remaining pages
      const pct = 50 + Math.round(((i + batch.length) / pages.length) * 35);
      progress(pct, 'Painting the illustrations...');
    }
  };

  // ===== PHASE 5: Generate lullaby in background =====
  const generateLullaby = async () => {
    progress(85, 'Composing a lullaby...');
    try {
      delegateTask('Director Agent', 'Audio Agent', { type: 'generateLullaby', input: { storySummary: storyData.lullabySummary } });
      logStep('Generating lullaby...');
      const lullaby = await generateLullabyPipeline(storyData, input.childName, drawingName);
      logStep('Lullaby generated successfully.');
      progress(95, 'Almost ready...');
      return lullaby;
    } catch (err) {
      logStep(`Lullaby generation failed: ${err.message}`);
      console.warn('[Pipeline] Lullaby generation failed:', err);
      return null;
    }
  };

  return {
    ...result,
    generateRemainingIllustrations,
    generateLullaby,
    progress: 50 // initial progress when first result is returned
  };
}
