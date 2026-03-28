import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * Gemini Live Hold-to-Talk Button
 *
 * Hold red button (or spacebar):
 *   → Opens WebSocket → Gemini Live session
 *   → After 1s, sends activityStart + starts mic
 *   → After 5s of listening, sends activityEnd (Gemini processes + responds)
 *   → Gemini audio plays back via AudioQueueManager
 *   → Keeps connection open — can do multiple turns while held
 * Release button (or spacebar):
 *   → Sends disconnect → closes WebSocket → stops mic
 */

const WS_URL = 'ws://localhost:8000/ws/practice';

class AudioQueueManager {
  constructor(ctx) {
    this.ctx = ctx;
    this.queue = [];
    this.activeNodes = [];
    this.nextStartTime = 0;
  }
  enqueueAndPlay(pcmBuffer) {
    const sampleCount = pcmBuffer.byteLength / 2;
    if (sampleCount === 0) return;
    const audioBuffer = this.ctx.createBuffer(1, sampleCount, 24000);
    const view = new DataView(pcmBuffer);
    const channelData = audioBuffer.getChannelData(0);
    for (let i = 0; i < channelData.length; i++) {
      const int16 = view.getInt16(i * 2, true);
      channelData[i] = int16 >= 0 ? int16 / 32767 : int16 / 32768;
    }
    const sourceNode = this.ctx.createBufferSource();
    sourceNode.buffer = audioBuffer;
    sourceNode.connect(this.ctx.destination);
    sourceNode.onended = () => { this.activeNodes = this.activeNodes.filter(n => n !== sourceNode); };
    this.queue.push(sourceNode);
    this.scheduleNext();
  }
  scheduleNext() {
    if (this.queue.length === 0) return;
    const now = this.ctx.currentTime;
    if (this.nextStartTime < now) this.nextStartTime = now + 0.05;
    const node = this.queue.shift();
    node.start(this.nextStartTime);
    this.activeNodes.push(node);
    this.nextStartTime += node.buffer.duration;
  }
  flush() {
    this.activeNodes.forEach(n => { try { n.stop(); } catch {} });
    this.activeNodes = [];
    this.queue.length = 0;
    this.nextStartTime = 0;
  }
}

