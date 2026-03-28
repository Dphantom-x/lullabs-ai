// StoryGenerationContext — Manages progressive story generation state
import { createContext, useContext, useState, useCallback, useRef } from 'react';
import { generateBedtimeStory } from '../engine/storyPipeline';
import { runDirectorAgent, generateIllustrationForPage } from '../engine/storyDirector';
import { analyzeDrawing } from '../engine/drawingAnalyzer';
import { analyzeHomework } from '../engine/homeworkAnalyzer';
import { generateLullabyPipeline } from '../engine/lullabyPipeline';
import { storyTemplates } from '../data/storyTemplates';
import { discoverAgent, delegateTask } from '../agents/registry';
import { demoBedtimeStory } from '../data/demo';

const StoryGenerationContext = createContext(null);

export function StoryGenerationProvider({ children }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressStage, setProgressStage] = useState('');
  const [storyData, setStoryData] = useState(null);
  const [illustrations, setIllustrations] = useState(new Map());
  const [lullaby, setLullaby] = useState(null);
  const [error, setError] = useState(null);
  const [isDemoStory, setIsDemoStory] = useState(false);
  const pipelineRef = useRef(null);

  const handleProgress = useCallback((pct, stage) => {
    setProgress(pct);
    setProgressStage(stage);
  }, []);

  const startGeneration = useCallback(async (input, demoMode) => {
    setIsGenerating(true);
    setProgress(0);
    setProgressStage('');
    setStoryData(null);
    setIllustrations(new Map());
    setLullaby(null);
    setError(null);
    setIsDemoStory(false);

    if (demoMode) {
      // Demo mode: simulate progressive loading with cached data
      setIsDemoStory(true);
      return new Promise((resolve) => {
        const steps = [
          [15, "Weaving Emma's drawing into the story..."],
          [30, "Adding today's lessons..."],
          [50, "Painting the illustrations..."],
          [75, "Composing a lullaby..."],
          [95, "Almost ready..."],
          [100, ""]
        ];
        let i = 0;
        const interval = setInterval(() => {
          if (i < steps.length) {
            setProgress(steps[i][0]);
            setProgressStage(steps[i][1]);
            i++;
          } else {
            clearInterval(interval);
            setStoryData(demoBedtimeStory);
            setLullaby(demoBedtimeStory.lullaby);
            setIsGenerating(false);
            resolve(demoBedtimeStory);
          }
        }, 700);
      });
    }

    // Real generation using Director Agent + A2A
    try {
      // A2A Discovery
      console.log('[StoryGen] Starting real generation with Director Agent');
      discoverAgent('director');
      discoverAgent('vision');
      discoverAgent('illustration');
      discoverAgent('audio');

      // Phase 1: Analyze inputs
      handleProgress(5, 'Analyzing inputs...');
      let characterAnalysis = null;
      let drawingImageBase64 = null;
      const drawingName = input.drawing?.characterName || 'Sparkle';

      if (input.drawing?.imageData) {
        delegateTask('Director Agent', 'Vision Agent', { type: 'analyzeDrawing', input: { imageData: '[base64]' } });
        characterAnalysis = await analyzeDrawing(input.drawing.imageData);
        drawingImageBase64 = input.drawing.imageData;
      }

      let curriculum = input.curriculum;
      if (input.homework?.imageData) {
        delegateTask('Director Agent', 'Vision Agent', { type: 'analyzeHomework', input: { imageData: '[base64]' } });
        handleProgress(10, 'Analyzing homework...');
        const hwAnalysis = await analyzeHomework(input.homework.imageData);
        curriculum = {
          grade: curriculum.grade,
          subject: hwAnalysis.subject,
          topic: hwAnalysis.topic,
          keyConcepts: hwAnalysis.keyConcepts,
          summary: hwAnalysis.summary
        };
      }

      // Phase 2: Director Agent plans story
      handleProgress(15, 'Director planning the story...');
      delegateTask('Director Agent', 'Director Agent', { type: 'generateStoryPlan', input: { template: input.storyTemplateId } });
      const template = storyTemplates.find(t => t.id === input.storyTemplateId) || storyTemplates[0];
      const directorPlan = await runDirectorAgent({
        template,
        curriculum,
        characterAnalysis,
        childName: input.childName,
        drawingName,
        drawingImageBase64
      });

      // Phase 3: Generate page 1 illustration
      handleProgress(30, 'Painting page 1...');
      delegateTask('Director Agent', 'Illustration Agent', { type: 'generateIllustration', input: { page: 1 } });
      const illMap = new Map();
      try {
        const page1Img = await generateIllustrationForPage(directorPlan.pages[0]);
        if (page1Img) illMap.set(0, page1Img);
      } catch (err) {
        console.warn('[StoryGen] Page 1 illustration failed:', err.message);
      }

      // Dismiss loading — show reader with page 1
      setStoryData({ ...directorPlan, characterName: drawingName, id: `generated-${Date.now()}` });
      setIllustrations(new Map(illMap));
      setProgress(40);

      // Phase 4: Background — remaining illustrations
      (async () => {
        for (let i = 1; i < directorPlan.pages.length; i++) {
          try {
            const img = await generateIllustrationForPage(directorPlan.pages[i]);
            if (img) {
              setIllustrations(prev => {
                const next = new Map(prev);
                next.set(i, img);
                return next;
              });
            }
          } catch (err) {
            console.warn(`[StoryGen] Page ${i + 1} illustration failed:`, err.message);
          }
        }
      })();

      // Phase 5: Background — lullaby
      (async () => {
        try {
          delegateTask('Director Agent', 'Audio Agent', { type: 'generateLullaby', input: { storySummary: directorPlan.lullabySummary } });
          const companionName = directorPlan.characters?.companion?.name || drawingName;
          const lullabyResult = await generateLullabyPipeline(directorPlan, input.childName, companionName);
          if (lullabyResult) setLullaby(lullabyResult);
        } catch (err) {
          console.warn('[StoryGen] Lullaby failed:', err.message);
        }
        setProgress(100);
        setIsGenerating(false);
      })();

      return directorPlan;
    } catch (err) {
      console.error('[StoryGeneration] Pipeline error:', err);
      setError(err.message);
      setIsGenerating(false);
      throw err;
    }
  }, [handleProgress]);

  const reset = useCallback(() => {
    setIsGenerating(false);
    setProgress(0);
    setProgressStage('');
    setStoryData(null);
    setIllustrations(new Map());
    setLullaby(null);
    setError(null);
    setIsDemoStory(false);
    pipelineRef.current = null;
  }, []);

  // Inject externally generated results (used by TestPanel live preview)
  const injectResults = useCallback(({ storyData: sd, illustrations: ill, lullaby: lul }) => {
    if (sd) setStoryData({ ...sd, id: sd.id || `injected-${Date.now()}` });
    if (ill) setIllustrations(new Map(ill));
    if (lul) setLullaby(lul);
    setIsDemoStory(false);
    setIsGenerating(false);
    setProgress(100);
  }, []);

  // Add a single illustration progressively (used during live preview background generation)
  const addIllustration = useCallback((pageIndex, imageUrl) => {
    setIllustrations(prev => {
      const next = new Map(prev);
      next.set(pageIndex, imageUrl);
      return next;
    });
  }, []);

  // Set lullaby after it's generated in background
  const setLullabyResult = useCallback((lul) => {
    if (lul) setLullaby(lul);
  }, []);

  const getIllustration = useCallback((pageIndex) => {
    return illustrations.get(pageIndex) || null;
  }, [illustrations]);

  return (
    <StoryGenerationContext.Provider value={{
      isGenerating,
      progress,
      progressStage,
      storyData,
      illustrations,
      lullaby,
      error,
      isDemoStory,
      startGeneration,
      reset,
      getIllustration,
      injectResults,
      addIllustration,
      setLullabyResult
    }}>
      {children}
    </StoryGenerationContext.Provider>
  );
}

export function useStoryGeneration() {
  return useContext(StoryGenerationContext);
}
