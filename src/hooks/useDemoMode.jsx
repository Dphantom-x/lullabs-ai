import { createContext, useContext, useState, useCallback } from 'react';

const DemoContext = createContext(null);

export function DemoProvider({ children }) {
  const params = new URLSearchParams(window.location.search);
  const [isDemoMode, setIsDemoMode] = useState(params.get('demo') === 'true' || true); // default true for hackathon
  const [tapCount, setTapCount] = useState(0);

  const handleLogoTap = useCallback(() => {
    setTapCount(prev => {
      const next = prev + 1;
      if (next >= 3) {
        setIsDemoMode(d => !d);
        return 0;
      }
      return next;
    });
  }, []);

  return (
    <DemoContext.Provider value={{ isDemoMode, setIsDemoMode, handleLogoTap }}>
      {children}
    </DemoContext.Provider>
  );
}

export function useDemoMode() {
  return useContext(DemoContext);
}
