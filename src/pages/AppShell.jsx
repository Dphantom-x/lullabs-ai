import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import TabBar from '../components/TabBar';
import LullabyLibrary from './LullabyLibrary';
import PracticeLibrary from './PracticeLibrary';

export default function AppShell() {
  const [activeTab, setActiveTab] = useState('bedtime');
  const navigate = useNavigate();

  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };

  return (
    <div className="app-container" data-theme={activeTab}>
      {/* Only show the TabBar on Bedtime view, as Practice has its own full-bleed header */}
      {activeTab === 'bedtime' && (
        <TabBar activeTab={activeTab} onTabChange={handleTabChange} />
      )}

      {/* Pages contain their own distinct bottom navigation and rendering logic now */}
      <div className="page-transition" key={activeTab}>
        {activeTab === 'bedtime' ? (
          <LullabyLibrary />
        ) : (
          <PracticeLibrary />
        )}
      </div>
      
      {/* 
        NOTE: Navigating between modes: 
        Practice Mockup didn't show a toggle back to Bedtime. 
        In a real app, clicking 'Home' might return to a root or toggle mode.
        We'll just map the Home button inside PracticeLibrary to toggle back to 'bedtime' to keep it usable!
      */}
      {activeTab === 'practice' && (
        <style>{`
          /* Hack to make Home button in practice navigate back to bedtime for demo purposes */
          .practice-bottom-nav .nav-pill:first-child { cursor: pointer; }
        `}</style>
      )}
      {activeTab === 'practice' && (
        <div 
          style={{ position: 'fixed', bottom: '15px', left: '20px', width: '100px', height: '50px', zIndex: 9999, cursor: 'pointer' }}
          onClick={() => setActiveTab('bedtime')}
        ></div>
      )}
    </div>
  );
}
