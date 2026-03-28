import { useState, useEffect, useRef } from 'react';

export default function TopBar({ title, pageInfo, onBack }) {
  const [visible, setVisible] = useState(false);
  const timerRef = useRef(null);

  const show = () => {
    setVisible(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setVisible(false), 3000);
  };

  useEffect(() => {
    const handleClick = (e) => {
      if (e.clientY < 60) show();
    };
    window.addEventListener('click', handleClick);
    return () => {
      window.removeEventListener('click', handleClick);
      clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div className={`top-bar ${visible ? 'visible' : ''}`}>
      <button className="back-btn" onClick={onBack}>←</button>
      <span className="title">{title}</span>
      <span className="page-count">{pageInfo}</span>
    </div>
  );
}
