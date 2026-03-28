import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { DemoProvider } from './hooks/useDemoMode';
import { StoryGenerationProvider } from './hooks/useStoryGeneration';
import LandingPage from './pages/LandingPage';
import AppShell from './pages/AppShell';
import StoryCreator from './pages/StoryCreator';
import StorybookReader from './pages/StorybookReader';
import LullabyPlayer from './pages/LullabyPlayer';
import DanceSongPlayer from './pages/DanceSongPlayer';
import ParentDashboard from './pages/ParentDashboard';
import TestPanel from './components/TestPanel';

import './styles/shared.css';
import './styles/bedtime.css';
import './styles/practice.css';

function TestPanelWrapper() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  if (params.get('test') !== 'true') return null;
  return <TestPanel />;
}

export default function App() {
  return (
    <DemoProvider>
      <StoryGenerationProvider>
        <BrowserRouter>
          <TestPanelWrapper />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/app" element={<AppShell />} />
            <Route path="/app/create" element={<StoryCreator />} />
            <Route path="/app/read/:bookId" element={<StorybookReader />} />
            <Route path="/app/practice/:bookId" element={<StorybookReader />} />
            <Route path="/app/lullaby/:id" element={<LullabyPlayer />} />
            <Route path="/app/dance/:id" element={<DanceSongPlayer />} />
            <Route path="/app/dashboard" element={<ParentDashboard />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </StoryGenerationProvider>
    </DemoProvider>
  );
}
