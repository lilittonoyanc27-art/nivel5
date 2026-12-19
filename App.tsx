import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Flag,
  Gauge,
  GraduationCap,
  Headphones,
  Languages,
  Menu,
  RotateCcw,
  SkipForward,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { AudioPlayer } from './AudioPlayer';
import { HomeView } from './HomeView';
import { MistakesView } from './MistakesView';
import { QuestionMap } from './QuestionMap';
import {
  ALL_QUESTIONS,
  CEFR_LEVELS,
  PASSAGE_BY_ID,
  QUESTION_BY_ID,
  TEST_DURATION_SECONDS,
} from './questionsData';
import { ResetModal } from './ResetModal';
import { ResultsView } from './ResultsView';
import { speakEnglish, stopSpeech } from './speech';
import { TranslatableText } from './TranslatableText';
import {
  AnswerRecord,
  NavTab,
  OptionKey,
  PersistedTestState,
  SpeechSpeed,
  TestMode,
} from './types';

const STORAGE_KEY = 'english_level_test_en_hy_state_v1';

const INITIAL_STATE: PersistedTestState = {
  mode: 'practice',
  currentQuestionId: 1,
  draftSelections: {},
  initialAnswers: {},
  mistakePracticeAnswers: {},
  flaggedIds: [],
  elapsedSeconds: 0,
  testFinished: false,
  translationHintsUsedInPlacement: 0,
  speechSpeed: 'normal',
  listenedPassageIds: [],
};

