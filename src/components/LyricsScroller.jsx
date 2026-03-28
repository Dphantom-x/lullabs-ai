import { useRef, useEffect } from 'react';

export default function LyricsScroller({ lyrics, currentTime }) {
  const containerRef = useRef(null);

  const activeIndex = lyrics.reduce((acc, lyric, i) => {
    if (currentTime >= lyric.startTime) return i;
    return acc;
  }, 0);

  useEffect(() => {
    if (!containerRef.current) return;
    const activeEl = containerRef.current.querySelector('.lyric-line.active');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeIndex]);

  return (
    <div className="lyrics-container" ref={containerRef}>
      {lyrics.map((lyric, i) => (
        <div
          key={i}
          className={`lyric-line ${i === activeIndex ? 'active' : ''}`}
        >
          {lyric.line || '\u00A0'}
        </div>
      ))}
    </div>
  );
}
