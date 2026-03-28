import { useNavigate } from 'react-router-dom';
import nycData from '../data/nycOpenData.json';
import { DEMO_CHILD } from '../data/demo';

function StatCard({ label, value, trend }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.06)',
      borderRadius: 16,
      padding: '20px 16px',
      textAlign: 'center',
      flex: '1 1 0',
      minWidth: 120
    }}>
      <div style={{ fontSize: '2rem', fontWeight: 700, color: '#FDE68A', fontFamily: 'Quicksand, sans-serif' }}>
        {value}{trend && <span style={{ fontSize: '0.9rem', color: '#22C55E', marginLeft: 4 }}>{trend}</span>}
      </div>
      <div style={{ fontSize: '0.8rem', color: '#9CA3AF', marginTop: 6, fontFamily: 'Nunito, sans-serif' }}>{label}</div>
    </div>
  );
}

function BarChart({ label, value, max, color, suffix }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: '0.85rem', color: '#E5E7EB', fontFamily: 'Nunito, sans-serif' }}>{label}</span>
        <span style={{ fontSize: '0.85rem', color: color, fontWeight: 700, fontFamily: 'Quicksand, sans-serif' }}>{value}{suffix || '%'}</span>
      </div>
      <div style={{ height: 10, background: 'rgba(255,255,255,0.1)', borderRadius: 5, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 5, transition: 'width 1s ease' }} />
      </div>
    </div>
  );
}

function SubjectProgress({ subject, pct, color, topics }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#F3F4F6', fontFamily: 'Quicksand, sans-serif' }}>{subject}</span>
        <span style={{ fontSize: '0.85rem', fontWeight: 700, color, fontFamily: 'Quicksand, sans-serif' }}>{pct}%</span>
      </div>
      <div style={{ height: 8, background: 'rgba(255,255,255,0.1)', borderRadius: 4, overflow: 'hidden', marginBottom: 4 }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 1s ease' }} />
      </div>
      <div style={{ fontSize: '0.75rem', color: '#9CA3AF', fontFamily: 'Nunito, sans-serif' }}>{topics}</div>
    </div>
  );
}

const recentActivity = [
  { title: 'The Knight and the Clock Tower', date: 'Mar 27', type: 'Bedtime Story', emoji: '🏰' },
  { title: 'Dr. When: Time Travelers', date: 'Mar 27', type: 'Practice Lesson', emoji: '🕐' },
  { title: 'The Forest Fairy\'s Clean Adventure', date: 'Mar 26', type: 'Bedtime Story', emoji: '🧚' },
  { title: 'Letter Sounds Safari', date: 'Mar 25', type: 'Practice Lesson', emoji: '🦁' },
  { title: 'The Pirate\'s Counting Treasure', date: 'Mar 24', type: 'Bedtime Story', emoji: '🏴‍☠️' },
];