export default function GeminiLiveButton({ agentContext, storyTitle }) {
  const [isHeld, setIsHeld] = useState(false);
  const [status, setStatus] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const wsRef = useRef(null);
  const captureCtxRef = useRef(null);
  const playbackManagerRef = useRef(null);
  const activeRef = useRef(false);
  const micTimerRef = useRef(null);
  const listenTimerRef = useRef(null);

  const buildSystemPrompt = useCallback(() => {
    const ctx = agentContext;
    let prompt = `You are a friendly, warm AI tutor having a real-time voice conversation with a child aged 5-8.
You are helping them with a practice lesson from the story "${storyTitle || 'Dr. When and the Time Travelers'}".`;
    if (ctx) {
      prompt += `\n\nCURRENT PAGE:\n- The child is looking at: ${ctx.pageDescription || 'a page from the story'}\n- Correct answer: ${ctx.correctAnswer || 'N/A'}\n- Topic: ${ctx.topic || 'telling time'}\n- Hints: ${ctx.hints?.join('; ') || 'guide them step by step'}`;
    }
    prompt += `\n\nRULES:\n- Speak in short, simple sentences (1-2 max). You are in a VOICE conversation.\n- Be warm, encouraging, patient.\n- NEVER give the answer directly. Guide with sub-questions.\n- If they go off-topic, gently redirect: "That's fun! But let's get back to our clocks!"\n- When they get it right, celebrate enthusiastically!\n- Start by greeting them warmly and asking what they think the answer is.`;
    return prompt;
  }, [agentContext, storyTitle]);

  const getPlaybackManager = useCallback(() => {
    if (!playbackManagerRef.current) {
      playbackManagerRef.current = new AudioQueueManager(new AudioContext({ sampleRate: 24000 }));
    }
    return playbackManagerRef.current;
  }, []);

  // ========== ACTIVATE ==========
  const activate = useCallback(async () => {
    if (activeRef.current) return;
    activeRef.current = true;
    setIsHeld(true);
    setStatus('connecting');
    setErrorMsg('');

    try {
      const ws = new WebSocket(WS_URL);
      ws.binaryType = 'arraybuffer';
      wsRef.current = ws;

      await new Promise((resolve, reject) => {
        ws.onopen = resolve;
        ws.onerror = () => reject(new Error('Backend not running. Start: uvicorn server:app --port 8000'));
        setTimeout(() => reject(new Error('Connection timeout')), 5000);
      });

      // Send system prompt
      ws.send(JSON.stringify({ type: 'config', systemPrompt: buildSystemPrompt() }));

      // Handle Gemini responses
      ws.onmessage = (event) => {
        if (typeof event.data === 'string') {
          const msg = JSON.parse(event.data);
          console.log('[GeminiLive] ←', msg.type);
          if (msg.type === 'interrupted') getPlaybackManager().flush();
          if (msg.type === 'turn_complete') {
            // Gemini finished responding — go back to listening if still held
            if (activeRef.current) {
              setStatus('listening');
              startListenCycle();
            }
          }
        } else {
          setStatus('speaking');
          getPlaybackManager().enqueueAndPlay(event.data);
        }
      };

      ws.onclose = () => {
        console.log('[GeminiLive] WebSocket closed');
        activeRef.current = false;
        setIsHeld(false);
        setStatus('idle');
        wsRef.current = null;
      };

      ws.onerror = () => {
        setErrorMsg('Connection lost');
        activeRef.current = false;
        setIsHeld(false);
        setStatus('idle');
      };

      // After 1 second, start mic + first listen cycle
      micTimerRef.current = setTimeout(async () => {
        if (!activeRef.current) return;
        try {
          await setupMic();
          setStatus('listening');
          startListenCycle();
        } catch (err) {
          setErrorMsg('Mic access denied');
          setStatus('error');
        }
      }, 1000);

    } catch (err) {
      console.error('[GeminiLive]', err);
      setErrorMsg(err.message);
      setStatus('error');
      activeRef.current = false;
      setIsHeld(false);
    }
  }, [buildSystemPrompt, getPlaybackManager]);

  // Set up mic (once, reused)
  async function setupMic() {
    if (captureCtxRef.current) {
      if (captureCtxRef.current.state === 'suspended') await captureCtxRef.current.resume();
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true, sampleRate: 16000 }
    });
    const ctx = new AudioContext({ sampleRate: 16000, latencyHint: 'interactive' });
    captureCtxRef.current = ctx;
    await ctx.audioWorklet.addModule('/pcm-processor.js');
    const worklet = new AudioWorkletNode(ctx, 'pcm-processor');
    worklet.port.onmessage = (ev) => {
      if (wsRef.current?.readyState === WebSocket.OPEN && activeRef.current) {
        wsRef.current.send(ev.data);
      }
    };
    const source = ctx.createMediaStreamSource(stream);
    source.connect(worklet);
    worklet.connect(ctx.destination);
  }

  // Listen cycle: send activityStart, wait 5s, send activityEnd
  function startListenCycle() {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || !activeRef.current) return;

    // Resume mic if suspended
    if (captureCtxRef.current?.state === 'suspended') captureCtxRef.current.resume();

    ws.send(JSON.stringify({ type: 'activityStart' }));
    console.log('[GeminiLive] Listening for 5 seconds...');

    // After 5 seconds, end the activity so Gemini processes
    listenTimerRef.current = setTimeout(() => {
      if (!activeRef.current) return;
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'activityEnd' }));
        console.log('[GeminiLive] Listen period ended, waiting for response...');
        setStatus('thinking');
        // Suspend mic while Gemini thinks/speaks
        if (captureCtxRef.current?.state === 'running') captureCtxRef.current.suspend();
      }
    }, 5000);
  }

  // ========== DEACTIVATE: Release button → disconnect ==========
  const deactivate = useCallback(() => {
    activeRef.current = false;
    setIsHeld(false);
    setStatus('idle');

    if (micTimerRef.current) { clearTimeout(micTimerRef.current); micTimerRef.current = null; }
    if (listenTimerRef.current) { clearTimeout(listenTimerRef.current); listenTimerRef.current = null; }

    if (playbackManagerRef.current) playbackManagerRef.current.flush();
    if (captureCtxRef.current?.state === 'running') captureCtxRef.current.suspend();

    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      try { ws.send(JSON.stringify({ type: 'disconnect' })); } catch {}
      ws.close();
    }
    wsRef.current = null;
    console.log('[GeminiLive] Disconnected');
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      activeRef.current = false;
      if (micTimerRef.current) clearTimeout(micTimerRef.current);
      if (listenTimerRef.current) clearTimeout(listenTimerRef.current);
      if (playbackManagerRef.current) playbackManagerRef.current.flush();
      if (captureCtxRef.current) captureCtxRef.current.close().catch(() => {});
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) ws.close();
    };
  }, []);

  // Spacebar
  useEffect(() => {
    const down = (e) => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); activate(); } };
    const up = (e) => { if (e.code === 'Space') { e.preventDefault(); deactivate(); } };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [activate, deactivate]);

  const handlePointerDown = useCallback((e) => { e.preventDefault(); e.stopPropagation(); activate(); }, [activate]);
  const handlePointerUp = useCallback((e) => { e.preventDefault(); e.stopPropagation(); deactivate(); }, [deactivate]);

  const colors = { idle: '#FF6B6B', connecting: '#FBBF24', listening: '#22C55E', thinking: '#FBBF24', speaking: '#60A5FA', error: '#EF4444' };
  const icons = { idle: '?', connecting: '...', listening: '🎤', thinking: '💭', speaking: '🔊', error: '!' };

  return (
    <>
      {isHeld && (
        <div style={{
          position: 'fixed', bottom: 80, left: '50%', transform: 'translateX(-50%)',
          background: 'rgba(0,0,0,0.85)', color: 'white', padding: '8px 20px',
          borderRadius: 20, fontSize: '0.85rem', fontFamily: 'Nunito, sans-serif',
          zIndex: 1001, display: 'flex', alignItems: 'center', gap: 8,
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)', pointerEvents: 'none'
        }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: colors[status], animation: status === 'listening' ? 'gentlePulse 1s ease-in-out infinite' : 'none' }} />
          {status === 'connecting' ? 'Connecting...' : status === 'listening' ? 'Listening... (5s)' : status === 'thinking' ? 'Processing...' : status === 'speaking' ? 'Speaking...' : status === 'error' ? errorMsg : ''}
        </div>
      )}

      {errorMsg && !isHeld && (
        <div style={{
          position: 'fixed', bottom: 80, left: '50%', transform: 'translateX(-50%)',
          background: 'rgba(239,68,68,0.9)', color: 'white', padding: '8px 16px',
          borderRadius: 12, fontSize: '0.8rem', fontFamily: 'Nunito, sans-serif',
          zIndex: 1001, maxWidth: 300, textAlign: 'center'
        }}>{errorMsg}</div>
      )}

      <button
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={isHeld ? handlePointerUp : undefined}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          position: 'fixed', bottom: 20, right: 20,
          width: isHeld ? 68 : 52, height: isHeld ? 68 : 52,
          borderRadius: '50%',
          background: isHeld ? `radial-gradient(circle, ${colors[status]}, ${colors[status]}cc)` : '#FF6B6B',
          color: 'white', border: 'none',
          fontSize: isHeld ? '1.8rem' : '1.3rem',
          fontWeight: 700, cursor: 'pointer',
          boxShadow: isHeld ? `0 0 40px ${colors[status]}60` : '0 4px 15px rgba(255,107,107,0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.15s ease', zIndex: 1000,
          userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'none',
        }}
        title="Hold to talk to AI tutor (or hold spacebar)"
      >{icons[status]}</button>
    </>
  );
}
