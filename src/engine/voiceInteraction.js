/**
 * Voice Interaction Engine for Practice Mode
 *
 * Primary: Gemini API evaluation of speech-to-text transcription
 * Fallback: Local string matching against acceptableAnswers
 *
 * Flow:
 * 1. Browser reads question aloud via speechSynthesis
 * 2. Web Speech API captures child's spoken answer as text
 * 3. (Primary) Send to Gemini for flexible evaluation, OR (Fallback) local match
 * 4. Read response aloud via speechSynthesis
 */

import { geminiCall, GEMINI_TEXT_MODEL } from './apiConfig';
import { safeParseJSON } from './jsonUtils';
import { discoverAgent, delegateTask } from '../agents/registry';

// Speak text aloud using the browser's speech synthesis
export function speakText(text, onEnd) {
  if (!('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  // Cancel any in-progress speech
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.85; // Slightly slower for children
  utterance.pitch = 1.1; // Slightly higher pitch for warmth
  utterance.lang = 'en-US';
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
}

// Listen for speech input using Web Speech API
export function listenForSpeech({ onResult, onError, timeoutMs = 8000 }) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    onError?.('Speech recognition not supported');
    return null;
  }

  const recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = 'en-US';

  let timeoutId = setTimeout(() => {
    recognition.stop();
    onError?.('timeout');
  }, timeoutMs);

  recognition.onresult = (event) => {
    clearTimeout(timeoutId);
    const transcript = event.results[0][0].transcript.toLowerCase().trim();
    console.log('[VoiceEngine] Heard:', transcript);
    onResult?.(transcript);
  };

  recognition.onerror = (event) => {
    clearTimeout(timeoutId);
    console.warn('[VoiceEngine] Recognition error:', event.error);
    onError?.(event.error);
  };

  recognition.onend = () => {
    clearTimeout(timeoutId);
  };

  recognition.start();
  return recognition;
}

// Primary: Evaluate answer using Gemini for flexible matching
export async function evaluateWithGemini({ question, correctAnswer, transcribedText, attemptNumber, maxAttempts }) {
  console.log('[VoiceEngine] Evaluating with Gemini...');
  delegateTask('Voice Agent', 'Voice Agent', { type: 'evaluateAnswer', input: { question, transcribedText } });

  try {
    const result = await geminiCall(GEMINI_TEXT_MODEL, {
      contents: [{
        parts: [{
          text: `A child aged 5-8 is learning to tell time.
Question asked: "${question}"
Expected answer: "${correctAnswer}"
Child said: "${transcribedText}"
Attempt number: ${attemptNumber} of ${maxAttempts}

Evaluate if the child's answer is correct (they may phrase it differently — be generous with variations like "three" vs "3 o'clock" vs "3:00").
Return ONLY JSON: { "isCorrect": boolean, "spokenResponse": "A warm 1-2 sentence response appropriate for a young child" }`
        }]
      }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.3,
        maxOutputTokens: 256
      }
    });

    const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('No evaluation response');
    const parsed = safeParseJSON(text, null);
    if (!parsed) throw new Error('Failed to parse evaluation');
    console.log('[VoiceEngine] Gemini evaluation:', parsed);
    return parsed;
  } catch (err) {
    console.warn('[VoiceEngine] Gemini evaluation failed, falling back to local:', err.message);
    return null;
  }
}

// Fallback: Local string matching
export function evaluateLocally({ transcribedText, correctAnswer, acceptableAnswers }) {
  const allAcceptable = [correctAnswer, ...(acceptableAnswers || [])].map(a => a.toLowerCase().trim());
  const input = transcribedText.toLowerCase().trim();
  const isCorrect = allAcceptable.some(a => input.includes(a) || a.includes(input));
  console.log('[VoiceEngine] Local evaluation:', { input, isCorrect });
  return isCorrect;
}

// Check if speech recognition is available
export function isSpeechRecognitionAvailable() {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

// Check if speech synthesis is available
export function isSpeechSynthesisAvailable() {
  return 'speechSynthesis' in window;
}
