import { useMemo } from 'react';

const COLORS = ['#FF6B6B', '#FFE66D', '#4ECDC4', '#95E08E', '#FF9F43', '#A78BFA', '#FF69B4'];

export default function Confetti({ count = 50 }) {
  const pieces = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      delay: `${Math.random() * 2}s`,
      duration: `${2 + Math.random() * 3}s`,
      rotation: `${Math.random() * 360}deg`,
      size: 6 + Math.random() * 8,
      shape: Math.random() > 0.5 ? 'circle' : 'square'
    }));
  }, [count]);

  return (
    <div className="confetti-container">
      {pieces.map(p => (
        <div
          key={p.id}
          className="confetti-piece"
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            borderRadius: p.shape === 'circle' ? '50%' : '2px',
            '--delay': p.delay,
            '--duration': p.duration
          }}
        />
      ))}
    </div>
  );
}
