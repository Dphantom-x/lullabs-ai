import { useState, useEffect } from 'react';

export default function MovementPrompt({ movements, currentTime }) {
  const [currentMovement, setCurrentMovement] = useState(null);
  const [key, setKey] = useState(0);

  useEffect(() => {
    const active = [...movements].reverse().find(m => currentTime >= m.startTime);
    if (active && active !== currentMovement) {
      setCurrentMovement(active);
      setKey(prev => prev + 1);
    }
  }, [currentTime, movements, currentMovement]);

  if (!currentMovement) return null;

  return (
    <div key={key}>
      <div className="movement-emoji">{currentMovement.emoji}</div>
      <div className="movement-prompt">{currentMovement.text}</div>
    </div>
  );
}
