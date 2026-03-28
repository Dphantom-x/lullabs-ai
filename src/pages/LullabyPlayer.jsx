import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useStoryGeneration } from '../hooks/useStoryGeneration';
import { getLullabyUrl, getLullabyBlob, getLullabyMeta, hasLullabyAudio } from '../engine/audioStore';
import LyricsScroller from '../components/LyricsScroller';
import { demoBedtimeStory, DEMO_CHILD } from '../data/demo';

export default function LullabyPlayer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [showGoodnight, setShowGoodnight] = useState(false);
  const storyGen = useStoryGeneration();
  const audioRef = useRef(null);

  const [diag, setDiag] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Poll for lullaby availability (it may arrive from background generation)
  const [audioReady, setAudioReady] = useState(hasLullabyAudio());
  useEffect(() => {
    if (audioReady) return;
    const interval = setInterval(() => {
      if (hasLullabyAudio()) {
        setAudioReady(true);
        clearInterval(interval);
        console.log('[LullabyPlayer] Audio became available in store');
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [audioReady]);

  // Get lyrics from storyGen context (lightweight, no audio blob)
  const lullabyLyrics = storyGen?.lullaby || demoBedtimeStory.lullaby;

  // Audio URL: prefer audioStore (for freshly generated), fall back to storyGen.lullaby.audioUrl (for cached demos with static file paths)
  const storeUrl = audioReady ? getLullabyUrl() : null;
  const contextUrl = storyGen?.lullaby?.audioUrl;
  const audioUrl = storeUrl || contextUrl || null;

  // Set up Audio element when URL is available
  useEffect(() => {
    if (!audioUrl) return;
    console.log('[LullabyPlayer] Setting up Audio. url:', audioUrl);

    const audio = new Audio();
    audioRef.current = audio;

    audio.addEventListener('loadedmetadata', () => {
      console.log('[LullabyPlayer] loadedmetadata. duration:', audio.duration);
      setDuration(audio.duration);
    });
    audio.addEventListener('timeupdate', () => setCurrentTime(audio.currentTime));
    audio.addEventListener('ended', () => { setIsPlaying(false); setShowGoodnight(true); });
    audio.addEventListener('error', () => {
      const err = audio.error;
      console.error('[LullabyPlayer] Audio error:', err?.code, err?.message);
    });

    audio.src = audioUrl;
    audio.load();

    return () => { audio.pause(); audio.src = ''; };
  }, [audioUrl]);

  // Volume fade
  const fadeIntervalRef = useRef(null);
  useEffect(() => {
    const fadeStart = lullabyLyrics?.fadeStartTime;
    if (!fadeStart || !isPlaying || !audioRef.current) return;
    if (currentTime >= fadeStart && !fadeIntervalRef.current) {
      const audio = audioRef.current;
      const remaining = duration - fadeStart;
      const steps = 30;
      const interval = (remaining * 1000) / steps;
      const volStep = audio.volume / steps;
      fadeIntervalRef.current = setInterval(() => {
        if (audio.volume > volStep) {
          audio.volume = Math.max(0, audio.volume - volStep);
        } else {
          audio.volume = 0;
          clearInterval(fadeIntervalRef.current);
          fadeIntervalRef.current = null;
        }
      }, interval);
    }
  }, [currentTime, lullabyLyrics?.fadeStartTime, isPlaying, duration]);

  // Play with diagnostics
  const handlePlay = useCallback(() => {
    setDiag(null);

    // Diagnostic checks
    const storeUrl = getLullabyUrl();
    const storeBlob = getLullabyBlob();
    const storeMeta = getLullabyMeta();
    const checks = [
      `audioStore.hasAudio: ${hasLullabyAudio()}`,
      `audioStore.url: ${storeUrl ? storeUrl.substring(0, 50) : 'NULL'}`,
      `audioStore.blobSize: ${storeBlob?.size || 'NULL'} bytes`,
      `audioStore.meta: ${JSON.stringify(storeMeta)}`,
      `storyGen.lullaby exists: ${!!storyGen?.lullaby}`,
      `storyGen.lullaby.audioUrl: ${storyGen?.lullaby?.audioUrl?.substring(0, 50) || 'NULL'}`,
    ];

    if (!storeUrl) {
      checks.push('PROBLEM: No audio in store. Lullaby may still be generating or Lyria failed.');
      setDiag(checks.join('\n'));
      return;
    }

    const audio = audioRef.current;
    if (!audio) {
      checks.push('PROBLEM: Audio element not created yet');
      setDiag(checks.join('\n'));
      return;
    }

    checks.push(`Audio.readyState: ${audio.readyState}`);
    checks.push(`Audio.error: ${audio.error ? `code=${audio.error.code} msg=${audio.error.message}` : 'none'}`);
    checks.push(`Audio.duration: ${audio.duration}`);

    if (audio.error) {
      checks.push(`PROBLEM: Audio element has error. Trying to re-create from store blob...`);
      // Try to create a new blob URL from the raw blob as a last resort
      if (storeBlob) {
        const freshUrl = URL.createObjectURL(storeBlob);
        audio.src = freshUrl;
        audio.load();
        checks.push(`Re-created URL: ${freshUrl}. Retrying play...`);
        audio.play()
          .then(() => { setIsPlaying(true); setDiag(null); })
          .catch(err => { checks.push(`Retry play failed: ${err.message}`); setDiag(checks.join('\n')); });
        return;
      }
      setDiag(checks.join('\n'));
      return;
    }

    audio.volume = 1;
    audio.play()
      .then(() => { console.log('[LullabyPlayer] Playing!'); setIsPlaying(true); setDiag(null); })
      .catch(err => {
        checks.push(`play() failed: ${err.message}`);
        setDiag(checks.join('\n'));
      });
  }, [storyGen]);

  const handlePause = useCallback(() => { audioRef.current?.pause(); setIsPlaying(false); }, []);
  const handleToggle = useCallback(() => { isPlaying ? handlePause() : handlePlay(); }, [isPlaying, handlePause, handlePlay]);

  const handleRestart = useCallback(() => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = 0;
    audioRef.current.volume = 1;
    if (fadeIntervalRef.current) { clearInterval(fadeIntervalRef.current); fadeIntervalRef.current = null; }
    handlePlay();
  }, [handlePlay]);

  // Save audio to downloads for verification
  const handleSaveAudio = useCallback(() => {
    const blob = getLullabyBlob();
    if (!blob) { setDiag('No audio blob in store — nothing to save'); return; }
    const meta = getLullabyMeta();
    const ext = (meta?.mime || '').includes('wav') ? 'wav' : 'mp3';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lullaby-${Date.now()}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    setDiag(`Saved! Check your downloads for lullaby-*.${ext} (${(blob.size / 1024).toFixed(1)} KB)`);
  }, []);

  const stars = useMemo(() => {
    return Array.from({ length: 50 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      delay: `${Math.random() * 5}s`,
      duration: `${3 + Math.random() * 4}s`,
      size: 1 + Math.random() * 2
    }));
  }, []);

  // Waiting state
  const isStillGenerating = !audioReady && (storyGen?.isGenerating || (storyGen?.storyData && storyGen?.progress < 100));
  if (isStillGenerating) {
    return (
      <div className="lullaby-player">
        <div className="stars">{stars.map(s => <div key={s.id} className="star" style={{ left: s.left, top: s.top, width: s.size, height: s.size, '--delay': s.delay, '--duration': s.duration }} />)}</div>
        <div style={{ textAlign: 'center' }}>
          <div className="waveform"><div className="moon-icon">🌙</div></div>
          <div className="song-title" style={{ animation: 'gentlePulse 2s ease-in-out infinite' }}>Composing {DEMO_CHILD.name}'s lullaby...</div>
          <div className="song-subtitle" style={{ marginTop: 8, opacity: 0.6 }}>This takes about a minute</div>
          <button className="btn-secondary" onClick={() => navigate(-1)} style={{ marginTop: 32 }}>Go Back</button>
        </div>
      </div>
    );
  }

  if (showGoodnight) {
    return (
      <div className="lullaby-player">
        <div className="stars">{stars.map(s => <div key={s.id} className="star" style={{ left: s.left, top: s.top, width: s.size, height: s.size, '--delay': s.delay, '--duration': s.duration }} />)}</div>
        <div className="goodnight">
          <div className="moon-large">🌙</div>
          <h2>Goodnight, {DEMO_CHILD.name}</h2>
          <p style={{ color: '#7A7462', marginBottom: 32, fontFamily: 'Lora, serif' }}>Sweet dreams of clocks and castles...</p>
          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn-secondary" onClick={() => { setShowGoodnight(false); handleRestart(); }}>Play Again</button>
            <button className="btn-secondary" onClick={() => navigate('/app')}>Exit</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="lullaby-player">
      <div className="stars">{stars.map(s => <div key={s.id} className="star" style={{ left: s.left, top: s.top, width: s.size, height: s.size, '--delay': s.delay, '--duration': s.duration }} />)}</div>

      <div className="song-title">{lullabyLyrics.title}</div>
      <div className="song-subtitle">A lullaby for {DEMO_CHILD.name}</div>

      <div className="waveform"><div className="moon-icon">🌙</div></div>

      <LyricsScroller lyrics={lullabyLyrics.lyrics} currentTime={currentTime} />

      <div className="audio-controls">
        <button onClick={handleRestart} title="Restart">⟲</button>
        <button className="play-btn" onClick={handleToggle}>{isPlaying ? '⏸' : '▶'}</button>
        <button onClick={handleSaveAudio} title="Save audio file" style={{ fontSize: '1rem' }}>💾</button>
        <button onClick={() => navigate('/app')} title="Exit">✕</button>
      </div>

      {/* Progress bar */}
      <div style={{ width: '80%', maxWidth: 300, height: 3, background: 'rgba(255,248,231,0.1)', borderRadius: 2, marginTop: 20, overflow: 'hidden' }}>
        <div style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%`, height: '100%', background: '#D4A854', borderRadius: 2, transition: 'width 0.3s ease' }} />
      </div>

      {/* Diagnostic panel */}
      {diag && (
        <div style={{
          position: 'fixed', bottom: 20, left: 20, right: 20,
          background: diag.startsWith('Saved') ? 'rgba(34,197,94,0.95)' : 'rgba(239,68,68,0.95)',
          color: 'white', padding: 16, borderRadius: 12, fontSize: '0.75rem',
          fontFamily: 'monospace', whiteSpace: 'pre-wrap', zIndex: 999,
          maxHeight: '40vh', overflow: 'auto', boxShadow: '0 4px 20px rgba(0,0,0,0.4)'
        }}>
          <div style={{ fontWeight: 700, marginBottom: 8, fontSize: '0.85rem' }}>Lullaby Diagnostic</div>
          {diag}
          <button onClick={() => setDiag(null)} style={{
            marginTop: 10, padding: '4px 12px', background: 'rgba(255,255,255,0.2)',
            color: 'white', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 6, cursor: 'pointer'
          }}>Dismiss</button>
        </div>
      )}
    </div>
  );
}
