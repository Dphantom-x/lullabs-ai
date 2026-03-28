import { useDemoMode } from '../hooks/useDemoMode';

export default function TabBar({ activeTab, onTabChange }) {
  const { handleLogoTap } = useDemoMode();

  return (
    <div className="tab-bar-container">
      {/* OS Status Bar removed permanently as requested */}

      <div className="tab-toggle-wrapper">
        <div className="tab-pill-container">
          <button
            className={`tab-btn ${activeTab === 'bedtime' ? 'active' : ''}`}
            onClick={() => onTabChange('bedtime')}
          >
            <span style={{ fontSize: '1.2rem', marginRight: '6px' }}>🌙</span>
            Bedtime Stories
          </button>
          
          <button
            className={`tab-btn ${activeTab === 'practice' ? 'active' : ''}`}
            onClick={() => onTabChange('practice')}
          >
            <span style={{ fontSize: '1.2rem', marginRight: '6px' }}>⚙️</span>
            Practice Mode
          </button>
        </div>
      </div>
      
      {/* Adding custom styling locally for the toggle since it's just shared here */}
      <style>{`
        .tab-bar-container {
          background: #543A2A; /* Warm brown from mockup */
          padding-top: 10px;
          padding-bottom: 20px;
        }
        .tab-toggle-wrapper {
          display: flex;
          justify-content: center;
          margin-top: 12px;
        }
        .tab-pill-container {
          display: inline-flex;
          background: transparent;
          border-radius: 50px;
          padding: 4px;
          border: 1px solid #FDF0D5;
        }
        .tab-btn {
          padding: 8px 16px;
          border-radius: 50px;
          font-family: 'Quicksand', sans-serif;
          font-weight: 600;
          font-size: 0.95rem;
          color: #FDF0D5;
          background: transparent;
          display: flex;
          align-items: center;
          transition: all 0.2s ease;
        }
        .tab-btn.active {
          background: #FDF0D5;
          color: #4A3A2A;
        }
      `}</style>
    </div>
  );
}
