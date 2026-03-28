import { useState, useEffect, useMemo, useRef } from 'react';

const MESSAGES = [
  "Weaving Emma's drawing into the story...",
  "Adding today's lessons...",
  "Painting the illustrations...",
  "Composing a lullaby...",
  "Almost ready..."
];

export default function LoadingOverlay({ progress: externalProgress, progressStage, onComplete, duration = 4000, demoMode = true }) {
  const [internalProgress, setInternalProgress] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);
  const rafRef = useRef(null);
  const startTimeRef = useRef(null);
  const completedRef = useRef(false);

  // Use external progress if provided, otherwise internal (demo mode)
  const progress = externalProgress != null ? externalProgress : internalProgress;
  const displayMessage = progressStage || MESSAGES[messageIndex];

  // Pre-calculate star positions in spiral/galaxy pattern
  const stars = useMemo(() => {
    const result = [];
    for (let ring = 0; ring < 5; ring++) {
      const baseRadius = 200 - ring * 35;
      const starsInRing = 14;
      for (let i = 0; i < starsInRing; i++) {
        const angle = (i / starsInRing) * Math.PI * 2 + ring * 0.3;
        const radiusJitter = (Math.random() - 0.5) * 20;
        const x = Math.cos(angle) * (baseRadius + radiusJitter);
        const y = Math.sin(angle) * (baseRadius + radiusJitter);
        result.push({
          id: ring * starsInRing + i,
          x, y, ring,
          size: 2 + Math.random() * 2,
          delay: i * 0.05 + ring * 0.02
        });
      }
    }
    return result;
  }, []);

  // Demo mode: animate progress 0→100 over duration
  useEffect(() => {
    if (!demoMode || externalProgress != null) return;

    startTimeRef.current = performance.now();
    const animate = (now) => {
      const elapsed = now - startTimeRef.current;
      const pct = Math.min((elapsed / duration) * 100, 100);
      setInternalProgress(pct);

      // Cycle messages
      const msgIdx = Math.min(Math.floor((pct / 100) * MESSAGES.length), MESSAGES.length - 1);
      setMessageIndex(msgIdx);

      if (pct < 100) {
        rafRef.current = requestAnimationFrame(animate);
      } else if (!completedRef.current) {
        completedRef.current = true;
        onComplete?.();
      }
    };
    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [demoMode, duration, externalProgress, onComplete]);

  // Non-demo: fire onComplete when external progress hits 100 or when stage says ready
  useEffect(() => {
    if (externalProgress != null && externalProgress >= 50 && !completedRef.current) {
      // In real mode, we can dismiss loading once we have page 1 (progress ~50)
      completedRef.current = true;
      onComplete?.();
    }
  }, [externalProgress, onComplete]);

  // Calculate which ring of stars should be illuminated
  const getRingOpacity = (ring) => {
    // Ring 0 (outermost): illuminates at progress 0-15%
    // Ring 1: 15-30%, Ring 2: 30-50%, Ring 3: 50-70%, Ring 4: 70-85%
    const thresholds = [0, 15, 30, 50, 70];
    const endPoints = [15, 30, 50, 70, 85];
    if (progress < thresholds[ring]) return 0;
    if (progress >= endPoints[ring]) return 1;
    return (progress - thresholds[ring]) / (endPoints[ring] - thresholds[ring]);
  };

  // Moon glow intensity
  const moonGlow = progress >= 85
    ? 40 + ((progress - 85) / 15) * 40 // 40px → 80px
    : 40;
  const moonOpacity = progress >= 85
    ? 0.3 + ((progress - 85) / 15) * 0.5
    : 0.3;

  // All stars pulse gently after 85%
  const allPulse = progress >= 85;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 500,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'url("/creat-page-ui/loading_202603280304.png") center/cover no-repeat',
      animation: 'fadeIn 0.5s ease'
    }}>
      {/* Galaxy container */}
      <div style={{ position: 'relative', width: 400, height: 400 }}>
        {/* Stars in spiral pattern */}
        {stars.map(star => {
          const ringOpacity = getRingOpacity(star.ring);
          return (
            <div
              key={star.id}
              style={{
                position: 'absolute',
                left: `calc(50% + ${star.x}px)`,
                top: `calc(50% + ${star.y}px)`,
                width: star.size,
                height: star.size,
                borderRadius: '50%',
                background: '#FFF8E7',
                opacity: ringOpacity,
                transform: `scale(${ringOpacity})`,
                transition: `opacity 0.3s ease ${star.delay}s, transform 0.3s ease ${star.delay}s`,
                animation: allPulse ? `gentlePulse 3s ease-in-out infinite ${star.delay}s` : 'none',
                boxShadow: ringOpacity > 0.5 ? `0 0 ${star.size * 2}px rgba(255, 248, 231, 0.3)` : 'none'
              }}
            />
          );
        })}

        {/* Moon */}
        <div style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          width: 120,
          height: 120,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'filter 0.5s ease',
          filter: `drop-shadow(0 0 ${moonGlow}px rgba(255, 248, 231, ${moonOpacity})) drop-shadow(0 0 ${moonGlow * 2}px rgba(255, 248, 231, ${moonOpacity * 0.5}))`
        }}>
          <svg viewBox="0 0 24 24" width="100%" height="100%">
            <defs>
              <linearGradient id="moonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFF8E7" />
                <stop offset="100%" stopColor="#D4A854" />
              </linearGradient>
            </defs>
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="url(#moonGrad)"></path>
          </svg>
        </div>
      </div>

      {/* Loading text */}
      <div
        key={displayMessage}
        style={{
          fontFamily: "'Quicksand', sans-serif",
          fontWeight: 500,
          fontSize: '1.1rem',
          color: '#C4B99A',
          textAlign: 'center',
          padding: '0 40px',
          marginTop: 40,
          animation: 'fadeIn 0.5s ease'
        }}
      >
        {displayMessage}
      </div>

      {/* Subtle progress bar */}
      <div style={{
        width: 200,
        height: 2,
        background: 'rgba(255, 248, 231, 0.1)',
        borderRadius: 1,
        marginTop: 20,
        overflow: 'hidden'
      }}>
        <div style={{
          width: `${progress}%`,
          height: '100%',
          background: 'rgba(212, 168, 84, 0.5)',
          borderRadius: 1,
          transition: 'width 0.3s ease'
        }} />
      </div>
    </div>
  );
}
