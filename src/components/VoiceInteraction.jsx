import { useState, useRef, useCallback, useEffect } from 'react';
import { geminiCall, GEMINI_TEXT_MODEL } from '../engine/apiConfig';

// ========== Speech utilities ==========
function speak(text) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window) || !text) { resolve(); return; }
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = 0.85;
    utt.pitch = 1.1;
    utt.lang = 'en-US';
    utt.onend = resolve;
    utt.onerror = resolve;
    window.speechSynthesis.speak(utt);
  });
}

function listen(timeoutMs = 5000) {
  return new Promise((resolve) => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { resolve({ transcript: null, error: 'not-supported' }); return; }
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';
    let settled = false;
    const done = (r) => { if (!settled) { settled = true; resolve(r); } };
    const timer = setTimeout(() => { rec.stop(); done({ transcript: null, error: 'timeout' }); }, timeoutMs);
    rec.onresult = (e) => { clearTimeout(timer); done({ transcript: e.results[0][0].transcript.toLowerCase().trim(), error: null }); };
    rec.onerror = (e) => { clearTimeout(timer); done({ transcript: null, error: e.error }); };
    rec.onend = () => { clearTimeout(timer); if (!settled) done({ transcript: null, error: 'ended' }); };
    rec.start();
  });
}

function matchesAnswer(transcript, correctAnswer, acceptableAnswers) {
  if (!transcript) return false;
  const all = [correctAnswer, ...(acceptableAnswers || [])].map(a => a.toLowerCase().trim());
  const input = transcript.toLowerCase().trim();
  return all.some(a => input.includes(a) || a.includes(input));
}

// ========== Help Agent (Gemini tutor chat) ==========
function HelpAgent({ question, correctAnswer, topic, onClose }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatRef = useRef(null);

  const SYSTEM = `You are a friendly, warm tutor helping a child aged 5-8 learn about ${topic}.
The current question is: "${question}". The correct answer is: "${correctAnswer}".
RULES:
- NEVER give the answer directly. Guide with sub-questions.
- Use simple language. Be encouraging and patient.
- Answer relevant sub-questions helpfully ("what does the little hand mean?").
- Off-topic questions get: "Great question! But let's focus on our lesson right now!"
- Keep responses to 1-2 short sentences.`;

  const send = useCallback(async (text) => {
    if (!text.trim()) return;
    const userMsg = { role: 'user', text: text.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const history = [...messages, userMsg];
      const contents = history.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] }));
      const result = await geminiCall(GEMINI_TEXT_MODEL, {
        contents,
        systemInstruction: { parts: [{ text: SYSTEM }] },
        generationConfig: { temperature: 0.7, maxOutputTokens: 150 }
      });
      const reply = result.candidates?.[0]?.content?.parts?.[0]?.text || "Hmm, let me think...";
      setMessages(prev => [...prev, { role: 'model', text: reply }]);
      speak(reply);
    } catch {
      setMessages(prev => [...prev, { role: 'model', text: "Oops, I had trouble thinking. Try again!" }]);
    }
    setLoading(false);
  }, [messages, SYSTEM]);

  useEffect(() => { if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight; }, [messages]);
  useEffect(() => {
    const g = "Hi! I'm here to help. What part are you stuck on?";
    setMessages([{ role: 'model', text: g }]);
    speak(g);
  }, []);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: 500, maxHeight: '70vh', background: 'white', borderRadius: '20px 20px 0 0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', background: '#FF6B6B', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'Quicksand, sans-serif', fontWeight: 700 }}>
          <span>Ask for Help</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'white', fontSize: '1.3rem', cursor: 'pointer' }}>✕</button>
        </div>
        <div ref={chatRef} style={{ flex: 1, overflow: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {messages.map((m, i) => (
            <div key={i} style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              background: m.role === 'user' ? '#4ECDC4' : '#F0F0F0',
              color: m.role === 'user' ? 'white' : '#333',
              padding: '10px 14px', borderRadius: 16, maxWidth: '80%',
              fontSize: '0.95rem', fontFamily: 'Nunito, sans-serif', lineHeight: 1.4
            }}>{m.text}</div>
          ))}
          {loading && <div style={{ color: '#999', fontSize: '0.85rem' }}>Thinking...</div>}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} style={{ display: 'flex', gap: 8, padding: '12px 16px', borderTop: '1px solid #eee' }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask me anything about the lesson..." disabled={loading}
            style={{ flex: 1, padding: '10px 14px', borderRadius: 20, border: '2px solid #4ECDC4', fontSize: '0.95rem', fontFamily: 'Nunito, sans-serif', outline: 'none' }} />
          <button type="submit" disabled={loading || !input.trim()} style={{ padding: '10px 18px', borderRadius: 20, background: '#4ECDC4', color: 'white', fontWeight: 700, border: 'none', cursor: 'pointer' }}>→</button>
        </form>
      </div>
    </div>
  );
}

