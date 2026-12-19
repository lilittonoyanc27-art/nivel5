import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Gauge,
  Headphones,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import {
  isSpeechSupported,
  pauseSpeech,
  resumeSpeech,
  speakEnglish,
  stopSpeech,
} from './speech';
import { TranslatableText } from './TranslatableText';
import { PassageGroup, SpeechSpeed } from './types';

interface AudioPlayerProps {
  passage: PassageGroup;
  speed: SpeechSpeed;
  onSpeedChange: (speed: SpeechSpeed) => void;
  transcriptUnlocked: boolean;
  onListened?: (passageId: string) => void;
  onTranslationOpened?: () => void;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({
  passage,
  speed,
  onSpeedChange,
  transcriptUnlocked,
  onListened,
  onTranslationOpened,
}) => {
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [progress, setProgress] = useState(0);
  const [playCount, setPlayCount] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [speechError, setSpeechError] = useState(false);

  const timerRef = useRef<number | null>(null);
  const passageIdRef = useRef(passage.id);

  // Stop speech when switching to a different listening passage
  useEffect(() => {
    if (passageIdRef.current !== passage.id) {
      stopSpeech();
      setStatus('idle');
      setProgress(0);
      setShowTranscript(false);
      passageIdRef.current = passage.id;
    }
  }, [passage.id]);

  // Collapse transcript if locked again (e.g. after reset)
  useEffect(() => {
    if (!transcriptUnlocked) {
      setShowTranscript(false);
    }
  }, [transcriptUnlocked]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      stopSpeech();
    };
  }, []);

  const clearProgressTimer = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startPlayback = (overrideSpeed?: SpeechSpeed) => {
    const activeSpeed = overrideSpeed ?? speed;
    setSpeechError(false);

    if (!isSpeechSupported()) {
      setSpeechError(true);
      return;
    }

    const totalChars = Math.max(passage.fullTextEn.length, 1);
    const estimatedDurationMs =
      (passage.fullTextEn.split(/\s+/).length / (activeSpeed === 'slow' ? 1.85 : 2.55)) *
      1000;
    const startedAt = Date.now();

    clearProgressTimer();
    setProgress(2);

    speakEnglish({
      text: passage.fullTextEn,
      speed: activeSpeed,
      onStart: () => {
        setStatus('playing');
        setPlayCount((c) => c + 1);
        onListened?.(passage.id);

        clearProgressTimer();
        timerRef.current = window.setInterval(() => {
          const elapsed = Date.now() - startedAt;
          const pct = Math.min(96, Math.round((elapsed / estimatedDurationMs) * 100));
          setProgress((prev) => Math.max(prev, pct));
        }, 180);
      },
      onBoundary: (charIndex) => {
        const pct = Math.min(98, Math.round((charIndex / totalChars) * 100));
        setProgress((prev) => Math.max(prev, pct));
      },
      onEnd: () => {
        clearProgressTimer();
        setStatus('idle');
        setProgress(100);
      },
      onError: () => {
        clearProgressTimer();
        setStatus('idle');
      },
    });
  };

  const handlePlayPause = () => {
    if (status === 'playing') {
      pauseSpeech();
      clearProgressTimer();
      setStatus('paused');
    } else if (status === 'paused') {
      resumeSpeech();
      setStatus('playing');
    } else {
      startPlayback();
    }
  };

  const handleReplay = () => {
    stopSpeech();
    clearProgressTimer();
    setProgress(0);
    setTimeout(() => startPlayback(), 40);
  };

  const handleToggleSpeed = (nextSpeed: SpeechSpeed) => {
    onSpeedChange(nextSpeed);
    if (status === 'playing' || status === 'paused') {
      stopSpeech();
      clearProgressTimer();
      setProgress(0);
      setTimeout(() => startPlayback(nextSpeed), 40);
    }
  };

  return (
    <div className="rounded-xl bg-[#0B2545] text-white p-5 sm:p-6">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#1D4ED8] flex items-center justify-center shrink-0">
            <Headphones className="w-5 h-5 text-[#FACC15]" />
          </div>
          <div>
            <div className="text-xs text-[#93C5FD] font-medium">
              Listening Audio · {passage.level} · Լսողական ձայնագրություն
            </div>
            <h3 className="text-base sm:text-lg font-bold tracking-tight text-white">
              {passage.titleEn}{' '}
              <span className="font-normal text-[#CBD5E1] text-sm">
                · {passage.titleHy}
              </span>
            </h3>
          </div>
        </div>

        {/* Speed Segmented Control */}
        <div className="flex items-center gap-1 bg-[#133868] p-1 rounded-lg border border-white/10">
          <Gauge className="w-3.5 h-3.5 text-[#FACC15] ml-1.5 mr-0.5 shrink-0" />
          <button
            type="button"
            onClick={() => handleToggleSpeed('slow')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              speed === 'slow'
                ? 'bg-[#FACC15] text-[#0B2545]'
                : 'text-[#DBEAFE] hover:text-white'
            }`}
          >
            0.75x Slow · Դանդաղ
          </button>
          <button
            type="button"
            onClick={() => handleToggleSpeed('normal')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              speed === 'normal'
                ? 'bg-[#FACC15] text-[#0B2545]'
                : 'text-[#DBEAFE] hover:text-white'
            }`}
          >
            1.0x Normal · Նորմալ
          </button>
        </div>
      </div>

      {/* Controls & Progress */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 bg-[#133868]/90 rounded-xl p-3.5 border border-white/10">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePlayPause}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#FACC15] hover:bg-[#FDE047] text-[#0B2545] font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            {status === 'playing' ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                <span>Pause · Դադար</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>{status === 'paused' ? 'Resume · Շարունակել' : 'Play · Լսել'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReplay}
            title="Replay recording · Կրկին լսել"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Replay</span>
          </button>
        </div>

        {/* Visual Progress Bar */}
        <div className="flex-1 flex flex-col gap-1.5 min-w-0">
          <div className="flex items-center justify-between text-xs text-[#BFDBFE]">
            <span className="flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-[#FACC15]" />
              {status === 'playing'
                ? 'Playing English audio · Նվագարկվում է...'
                : status === 'paused'
                  ? 'Paused · Դադարեցված է'
                  : progress === 100
                    ? 'Finished · Ավարտված է'
                    : 'Press Play to listen before answering · Սեղմեք Play լսելու համար'}
            </span>
            <span className="font-mono-tabular text-[#FACC15]">
              {playCount > 0 ? `Played ${playCount}×` : `${progress}%`}
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#0B2545] overflow-hidden">
            <div
              className="h-full bg-[#FACC15] rounded-full transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {speechError && (
        <p className="mt-3 text-xs text-[#FDE047]">
          Web Speech API is unavailable in this browser. Please enable speech synthesis or test in a modern browser.
        </p>
      )}

      {/* Transcript lock / unlock area */}
      <div className="mt-4 pt-3.5 border-t border-white/15">
        {!transcriptUnlocked ? (
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[#BFDBFE]">
            <Lock className="w-4 h-4 text-[#FACC15] shrink-0" />
            <span>
              Audio transcript &amp; Armenian translation unlock after you check your answer. ·{' '}
              <span className="text-[#E0F2FE]">
                Աուդիո տեքստը և թարգմանությունը կբացվեն պատասխանը ստուգելուց հետո։
              </span>
            </span>
          </div>
        ) : (
          <div>
            <button
              type="button"
              onClick={() => setShowTranscript((prev) => !prev)}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#FACC15] hover:text-[#FEF08A] transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>
                {showTranscript
                  ? 'Hide Audio Transcript & Translation · Թաքցնել տեքստը'
                  : 'Study Audio Transcript & Armenian Translation · Բացել աուդիո տեքստը և թարգմանությունը'}
              </span>
            </button>

            {showTranscript && (
              <div className="mt-3 rounded-xl bg-white text-[#0B2545] p-4 space-y-3 animate-fade-slide">
                <div className="text-xs font-semibold text-[#1D4ED8]">
                  Click any sentence or word for Armenian translation · Սեղմեք նախադասության կամ բառի վրա թարգմանելու համար
                </div>
                {passage.sentences.map((s, idx) => (
                  <TranslatableText
                    key={idx}
                    en={s.en}
                    hy={s.hy}
                    speed={speed}
                    onTranslationOpened={onTranslationOpened}
                    textClassName="text-[15px] leading-relaxed text-[#0B2545]"
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
