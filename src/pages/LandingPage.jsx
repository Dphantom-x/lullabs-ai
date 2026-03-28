import { useNavigate, useLocation } from 'react-router-dom';
import { useDemoMode } from '../hooks/useDemoMode';
import { testApiConnection } from '../engine/testConnection';
import { useState } from 'react';

export default function LandingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { handleLogoTap } = useDemoMode();
  const showTest = new URLSearchParams(location.search).get('test') === 'true';
  const [testResult, setTestResult] = useState(null);

  return (
    <div className="landing-page">
      <div className="landing-hero">
        <div className="logo" onClick={handleLogoTap}>Lullabs</div>
        <p className="tagline">Turn today's lessons into tonight's adventures</p>
        <button className="btn-primary" onClick={() => navigate('/app')} style={{ fontSize: '1.1rem', padding: '16px 40px' }}>
          Open App
        </button>
      </div>

      <div className="landing-features">
        <div className="feature-card">
          <div className="feature-icon">🌙</div>
          <h3>Bedtime Stories</h3>
          <p>Upload your child's schoolwork and we'll weave it into a personalized illustrated storybook — complete with their own drawings as characters.</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">☀️</div>
          <h3>Practice Mode</h3>
          <p>Interactive voice-powered lessons where kids practice skills through Dora-style adventures, ending with a celebratory dance party!</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">🎵</div>
          <h3>AI Lullabies</h3>
          <p>Every bedtime story ends with a unique lullaby that references the story — with lyrics that fade to silence as your child drifts off.</p>
        </div>
      </div>

      <div className="landing-stats">
        <div className="stat-card">
          <div className="stat-number">67%</div>
          <div className="stat-label">of new information forgotten within 24 hours without review</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">10-20%</div>
          <div className="stat-label">better retention when reviewing before sleep</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">9x</div>
          <div className="stat-label">enrichment spending gap between high and low-income families</div>
        </div>
      </div>

      <div className="landing-waitlist">
        <h2>Join the Waitlist</h2>
        <div className="waitlist-form">
          <input type="email" placeholder="Enter your email" />
          <button className="btn-primary">Join</button>
        </div>
      </div>

      {/* Hidden test button — visible only with ?test=true */}
      {showTest && (
        <div style={{ textAlign: 'center', padding: '20px 24px' }}>
          <button
            onClick={async () => {
              setTestResult('Testing...');
              const res = await testApiConnection();
              setTestResult(JSON.stringify(res, null, 2));
            }}
            style={{
              background: '#2D2B55', color: '#FFF8E7', padding: '10px 24px',
              borderRadius: 8, border: '1px solid #D4A854', cursor: 'pointer', fontSize: '0.85rem'
            }}
          >
            Test API Connection
          </button>
          {testResult && (
            <pre style={{ marginTop: 12, fontSize: '0.75rem', color: '#C4B99A', textAlign: 'left', maxWidth: 400, margin: '12px auto', whiteSpace: 'pre-wrap' }}>
              {testResult}
            </pre>
          )}
        </div>
      )}

      <div className="landing-footer">
        <div className="built-with">
          Built with Google Gemini, ADK, and Lyria
        </div>
        <div className="social-links">
          <a href="https://instagram.com" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        </div>
      </div>
    </div>
  );
}
