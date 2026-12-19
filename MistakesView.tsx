import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Headphones,
  Languages,
  PlayCircle,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { AudioPlayer } from './AudioPlayer';
import { ALL_QUESTIONS, PASSAGE_BY_ID } from './questionsData';
import { speakEnglish } from './speech';
import { TranslatableText } from './TranslatableText';
import {
  AnswerRecord,
  OptionKey,
  SpeechSpeed,
  TestMode,
  TestQuestion,
} from './types';

interface MistakesViewProps {
  mode: TestMode;
  testFinished: boolean;
  speed: SpeechSpeed;
  onSpeedChange: (speed: SpeechSpeed) => void;
  initialAnswers: Record<number, AnswerRecord>;
  mistakePracticeAnswers: Record<number, AnswerRecord>;
  onRecordMistakePractice: (questionId: number, selected: OptionKey) => void;
  onFinishTest: () => void;
  onGoToQuestion: (questionId: number) => void;
}

export const MistakesView: React.FC<MistakesViewProps> = ({
  mode,
  testFinished,
  speed,
  onSpeedChange,
  initialAnswers,
  mistakePracticeAnswers,
  onRecordMistakePractice,
  onFinishTest,
  onGoToQuestion,
}) => {
  const [practiceActive, setPracticeActive] = useState(false);
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [practiceSelection, setPracticeSelection] = useState<OptionKey | null>(null);
  const [practiceChecked, setPracticeChecked] = useState(false);
  const [optionTranslationsOpen, setOptionTranslationsOpen] = useState<Record<string, boolean>>({});

  const revealed = mode === 'practice' || testFinished;

  const mistakeQuestions: TestQuestion[] = useMemo(() => {
    if (!revealed) return [];
    return ALL_QUESTIONS.filter((q) => {
      const rec = initialAnswers[q.id];
      return rec && rec.checked && !rec.isCorrect;
    });
  }, [initialAnswers, revealed]);

  const masteredCount = useMemo(
    () =>
      mistakeQuestions.filter((q) => mistakePracticeAnswers[q.id]?.isCorrect).length,
    [mistakeQuestions, mistakePracticeAnswers]
  );

  const startPracticeSession = (startAtIdx = 0) => {
    setPracticeIndex(startAtIdx);
    setPracticeSelection(null);
    setPracticeChecked(false);
    setOptionTranslationsOpen({});
    setPracticeActive(true);
  };

  const toggleOptionTrans = (key: string) => {
    setOptionTranslationsOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!revealed) {
    return (
      <div className="bg-white rounded-2xl border border-[#CFE2F7] shadow-sm p-8 text-center max-w-2xl mx-auto animate-fade-slide">
        <div className="w-12 h-12 rounded-xl bg-[#FEF9C3] text-[#0B2545] flex items-center justify-center mx-auto mb-4">
          <BookOpen className="w-6 h-6 text-[#CA8A04]" />
        </div>
        <h2 className="text-xl font-bold text-[#0B2545]">
          Placement Test in Progress · Մակարդակի ստուգումն ընթացքի մեջ է
        </h2>
        <p className="mt-2 text-sm text-[#475569] leading-relaxed">
          In Placement Test mode, your mistakes and Armenian explanations remain hidden until you finish the test so your CEFR assessment stays accurate.
        </p>
        <p className="mt-1.5 text-sm text-[#1E3A8A] leading-relaxed">
          Մակարդակի ստուգման ռեժիմում սխալներն ու բացատրությունները կբացվեն թեստն ավարտելուց հետո։
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onGoToQuestion(1)}
            className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            Continue Test · Շարունակել թեստը
          </button>
          <button
            type="button"
            onClick={onFinishTest}
            className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133868] text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            Finish &amp; Reveal Mistakes · Ավարտել թեստը
          </button>
        </div>
      </div>
    );
  }

  if (mistakeQuestions.length === 0) {
    const anyChecked = Object.values(initialAnswers).some((r) => r.checked);
    return (
      <div className="bg-white rounded-2xl border border-[#CFE2F7] shadow-sm p-8 text-center max-w-2xl mx-auto animate-fade-slide">
        <div className="w-12 h-12 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-[#0B2545]">
          {anyChecked
            ? 'No Mistakes Recorded! · Սխալներ չկան'
            : 'No Checked Mistakes Yet · Դեռ սխալներ չեն գրանցվել'}
        </h2>
        <p className="mt-2 text-sm text-[#475569] leading-relaxed">
          {anyChecked
            ? 'Great job! Every question you have checked so far was answered correctly. · Հրաշալի է։ Մինչ այժմ ստուգված բոլոր հարցերին ճիշտ եք պատասխանել։'
            : 'Any incorrect answers you submit during the test will automatically appear here with full Armenian explanations. · Թեստի ընթացքում արված սխալ պատասխաններն ավտոմատ կերպով կպահպանվեն այստեղ՝ մանրամասն հայերեն բացատրություններով։'}
        </p>
        <div className="mt-6">
          <button
            type="button"
            onClick={() => onGoToQuestion(1)}
            className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            Go to Questions · Անցնել հարցերին
          </button>
        </div>
      </div>
    );
  }

  // Interactive Mistake Practice Quiz Mode
  if (practiceActive) {
    const activeQ = mistakeQuestions[practiceIndex] || mistakeQuestions[0];
    const passage = PASSAGE_BY_ID[activeQ.passageId];
    const isCorrectSelection = practiceSelection === activeQ.correctOption;

    const handleCheckPractice = () => {
      if (!practiceSelection) return;
      setPracticeChecked(true);
      onRecordMistakePractice(activeQ.id, practiceSelection);
    };

    const handleNavigatePractice = (nextIdx: number) => {
      setPracticeIndex(nextIdx);
      setPracticeSelection(null);
      setPracticeChecked(false);
      setOptionTranslationsOpen({});
    };

    return (
      <div className="max-w-4xl mx-auto space-y-5 animate-fade-slide">
        {/* Practice Header */}
        <div className="bg-[#0B2545] text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#FACC15] font-semibold">
              Practice My Mistakes · Կրկնել սխալները (Original score stays preserved)
            </div>
            <h2 className="text-lg sm:text-xl font-bold mt-0.5 tabular-nums">
              Mistake {practiceIndex + 1} of {mistakeQuestions.length} · Original Q{activeQ.id} ({activeQ.level})
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs sm:text-sm text-[#BFDBFE] tabular-nums">
              Mastered: <strong className="text-[#FACC15]">{masteredCount}/{mistakeQuestions.length}</strong>
            </span>
            <button
              type="button"
              onClick={() => setPracticeActive(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to List · Վերադառնալ ցանկին</span>
            </button>
          </div>
        </div>

        {/* Passage or Audio */}
        {activeQ.section === 'reading' ? (
          <div className="bg-white rounded-2xl border border-[#CFE2F7] p-5 sm:p-6 shadow-sm space-y-3">
            <div className="text-xs font-semibold text-[#1D4ED8]">
              Reading Passage · {passage.level} · {passage.titleEn} ({passage.titleHy})
            </div>
            <TranslatableText
              en={passage.fullTextEn}
              hy={passage.fullTextHy}
              speed={speed}
              textClassName="text-base leading-relaxed text-[#0B2545]"
            />
          </div>
        ) : (
          <AudioPlayer
            passage={passage}
            speed={speed}
            onSpeedChange={onSpeedChange}
            transcriptUnlocked={practiceChecked}
          />
        )}

        {/* Question Card */}
        <div className="bg-white rounded-2xl border border-[#CFE2F7] p-5 sm:p-6 shadow-sm space-y-5">
          <TranslatableText
            en={`${activeQ.id}. ${activeQ.questionEn}`}
            hy={`${activeQ.id}. ${activeQ.questionHy}`}
            speed={speed}
            textClassName="text-lg sm:text-xl font-bold text-[#0B2545]"
          />

          <div className="space-y-3">
            {activeQ.options.map((opt) => {
              const isSelected = practiceSelection === opt.key;
              const isCorrect = opt.key === activeQ.correctOption;
              const transKey = `${activeQ.id}-${opt.key}`;
              const transVisible = Boolean(optionTranslationsOpen[transKey]);

              let style =
                'bg-white border-[#CBD5E1] hover:border-[#2563EB] hover:bg-[#F8FBFF]';
              if (practiceChecked) {
                if (isCorrect) {
                  style = 'bg-[#ECFDF5] border-[#10B981] ring-1 ring-[#10B981]';
                } else if (isSelected && !isCorrect) {
                  style = 'bg-[#FEF2F2] border-[#EF4444] ring-1 ring-[#EF4444]';
                } else {
                  style = 'bg-[#F8FAFC] border-[#E2E8F0] opacity-75';
                }
              } else if (isSelected) {
                style = 'bg-[#EBF5FF] border-[#2563EB] ring-2 ring-[#2563EB]/30';
              }

              return (
                <div
                  key={opt.key}
                  onClick={() => {
                    if (!practiceChecked) setPracticeSelection(opt.key);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !practiceChecked) {
                      e.preventDefault();
                      setPracticeSelection(opt.key);
                    }
                  }}
                  className={`rounded-xl border p-3.5 transition-all ${
                    practiceChecked ? 'cursor-default' : 'cursor-pointer'
                  } ${style}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
                          practiceChecked && isCorrect
                            ? 'bg-[#10B981] text-white'
                            : practiceChecked && isSelected && !isCorrect
                              ? 'bg-[#EF4444] text-white'
                              : isSelected
                                ? 'bg-[#1D4ED8] text-white'
                                : 'bg-[#EDF5FF] text-[#0B2545]'
                        }`}
                      >
                        {opt.key}
                      </span>
                      <span className="text-sm sm:text-base font-medium text-[#0B2545]">
                        {opt.en}
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => speakEnglish({ text: opt.en, speed })}
                        title="Listen · Լսել"
                        className="w-8 h-8 rounded-lg border border-[#BFDBFE] bg-white text-[#1D4ED8] hover:bg-[#EBF5FF] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleOptionTrans(transKey)}
                        className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border text-xs font-semibold cursor-pointer ${
                          transVisible
                            ? 'bg-[#FACC15] text-[#0B2545] border-[#EAB308]'
                            : 'bg-white text-[#0B2545] border-[#BFDBFE] hover:bg-[#FEF9C3]'
                        }`}
                      >
                        <Languages className="w-3.5 h-3.5" />
                        <span>Հայերեն</span>
                      </button>
                    </div>
                  </div>
                  {transVisible && (
                    <div className="mt-2 ml-11 text-sm text-[#1E3A8A] bg-[#F0F7FF] rounded-lg px-3 py-1.5 border border-[#BFDBFE]">
                      {opt.hy}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Feedback */}
          {practiceChecked && practiceSelection && (
            <div
              className={`rounded-xl p-4 border space-y-2.5 animate-fade-slide ${
                isCorrectSelection
                  ? 'bg-[#ECFDF5] border-[#10B981]'
                  : 'bg-[#FEF2F2] border-[#EF4444]'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm sm:text-base text-[#0B2545]">
                {isCorrectSelection ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-[#059669]" />
                    <span className="text-[#065F46]">
                      Correct! Mistake mastered · Ճիշտ է։ Այս սխալը շտկված է։
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-[#DC2626]" />
                    <span className="text-[#991B1B]">
                      Still incorrect · Դեռ սխալ է — Բացատրություն
                    </span>
                  </>
                )}
              </div>
              {!isCorrectSelection && (
                <p className="text-sm text-[#7F1D1D] leading-relaxed">
                  {activeQ.wrongExplanationsHy[practiceSelection]}
                </p>
              )}
              <p className="text-sm text-[#065F46] font-medium leading-relaxed">
                {activeQ.correctExplanationHy}
              </p>
              <div className="pt-2 border-t border-black/10">
                <div className="text-xs font-semibold text-[#475569] mb-1">
                  Text Evidence · Տեքստային հիմնավորում
                </div>
                <TranslatableText
                  en={activeQ.evidenceEn}
                  hy={activeQ.evidenceHy}
                  speed={speed}
                  textClassName="text-sm italic text-[#0B2545]"
                />
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={practiceIndex === 0}
              onClick={() => handleNavigatePractice(practiceIndex - 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] disabled:opacity-40 text-[#0B2545] font-semibold text-sm cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-2.5">
              {!practiceChecked ? (
                <button
                  type="button"
                  disabled={!practiceSelection}
                  onClick={handleCheckPractice}
                  className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-40 text-white font-semibold text-sm cursor-pointer disabled:cursor-not-allowed"
                >
                  Check Answer · Ստուգել
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setPracticeSelection(null);
                    setPracticeChecked(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FEF9C3] hover:bg-[#FEF08A] text-[#0B2545] font-semibold text-sm cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Try Again · Կրկնել</span>
                </button>
              )}

              {practiceIndex < mistakeQuestions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => handleNavigatePractice(practiceIndex + 1)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133868] text-white font-semibold text-sm cursor-pointer"
                >
                  <span>Next Mistake · Հաջորդը</span>
                  <ArrowRight className="w-4 h-4 text-[#FACC15]" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPracticeActive(false)}
                  className="px-5 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white font-semibold text-sm cursor-pointer"
                >
                  Finish Practice · Ավարտել կրկնությունը
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Mistakes List Overview
  return (
    <div className="space-y-6 animate-fade-slide">
      {/* Header Banner */}
      <div className="rounded-2xl bg-[#0B2545] text-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#93C5FD] font-medium">
            Mistake Review &amp; Targeted Practice · Սխալների վերլուծություն
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            My Mistakes · Իմ սխալները
          </h1>
          <p className="mt-1.5 text-sm text-[#CBD5E1] tabular-nums">
            Initial mistakes: <strong className="text-white">{mistakeQuestions.length}</strong> · Mastered during review:{' '}
            <strong className="text-[#FACC15]">
              {masteredCount}/{mistakeQuestions.length}
            </strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => startPracticeSession(0)}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0B2545] font-bold text-sm sm:text-base transition-colors cursor-pointer whitespace-nowrap"
        >
          <PlayCircle className="w-5 h-5" />
          <span>Practice my mistakes · Կրկնել սխալները</span>
        </button>
      </div>

      {/* Mistake Cards */}
      <div className="space-y-4">
        {mistakeQuestions.map((q, idx) => {
          const initial = initialAnswers[q.id];
          const practice = mistakePracticeAnswers[q.id];
          const chosenOpt = q.options.find((o) => o.key === initial.selectedOption);
          const correctOpt = q.options.find((o) => o.key === q.correctOption);

          return (
            <article
              key={q.id}
              className="bg-white rounded-2xl border border-[#CFE2F7] shadow-sm p-5 sm:p-6 space-y-4"
            >
              {/* Meta header (zero pills, clean text separators) */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-[#475569]">
                  <span className="text-[#1D4ED8] font-bold tabular-nums">
                    Question #{q.id}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#0B2545]">{q.level}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    {q.section === 'reading' ? (
                      <>
                        <BookOpen className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        Reading · Ընթերցանություն
                      </>
                    ) : (
                      <>
                        <Headphones className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        Listening · Լսողական
                      </>
                    )}
                  </span>
                  {practice?.isCorrect && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#059669] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mastered in review · Շտկված է
                      </span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => startPracticeSession(idx)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EBF5FF] hover:bg-[#DBEAFE] text-[#1D4ED8] font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry Question · Կրկնել հարցը</span>
                </button>
              </div>

              {/* Original Question + Armenian translation */}
              <div className="space-y-1.5">
                <TranslatableText
                  en={q.questionEn}
                  hy={q.questionHy}
                  speed={speed}
                  textClassName="text-base sm:text-lg font-bold text-[#0B2545]"
                />
                <p className="text-sm text-[#1E3A8A] font-medium">{q.questionHy}</p>
              </div>

              {/* Student Answer vs Correct Answer */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#991B1B]">
                    <XCircle className="w-4 h-4 text-[#DC2626]" />
                    <span>Your Answer · Ձեր պատասխանը</span>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-[#7F1D1D]">
                    {chosenOpt?.key}. {chosenOpt?.en}
                  </div>
                  <div className="text-xs text-[#991B1B]/90 mt-0.5">
                    {chosenOpt?.hy}
                  </div>
                </div>

                <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#065F46]">
                    <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                    <span>Correct Answer · Ճիշտ պատասխան</span>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-[#064E3B]">
                    {correctOpt?.key}. {correctOpt?.en}
                  </div>
                  <div className="text-xs text-[#065F46]/90 mt-0.5">
                    {correctOpt?.hy}
                  </div>
                </div>
              </div>

              {/* Detailed Armenian Explanation */}
              <div className="rounded-xl bg-[#F8FBFF] border border-[#DBEAFE] p-4 space-y-2.5">
                <div className="text-xs font-bold text-[#1D4ED8]">
                  Բացատրություն · Armenian Explanation
                </div>
                <p className="text-sm text-[#0B2545] leading-relaxed">
                  {q.wrongExplanationsHy[initial.selectedOption]}
                </p>
                <p className="text-sm font-semibold text-[#065F46] leading-relaxed">
                  Ճիշտ պատասխան՝ {correctOpt?.en}. {q.correctExplanationHy}
                </p>
                <div className="pt-2 border-t border-[#DBEAFE]">
                  <div className="text-xs font-semibold text-[#475569] mb-1">
                    Supporting Excerpt / Rule · Հիմնավորում
                  </div>
                  <TranslatableText
                    en={q.evidenceEn}
                    hy={q.evidenceHy}
                    speed={speed}
                    textClassName="text-sm italic text-[#0B2545]"
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
