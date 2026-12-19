import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Headphones,
  Languages,
  Volume2,
} from 'lucide-react';
import { CEFR_LEVELS } from './questionsData';
import { TranslatableText } from './TranslatableText';
import { AnswerRecord, NavTab, SpeechSpeed, TestMode } from './types';

interface HomeViewProps {
  mode: TestMode;
  speed: SpeechSpeed;
  initialAnswers: Record<number, AnswerRecord>;
  draftSelections: Record<number, string>;
  onSelectMode: (mode: TestMode) => void;
  onStartSection: (tab: NavTab, questionId?: number) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  mode,
  speed,
  initialAnswers,
  draftSelections,
  onSelectMode,
  onStartSection,
}) => {
  const answeredTotal = Object.keys({
    ...draftSelections,
    ...initialAnswers,
  }).length;

  const readingAnswered = Array.from({ length: 18 }, (_, i) => i + 1).filter(
    (id) => Boolean(initialAnswers[id]?.checked || draftSelections[id])
  ).length;

  const listeningAnswered = Array.from({ length: 18 }, (_, i) => i + 19).filter(
    (id) => Boolean(initialAnswers[id]?.checked || draftSelections[id])
  ).length;

  return (
    <div className="space-y-8 animate-fade-slide">
      {/* Hero Section */}
      <section className="rounded-2xl bg-[#0B2545] text-white p-6 sm:p-8 lg:p-10 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="text-xs sm:text-sm font-medium text-[#93C5FD]">
              CEFR A1–C2 Assessment · Reading &amp; Listening · 36 Questions · 50 min
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.15] text-white [text-wrap:balance]">
              English Level Test{' '}
              <span className="text-[#FACC15]">English · Հայերեն</span>
            </h1>

            <div className="rounded-xl bg-white/10 border border-white/15 p-4">
              <TranslatableText
                en="Test your English reading and listening skills from A1 Beginner to C2 Proficiency. Click any English text to reveal its Armenian translation, listen to natural pronunciation, and get detailed Armenian explanations for every answer."
                hy="Ստուգեք ձեր անգլերենի ընթերցանության և լսողական ընկալման մակարդակը A1 սկսնակից մինչև C2 գերազանց տիրապետում։ Սեղմեք ցանկացած անգլերեն տեքստի վրա՝ հայերեն թարգմանությունը տեսնելու համար, լսեք բնական արտասանությունը և ստացեք մանրամասն հայերեն բացատրություններ յուրաքանչյուր պատասխանի համար։"
                speed={speed}
                textClassName="text-sm sm:text-base leading-relaxed text-[#E0F2FE]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onStartSection('full_test', answeredTotal > 0 ? undefined : 1)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0B2545] font-bold text-sm sm:text-base transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>
                  {answeredTotal > 0
                    ? 'Continue Full Test · Շարունակել թեստը'
                    : 'Start Full Test · Սկսել թեստը'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onStartSection('reading', 1)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#2563EB] text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                <span>Reading · 1–18</span>
              </button>

              <button
                type="button"
                onClick={() => onStartSection('listening', 19)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <Headphones className="w-4 h-4 text-[#FACC15]" />
                <span>Listening · 19–36</span>
              </button>
            </div>
          </div>

          {/* Right Mode Selector Panel */}
          <div className="lg:col-span-5 bg-[#133868] rounded-2xl border border-white/15 p-5 space-y-3.5">
            <div className="text-sm font-bold text-white flex items-center justify-between">
              <span>Choose Test Mode · Ընտրեք ռեժիմը</span>
              <span className="text-xs font-normal text-[#FACC15]">
                {mode === 'practice' ? 'Practice Active' : 'Placement Active'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onSelectMode('placement')}
              className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                mode === 'placement'
                  ? 'bg-white text-[#0B2545] border-[#FACC15] ring-2 ring-[#FACC15]'
                  : 'bg-[#0B2545]/60 text-white border-white/15 hover:bg-[#0B2545]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm sm:text-base flex items-center gap-2">
                  <ClipboardCheck
                    className={`w-4 h-4 ${
                      mode === 'placement' ? 'text-[#1D4ED8]' : 'text-[#FACC15]'
                    }`}
                  />
                  Placement Test · Մակարդակի ստուգում
                </span>
                {mode === 'placement' && (
                  <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                )}
              </div>
              <p
                className={`mt-1.5 text-xs leading-relaxed ${
                  mode === 'placement' ? 'text-[#475569]' : 'text-[#CBD5E1]'
                }`}
              >
                Self-assessment mode. Explanations and results appear after finishing the test. Opening translation hints marks the result as preliminary. · Ինքնուրույն գնահատում․ բացատրությունները բացվում են թեստն ավարտելուց հետո։
              </p>
            </button>

            <button
              type="button"
              onClick={() => onSelectMode('practice')}
              className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                mode === 'practice'
                  ? 'bg-white text-[#0B2545] border-[#FACC15] ring-2 ring-[#FACC15]'
                  : 'bg-[#0B2545]/60 text-white border-white/15 hover:bg-[#0B2545]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm sm:text-base flex items-center gap-2">
                  <GraduationCap
                    className={`w-4 h-4 ${
                      mode === 'practice' ? 'text-[#1D4ED8]' : 'text-[#FACC15]'
                    }`}
                  />
                  Practice Mode · Ուսուցման ռեժիմ
                </span>
                {mode === 'practice' && (
                  <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                )}
              </div>
              <p
                className={`mt-1.5 text-xs leading-relaxed ${
                  mode === 'practice' ? 'text-[#475569]' : 'text-[#CBD5E1]'
                }`}
              >
                Guided learning mode. Click any English text for instant Armenian translation and receive immediate Armenian explanations after each answer. · Թարգմանություններն ու բացատրությունները հասանելի են անմիջապես յուրաքանչյուր հարցից հետո։
              </p>
            </button>
          </div>
        </div>
      </section>

      {/* Feature Highlights Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-[#CFE2F7] p-5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-[#EBF5FF] text-[#1D4ED8] flex items-center justify-center mb-3.5">
            <Languages className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-[#0B2545]">
            Click-to-Translate · Հայերեն թարգմանություն
          </h3>
          <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
            Click any English word, sentence, passage, or the <strong className="text-[#0B2545]">Հայերեն</strong> button to open built-in offline Armenian translations instantly.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#CFE2F7] p-5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-[#FEF9C3] text-[#0B2545] flex items-center justify-center mb-3.5">
            <Volume2 className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-[#0B2545]">
            Audio &amp; Listening · Բնական հնչողություն
          </h3>
          <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
            Listen to every word, sentence, option, and A1–C2 listening recording with Play, Pause, Replay, and 0.75x Slow / 1.0x Normal speed controls.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#CFE2F7] p-5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-[#EBF5FF] text-[#1D4ED8] flex items-center justify-center mb-3.5">
            <Award className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-[#0B2545]">
            Smart Mistake Review · Իմ սխալները
          </h3>
          <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
            Every incorrect option includes a unique Armenian explanation, text evidence, and a dedicated mistake-practice mode without overwriting your original score.
          </p>
        </div>
      </section>

      {/* Sections & Progress Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#CFE2F7] p-6 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#1D4ED8]">
              Part 1 · Questions 1–18 · A1 to C2
            </div>
            <h2 className="mt-1 text-xl font-bold text-[#0B2545]">
              Reading · Ընթերցանություն
            </h2>
            <p className="mt-2 text-sm text-[#475569] leading-relaxed">
              Six graded English passages from everyday life (A1) to critical academic analysis (C2), with 3 comprehension and vocabulary questions per level.
            </p>
          </div>
          <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-[#0B2545] tabular-nums">
              {readingAnswered} / 18 answered
            </span>
            <button
              type="button"
              onClick={() => onStartSection('reading', 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Open Reading · Բացել</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#CFE2F7] p-6 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#1D4ED8]">
              Part 2 · Questions 19–36 · A1 to C2
            </div>
            <h2 className="mt-1 text-xl font-bold text-[#0B2545]">
              Listening · Լսողական ընկալում
            </h2>
            <p className="mt-2 text-sm text-[#475569] leading-relaxed">
              Six graded English audio recordings with built-in player controls. Audio transcripts and Armenian translations remain hidden until after you check your answers.
            </p>
          </div>
          <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-[#0B2545] tabular-nums">
              {listeningAnswered} / 18 answered
            </span>
            <button
              type="button"
              onClick={() => onStartSection('listening', 19)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2545] hover:bg-[#133868] text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Open Listening · Բացել</span>
              <ArrowRight className="w-4 h-4 text-[#FACC15]" />
            </button>
          </div>
        </div>
      </section>

      {/* CEFR Scale Overview */}
      <section className="bg-white rounded-2xl border border-[#CFE2F7] p-6 shadow-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
          <div>
            <h2 className="text-lg font-bold text-[#0B2545]">
              CEFR Levels Covered · Անգլերենի մակարդակների սանդղակ
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              6 questions per level (3 Reading + 3 Listening). Minimum 5/6 correct with strong lower levels qualifies a CEFR tier.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CEFR_LEVELS.map((lvl) => {
            const done = lvl.questionIds.filter((id) =>
              Boolean(initialAnswers[id]?.checked || draftSelections[id])
            ).length;
            return (
              <button
                key={lvl.level}
                type="button"
                onClick={() => onStartSection('full_test', lvl.questionIds[0])}
                className="text-left p-4 rounded-xl bg-[#F8FBFF] hover:bg-[#EBF5FF] border border-[#DBEAFE] transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-extrabold text-[#1D4ED8] group-hover:text-[#0B2545]">
                    {lvl.level} · {lvl.nameEn}
                  </span>
                  <span className="text-xs font-mono-tabular font-semibold text-[#475569]">
                    {done}/6
                  </span>
                </div>
                <div className="text-xs font-semibold text-[#0B2545] mt-0.5">
                  {lvl.nameHy}
                </div>
                <p className="text-xs text-[#475569] mt-2 leading-relaxed">
                  {lvl.descriptionHy}
                </p>
                <div className="mt-2.5 text-[11px] text-[#64748B] font-mono-tabular">
                  Q{lvl.questionIds.slice(0, 3).join(', ')} (Reading) · Q
                  {lvl.questionIds.slice(3).join(', ')} (Listening)
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