// ========== Main VoiceInteraction ==========
const MAX_SILENCE_RETRIES = 2;

export default function VoiceInteraction({
  question, correctAnswer, acceptableAnswers, hint, onCorrect,
  questionAudio, correctResponse, incorrectResponse,
  hintAfterTwoWrong, giveAnswerAfterThree, maxAttempts = 3,
}) {
  const [state, setState] = useState('speaking');
  const [feedback, setFeedback] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [silenceRetries, setSilenceRetries] = useState(0);
  const [showHelp, setShowHelp] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [spaceHeld, setSpaceHeld] = useState(false);
  const hasSpeech = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  const cancelledRef = useRef(false);
  const silenceRef = useRef(0);

  // Auto-speak question then auto-listen on mount
  useEffect(() => {
    cancelledRef.current = false;
    silenceRef.current = 0;
    (async () => {
      setState('speaking');
      await speak(questionAudio || question);
      if (cancelledRef.current) return;
      if (hasSpeech) {
        await doListen();
      } else {
        setState('idle');
      }
    })();
    return () => { cancelledRef.current = true; window.speechSynthesis?.cancel(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Spacebar hold to activate listening
  useEffect(() => {
    const down = (e) => {
      if (e.code === 'Space' && !e.repeat && !showHelp && (state === 'idle' || state === 'incorrect')) {
        e.preventDefault();
        setSpaceHeld(true);
        setState('listening');
        // Start listening — will resolve when space released or timeout
      }
    };
    const up = (e) => {
      if (e.code === 'Space' && spaceHeld) {
        e.preventDefault();
        setSpaceHeld(false);
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [state, spaceHeld, showHelp]);

  // When spacebar activates listening
  useEffect(() => {
    if (!spaceHeld || state !== 'listening') return;
    let active = true;
    (async () => {
      const result = await listen(5000);
      if (!active || cancelledRef.current) return;
      if (result.transcript) {
        await processAnswer(result.transcript);
      } else {
        setState('idle');
        setFeedback('Hold spacebar and speak your answer');
      }
    })();
    return () => { active = false; };
  }, [spaceHeld]); // eslint-disable-line react-hooks/exhaustive-deps

  async function doListen() {
    if (cancelledRef.current) return;
    setState('listening');
    const result = await listen(5000);
    if (cancelledRef.current) return;

    if (result.transcript) {
      // Got an answer
      silenceRef.current = 0;
      await processAnswer(result.transcript);
    } else {
      // Silence or error
      const retryCount = silenceRef.current + 1;
      silenceRef.current = retryCount;
      setSilenceRetries(retryCount);

      if (retryCount <= MAX_SILENCE_RETRIES) {
        setFeedback("Sorry, I didn't catch that. Can you repeat?");
        await speak("Sorry, I didn't catch that. Can you repeat?");
        if (!cancelledRef.current) await doListen();
      } else {
        // Stop auto-listening — user must use spacebar or mic button or text input
        setState('idle');
        setFeedback('Hold the spacebar and say your answer, or tap the mic button.');
      }
    }
  }

  async function processAnswer(transcript) {
    setState('processing');
    const attemptNum = attempts + 1;
    setAttempts(attemptNum);

    const isCorrect = matchesAnswer(transcript, correctAnswer, acceptableAnswers);

    if (isCorrect) {
      setState('correct');
      const msg = correctResponse || "Amazing! That's correct!";
      setFeedback(msg);
      await speak(msg);
      if (!cancelledRef.current) setTimeout(() => onCorrect?.(), 500);
    } else if (attemptNum >= maxAttempts) {
      setState('gaveAnswer');
      const msg = giveAnswerAfterThree || `The answer is ${correctAnswer}. Let's keep going!`;
      setFeedback(msg);
      await speak(msg);
      if (!cancelledRef.current) setTimeout(() => onCorrect?.(), 1000);
    } else if (attemptNum >= 2 && hintAfterTwoWrong) {
      setState('incorrect');
      setFeedback(hintAfterTwoWrong);
      await speak(hintAfterTwoWrong);
      if (!cancelledRef.current) {
        silenceRef.current = 0; // reset silence counter for new attempt
        await doListen();
      }
    } else {
      setState('incorrect');
      const msg = incorrectResponse || 'Close, try again!';
      setFeedback(msg);
      await speak(msg);
      if (!cancelledRef.current) {
        silenceRef.current = 0;
        await doListen();
      }
    }
  }

  const handleMicTap = useCallback(() => {
    silenceRef.current = 0;
    doListen();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTextSubmit = useCallback((e) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    processAnswer(textInput.trim());
    setTextInput('');
  }, [textInput]); // eslint-disable-line react-hooks/exhaustive-deps

  const dots = Array.from({ length: maxAttempts }, (_, i) => (
    <span key={i} style={{
      display: 'inline-block', width: 10, height: 10, borderRadius: '50%', margin: '0 3px',
      background: i < attempts ? (state === 'correct' ? '#22C55E' : '#F87171') : 'rgba(0,0,0,0.15)',
      transition: 'background 0.3s'
    }} />
  ));

  return (
    <>
      {showHelp && (
        <HelpAgent question={question} correctAnswer={correctAnswer} topic="telling time" onClose={() => setShowHelp(false)} />
      )}

      <div className="interaction-overlay">
        {/* Question bubble */}
        <div style={{
          background: 'rgba(78, 205, 196, 0.12)', borderRadius: 16,
          padding: '12px 16px', marginBottom: 16, borderLeft: '3px solid #4ECDC4',
        }}>
          <div className="interaction-question" style={{ fontSize: '1rem', lineHeight: 1.5 }}>{question}</div>
        </div>

        {state === 'speaking' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', animation: 'gentlePulse 1.5s ease-in-out infinite' }}>🔊</div>
            <div style={{ marginTop: 8, fontSize: '0.9rem', color: '#4ECDC4' }}>Listen carefully...</div>
          </div>
        )}

        {state === 'listening' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', animation: 'gentlePulse 0.8s ease-in-out infinite' }}>🔴</div>
            <div style={{ marginTop: 8, fontSize: '0.9rem', color: '#FF6B6B' }}>
              {spaceHeld ? 'Listening... release spacebar when done' : 'Listening... say your answer!'}
            </div>
          </div>
        )}

        {state === 'processing' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3rem' }}>⏳</div>
            <div style={{ marginTop: 8, fontSize: '0.9rem', color: '#999' }}>Thinking...</div>
          </div>
        )}

        {state === 'correct' && (
          <div style={{ textAlign: 'center', animation: 'celebrate 0.5s ease' }}>
            <div style={{ fontSize: '4rem', marginBottom: 8 }}>✅</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#22C55E', lineHeight: 1.4 }}>{feedback}</div>
          </div>
        )}

        {state === 'gaveAnswer' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '4rem', marginBottom: 8 }}>💡</div>
            <div style={{ fontSize: '1rem', color: '#4ECDC4', lineHeight: 1.4 }}>{feedback}</div>
          </div>
        )}

        {state === 'incorrect' && (
          <div style={{ textAlign: 'center', animation: 'shake 0.5s ease' }}>
            <div style={{ fontSize: '4rem', marginBottom: 8 }}>💪</div>
            <div style={{ fontSize: '1rem', color: '#666', lineHeight: 1.4 }}>{feedback}</div>
          </div>
        )}

        {state === 'idle' && (
          <div style={{ textAlign: 'center' }}>
            {hasSpeech ? (
              <>
                <button className="mic-button" onClick={handleMicTap} style={{ fontSize: '2.5rem', cursor: 'pointer', background: 'none', border: 'none' }}>🎤</button>
                <div style={{ marginTop: 8, fontSize: '0.85rem', color: '#888' }}>
                  Tap mic or hold <kbd style={{ background: '#eee', padding: '2px 6px', borderRadius: 4, fontFamily: 'monospace' }}>spacebar</kbd> to answer
                </div>
              </>
            ) : (
              <form onSubmit={handleTextSubmit} style={{ display: 'flex', gap: 8 }}>
                <input type="text" value={textInput} onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Type your answer..."
                  style={{ flex: 1, padding: '12px 16px', borderRadius: 12, border: '2px solid #4ECDC4', fontSize: '1.1rem', fontFamily: 'Nunito, sans-serif', outline: 'none' }} />
                <button type="submit" style={{ padding: '12px 20px', borderRadius: 12, background: '#4ECDC4', color: 'white', fontWeight: 700, border: 'none', cursor: 'pointer' }}>→</button>
              </form>
            )}
            {feedback && <div style={{ marginTop: 8, fontSize: '0.85rem', color: '#666' }}>{feedback}</div>}
          </div>
        )}

        {/* Attempt dots */}
        <div style={{ textAlign: 'center', marginTop: 14 }}>{dots}</div>

        {/* Red Help Button */}
        {state !== 'correct' && state !== 'gaveAnswer' && (
          <button onClick={() => { window.speechSynthesis?.cancel(); setShowHelp(true); }}
            style={{
              position: 'absolute', bottom: 12, right: 12,
              width: 44, height: 44, borderRadius: '50%',
              background: '#FF6B6B', color: 'white', border: 'none',
              fontSize: '1.2rem', fontWeight: 700, cursor: 'pointer',
              boxShadow: '0 2px 10px rgba(255,107,107,0.4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}
            title="Ask for help">?</button>
        )}
      </div>
    </>
  );
}
