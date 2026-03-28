import { useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { testApiConnection } from '../engine/testConnection';
import { generateBedtimeStory } from '../engine/storyPipeline';
import { runDemo1, runDemo2 } from '../engine/demoTestRunners';
import { runLivePreviewDemo1, runLivePreviewDemo2 } from '../engine/livePreviewPipeline';
import { API_KEY, lyriaCall, imagenCall, base64ToBlob, LYRIA_LULLABY_MODEL } from '../engine/apiConfig';
import { parseLyriaLyrics } from '../engine/lyricsParser';
import { useStoryGeneration } from '../hooks/useStoryGeneration';
import PagePreview, { PagePreviewFullscreen } from './PagePreview';
import LoadingOverlay from './LoadingOverlay';
import JSZip from 'jszip';

const btnBase = {
  width: '100%', padding: '8px 16px', borderRadius: 8, marginBottom: 8,
  cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600
};
const progressBarOuter = {
  height: 4, background: 'rgba(255,248,231,0.1)', borderRadius: 2,
  overflow: 'hidden', marginBottom: 4
};

function ProgressBar({ progress, color = '#D4A854' }) {
  return (
    <div style={progressBarOuter}>
      <div style={{ width: `${progress}%`, height: '100%', background: color, transition: 'width 0.3s' }} />
    </div>
  );
}

export default function TestPanel() {
  const navigate = useNavigate();
  const storyGen = useStoryGeneration();

  const [connectionResult, setConnectionResult] = useState(null);
  const [isTestingConnection, setIsTestingConnection] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState(0);
  const [genStage, setGenStage] = useState('');
  const lastRunRef = useRef(null);

  const [demo1Running, setDemo1Running] = useState(false);
  const [demo1Progress, setDemo1Progress] = useState(0);
  const [demo1Stage, setDemo1Stage] = useState('');
  const [demo1Error, setDemo1Error] = useState(null);
  const [demo1Results, setDemo1Results] = useState(null);

  const [demo2Running, setDemo2Running] = useState(false);
  const [demo2Progress, setDemo2Progress] = useState(0);
  const [demo2Stage, setDemo2Stage] = useState('');
  const [demo2Error, setDemo2Error] = useState(null);
  const [demo2Results, setDemo2Results] = useState(null);

  // Fullscreen preview
  const [fullscreenPage, setFullscreenPage] = useState(null);

  // Loading screen preview
  const [showLoadingPreview, setShowLoadingPreview] = useState(false);

  // Live preview (runs pipeline then navigates to reader)
  const [livePreviewRunning, setLivePreviewRunning] = useState(null); // null | '1' | '2'
  const [liveProgress, setLiveProgress] = useState(0);
  const [liveStage, setLiveStage] = useState('');

  // Lullaby test
  const [lullabyTestState, setLullabyTestState] = useState('idle');
  const [lullabyTestMsg, setLullabyTestMsg] = useState('');

  // Imagen test
  const [imagenTestState, setImagenTestState] = useState('idle');
  const [imagenTestMsg, setImagenTestMsg] = useState('');
  const [imagenTestImg, setImagenTestImg] = useState(null);

  // Lyria + lyrics test
  const [lyricsTestState, setLyricsTestState] = useState('idle');
  const [lyricsTestResult, setLyricsTestResult] = useState(null);

  const anyRunning = isGenerating || demo1Running || demo2Running || !!livePreviewRunning;

  // ===== Test API Connection =====
  const handleTestConnection = useCallback(async () => {
    setIsTestingConnection(true);
    setConnectionResult(null);
    try {
      const result = await testApiConnection();
      setConnectionResult(result);
    } catch (err) {
      setConnectionResult({ success: false, error: err.message });
    }
    setIsTestingConnection(false);
  }, []);

  // ===== Generic Test Story =====
  const handleGenerateTestStory = useCallback(async () => {
    setIsGenerating(true);
    setGenProgress(0);
    setGenStage('Starting...');
    const testInput = {
      storyTemplateId: 'knights-quest',
      curriculum: { grade: 'Grade 1', subject: 'Math', topic: 'Telling Time' },
      drawing: { characterName: 'Sparkle', imageData: null },
      childName: 'Emma'
    };
    try {
      const result = await generateBedtimeStory(testInput, (pct, stage) => {
        setGenProgress(pct);
        setGenStage(stage);
      });
      lastRunRef.current = {
        storyData: result.storyData, illustrations: result.illustrations,
        characterDescription: result.characterDescription, log: result.log,
        timestamp: new Date().toISOString()
      };
      await result.generateRemainingIllustrations((pageIdx, imgUrl) => {
        lastRunRef.current.illustrations.set(pageIdx, imgUrl);
      });
      const lullaby = await result.generateLullaby();
      if (lullaby) lastRunRef.current.lullaby = lullaby;
      setGenStage('Complete!');
      setGenProgress(100);
    } catch (err) {
      setGenStage(`Error: ${err.message}`);
      console.error('[TestPanel] Generation error:', err);
    }
    setIsGenerating(false);
  }, []);

  // ===== Download Last Run =====
  const handleDownloadLastRun = useCallback(async () => {
    if (!lastRunRef.current) { alert('No test run data. Generate a test story first.'); return; }
    const run = lastRunRef.current;
    const zip = new JSZip();
    const folder = zip.folder(`lullabs-test-${run.timestamp.replace(/[:.]/g, '-')}`);
    folder.file('story.json', JSON.stringify(run.storyData, null, 2));
    if (run.illustrations) {
      for (const [pageIdx, dataUrl] of run.illustrations) {
        if (dataUrl?.startsWith('data:')) folder.file(`page-${String(pageIdx + 1).padStart(2, '0')}.png`, dataUrl.split(',')[1], { base64: true });
      }
    }
    if (run.characterDescription) folder.file('drawing-analysis.json', JSON.stringify(run.characterDescription, null, 2));
    if (run.lullaby) {
      if (run.lullaby.audioBase64) folder.file('lullaby.mp3', run.lullaby.audioBase64, { base64: true });
      folder.file('lyrics.json', JSON.stringify({ title: run.lullaby.title, lyrics: run.lullaby.lyrics, durationSeconds: run.lullaby.durationSeconds, fadeStartTime: run.lullaby.fadeStartTime }, null, 2));
    }
    if (run.log) folder.file('pipeline-log.txt', run.log.join('\n'));
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'lullabs-test-run.zip'; a.click();
    URL.revokeObjectURL(url);
  }, []);

  // ===== Demo 1 =====
  const handleDemo1 = useCallback(async () => {
    setDemo1Running(true);
    setDemo1Progress(0);
    setDemo1Stage('Starting Demo 1...');
    setDemo1Error(null);
    setDemo1Results(null);
    try {
      const results = await runDemo1((pct, stage) => { setDemo1Progress(pct); setDemo1Stage(stage); });
      setDemo1Results(results);
      setDemo1Stage('Done! ZIP downloaded.');
    } catch (err) {
      setDemo1Error(err.message);
      setDemo1Stage(`Failed: ${err.message}`);
    }
    setDemo1Running(false);
  }, []);

  // ===== Demo 2 =====
  const handleDemo2 = useCallback(async () => {
    setDemo2Running(true);
    setDemo2Progress(0);
    setDemo2Stage('Starting Demo 2...');
    setDemo2Error(null);
    setDemo2Results(null);
    try {
      const results = await runDemo2((pct, stage) => { setDemo2Progress(pct); setDemo2Stage(stage); });
      setDemo2Results(results);
      setDemo2Stage('Done! ZIP downloaded.');
    } catch (err) {
      setDemo2Error(err.message);
      setDemo2Stage(`Failed: ${err.message}`);
    }
    setDemo2Running(false);
  }, []);

  // ===== Test Lyria + Lyrics Parsing =====
  const handleTestLyrics = useCallback(async () => {
    setLyricsTestState('calling');
    setLyricsTestResult(null);
    const prompt = "A gentle children's lullaby about a knight and a butterfly exploring a clock tower. Soft vocals, music box. Tempo: 80 BPM. Duration: 30 seconds.";
    try {
      console.log('[LyricsTest] Calling Lyria with AUDIO+TEXT...');
      const result = await lyriaCall(LYRIA_LULLABY_MODEL, prompt);
      console.log('[LyricsTest] Raw lyrics text:', result.lyricsText);
      console.log('[LyricsTest] Audio size:', result.audio.data?.length, 'chars');

      const parsed = parseLyriaLyrics(result.lyricsText);
      console.log('[LyricsTest] Parsed lyrics:', parsed);

      setLyricsTestResult({
        rawText: result.lyricsText || '(no text returned)',
        parsed,
        hasAudio: !!result.audio.data,
        audioSize: result.audio.data?.length || 0,
      });
      setLyricsTestState('done');
    } catch (err) {
      console.error('[LyricsTest] Failed:', err);
      setLyricsTestResult({ error: err.message });
      setLyricsTestState('error');
    }
  }, []);

  // ===== Test Imagen: isolated image generation =====
  const handleTestImagen = useCallback(async () => {
    setImagenTestState('calling');
    setImagenTestMsg('Calling Imagen...');
    setImagenTestImg(null);
    const prompt = "Children's book illustration in warm watercolor style: a friendly butterfly with rainbow wings flying over a castle at sunset, soft edges, dreamlike quality.";
    try {
      console.log('[ImagenTest] Prompt:', prompt);
      const dataUrl = await imagenCall(prompt, { aspectRatio: '3:4' });
      console.log('[ImagenTest] Got image, length:', dataUrl?.length);
      setImagenTestImg(dataUrl);
      setImagenTestState('done');
      setImagenTestMsg(`Image generated! (${(dataUrl.length / 1024).toFixed(0)} KB data URL)`);
    } catch (err) {
      console.error('[ImagenTest] Failed:', err);
      setImagenTestState('error');
      setImagenTestMsg(`FAILED: ${err.message}`);
    }
  }, []);

  // ===== Live Preview: run pipeline progressively, navigate after page 1 =====
  const handleLivePreview = useCallback(async (demoNumber) => {
    setLivePreviewRunning(demoNumber);
    setLiveProgress(0);
    setLiveStage('Starting...');
    const runner = demoNumber === '1' ? runLivePreviewDemo1 : runLivePreviewDemo2;

    let navigated = false;
    try {
      await runner(
        // onProgress
        (pct, stage) => {
          setLiveProgress(pct);
          setLiveStage(stage);
        },
        // onFirstPageReady — dismiss loading, inject, navigate
        (initialResults) => {
          storyGen.injectResults({
            storyData: initialResults.storyData,
            illustrations: initialResults.illustrations,
            lullaby: null,
          });
          const storyId = initialResults.storyData?.id || `injected-${Date.now()}`;
          navigated = true;
          setTimeout(() => {
            navigate(`/app/read/${storyId}?test=true`);
            setLivePreviewRunning(null);
          }, 200);
        },
        // onIllustration — progressive background illustration
        (pageIndex, imageUrl) => {
          storyGen.addIllustration(pageIndex, imageUrl);
        },
        // onLullabyReady — set lullaby when done
        (lullaby) => {
          storyGen.setLullabyResult(lullaby);
          console.log('[LivePreview] Lullaby ready:', lullaby?.title);
        }
      );
    } catch (err) {
      if (!navigated) {
        setLiveStage(`Failed: ${err.message}`);
        setLivePreviewRunning(null);
      } else {
        console.error('[LivePreview] Background task failed:', err.message);
      }
    }
  }, [storyGen, navigate]);

  // ===== Test Lullaby: isolated Lyria call + save =====
  const handleTestLullaby = useCallback(async () => {
    setLullabyTestState('calling');
    setLullabyTestMsg(`Calling Lyria model: ${LYRIA_LULLABY_MODEL}...`);
    const prompt = 'A gentle, soothing children\'s lullaby about washing your hands. Soft female vocals, acoustic guitar and music box. Tempo: 80 BPM, 3/4 time. Style: warm, safe, sleepy. Duration: 30 seconds.';
    try {
      console.log('[LullabyTest] Sending prompt to Lyria:', prompt);
      const result = await lyriaCall(LYRIA_LULLABY_MODEL, prompt);
      const audioData = result.audio;
      console.log('[LullabyTest] Response:', { mimeType: audioData.mimeType, dataLength: audioData.data?.length, hasLyrics: !!result.lyricsText });

      if (!audioData.data) {
        throw new Error('Lyria returned no audio data');
      }

      setLullabyTestMsg(`Got audio: ${audioData.mimeType}, ${audioData.data.length} chars base64. Saving...`);

      // Create blob and save as file
      const blob = base64ToBlob(audioData.data, audioData.mimeType || 'audio/mpeg');
      console.log('[LullabyTest] Blob created, size:', blob.size, 'bytes');
      const url = URL.createObjectURL(blob);

      // Also try to play it inline
      const audio = new Audio(url);
      audio.volume = 0.5;
      audio.play().then(() => {
        console.log('[LullabyTest] Playback started!');
      }).catch(err => {
        console.warn('[LullabyTest] Autoplay blocked:', err.message);
      });

      // Download the file
      const ext = (audioData.mimeType || '').includes('wav') ? 'wav' : 'mp3';
      const a = document.createElement('a');
      a.href = url;
      a.download = `lullaby-test.${ext}`;
      a.click();

      setLullabyTestState('done');
      setLullabyTestMsg(`Saved lullaby-test.${ext} (${(blob.size / 1024).toFixed(1)} KB). Check your downloads.`);

      // Cleanup after a bit
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      console.error('[LullabyTest] Failed:', err);
      setLullabyTestState('error');
      setLullabyTestMsg(`FAILED: ${err.message}`);
    }
  }, []);

  // Helper to render page preview strip for a result set
  const renderPreviewStrip = (results, label) => {
    if (!results?.storyData?.pages) return null;
    const pages = results.storyData.pages;
    return (
      <div style={{ marginTop: 8, marginBottom: 12 }}>
        <div style={{ fontSize: '0.7rem', color: '#D4A854', marginBottom: 6, fontWeight: 600 }}>{label} — Page Compositions:</div>
        <div style={{
          display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6,
          WebkitOverflowScrolling: 'touch'
        }}>
          {pages.map((page, i) => (
            <PagePreview
              key={i}
              page={page}
              illustrationUrl={results.illustrations?.get(i) || null}
              index={i}
              onClick={(idx) => setFullscreenPage({ page: pages[idx], illustrationUrl: results.illustrations?.get(idx) || null })}
            />
          ))}
        </div>
        {/* Director info */}
        {results.directorPlan && (
          <div style={{ fontSize: '0.65rem', color: '#7A7462', marginTop: 4 }}>
            Style: {results.directorPlan.globalStyle?.substring(0, 80)}...
            <br />Palette: {results.directorPlan.colorPalette?.join(', ')}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Loading screen preview */}
      {showLoadingPreview && (
        <LoadingOverlay
          demoMode={true}
          duration={4000}
          onComplete={() => setShowLoadingPreview(false)}
        />
      )}

      {/* Live preview loading overlay */}
      {livePreviewRunning && (
        <LoadingOverlay
          progress={liveProgress}
          progressStage={liveStage}
          demoMode={false}
        />
      )}

      {/* Fullscreen page preview overlay */}
      {fullscreenPage && (
        <PagePreviewFullscreen
          page={fullscreenPage.page}
          illustrationUrl={fullscreenPage.illustrationUrl}
          onClose={() => setFullscreenPage(null)}
        />
      )}

      <div style={{
        position: 'fixed', bottom: 20, right: 20,
        background: 'rgba(0,0,0,0.93)', color: '#FFF8E7',
        padding: 20, borderRadius: 16, fontFamily: "'Nunito', sans-serif",
        fontSize: '0.85rem', zIndex: 9999, width: 380,
        maxHeight: '90vh', overflow: 'auto',
        border: '1px solid rgba(212,168,84,0.3)', backdropFilter: 'blur(8px)'
      }}>
        <h3 style={{ fontFamily: "'Quicksand', sans-serif", marginBottom: 12, color: '#D4A854' }}>
          Lullabs Test Panel
        </h3>
        <div style={{ marginBottom: 10, fontSize: '0.8rem', color: '#7A7462' }}>
          API Key: {API_KEY && API_KEY !== 'your-api-key-here' ? '***' + API_KEY.slice(-4) : 'NOT SET'}
        </div>

        {/* Test API Connection */}
        <button onClick={handleTestConnection} disabled={isTestingConnection}
          style={{ ...btnBase, background: '#2D2B55', color: '#FFF8E7', border: '1px solid #D4A854' }}>
          {isTestingConnection ? 'Testing...' : 'Test API Connection'}
        </button>
        {connectionResult && (
          <div style={{
            padding: 8, borderRadius: 8, marginBottom: 8, fontSize: '0.8rem',
            background: connectionResult.success ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
            color: connectionResult.success ? '#22C55E' : '#EF4444'
          }}>
            {connectionResult.success ? `OK (${connectionResult.latencyMs}ms): ${connectionResult.response}` : `Error: ${connectionResult.error}`}
          </div>
        )}

        {/* Test Lullaby (isolated Lyria call) */}
        <button onClick={handleTestLullaby} disabled={lullabyTestState === 'calling'}
          style={{ ...btnBase, background: '#9B8EC4', color: '#0B1226', border: 'none' }}>
          {lullabyTestState === 'calling' ? 'Calling Lyria...' : 'Test Lullaby (Lyria only)'}
        </button>
        {lullabyTestMsg && (
          <div style={{
            padding: 8, borderRadius: 8, marginBottom: 8, fontSize: '0.75rem',
            background: lullabyTestState === 'error' ? 'rgba(239,68,68,0.15)' : lullabyTestState === 'done' ? 'rgba(34,197,94,0.15)' : 'rgba(155,142,196,0.15)',
            color: lullabyTestState === 'error' ? '#EF4444' : lullabyTestState === 'done' ? '#22C55E' : '#C4B5F5',
            wordBreak: 'break-all'
          }}>
            {lullabyTestMsg}
          </div>
        )}

        {/* Test Lyria + Lyrics Parsing */}
        <button onClick={handleTestLyrics} disabled={lyricsTestState === 'calling'}
          style={{ ...btnBase, background: '#D4A854', color: '#0B1226', border: 'none' }}>
          {lyricsTestState === 'calling' ? 'Calling Lyria + parsing lyrics...' : 'Test Lyria Lyrics (AUDIO+TEXT)'}
        </button>
        {lyricsTestResult && (
          <div style={{
            padding: 8, borderRadius: 8, marginBottom: 8, fontSize: '0.7rem',
            background: lyricsTestResult.error ? 'rgba(239,68,68,0.15)' : 'rgba(212,168,84,0.15)',
            color: lyricsTestResult.error ? '#EF4444' : '#D4A854',
            maxHeight: 200, overflow: 'auto', fontFamily: 'monospace', whiteSpace: 'pre-wrap'
          }}>
            {lyricsTestResult.error ? (
              `ERROR: ${lyricsTestResult.error}`
            ) : (
              <>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>Raw Lyria text:</div>
                <div style={{ marginBottom: 8, opacity: 0.8 }}>{lyricsTestResult.rawText}</div>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>Parsed ({lyricsTestResult.parsed.lyrics.length} lines, {lyricsTestResult.parsed.sections.length} sections):</div>
                {lyricsTestResult.parsed.lyrics.map((l, i) => (
                  <div key={i}>[{l.startTime.toFixed(1)}s] {l.line}</div>
                ))}
                <div style={{ marginTop: 4, opacity: 0.6 }}>
                  Est. duration: {lyricsTestResult.parsed.totalDuration}s | Audio: {lyricsTestResult.hasAudio ? `${(lyricsTestResult.audioSize / 1024).toFixed(0)}KB` : 'NONE'}
                </div>
              </>
            )}
          </div>
        )}

        {/* Test Imagen (isolated image generation) */}
        <button onClick={handleTestImagen} disabled={imagenTestState === 'calling'}
          style={{ ...btnBase, background: '#4ECDC4', color: '#0B1226', border: 'none' }}>
          {imagenTestState === 'calling' ? 'Calling Imagen...' : 'Test Imagen (1 image)'}
        </button>
        {imagenTestMsg && (
          <div style={{
            padding: 8, borderRadius: 8, marginBottom: 8, fontSize: '0.75rem',
            background: imagenTestState === 'error' ? 'rgba(239,68,68,0.15)' : imagenTestState === 'done' ? 'rgba(34,197,94,0.15)' : 'rgba(78,205,196,0.15)',
            color: imagenTestState === 'error' ? '#EF4444' : imagenTestState === 'done' ? '#22C55E' : '#4ECDC4',
            wordBreak: 'break-all'
          }}>
            {imagenTestMsg}
          </div>
        )}
        {imagenTestImg && (
          <img src={imagenTestImg} alt="Test" style={{ width: '100%', borderRadius: 8, marginBottom: 8 }} />
        )}

        {/* Generic Test Story */}
        <button onClick={handleGenerateTestStory} disabled={anyRunning}
          style={{ ...btnBase, background: '#D4A854', color: '#0B1226', border: 'none', opacity: anyRunning && !isGenerating ? 0.4 : 1 }}>
          {isGenerating ? `Generating... ${genProgress}%` : 'Generate Test Story'}
        </button>
        {isGenerating && (
          <div style={{ marginBottom: 8 }}>
            <ProgressBar progress={genProgress} />
            <div style={{ fontSize: '0.75rem', color: '#7A7462' }}>{genStage}</div>
          </div>
        )}

        {/* Download Last Run */}
        <button onClick={handleDownloadLastRun} disabled={!lastRunRef.current}
          style={{ ...btnBase, background: 'transparent', color: '#9B8EC4', border: '1px solid #9B8EC4',
            cursor: lastRunRef.current ? 'pointer' : 'not-allowed', opacity: lastRunRef.current ? 1 : 0.4 }}>
          Download Last Run (ZIP)
        </button>

        {/* Loading Screen Preview */}
        <button onClick={() => setShowLoadingPreview(true)}
          style={{ ...btnBase, background: '#0B1226', color: '#C4B99A', border: '1px solid #C4B99A' }}>
          Preview Loading Screen (4s)
        </button>

        {/* ===== DIVIDER ===== */}
        <div style={{ height: 1, background: 'rgba(212,168,84,0.2)', margin: '12px 0' }} />
        <div style={{ fontSize: '0.75rem', color: '#D4A854', fontWeight: 700, fontFamily: "'Quicksand', sans-serif", marginBottom: 10, letterSpacing: '0.5px' }}>
          DEMO TEST RUNS (Director Agent)
        </div>

        {/* Demo 1 */}
        <button onClick={handleDemo1} disabled={anyRunning}
          style={{ ...btnBase, background: demo1Running ? '#1A3328' : '#22C55E', color: demo1Running ? '#95E08E' : '#0B1226',
            border: demo1Running ? '1px solid #22C55E' : 'none', opacity: anyRunning && !demo1Running ? 0.4 : 1 }}>
          {demo1Running ? `Demo 1 — ${demo1Progress}%` : 'Test Demo 1 — Forest Fairy + Homework'}
        </button>
        {(demo1Running || demo1Stage) && (
          <div style={{ marginBottom: 4 }}>
            {demo1Running && <ProgressBar progress={demo1Progress} color="#22C55E" />}
            <div style={{ fontSize: '0.75rem', color: demo1Error ? '#EF4444' : '#7A7462' }}>{demo1Stage}</div>
          </div>
        )}
        {demo1Results && renderPreviewStrip(demo1Results, 'Demo 1')}

        {/* Demo 2 */}
        <button onClick={handleDemo2} disabled={anyRunning}
          style={{ ...btnBase, background: demo2Running ? '#2D1B4E' : '#A78BFA', color: demo2Running ? '#C4B5F5' : '#0B1226',
            border: demo2Running ? '1px solid #A78BFA' : 'none', opacity: anyRunning && !demo2Running ? 0.4 : 1 }}>
          {demo2Running ? `Demo 2 — ${demo2Progress}%` : "Test Demo 2 — Knight's Quest + Drawing"}
        </button>
        {(demo2Running || demo2Stage) && (
          <div style={{ marginBottom: 4 }}>
            {demo2Running && <ProgressBar progress={demo2Progress} color="#A78BFA" />}
            <div style={{ fontSize: '0.75rem', color: demo2Error ? '#EF4444' : '#7A7462' }}>{demo2Stage}</div>
          </div>
        )}
        {demo2Results && renderPreviewStrip(demo2Results, 'Demo 2')}

        {/* ===== DIVIDER ===== */}
        <div style={{ height: 1, background: 'rgba(212,168,84,0.2)', margin: '12px 0' }} />
        <div style={{ fontSize: '0.75rem', color: '#FF6B6B', fontWeight: 700, fontFamily: "'Quicksand', sans-serif", marginBottom: 10, letterSpacing: '0.5px' }}>
          LIVE PREVIEW (Full Experience)
        </div>
        <div style={{ fontSize: '0.7rem', color: '#7A7462', marginBottom: 8 }}>
          Runs the pipeline then opens the actual reader with generated illustrations, story, and lullaby player.
        </div>

        {/* Live Preview Demo 1 */}
        <button onClick={() => handleLivePreview('1')} disabled={anyRunning}
          style={{ ...btnBase, background: livePreviewRunning === '1' ? '#1A3328' : '#FF6B6B', color: 'white',
            border: 'none', opacity: anyRunning && livePreviewRunning !== '1' ? 0.4 : 1 }}>
          {livePreviewRunning === '1' ? `Live Preview 1 — ${liveProgress}%` : 'Live Preview Demo 1 — Forest Fairy'}
        </button>

        {/* Live Preview Demo 2 */}
        <button onClick={() => handleLivePreview('2')} disabled={anyRunning}
          style={{ ...btnBase, background: livePreviewRunning === '2' ? '#2D1B4E' : '#FF9F43', color: 'white',
            border: 'none', opacity: anyRunning && livePreviewRunning !== '2' ? 0.4 : 1 }}>
          {livePreviewRunning === '2' ? `Live Preview 2 — ${liveProgress}%` : "Live Preview Demo 2 — Knight's Quest"}
        </button>

        {livePreviewRunning && (
          <div style={{ marginBottom: 4 }}>
            <ProgressBar progress={liveProgress} color="#FF6B6B" />
            <div style={{ fontSize: '0.75rem', color: '#7A7462' }}>{liveStage}</div>
          </div>
        )}
      </div>
    </>
  );
}
