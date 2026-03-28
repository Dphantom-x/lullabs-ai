import { useState, useCallback, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import MovementPrompt from '../components/MovementPrompt';
import Confetti from '../components/Confetti';
import { demoPracticeLesson, DEMO_CHILD } from '../data/demo';
import { practiceStory } from '../data/practiceStoryData';

export default function DanceSongPlayer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [showFinale, setShowFinale] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef(null);

  // Pick the right dance song data
  const danceSong = id === 'dance-drwhen-1'
    ? practiceStory.danceSong
    : demoPracticeLesson.danceSong;

  const hasVideo = !!danceSong.videoUrl && !videoError;

  const handleComplete = useCallback(() => {
    setShowFinale(true);
  }, []);

  const { isPlaying, currentTime, toggle, restart } = useAudioPlayer(
    danceSong.audioUrl,
    { onComplete: handleComplete }
  );

  // Fallback demo timer when no real audio/video
  const [demoTime, setDemoTime] = useState(0);
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);

  const startDemo = useCallback(() => {
    setIsDemoPlaying(true);
    setDemoTime(0);
    setShowFinale(false);

    // Try to play video if available
    if (hasVideo && videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => setVideoError(true));
    }

    const interval = setInterval(() => {
      setDemoTime(prev => {
        if (prev >= danceSong.durationSeconds) {
          clearInterval(interval);
          setIsDemoPlaying(false);
          setShowFinale(true);
          return prev;
        }
        return prev + 0.1;
      });
    }, 100);
  }, [danceSong.durationSeconds, hasVideo]);

  const effectiveTime = isPlaying ? currentTime : demoTime;
  const effectivePlaying = isPlaying || isDemoPlaying;

  // Animated background color cycling
  const [bgHue, setBgHue] = useState(0);
  useEffect(() => {
    if (!effectivePlaying) return;
    const interval = setInterval(() => {
      setBgHue(prev => (prev + 2) % 360);
    }, 100);
    return () => clearInterval(interval);
  }, [effectivePlaying]);

  if (showFinale) {
    return (
      <div className="dance-player" style={{ background: 'linear-gradient(135deg, #FF6B6B, #FFE66D, #4ECDC4)' }}>
        <Confetti count={100} />
        <div style={{ fontSize: '6rem', animation: 'bounce 0.5s ease infinite', marginBottom: 20 }}>🎉</div>
        <div style={{
          fontFamily: 'Quicksand, sans-serif',
          fontWeight: 700,
          fontSize: '2.5rem',
          color: 'white',
          textShadow: '0 4px 20px rgba(0,0,0,0.2)',
          marginBottom: 8
        }}>
          YOU DID IT!
        </div>
        <div style={{
          fontFamily: 'Nunito, sans-serif',
          fontSize: '1.2rem',
          color: 'rgba(255,255,255,0.9)',
          marginBottom: 32
        }}>
          Amazing dancing, {DEMO_CHILD.name}! 🌟
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn-primary" onClick={startDemo} style={{ background: 'white', color: '#FF6B6B' }}>
            Dance Again! 💃
          </button>
          <button className="btn-primary" onClick={() => navigate('/app')} style={{ background: 'rgba(255,255,255,0.2)', color: 'white' }}>
            Back to Library
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="dance-player" style={effectivePlaying ? {
      background: `linear-gradient(135deg, hsl(${bgHue}, 70%, 55%), hsl(${(bgHue + 120) % 360}, 70%, 55%), hsl(${(bgHue + 240) % 360}, 70%, 55%))`
    } : undefined}>
      {!effectivePlaying ? (
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '5rem', marginBottom: 20, animation: 'bounce 1s ease infinite' }}>💃</div>
          <div style={{
            fontFamily: 'Quicksand, sans-serif',
            fontWeight: 700,
            fontSize: '2rem',
            color: 'white',
            textShadow: '0 2px 10px rgba(0,0,0,0.2)',
            marginBottom: 8
          }}>
            {danceSong.title}
          </div>
          <div style={{ color: 'rgba(255,255,255,0.8)', marginBottom: 32, fontSize: '1.1rem' }}>
            Get ready to move, {DEMO_CHILD.name}!
          </div>
          <button
            className="btn-primary"
            onClick={startDemo}
            style={{
              background: 'white',
              color: '#FF6B6B',
              fontSize: '1.3rem',
              padding: '18px 48px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
            }}
          >
            Let's Dance! 🎵
          </button>
        </div>
      ) : (
        <>
          {/* Video player (if available) */}
          {hasVideo && (
            <video
              ref={videoRef}
              src={danceSong.videoUrl}
              style={{
                position: 'absolute', top: '50%', left: '50%',
                transform: 'translate(-50%, -50%)',
                maxWidth: '80%', maxHeight: '60%',
                borderRadius: 20,
                border: '6px solid rgba(255,255,255,0.4)',
                boxShadow: `0 0 40px rgba(255,255,255,0.3)`,
              }}
              playsInline
              muted={false}
              onError={() => setVideoError(true)}
              onEnded={handleComplete}
            />
          )}

          {/* Fallback: animated dancer + movement prompts */}
          {!hasVideo && (
            <div className="dancer" style={{ fontSize: '6rem', animation: 'bounce 0.5s ease infinite' }}>🕺</div>
          )}

          <MovementPrompt movements={danceSong.movements} currentTime={effectiveTime} />

          {/* Progress bar */}
          <div style={{
            position: 'absolute',
            bottom: 40,
            left: 40,
            right: 40,
            height: 6,
            background: 'rgba(255,255,255,0.2)',
            borderRadius: 3,
            overflow: 'hidden'
          }}>
            <div style={{
              width: `${(effectiveTime / danceSong.durationSeconds) * 100}%`,
              height: '100%',
              background: 'white',
              borderRadius: 3,
              transition: 'width 0.1s linear'
            }} />
          </div>
        </>
      )}
    </div>
  );
}
