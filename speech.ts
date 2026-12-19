import { SpeechSpeed } from './types';

let cachedVoice: SpeechSynthesisVoice | null = null;

function selectNaturalEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredPatterns = [
    /Google UK English Female/i,
    /Google UK English Male/i,
    /Google US English/i,
    /Samantha/i,
    /Daniel/i,
    /Karen/i,
    /Moira/i,
    /Microsoft.*Natural/i,
    /en-GB/i,
    /en-US/i,
  ];

  for (const pattern of preferredPatterns) {
    const match = voices.find(
      (v) =>
        (pattern.test(v.name) || pattern.test(v.lang)) &&
        v.lang.toLowerCase().startsWith('en')
    );
    if (match) {
      cachedVoice = match;
      return match;
    }
  }

  const anyEnglish = voices.find((v) => v.lang.toLowerCase().startsWith('en')) || null;
  cachedVoice = anyEnglish;
  return anyEnglish;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    selectNaturalEnglishVoice();
  };
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeech(): void {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
}

export function pauseSpeech(): void {
  if (!isSpeechSupported()) return;
  if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
    window.speechSynthesis.pause();
  }
}

export function resumeSpeech(): void {
  if (!isSpeechSupported()) return;
  if (window.speechSynthesis.paused) {
    window.speechSynthesis.resume();
  }
}

export interface SpeakOptions {
  text: string;
  speed?: SpeechSpeed;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
  onBoundary?: (charIndex: number) => void;
}

export function speakEnglish({
  text,
  speed = 'normal',
  onStart,
  onEnd,
  onError,
  onBoundary,
}: SpeakOptions): void {
  if (!isSpeechSupported()) {
    onError?.();
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const voice = cachedVoice || selectNaturalEnglishVoice();
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = 'en-GB';
  }

  utterance.rate = speed === 'slow' ? 0.74 : 0.98;
  utterance.pitch = 1.0;

  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onError?.();
  utterance.onboundary = (event) => {
    if (typeof event.charIndex === 'number') {
      onBoundary?.(event.charIndex);
    }
  };

  window.speechSynthesis.speak(utterance);
}
