import React, { useState } from 'react';
import { Languages, Volume2, X } from 'lucide-react';
import { speakEnglish } from './speech';
import { SpeechSpeed } from './types';
import { lookupWordTranslation } from './wordDictionary';

interface TranslatableTextProps {
  en: string;
  hy: string;
  speed: SpeechSpeed;
  /** Allow clicking individual words for word-level Armenian popups */
  wordInteractive?: boolean;
  /** Disable or flag translation when opened (used to record placement hints) */
  onTranslationOpened?: () => void;
  /** Optional custom class for English text */
  textClassName?: string;
  /** Compact inline style without block header */
  compact?: boolean;
  /** Show the dedicated "Հայերեն" toggle button */
  showButton?: boolean;
  /** Show the 🔊 audio button */
  showAudio?: boolean;
  /** If true, clicking the text itself does not trigger parent click (e.g. inside buttons) */
  stopParentClick?: boolean;
  /** Controlled open state if parent manages visibility */
  forceOpen?: boolean;
}

export const TranslatableText: React.FC<TranslatableTextProps> = ({
  en,
  hy,
  speed,
  wordInteractive = true,
  onTranslationOpened,
  textClassName = 'text-base leading-relaxed text-[#0B2545]',
  compact = false,
  showButton = true,
  showAudio = true,
  stopParentClick = false,
  forceOpen,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedWord, setSelectedWord] = useState<{ word: string; hy: string } | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const open = forceOpen !== undefined ? forceOpen : isOpen;

  const toggleBlockTranslation = (e?: React.MouseEvent) => {
    if (e && stopParentClick) e.stopPropagation();
    const next = !open;
    setIsOpen(next);
    if (next) {
      onTranslationOpened?.();
    }
  };

  const handleWordClick = (e: React.MouseEvent, token: string) => {
    e.stopPropagation();
    const cleanDisplay = token.replace(/^[^a-zA-Z0-9é'-]+|[^a-zA-Z0-9é'-]+$/g, '');
    if (!cleanDisplay) {
      toggleBlockTranslation();
      return;
    }

    // If the same word is clicked again, close it
    if (selectedWord && selectedWord.word.toLowerCase() === cleanDisplay.toLowerCase()) {
      setSelectedWord(null);
      return;
    }

    const found = lookupWordTranslation(cleanDisplay);
    if (found) {
      setSelectedWord({ word: cleanDisplay, hy: found });
      onTranslationOpened?.();
    } else {
      // Fallback to full sentence/block translation if word isn't in single-word map
      toggleBlockTranslation();
    }
  };

  const handleSpeak = (e: React.MouseEvent, textToSpeak: string) => {
    e.stopPropagation();
    speakEnglish({
      text: textToSpeak,
      speed,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const tokens = wordInteractive ? en.split(/(\s+)/) : [en];

  return (
    <div className={compact ? 'inline-block w-full' : 'w-full'}>
      <div className="flex items-start justify-between gap-2.5">
        <div
          onClick={toggleBlockTranslation}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggleBlockTranslation();
            }
          }}
          title="Click text for Armenian translation · Սեղմեք հայերեն թարգմանության համար"
          className={`flex-1 cursor-pointer rounded-md transition-colors hover:bg-[#E0F0FF]/55 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
            open ? 'bg-[#EBF5FF]/80 px-1.5 py-0.5 -mx-1.5' : ''
          } ${textClassName}`}
        >
          {wordInteractive
            ? tokens.map((token, idx) => {
                if (/^\s+$/.test(token)) {
                  return <React.Fragment key={idx}>{token}</React.Fragment>;
                }
                const clean = token.replace(/^[^a-zA-Z0-9é'-]+|[^a-zA-Z0-9é'-]+$/g, '');
                const isWordActive =
                  selectedWord &&
                  clean &&
                  selectedWord.word.toLowerCase() === clean.toLowerCase();

                return (
                  <span
                    key={idx}
                    onClick={(e) => handleWordClick(e, token)}
                    className={`rounded px-0.5 transition-colors hover:bg-[#FEF08A]/70 hover:text-[#0B2545] ${
                      isWordActive ? 'bg-[#FACC15] text-[#0B2545] font-semibold' : ''
                    }`}
                  >
                    {token}
                  </span>
                );
              })
            : en}
        </div>

        {(showAudio || showButton) && (
          <div
            className="flex items-center gap-1.5 shrink-0 pt-0.5"
            onClick={(e) => {
              if (stopParentClick) e.stopPropagation();
            }}
          >
            {showAudio && (
              <button
                type="button"
                onClick={(e) => handleSpeak(e, en)}
                aria-label="Listen in English"
                title="Listen · Լսել"
                className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                  isSpeaking
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : 'bg-white text-[#1D4ED8] border-[#BFDBFE] hover:bg-[#EBF5FF]'
                }`}
              >
                <Volume2 className="w-4 h-4" />
              </button>
            )}
            {showButton && (
              <button
                type="button"
                onClick={toggleBlockTranslation}
                aria-pressed={open}
                title="Toggle Armenian translation · Հայերեն թարգմանություն"
                className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  open
                    ? 'bg-[#FACC15] text-[#0B2545] border-[#EAB308]'
                    : 'bg-white text-[#0B2545] border-[#BFDBFE] hover:bg-[#FEF9C3] hover:border-[#FACC15]'
                }`}
              >
                <Languages className="w-3.5 h-3.5" />
                <span>Հայերեն</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Selected single-word inline Armenian translation */}
      {selectedWord && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-lg bg-[#FEF9C3] border border-[#FACC15] px-3.5 py-2 text-base text-[#0B2545] animate-fade-slide"
        >
          <span className="font-semibold text-[#0B2545]">{selectedWord.word}</span>
          <span className="text-[#64748B]" aria-hidden="true">
            →
          </span>
          <span className="font-medium text-[#1E3A8A]">{selectedWord.hy}</span>
          <button
            type="button"
            onClick={(e) => handleSpeak(e, selectedWord.word)}
            title="Pronounce word · Լսել բառը"
            className="inline-flex items-center justify-center w-7 h-7 rounded bg-white/90 text-[#1D4ED8] hover:bg-white border border-[#FDE047] cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedWord(null)}
            aria-label="Close word translation"
            className="inline-flex items-center justify-center w-7 h-7 rounded text-[#475569] hover:bg-[#FEF08A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Full sentence / block Armenian translation */}
      {open && (
        <div
          onClick={(e) => {
            if (stopParentClick) e.stopPropagation();
            setIsOpen(false);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsOpen(false);
            }
          }}
          title="Click to hide translation · Սեղմեք փակելու համար"
          className="mt-2 rounded-lg bg-[#F0F7FF] border border-[#BFDBFE] px-4 py-3 text-base leading-relaxed text-[#1E3A8A] cursor-pointer hover:bg-[#E0F0FF]/80 transition-colors animate-fade-slide"
        >
          <div className="flex items-start justify-between gap-2">
            <span>{hy}</span>
            <X className="w-4 h-4 shrink-0 text-[#64748B] mt-1" />
          </div>
        </div>
      )}
    </div>
  );
};