export default function ParentDashboard() {
  const navigate = useNavigate();
  const d7 = nycData.districts.district_7_bronx;
  const d2 = nycData.districts.district_2_manhattan;
  const citywide = nycData.citywide;

  const emmamath = 72;
  const emmareading = 65;

  const sectionStyle = {
    background: 'rgba(255,255,255,0.04)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  };
  const sectionTitle = {
    fontFamily: 'Quicksand, sans-serif',
    fontWeight: 700,
    fontSize: '1.1rem',
    color: '#FDE68A',
    marginBottom: 16,
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(180deg, #1C2333 0%, #0B1226 100%)',
      padding: '0 0 40px 0',
      fontFamily: 'Nunito, sans-serif',
    }}>
      {/* Header */}
      <div style={{
        background: '#543A2A',
        padding: '16px 20px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: 16,
      }}>
        <button
          onClick={() => navigate('/app')}
          style={{
            background: 'none', border: 'none', color: '#FDF0D5', fontSize: '1.5rem', cursor: 'pointer',
            padding: '4px 8px', lineHeight: 1
          }}
        >
          &larr;
        </button>
        <div style={{
          width: 48, height: 48, borderRadius: '50%',
          background: 'linear-gradient(135deg, #9B8EC4, #D4A854)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.4rem', fontWeight: 700, color: 'white',
          fontFamily: 'Quicksand, sans-serif'
        }}>
          {DEMO_CHILD.avatar}
        </div>
        <div>
          <div style={{ fontFamily: 'Quicksand, sans-serif', fontWeight: 700, fontSize: '1.2rem', color: '#FDF0D5' }}>
            {DEMO_CHILD.name}'s Progress
          </div>
          <div style={{ fontSize: '0.85rem', color: '#C4B99A' }}>
            {DEMO_CHILD.grade} &middot; District 7 — South Bronx
          </div>
        </div>
      </div>

      <div style={{ padding: '20px 16px 0' }}>
        {/* Progress Overview */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
          <StatCard label="Books Read" value="14" trend="&#9650;" />
          <StatCard label="Practice Sessions" value="23" />
          <StatCard label="Reading Time" value="4.2h" />
          <StatCard label="Streak" value="5d" trend="&#128293;" />
        </div>

        {/* Community Benchmarks — Math */}
        <div style={sectionStyle}>
          <div style={sectionTitle}>Math Benchmarks — NYC Open Data</div>
          <BarChart label={`${DEMO_CHILD.name}'s Math Practice`} value={emmamath} max={100} color="#22C55E" />
          <BarChart label="District 2 (Manhattan)" value={d2.k2_math_above_median_pct} max={100} color="#60A5FA" />
          <BarChart label="Citywide Average" value={citywide.k2_math_above_median_pct} max={100} color="#FBBF24" />
          <BarChart label="District 7 (South Bronx)" value={d7.k2_math_above_median_pct} max={100} color="#F87171" />
          <div style={{
            marginTop: 14, padding: '12px 14px', background: 'rgba(34,197,94,0.1)',
            borderRadius: 10, borderLeft: '3px solid #22C55E',
            fontSize: '0.85rem', color: '#BBF7D0', lineHeight: 1.5
          }}>
            {DEMO_CHILD.name} is outperforming her district average by <strong>{emmamath - d7.k2_math_above_median_pct} percentage points</strong> in math practice — keep going!
          </div>
        </div>

        {/* Community Benchmarks — Reading */}
        <div style={sectionStyle}>
          <div style={sectionTitle}>Reading Benchmarks — NYC Open Data</div>
          <BarChart label={`${DEMO_CHILD.name}'s Reading Practice`} value={emmareading} max={100} color="#22C55E" />
          <BarChart label="District 2 (Manhattan)" value={d2.k2_reading_above_median_pct} max={100} color="#60A5FA" />
          <BarChart label="Citywide Average" value={citywide.k2_reading_above_median_pct} max={100} color="#FBBF24" />
          <BarChart label="District 7 (South Bronx)" value={d7.k2_reading_above_median_pct} max={100} color="#F87171" />
          <div style={{
            marginTop: 14, padding: '12px 14px', background: 'rgba(34,197,94,0.1)',
            borderRadius: 10, borderLeft: '3px solid #22C55E',
            fontSize: '0.85rem', color: '#BBF7D0', lineHeight: 1.5
          }}>
            {DEMO_CHILD.name} is outperforming her district average by <strong>{emmareading - d7.k2_reading_above_median_pct} percentage points</strong> in reading — incredible growth!
          </div>
        </div>

        {/* Equity Gap Callout */}
        <div style={{
          ...sectionStyle,
          background: 'rgba(251,191,36,0.08)',
          borderLeft: '3px solid #FBBF24',
        }}>
          <div style={{ fontSize: '0.9rem', color: '#FDE68A', fontWeight: 700, marginBottom: 6, fontFamily: 'Quicksand, sans-serif' }}>
            The Equity Gap
          </div>
          <div style={{ fontSize: '0.85rem', color: '#D1D5DB', lineHeight: 1.6 }}>
            {nycData.equityGap.description}. {nycData.tutoringCosts.description}.
          </div>
          <div style={{ fontSize: '0.75rem', color: '#9CA3AF', marginTop: 8 }}>
            Source: {nycData.source} &middot; {nycData.sleepScience.source}
          </div>
        </div>

        {/* Subjects Studied */}
        <div style={sectionStyle}>
          <div style={sectionTitle}>Subjects Studied</div>
          <SubjectProgress subject="Math" pct={72} color="#22C55E" topics="Telling Time &#10003;, Counting &#10003;, Shapes (in progress)" />
          <SubjectProgress subject="Reading" pct={65} color="#60A5FA" topics="Letter Sounds &#10003;, Sight Words &#10003;, Phonics (in progress)" />
          <SubjectProgress subject="Science" pct={45} color="#A78BFA" topics="Plants &#10003;, Weather (in progress)" />
          <SubjectProgress subject="Life Skills" pct={88} color="#FB923C" topics="Handwashing &#10003;, Hygiene &#10003;, Healthy Eating &#10003;" />
        </div>

        {/* Recent Activity */}
        <div style={sectionStyle}>
          <div style={sectionTitle}>Recent Activity</div>
          {recentActivity.map((item, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '10px 0',
              borderBottom: i < recentActivity.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none'
            }}>
              <div style={{ fontSize: '1.5rem', width: 36, textAlign: 'center' }}>{item.emoji}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '0.9rem', color: '#E5E7EB', fontWeight: 600 }}>{item.title}</div>
                <div style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{item.type}</div>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#9CA3AF' }}>{item.date}</div>
            </div>
          ))}
        </div>

        {/* Data Source Footer */}
        <div style={{
          textAlign: 'center', fontSize: '0.7rem', color: '#6B7280',
          padding: '10px 0 20px', lineHeight: 1.5
        }}>
          Community benchmark data from NYC Open Data ({nycData.openDataUrl})<br />
          {nycData.source} &middot; Last updated {nycData.lastUpdated}
        </div>
      </div>
    </div>
  );
}
