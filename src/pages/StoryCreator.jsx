import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { storyTemplates } from '../data/storyTemplates';
import { grades, subjects, topics } from '../data/curriculumTopics';
import { demoDrawings } from '../data/demo';
import { useDemoMode } from '../hooks/useDemoMode';
import { useStoryGeneration } from '../hooks/useStoryGeneration';
import { isCachedDemo1Combo, loadCachedDemo1 } from '../data/cachedDemo1';
import { isCachedDemo2Combo, loadCachedDemo2 } from '../data/cachedDemo2';
import LoadingOverlay from '../components/LoadingOverlay';
import '../styles/story-creator.css';
export default function StoryCreator() {
  const navigate = useNavigate();
  const { isDemoMode } = useDemoMode();
  const storyGen = useStoryGeneration();
  const [selectedTemplate, setSelectedTemplate] = useState('knights-quest');
  const [topicMode, setTopicMode] = useState('pick'); // 'pick' | 'upload'
  const [grade, setGrade] = useState('Grade 1');
  const [subject, setSubject] = useState('Math');
  const [topic, setTopic] = useState('Telling Time');
  const [selectedDrawing, setSelectedDrawing] = useState('draw-1');
  const [isLoading, setIsLoading] = useState(false);

  // Separate state for homework image vs drawing image
  const [uploadedHomework, setUploadedHomework] = useState(null);
  const [uploadedDrawing, setUploadedDrawing] = useState(null);

  const canCreate = selectedTemplate && topic;

  const handleHomeworkUpload = useCallback((e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setUploadedHomework(reader.result);
      reader.readAsDataURL(file);
    }
  }, []);

  const handleDrawingUpload = useCallback((e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setUploadedDrawing(reader.result);
      reader.readAsDataURL(file);
    }
  }, []);

  const handleCreate = useCallback(async () => {
    setIsLoading(true);

    // Check for pre-cached demo 1 combo: forest-fairy + upload homework
    if (isCachedDemo1Combo(selectedTemplate, topicMode)) {
      console.log('[StoryCreator] Detected cached Demo 1 combo — loading pre-generated assets');
      try {
        const cached = await loadCachedDemo1();
        if (cached) {
          storyGen.injectResults(cached);
          // Brief delay for loading screen aesthetics, then navigate
          setTimeout(() => {
            setIsLoading(false);
            navigate(`/app/read/${cached.storyData.id}`);
          }, 4000);
          return;
        }
        console.warn('[StoryCreator] Cached Demo 1 assets not found, falling through to real generation');
      } catch (err) {
        console.warn('[StoryCreator] Cached Demo 1 load failed:', err.message);
      }
    }

    // Check for pre-cached demo 2 combo: knights-quest + pick topic: telling time
    if (isCachedDemo2Combo(selectedTemplate, topicMode, topic)) {
      console.log('[StoryCreator] Detected cached Demo 2 combo — loading pre-generated assets');
      try {
        const cached = await loadCachedDemo2();
        if (cached) {
          storyGen.injectResults(cached);
          setTimeout(() => {
            setIsLoading(false);
            navigate(`/app/read/${cached.storyData.id}`);
          }, 4000);
          return;
        }
        console.warn('[StoryCreator] Cached Demo 2 assets not found, falling through to real generation');
      } catch (err) {
        console.warn('[StoryCreator] Cached Demo 2 load failed:', err.message);
      }
    }

    const input = {
      storyTemplateId: selectedTemplate,
      curriculum: { grade, subject, topic },
      drawing: {
        characterName: demoDrawings.find(d => d.id === selectedDrawing)?.label || 'Sparkle',
        imageData: uploadedDrawing || null
      },
      homework: topicMode === 'upload' ? { imageData: uploadedHomework } : null,
      childName: 'Emma'
    };

    try {
      await storyGen.startGeneration(input, isDemoMode);
    } catch (err) {
      console.error('[StoryCreator] Generation failed:', err);
      setIsLoading(false);
    }
  }, [selectedTemplate, grade, subject, topic, selectedDrawing, uploadedDrawing, uploadedHomework, topicMode, isDemoMode, storyGen]);

  const handleLoadingComplete = useCallback(() => {
    setIsLoading(false);
    const id = storyGen.storyData?.id || 'demo-bedtime-1';
    navigate(`/app/read/${id}`);
  }, [navigate, storyGen]);

  return (
    <>
      {isLoading && (
        <LoadingOverlay
          progress={isDemoMode ? null : storyGen.progress}
          progressStage={storyGen.progressStage}
          onComplete={handleLoadingComplete}
          duration={4000}
          demoMode={isDemoMode}
        />
      )}

      <div className="story-creator-page" data-theme="bedtime">
        <div style={{ width: '100%', maxWidth: 600, display: 'flex' }}>
          <button
            onClick={() => navigate('/app')}
            style={{
              background: 'none', color: 'var(--text-primary)', fontSize: '1.2rem',
              fontFamily: 'var(--font-heading)', marginBottom: 16,
              display: 'flex', alignItems: 'center', cursor: 'pointer', border: 'none'
            }}
          >
            ←
          </button>
        </div>

        {/* Section 1: Choose a Story Template */}
        <div className="creator-panel">
          <h3>Choose a Story</h3>
          <div className="story-grid">
            {storyTemplates.map(tmpl => (
              <div
                key={tmpl.id}
                className={`story-card ${selectedTemplate === tmpl.id ? 'selected' : ''}`}
                onClick={() => setSelectedTemplate(tmpl.id)}
              >
                <img src={tmpl.coverPlaceholder} alt={tmpl.title} />
                <span>{tmpl.title}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Section 2: Configuration */}
        <div className="creator-panel">
          <h3>Configuration</h3>
          
          <div className="creator-toggle-container">
            <button 
              className={`creator-toggle-btn ${topicMode === 'pick' ? 'active' : ''}`} 
              onClick={() => setTopicMode('pick')}
            >
              Pick a Topic
            </button>
            <button 
              className={`creator-toggle-btn ${topicMode === 'upload' ? 'active' : ''}`} 
              onClick={() => setTopicMode('upload')}
            >
              Upload Homework
            </button>
          </div>

          {topicMode === 'pick' ? (
            <div className="creator-select-row">
              <select value={grade} onChange={e => setGrade(e.target.value)}>
                {grades.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
              <select value={subject} onChange={e => setSubject(e.target.value)}>
                {(subjects[grade] || ['Math']).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={topic} onChange={e => setTopic(e.target.value)}>
                {(topics[subject] || ['General']).map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          ) : (
            <label className="creator-upload-area homework-upload">
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleHomeworkUpload} />
              {uploadedHomework ? (
                <img src={uploadedHomework} alt="Uploaded homework" className="creator-image-preview" />
              ) : (
                <>
                  <div className="creator-upload-icon">↑</div>
                  <div className="creator-upload-text">Upload Homework Image</div>
                </>
              )}
            </label>
          )}

          <h3>Upload Luna's Drawing</h3>
          <label className="creator-upload-area" style={{ marginBottom: 0 }}>
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleDrawingUpload} />
            {uploadedDrawing ? (
              <img src={uploadedDrawing} alt="Uploaded drawing" className="creator-image-preview" />
            ) : (
              <>
                <div className="creator-upload-icon">↑</div>
                <div className="creator-upload-text">Upload Luna's Drawing</div>
              </>
            )}
          </label>
        </div>

        <div className="creator-submit-container">
          <button
            className="creator-submit-btn"
            disabled={!canCreate || isLoading}
            onClick={handleCreate}
          >
            {isLoading ? 'Creating...' : "Create Tonight's Story"}
          </button>
        </div>

        {storyGen.error && (
          <div style={{
            marginTop: 16, padding: 12, borderRadius: 12,
            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
            color: '#EF4444', fontSize: '0.85rem', textAlign: 'center', width: '100%', maxWidth: 600
          }}>
            {storyGen.error}
          </div>
        )}
      </div>
    </>
  );
}