function loadState(): PersistedTestState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedTestState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      currentQuestionId:
        parsed.currentQuestionId &&
        parsed.currentQuestionId >= 1 &&
        parsed.currentQuestionId <= 36
          ? parsed.currentQuestionId
          : 1,
    };
  } catch {
    return INITIAL_STATE;
  }
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  const [state, setState] = useState<PersistedTestState>(() => loadState());
  const [activeTab, setActiveTab] = useState<NavTab>('full_test');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [optionTranslations, setOptionTranslations] = useState<Record<string, boolean>>({});
  const [fullPassageTranslationOpen, setFullPassageTranslationOpen] = useState(false);

  // Persist to localStorage on every state update
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const isQuizView =
    activeTab === 'reading' ||
    activeTab === 'listening' ||
    activeTab === 'full_test';

  // 50-minute timer tick during active test views
  useEffect(() => {
    if (!isQuizView || state.testFinished) return;
    const interval = window.setInterval(() => {
      setState((prev) => {
        if (prev.testFinished) return prev;
        const nextElapsed = prev.elapsedSeconds + 1;
        if (nextElapsed >= TEST_DURATION_SECONDS) {
          // Auto-finish test when 50 minutes elapse and grade all drafts
          const finalized: Record<number, AnswerRecord> = { ...prev.initialAnswers };
          for (const q of ALL_QUESTIONS) {
            if (!finalized[q.id]?.checked && prev.draftSelections[q.id]) {
              const sel = prev.draftSelections[q.id];
              finalized[q.id] = {
                selectedOption: sel,
                isCorrect: sel === q.correctOption,
                checked: true,
                answeredAt: Date.now(),
              };
            }
          }
          return {
            ...prev,
            elapsedSeconds: TEST_DURATION_SECONDS,
            initialAnswers: finalized,
            testFinished: true,
          };
        }
        return { ...prev, elapsedSeconds: nextElapsed };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isQuizView, state.testFinished]);

  // Reset per-question transient open translations when navigating
  useEffect(() => {
    setOptionTranslations({});
    setFullPassageTranslationOpen(false);
    stopSpeech();
  }, [state.currentQuestionId, activeTab]);

  const currentQuestion = QUESTION_BY_ID[state.currentQuestionId] || ALL_QUESTIONS[0];
  const currentPassage = PASSAGE_BY_ID[currentQuestion.passageId];
  const currentLevelMeta = CEFR_LEVELS.find((l) => l.level === currentQuestion.level)!;

  const revealedMode = state.mode === 'practice' || state.testFinished;
  const gradedRecord = state.initialAnswers[currentQuestion.id];
  const isCurrentChecked = Boolean(gradedRecord?.checked);
  const selectedOption: OptionKey | undefined = isCurrentChecked
    ? gradedRecord.selectedOption
    : state.draftSelections[currentQuestion.id];

  const remainingSeconds = Math.max(0, TEST_DURATION_SECONDS - state.elapsedSeconds);

  const stats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    let incorrect = 0;
    for (const q of ALL_QUESTIONS) {
      const rec = state.initialAnswers[q.id];
      const draft = state.draftSelections[q.id];
      if (rec?.checked) {
        answered += 1;
        if (rec.isCorrect) correct += 1;
        else incorrect += 1;
      } else if (draft) {
        answered += 1;
      }
    }
    return {
      answered,
      correct,
      incorrect,
      percent: Math.round((answered / ALL_QUESTIONS.length) * 100),
    };
  }, [state.initialAnswers, state.draftSelections]);

  const recordTranslationUsage = useCallback(() => {
    setState((prev) => {
      if (prev.mode === 'placement' && !prev.testFinished) {
        return {
          ...prev,
          translationHintsUsedInPlacement: prev.translationHintsUsedInPlacement + 1,
        };
      }
      return prev;
    });
  }, []);

  const handleSelectOption = (optionKey: OptionKey) => {
    // Prevent re-answering or double-scoring an already checked question
    if (isCurrentChecked) return;
    if (state.testFinished) return;

    setState((prev) => ({
      ...prev,
      draftSelections: {
        ...prev.draftSelections,
        [currentQuestion.id]: optionKey,
      },
    }));
  };

  const handleCheckAnswer = () => {
    const draft = state.draftSelections[currentQuestion.id];
    if (!draft || isCurrentChecked) return;

    const record: AnswerRecord = {
      selectedOption: draft,
      isCorrect: draft === currentQuestion.correctOption,
      checked: true,
      answeredAt: Date.now(),
    };

    setState((prev) => ({
      ...prev,
      initialAnswers: {
        ...prev.initialAnswers,
        [currentQuestion.id]: record,
      },
    }));
  };

  const handleToggleFlag = () => {
    setState((prev) => {
      const exists = prev.flaggedIds.includes(currentQuestion.id);
      return {
        ...prev,
        flaggedIds: exists
          ? prev.flaggedIds.filter((id) => id !== currentQuestion.id)
          : [...prev.flaggedIds, currentQuestion.id],
      };
    });
  };

  const handleFinishTest = () => {
    setState((prev) => {
      const finalized: Record<number, AnswerRecord> = { ...prev.initialAnswers };
      for (const q of ALL_QUESTIONS) {
        if (!finalized[q.id]?.checked && prev.draftSelections[q.id]) {
          const sel = prev.draftSelections[q.id];
          finalized[q.id] = {
            selectedOption: sel,
            isCorrect: sel === q.correctOption,
            checked: true,
            answeredAt: Date.now(),
          };
        }
      }
      return {
        ...prev,
        initialAnswers: finalized,
        testFinished: true,
      };
    });
    setActiveTab('results');
  };

  const handleConfirmReset = () => {
    stopSpeech();
    setState({
      ...INITIAL_STATE,
      mode: state.mode,
      speechSpeed: state.speechSpeed,
    });
    setResetModalOpen(false);
    setActiveTab('full_test');
  };

  const handleSetMode = (nextMode: TestMode) => {
    setState((prev) => ({
      ...prev,
      mode: nextMode,
    }));
  };

  const handleSetSpeed = (nextSpeed: SpeechSpeed) => {
    setState((prev) => ({
      ...prev,
      speechSpeed: nextSpeed,
    }));
  };

  const handleNavigateQuestion = (qId: number) => {
    const clamped = Math.max(1, Math.min(36, qId));
    setState((prev) => ({ ...prev, currentQuestionId: clamped }));
    if (activeTab === 'reading' && clamped > 18) {
      setActiveTab('full_test');
    } else if (activeTab === 'listening' && clamped <= 18) {
      setActiveTab('full_test');
    }
  };

  const handleSkipQuestion = () => {
    // Jump to next unanswered question, or simply next question
    for (let offset = 1; offset <= 36; offset++) {
      const candidateId = ((currentQuestion.id - 1 + offset) % 36) + 1;
      if (
        !state.initialAnswers[candidateId]?.checked &&
        !state.draftSelections[candidateId]
      ) {
        handleNavigateQuestion(candidateId);
        return;
      }
    }
    handleNavigateQuestion(currentQuestion.id < 36 ? currentQuestion.id + 1 : 1);
  };

  const handleNavClick = (tab: NavTab, jumpToId?: number) => {
    setMobileMenuOpen(false);
    setActiveTab(tab);
    if (jumpToId !== undefined) {
      setState((prev) => ({ ...prev, currentQuestionId: jumpToId }));
    } else if (tab === 'reading' && state.currentQuestionId > 18) {
      setState((prev) => ({ ...prev, currentQuestionId: 1 }));
    } else if (tab === 'listening' && state.currentQuestionId <= 18) {
      setState((prev) => ({ ...prev, currentQuestionId: 19 }));
    }
  };

  const handleRecordMistakePractice = (questionId: number, selected: OptionKey) => {
    const q = QUESTION_BY_ID[questionId];
    if (!q) return;
    setState((prev) => ({
      ...prev,
      mistakePracticeAnswers: {
        ...prev.mistakePracticeAnswers,
        [questionId]: {
          selectedOption: selected,
          isCorrect: selected === q.correctOption,
          checked: true,
          answeredAt: Date.now(),
        },
      },
    }));
  };

  const handleMarkPassageListened = (passageId: string) => {
    setState((prev) => {
      if (prev.listenedPassageIds.includes(passageId)) return prev;
      return {
        ...prev,
        listenedPassageIds: [...prev.listenedPassageIds, passageId],
      };
    });
  };

  const toggleOptionTranslation = (key: OptionKey) => {
    const next = !optionTranslations[key];
    setOptionTranslations((prev) => ({ ...prev, [key]: next }));
    if (next) recordTranslationUsage();
  };

  const navItems: Array<{ id: NavTab; en: string; hy: string }> = [
    { id: 'home', en: 'Home', hy: 'Գլխավոր էջ' },
    { id: 'reading', en: 'Reading', hy: 'Ընթերցանություն' },
    { id: 'listening', en: 'Listening', hy: 'Լսողական ընկալում' },
    { id: 'full_test', en: 'Full Test', hy: 'Ամբողջական թեստ' },
    { id: 'mistakes', en: 'My Mistakes', hy: 'Իմ սխալները' },
    { id: 'results', en: 'Results', hy: 'Արդյունքներ' },
  ];

  const isFlagged = state.flaggedIds.includes(currentQuestion.id);
  const showQuestionFeedback =
    (state.mode === 'practice' && isCurrentChecked) ||
    (state.testFinished && isCurrentChecked);

  return (
    <div className="min-h-screen flex flex-col bg-[#EDF5FF] text-[#0B2545]">
      {/* Dark Blue Top Navigation Bar */}
      <header className="bg-[#0B2545] text-white border-b border-white/10 shadow-sm">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 min-h-16 py-2 flex items-center justify-between gap-3">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FACC15] rounded-lg"
          >
            <div className="w-9 h-9 rounded-lg bg-[#1D4ED8] flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5 text-[#FACC15]" />
            </div>
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-white">
              English Level Test{' '}
              <span className="text-[#FACC15] font-bold hidden sm:inline">
                · Հայերեն
              </span>
            </span>
          </button>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-1"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-left whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-[#CBD5E1] hover:text-white hover:bg-white/10'
                  }`}
                >
                  <div className="text-xs font-bold leading-tight">
                    <span>{item.en}</span>
                    {item.id === 'mistakes' && revealedMode && stats.incorrect > 0 && (
                      <span className="ml-1 text-[11px] font-mono-tabular text-[#FACC15]">
                        ({stats.incorrect})
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[10px] leading-tight mt-0.5 ${
                      active ? 'text-[#DBEAFE]' : 'text-[#93C5FD]'
                    }`}
                  >
                    {item.hy}
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Right Action: Prominent Reset Button + Mobile Menu Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FACC15] hover:bg-[#FDE047] text-[#0B2545] font-bold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset · Սկսել նորից</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle menu"
              className="xl:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden bg-[#133868] border-t border-white/10 px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1D4ED8] text-white'
                      : 'bg-[#0B2545]/50 text-[#E0F2FE] hover:bg-[#0B2545]'
                  }`}
                >
                  <div className="text-sm font-bold leading-tight">
                    {item.en}
                    {item.id === 'mistakes' && revealedMode && stats.incorrect > 0
                      ? ` (${stats.incorrect})`
                      : ''}
                  </div>
                  <div className="text-xs text-[#93C5FD] mt-0.5">{item.hy}</div>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Bilingual Sub-bar with Armenian Menu Labels + Timer & Live Stats during Quiz */}
      <div className="bg-white border-b border-[#CFE2F7]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Mode Switcher & Speed Control */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center p-1 rounded-xl bg-[#EDF5FF] border border-[#CFE2F7]">
              <button
                type="button"
                onClick={() => handleSetMode('placement')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  state.mode === 'placement'
                    ? 'bg-[#0B2545] text-white shadow-xs'
                    : 'text-[#334155] hover:text-[#0B2545]'
                }`}
              >
                Placement Test · Ստուգում
              </button>
              <button
                type="button"
                onClick={() => handleSetMode('practice')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  state.mode === 'practice'
                    ? 'bg-[#1D4ED8] text-white shadow-xs'
                    : 'text-[#334155] hover:text-[#0B2545]'
                }`}
              >
                Practice Mode · Ուսուցում
              </button>
            </div>

            <div className="hidden sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#EDF5FF] border border-[#CFE2F7]">
              <Gauge className="w-3.5 h-3.5 text-[#1D4ED8] ml-1.5" />
              <button
                type="button"
                onClick={() => handleSetSpeed('slow')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  state.speechSpeed === 'slow'
                    ? 'bg-[#FACC15] text-[#0B2545]'
                    : 'text-[#475569] hover:text-[#0B2545]'
                }`}
              >
                0.75x
              </button>
              <button
                type="button"
                onClick={() => handleSetSpeed('normal')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  state.speechSpeed === 'normal'
                    ? 'bg-[#FACC15] text-[#0B2545]'
                    : 'text-[#475569] hover:text-[#0B2545]'
                }`}
              >
                1.0x
              </button>
            </div>
          </div>

          {/* Timer + Elapsed + Live Score Stats */}
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm tabular-nums">
            <div className="flex items-center gap-2 font-mono-tabular">
              <Clock
                className={`w-4 h-4 ${
                  remainingSeconds <= 300 ? 'text-[#DC2626]' : 'text-[#1D4ED8]'
                }`}
              />
              <span
                className={`font-bold ${
                  remainingSeconds <= 300 ? 'text-[#DC2626]' : 'text-[#0B2545]'
                }`}
                title="Remaining time out of 50 minutes"
              >
                {formatClock(remainingSeconds)}
              </span>
              <span className="text-[#94A3B8]" aria-hidden="true">
                /
              </span>
              <span className="text-[#64748B]" title="Elapsed time">
                Elapsed {formatClock(state.elapsedSeconds)}
              </span>
            </div>

            <div className="hidden md:flex items-center gap-2.5 text-xs font-semibold">
              <span className="text-[#1D4ED8]">
                {stats.answered}/36 ({stats.percent}%)
              </span>
              {revealedMode && (
                <>
                  <span className="text-[#CBD5E1]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#059669]">✓ {stats.correct}</span>
                  <span className="text-[#DC2626]">✕ {stats.incorrect}</span>
                </>
              )}
              {state.mode === 'placement' && state.translationHintsUsedInPlacement > 0 && (
                <>
                  <span className="text-[#CBD5E1]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#B45309]">
                    Hints: {state.translationHintsUsedInPlacement}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Thin Full-Width Completion Progress Bar */}
        <div className="w-full h-1 bg-[#E2E8F0]">
          <div
            className="h-full bg-[#1D4ED8] transition-all duration-300"
            style={{ width: `${stats.percent}%` }}
          />
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'home' && (
          <HomeView
            mode={state.mode}
            speed={state.speechSpeed}
            initialAnswers={state.initialAnswers}
            draftSelections={state.draftSelections}
            onSelectMode={handleSetMode}
            onStartSection={handleNavClick}
          />
        )}

        {activeTab === 'mistakes' && (
          <MistakesView
            mode={state.mode}
            testFinished={state.testFinished}
            speed={state.speechSpeed}
            onSpeedChange={handleSetSpeed}
            initialAnswers={state.initialAnswers}
            mistakePracticeAnswers={state.mistakePracticeAnswers}
            onRecordMistakePractice={handleRecordMistakePractice}
            onFinishTest={handleFinishTest}
            onGoToQuestion={(qId) => handleNavClick('full_test', qId)}
          />
        )}

        {activeTab === 'results' && (
          <ResultsView
            mode={state.mode}
            testFinished={state.testFinished}
            initialAnswers={state.initialAnswers}
            mistakePracticeAnswers={state.mistakePracticeAnswers}
            translationHintsUsedInPlacement={state.translationHintsUsedInPlacement}
            elapsedSeconds={state.elapsedSeconds}
            onNavigate={(tab) => handleNavClick(tab)}
            onFinishTest={handleFinishTest}
            onRequestReset={() => setResetModalOpen(true)}
          />
        )}

        {isQuizView && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Passage / Audio + Question + 4 Options + Explanation */}
            <div className="lg:col-span-8 space-y-5">
              {/* Section & Level Context Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#475569]">
                <div className="flex flex-wrap items-center gap-2 font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#1D4ED8]">
                    {currentQuestion.section === 'reading' ? (
                      <>
                        <BookOpen className="w-4 h-4" />
                        Part 1 · Reading · Ընթերցանություն
                      </>
                    ) : (
                      <>
                        <Headphones className="w-4 h-4" />
                        Part 2 · Listening · Լսողական ընկալում
                      </>
                    )}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#0B2545]">
                    {currentLevelMeta.level} — {currentLevelMeta.nameEn} ({currentLevelMeta.nameHy})
                  </span>
                </div>

                <div className="text-xs text-[#64748B]">
                  Click any English text for Armenian · Սեղմեք տեքստի վրա թարգմանելու համար
                </div>
              </div>

              {/* READING PASSAGE OR LISTENING AUDIO PLAYER */}
              {currentQuestion.section === 'reading' ? (
                <section className="bg-white rounded-2xl border border-[#CFE2F7] shadow-sm p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#E2E8F0]">
                    <div>
                      <h2 className="text-lg sm:text-xl font-extrabold text-[#0B2545]">
                        {currentPassage.titleEn}{' '}
                        <span className="text-sm sm:text-base font-medium text-[#475569]">
                          · {currentPassage.titleHy}
                        </span>
                      </h2>
                      <div className="mt-1">
                        <TranslatableText
                          en={currentPassage.instructionEn}
                          hy={currentPassage.instructionHy}
                          speed={state.speechSpeed}
                          wordInteractive={false}
                          showAudio={false}
                          onTranslationOpened={recordTranslationUsage}
                          textClassName="text-xs sm:text-sm text-[#475569]"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          speakEnglish({
                            text: currentPassage.fullTextEn,
                            speed: state.speechSpeed,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EBF5FF] hover:bg-[#DBEAFE] text-[#1D4ED8] font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>Read Text · Լսել</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const next = !fullPassageTranslationOpen;
                          setFullPassageTranslationOpen(next);
                          if (next) recordTranslationUsage();
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap ${
                          fullPassageTranslationOpen
                            ? 'bg-[#FACC15] text-[#0B2545] border-[#EAB308]'
                            : 'bg-white text-[#0B2545] border-[#BFDBFE] hover:bg-[#FEF9C3]'
                        }`}
                      >
                        <Languages className="w-4 h-4" />
                        <span>Հայերեն</span>
                      </button>
                    </div>
                  </div>

                  {/* Interactive Sentence-by-Sentence & Word-by-Word Reading Passage */}
                  <div className="space-y-3.5">
                    {currentPassage.sentences.map((sentence, idx) => (
                      <TranslatableText
                        key={`${currentPassage.id}-${idx}`}
                        en={sentence.en}
                        hy={sentence.hy}
                        speed={state.speechSpeed}
                        onTranslationOpened={recordTranslationUsage}
                        textClassName="text-lg sm:text-[20px] leading-relaxed text-[#0B2545]"
                      />
                    ))}
                  </div>

                  {fullPassageTranslationOpen && (
                    <div
                      onClick={() => setFullPassageTranslationOpen(false)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setFullPassageTranslationOpen(false);
                        }
                      }}
                      className="rounded-xl bg-[#F0F7FF] border border-[#BFDBFE] p-4 text-sm sm:text-base leading-relaxed text-[#1E3A8A] cursor-pointer animate-fade-slide"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-[#1D4ED8] mb-1.5">
                        <span>Ամբողջական հայերեն թարգմանություն · Full Armenian Translation</span>
                        <X className="w-4 h-4 text-[#64748B]" />
                      </div>
                      {currentPassage.fullTextHy}
                    </div>
                  )}
                </section>
              ) : (
                <AudioPlayer
                  passage={currentPassage}
                  speed={state.speechSpeed}
                  onSpeedChange={handleSetSpeed}
                  transcriptUnlocked={showQuestionFeedback}
                  onListened={handleMarkPassageListened}
                  onTranslationOpened={recordTranslationUsage}
                />
              )}

              {/* QUESTION & 4 ANSWER OPTIONS CARD */}
              <section className="bg-white rounded-2xl border border-[#CFE2F7] shadow-sm p-5 sm:p-6 space-y-5">
                {/* Question Header & Mark for Review */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm font-bold text-[#1D4ED8] tabular-nums">
                    Question {currentQuestion.id} of 36 · Հարց {currentQuestion.id} / 36
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleFlag}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      isFlagged
                        ? 'bg-[#FACC15] text-[#0B2545] border-[#EAB308]'
                        : 'bg-[#F8FAFC] text-[#475569] border-[#CBD5E1] hover:bg-[#FEF9C3] hover:text-[#0B2545]'
                    }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${isFlagged ? 'fill-current' : ''}`} />
                    <span>
                      {isFlagged
                        ? 'Marked for Review · Նշված է'
                        : 'Mark for Review · Նշել կրկնելու համար'}
                    </span>
                  </button>
                </div>

                {/* Question Prompt (Clickable for Armenian + Audio) */}
                <TranslatableText
                  key={`q-${currentQuestion.id}`}
                  en={`${currentQuestion.id}. ${currentQuestion.questionEn}`}
                  hy={`${currentQuestion.id}. ${currentQuestion.questionHy}`}
                  speed={state.speechSpeed}
                  onTranslationOpened={recordTranslationUsage}
                  textClassName="text-xl sm:text-2xl font-extrabold text-[#0B2545] leading-snug"
                />

                {/* 4 Options */}
                <div className="space-y-3" role="radiogroup" aria-label={currentQuestion.questionEn}>
                  {currentQuestion.options.map((opt) => {
                    const isSelected = selectedOption === opt.key;
                    const isCorrectOpt = opt.key === currentQuestion.correctOption;
                    const transOpen = Boolean(optionTranslations[opt.key]);

                    let cardStyle =
                      'bg-white border-[#CBD5E1] hover:border-[#2563EB] hover:bg-[#F8FBFF]';
                    let badgeStyle = 'bg-[#EDF5FF] text-[#0B2545]';
                    let statusTag: React.ReactNode = null;

                    if (showQuestionFeedback) {
                      if (isCorrectOpt) {
                        cardStyle =
                          'bg-[#ECFDF5] border-[#10B981] ring-1 ring-[#10B981]';
                        badgeStyle = 'bg-[#10B981] text-white';
                        statusTag = (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#065F46]">
                            <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                            Correct · Ճիշտ
                          </span>
                        );
                      } else if (isSelected && !isCorrectOpt) {
                        cardStyle =
                          'bg-[#FEF2F2] border-[#EF4444] ring-1 ring-[#EF4444]';
                        badgeStyle = 'bg-[#EF4444] text-white';
                        statusTag = (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#991B1B]">
                            <XCircle className="w-4 h-4 text-[#DC2626]" />
                            Your answer · Սխալ
                          </span>
                        );
                      } else {
                        cardStyle = 'bg-[#F8FAFC] border-[#E2E8F0] opacity-80';
                      }
                    } else if (isSelected) {
                      cardStyle =
                        'bg-[#EBF5FF] border-[#2563EB] ring-2 ring-[#2563EB]/25';
                      badgeStyle = 'bg-[#1D4ED8] text-white';
                    }

                    return (
                      <div
                        key={opt.key}
                        onClick={() => {
                          if (!isCurrentChecked && !state.testFinished) {
                            handleSelectOption(opt.key);
                          } else {
                            // Once checked/locked, clicking option text toggles its Armenian translation!
                            toggleOptionTranslation(opt.key);
                          }
                        }}
                        role="radio"
                        aria-checked={isSelected}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (!isCurrentChecked && !state.testFinished) {
                              handleSelectOption(opt.key);
                            } else {
                              toggleOptionTranslation(opt.key);
                            }
                          }
                        }}
                        className={`rounded-xl border p-3.5 sm:p-4 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${cardStyle}`}
                      >
                        <div className="flex items-start sm:items-center justify-between gap-3">
                          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                            <span
                              className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 transition-colors ${badgeStyle}`}
                            >
                              {opt.key}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="text-base sm:text-lg font-semibold text-[#0B2545] leading-snug">
                                {opt.en}
                              </div>
                              {statusTag && <div className="mt-1">{statusTag}</div>}
                            </div>
                          </div>

                          {/* Per-option Audio & Armenian Translate buttons */}
                          <div
                            className="flex items-center gap-1.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                speakEnglish({ text: opt.en, speed: state.speechSpeed })
                              }
                              aria-label={`Listen to option ${opt.key}`}
                              title="Listen · Լսել"
                              className="w-8 h-8 rounded-lg border border-[#BFDBFE] bg-white text-[#1D4ED8] hover:bg-[#EBF5FF] inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleOptionTranslation(opt.key)}
                              aria-pressed={transOpen}
                              title="Armenian translation · Հայերեն թարգմանություն"
                              className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                transOpen
                                  ? 'bg-[#FACC15] text-[#0B2545] border-[#EAB308]'
                                  : 'bg-white text-[#0B2545] border-[#BFDBFE] hover:bg-[#FEF9C3]'
                              }`}
                            >
                              <Languages className="w-3.5 h-3.5" />
                              <span>Հայերեն</span>
                            </button>
                          </div>
                        </div>

                        {transOpen && (
                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleOptionTranslation(opt.key);
                            }}
                            className="mt-2.5 ml-11 rounded-lg bg-[#F0F7FF] border border-[#BFDBFE] px-3.5 py-2.5 text-base text-[#1E3A8A] flex items-center justify-between gap-2 animate-fade-slide"
                          >
                            <span>{opt.hy}</span>
                            <X className="w-4 h-4 text-[#64748B] shrink-0" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Placement Test Mode Hint Notice when answered */}
                {state.mode === 'placement' && !state.testFinished && selectedOption && (
                  <div className="rounded-xl bg-[#F0F7FF] border border-[#BFDBFE] px-4 py-3 text-xs sm:text-sm text-[#1E3A8A] flex items-center justify-between gap-3">
                    <span>
                      Answer <strong>{selectedOption}</strong> saved. Explanations unlock after clicking <strong>Finish Test</strong>. · Պատասխանը պահպանված է։
                    </span>
                  </div>
                )}

                {/* DETAILED ARMENIAN EXPLANATION PANEL (after Check in Practice Mode, or after Finish) */}
                {showQuestionFeedback && gradedRecord && (
                  <div
                    className={`rounded-2xl border p-5 space-y-4 animate-fade-slide ${
                      gradedRecord.isCorrect
                        ? 'bg-[#ECFDF5] border-[#10B981]'
                        : 'bg-[#FEF2F2] border-[#EF4444]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {gradedRecord.isCorrect ? (
                        <CheckCircle2 className="w-6 h-6 text-[#059669] shrink-0" />
                      ) : (
                        <XCircle className="w-6 h-6 text-[#DC2626] shrink-0" />
                      )}
                      <div>
                        <h3
                          className={`text-base sm:text-lg font-extrabold ${
                            gradedRecord.isCorrect ? 'text-[#065F46]' : 'text-[#991B1B]'
                          }`}
                        >
                          {gradedRecord.isCorrect
                            ? 'Correct Answer! · Ճիշտ պատասխան'
                            : 'Incorrect Answer · Սխալ պատասխան — Բացատրություն'}
                        </h3>
                      </div>
                    </div>

                    {/* Specific explanation for the selected wrong option */}
                    {!gradedRecord.isCorrect && (
                      <p className="text-base text-[#7F1D1D] leading-relaxed">
                        {currentQuestion.wrongExplanationsHy[gradedRecord.selectedOption]}
                      </p>
                    )}

                    {/* Why the correct answer is right */}
                    <div className="rounded-xl bg-white/90 border border-[#A7F3D0] p-4 text-base text-[#064E3B] leading-relaxed">
                      <span className="font-bold">
                        Ճիշտ պատասխան՝ {currentQuestion.correctOption}.{' '}
                        {
                          currentQuestion.options.find(
                            (o) => o.key === currentQuestion.correctOption
                          )?.en
                        }
                        .{' '}
                      </span>
                      <span>{currentQuestion.correctExplanationHy}</span>
                    </div>

                    {/* Text Fragment / Evidence with click-to-translate & Audio */}
                    <div className="rounded-xl bg-white border border-[#CFE2F7] p-4 space-y-3">
                      <div>
                        <div className="text-xs font-bold text-[#1D4ED8] mb-1">
                          Supporting Text Excerpt · Տեքստի համապատասխան հատվածը
                        </div>
                        <TranslatableText
                          en={currentQuestion.evidenceEn}
                          hy={currentQuestion.evidenceHy}
                          speed={state.speechSpeed}
                          textClassName="text-sm sm:text-[15px] italic text-[#0B2545]"
                        />
                      </div>

                      <div className="pt-2.5 border-t border-[#E2E8F0]">
                        <div className="text-xs font-bold text-[#0B2545] mb-1">
                          Grammar / Comprehension Rule · Կանոն և հուշում
                        </div>
                        <TranslatableText
                          en={currentQuestion.ruleOrTipEn}
                          hy={currentQuestion.ruleOrTipHy}
                          speed={state.speechSpeed}
                          wordInteractive={false}
                          textClassName="text-sm text-[#334155]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation & Action Footer Buttons */}
                <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentQuestion.id === 1}
                      onClick={() => handleNavigateQuestion(currentQuestion.id - 1)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] disabled:opacity-40 text-[#0B2545] font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Previous</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSkipQuestion}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#FEF9C3] text-[#475569] hover:text-[#0B2545] border border-[#CBD5E1] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <SkipForward className="w-4 h-4" />
                      <span>Skip</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {state.mode === 'practice' && !isCurrentChecked && !state.testFinished && (
                      <button
                        type="button"
                        disabled={!selectedOption}
                        onClick={handleCheckAnswer}
                        className="px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] disabled:opacity-40 text-[#0B2545] font-bold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        Check Answer · Ստուգել պատասխանը
                      </button>
                    )}

                    {currentQuestion.id < 36 ? (
                      <button
                        type="button"
                        onClick={() => handleNavigateQuestion(currentQuestion.id + 1)}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>Next · Հաջորդը</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleFinishTest}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133868] text-white font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Flag className="w-4 h-4 text-[#FACC15]" />
                        <span>Finish Test · Ավարտել թեստը</span>
                      </button>
                    )}
                  </div>
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN: Interactive 36-Question Map */}
            <div className="lg:col-span-4">
              <QuestionMap
                currentQuestionId={currentQuestion.id}
                mode={state.mode}
                testFinished={state.testFinished}
                draftSelections={state.draftSelections}
                initialAnswers={state.initialAnswers}
                flaggedIds={state.flaggedIds}
                onSelectQuestion={handleNavigateQuestion}
                onFinishTest={handleFinishTest}
                onRequestReset={() => setResetModalOpen(true)}
              />
            </div>
          </div>
        )}
      </main>

      {/* Quiet Bilingual Footer */}
      <footer className="bg-white border-t border-[#CFE2F7] mt-8">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
          <span>
            English Level Test — English · Հայերեն (CEFR A1–C2 Reading &amp; Listening)
          </span>
          <span>
            Approximate level estimate · Not an official EF SET certificate
          </span>
        </div>
      </footer>

      {/* Reset Confirmation Modal */}
      <ResetModal
        open={resetModalOpen}
        onCancel={() => setResetModalOpen(false)}
        onConfirm={handleConfirmReset}
      />
    </div>
  );
}
