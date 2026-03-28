import { useState } from 'react';

export default function MultipleChoiceInteraction({ question, options, correctAnswer, hint, onCorrect }) {
  const [selected, setSelected] = useState(null);
  const [state, setState] = useState('idle'); // idle | correct | incorrect

  const handleSelect = (option) => {
    if (state === 'correct') return;
    setSelected(option);

    if (option === correctAnswer) {
      setState('correct');
      setTimeout(() => onCorrect?.(), 1200);
    } else {
      setState('incorrect');
      setTimeout(() => {
        setState('idle');
        setSelected(null);
      }, 1500);
    }
  };

  return (
    <div className="interaction-overlay">
      <div className="interaction-question">{question}</div>

      {state === 'correct' && (
        <div style={{ textAlign: 'center', marginBottom: 16, animation: 'celebrate 0.5s ease' }}>
          <span style={{ fontSize: '2rem' }}>🎉</span>
          <span style={{ marginLeft: 8, fontWeight: 700, color: '#22C55E', fontSize: '1.2rem' }}>Amazing!</span>
        </div>
      )}

      {state === 'incorrect' && (
        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Try again! {hint}</span>
        </div>
      )}

      <div className="choice-grid" style={options.length === 3 ? { gridTemplateColumns: '1fr', maxWidth: 320, margin: '0 auto' } : {}}>
        {options.map((option) => (
          <button
            key={option}
            className={`choice-btn ${
              selected === option
                ? option === correctAnswer ? 'correct' : 'incorrect'
                : ''
            }`}
            onClick={() => handleSelect(option)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
