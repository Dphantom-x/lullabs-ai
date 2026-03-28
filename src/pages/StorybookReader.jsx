import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { usePageFlip } from '../hooks/usePageFlip';
import { useStoryGeneration } from '../hooks/useStoryGeneration';
import TopBar from '../components/TopBar';
import MultipleChoiceInteraction from '../components/MultipleChoiceInteraction';
import VoiceInteraction from '../components/VoiceInteraction';
import GeminiLiveButton from '../components/GeminiLiveButton';
import Confetti from '../components/Confetti';
import { demoBedtimeStory, demoPracticeLesson, DEMO_CHILD } from '../data/demo';
import { practiceStory } from '../data/practiceStoryData';

// Renders a single bedtime page based on its layout type
function BedtimePage({ page, pageIndex, illustrationUrl, totalPages }) {
  const layout = page.layout || 'fullBleedOverlay';
  const pageNum = <span className="page-num">{pageIndex + 1}</span>;

  // Illustration: either a real image URL or a shimmer placeholder
  const hasIllustration = !!illustrationUrl;
  const illustrationStyle = hasIllustration
    ? { backgroundImage: `url("${illustrationUrl}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : {};
  const placeholderGradient = 'linear-gradient(135deg, #1A2240, #2D2B55)';

  if (layout === 'vignetteCaption') {
    return (
      <div className="page-vignette" style={{ position: 'relative' }}>
        {hasIllustration ? (
          <img className="illustration" src={illustrationUrl} alt="" />
        ) : (
          <div className={`illustration-placeholder ${!hasIllustration ? 'illustration-shimmer' : ''}`}>
            {page.illustrationEmoji || '📖'}
          </div>
        )}
        <div className="caption">{page.text}</div>
        {pageNum}
      </div>
    );
  }

  if (layout === 'fullBleedNoText') {
    return (
      <div className="page-fullbleed-notext">
        {hasIllustration ? (
          <div className="illustration" style={illustrationStyle} />
        ) : (
          <div className={`illustration-placeholder ${!hasIllustration ? 'illustration-shimmer' : ''}`} style={{ background: placeholderGradient }}>
            {page.illustrationEmoji || '📖'}
          </div>
        )}
        {/* Show text as subtle overlay if Director included it despite layout name */}
        {page.text && (
          <div className="text-overlay" data-position="bottomLeft" style={{
            color: '#FFF8E7', fontSize: '0.9rem', opacity: 0.85
          }}>
            {page.text}
          </div>
        )}
        {pageNum}
      </div>
    );
  }

  if (layout === 'minimalText') {
    return (
      <div className="page-minimal" style={hasIllustration ? {
        backgroundImage: `linear-gradient(rgba(11,18,38,0.7), rgba(11,18,38,0.85)), url("${illustrationUrl}")`,
        backgroundSize: 'cover', backgroundPosition: 'center'
      } : undefined}>
        <div className="text">{page.text}</div>
        {pageNum}
      </div>
    );
  }

  // Default: fullBleedOverlay
  const textPosition = page.textPosition || 'bottomLeft';
  const textColor = page.textColor || '#FFF8E7';

  return (
    <div className="page-fullbleed-overlay">
      {hasIllustration ? (
        <div className="illustration" style={illustrationStyle} />
      ) : (
        <div className={`illustration-placeholder ${!hasIllustration ? 'illustration-shimmer' : ''}`} style={{ background: placeholderGradient }}>
          {page.illustrationEmoji || '📖'}
        </div>
      )}
      {page.text && (
        <div className="text-overlay" data-position={textPosition} style={{ color: textColor }}>
          {page.text}
        </div>
      )}
      {pageNum}
    </div>
  );
}

export default function StorybookReader() {
  const { bookId } = useParams();
  const navigate = useNavigate();
  const storyGen = useStoryGeneration();

  // Determine which book to show
  const isPractice = bookId?.startsWith('pr-') || bookId === 'demo-practice-1' || bookId === 'practice-drwhen-1';

  // For bedtime: use generated story if available, otherwise demo
  let book;
  if (bookId === 'practice-drwhen-1') {
    book = practiceStory;
  } else if (isPractice) {
    book = demoPracticeLesson;
  } else if (storyGen?.storyData && !storyGen.isDemoStory) {
    // Real generated story
    book = storyGen.storyData;
  } else if (storyGen?.storyData && storyGen.isDemoStory) {
    book = storyGen.storyData;
  } else {
    book = demoBedtimeStory;
  }

  const pages = book.pages || [];

  const {
    currentPage,
    nextPage,
    prevPage,
    onTouchStart,
    onTouchEnd,
    onKeyDown,
    totalPages
  } = usePageFlip(pages.length);

  const [interactionComplete, setInteractionComplete] = useState({});
  const [score, setScore] = useState(0);
  const [totalQuestions] = useState(
    pages.filter(p => p.hasInteraction).length
  );
  const [showConfetti, setShowConfetti] = useState(false);

  const page = pages[currentPage];
  // New practice stories (Dr. When) use GeminiLiveButton instead of blocking interactions
  const isNewPractice = bookId === 'practice-drwhen-1';
  const needsInteraction = !isNewPractice && page?.hasInteraction && !interactionComplete[currentPage];

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onKeyDown]);

  const handleInteractionCorrect = useCallback(() => {
    setInteractionComplete(prev => ({ ...prev, [currentPage]: true }));
    setScore(prev => prev + 1);
    setShowConfetti(true);
    setTimeout(() => {
      setShowConfetti(false);
      setTimeout(() => nextPage(), 500);
    }, 1500);
  }, [currentPage, nextPage]);

  const handlePageClick = useCallback((e) => {
    if (needsInteraction) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x > rect.width / 2) {
      nextPage();
    } else if (!isPractice) {
      // Only allow going back in bedtime mode, not practice
      prevPage();
    }
  }, [needsInteraction, nextPage, prevPage, isPractice]);

  if (!page) return null;

  // Get illustration URL for current page (from generation context or null)
  const getIllustrationForPage = (idx) => {
    if (storyGen?.getIllustration) {
      return storyGen.getIllustration(idx);
    }
    // Demo mode: pages have no real illustrations, use emoji placeholders
    return null;
  };

  // Lullaby data: from generation context or from demo book
  const lullabyData = storyGen?.lullaby || book.lullaby;

  // ========== CELEBRATION PAGE (practice mode) ==========
  if (page.isCelebration) {
    return (
      <div className="storybook-reader" data-theme="practice">
        <div className="celebration-screen" style={{ height: '100%', background: 'linear-gradient(135deg, #FFF9F0, #FFF3E0)' }}>
          <Confetti count={80} />
          <div className="trophy">🏆</div>
          <div className="score" style={{ color: '#2D2B55' }}>
            Amazing job, {DEMO_CHILD.name}!
          </div>
          <div className="score" style={{ color: '#FF6B6B', fontSize: '1.5rem' }}>
            You got {score} out of {totalQuestions}!
          </div>
          <div className="message" style={{ color: '#5A5780' }}>
            You're a Time Master! ⏰
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%', maxWidth: 300 }}>
            <button
              className="btn-primary"
              onClick={() => navigate(`/app/dance/${book.danceSong?.id || 'dance-demo-1'}`)}
              style={{ background: '#FF6B6B' }}
            >
              Ready to Dance? 💃
            </button>
            <button
              className="btn-secondary"
              onClick={() => navigate('/app')}
              style={{ background: 'white', color: '#2D2B55' }}
            >
              Back to Library
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ========== "THE END" PAGE (bedtime mode) ==========
  if (page.isLastPage && !isPractice) {
    return (
      <div className="storybook-reader" data-theme="bedtime">
        <TopBar
          title={book.title}
          pageInfo={`${currentPage + 1} of ${totalPages}`}
          onBack={() => navigate('/app')}
        />
        <div className="the-end-page">
          <div className="flourish">~ ~ ~</div>
          <h2>The End</h2>
          <div className="end-moon">🌙</div>

          {page.text && (
            <p style={{
              fontFamily: 'Lora, serif',
              fontSize: '1rem',
              color: '#C4B99A',
              maxWidth: 400,
              lineHeight: 1.7,
              marginBottom: 32,
              textAlign: 'center'
            }}>
              {page.text}
            </p>
          )}

          <button
            className="btn-primary"
            onClick={() => {
              const lid = lullabyData?.id || 'lullaby-demo-1';
              navigate(`/app/lullaby/${lid}`);
            }}
            style={{ marginBottom: 16 }}
          >
            Play {DEMO_CHILD.name}'s Lullaby 🎵
          </button>
          <button
            className="btn-secondary"
            onClick={() => navigate('/app')}
          >
            Back to Library
          </button>
        </div>
      </div>
    );
  }

  // Auto-narrate practice narrative pages
  useEffect(() => {
    if (!isPractice || !page?.narration || page.isCelebration) return;
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(page.narration);
    utt.rate = 0.85;
    utt.pitch = 1.1;
    utt.lang = 'en-US';
    window.speechSynthesis.speak(utt);
    return () => window.speechSynthesis.cancel();
  }, [isPractice, currentPage, page?.narration, needsInteraction, page?.isCelebration]);

  // ========== PRACTICE MODE PAGES ==========
  // No page blocking, no VoiceInteraction. Just text + illustration + GeminiLiveButton.
  // Forward-only navigation (back is disabled in handlePageClick).
  if (isPractice) {
    return (
      <div
        className="storybook-reader"
        data-theme="practice"
        style={{ background: 'linear-gradient(180deg, #FFF9F0, #FFF3E0)' }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onClick={handlePageClick}
      >
        {showConfetti && <Confetti count={60} />}
        <TopBar
          title={book.title}
          pageInfo={`${currentPage + 1} of ${totalPages}`}
          onBack={() => navigate('/app')}
        />
        <div className="story-page">
          <div className="page-illustration">
            {page.illustration ? (
              <img
                src={page.illustration}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 12 }}
                onError={(e) => { e.target.style.display = 'none'; if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex'; }}
              />
            ) : null}
            <div className="illustration-placeholder" style={{
              background: 'linear-gradient(135deg, #E8F5FE, #F0E6FF)',
              display: page.illustration ? 'none' : 'flex'
            }}>
              {page.illustrationEmoji || '📖'}
            </div>
          </div>
          <div className="page-text-panel" style={{ background: 'rgba(255, 249, 240, 0.95)' }}>
            <p className="page-text" style={{ color: '#2D2B55', fontSize: page.hasInteraction ? '1.15rem' : '1rem', fontWeight: page.hasInteraction ? 600 : 400 }}>
              {page.text}
            </p>
            <span className="page-number" style={{ color: '#8A87A8' }}>
              {currentPage + 1}
            </span>
          </div>
        </div>

        {/* Forward-only navigation hint */}
        <div style={{
          position: 'absolute', bottom: 16, left: 0, right: 0,
          textAlign: 'center', fontSize: '0.75rem', color: '#8A87A8', opacity: 0.6, pointerEvents: 'none'
        }}>
          Tap right side to continue →
        </div>

        {/* Gemini Live hold-to-talk button — always visible in practice mode */}
        <GeminiLiveButton
          agentContext={page.agentContext || null}
          storyTitle={book.title}
        />
      </div>
    );
  }

  // ========== BEDTIME MODE PAGES — 4 LAYOUT TYPES ==========
  const warmth = Math.min(currentPage / pages.length, 1);
  const bgStyle = {
    background: `linear-gradient(180deg, hsl(${225 - warmth * 10}, ${40 + warmth * 10}%, ${7 + warmth * 3}%), hsl(${225 - warmth * 10}, ${35 + warmth * 10}%, ${12 + warmth * 3}%))`
  };

  return (
    <div
      className="storybook-reader"
      data-theme="bedtime"
      style={bgStyle}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onClick={handlePageClick}
    >
      <TopBar
        title={book.title}
        pageInfo={`${currentPage + 1} of ${totalPages}`}
        onBack={() => navigate('/app')}
      />

      <BedtimePage
        page={page}
        pageIndex={currentPage}
        illustrationUrl={getIllustrationForPage(currentPage)}
        totalPages={totalPages}
      />

      {!needsInteraction && (
        <div style={{
          position: 'absolute', bottom: 16, left: 0, right: 0,
          textAlign: 'center', fontSize: '0.75rem', color: '#7A7462', opacity: 0.6, pointerEvents: 'none'
        }}>
          {currentPage === 0 ? 'Tap right side to continue →' : '← Tap to navigate →'}
        </div>
      )}
    </div>
  );
}
