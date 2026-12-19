import React from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  Flag,
  Headphones,
  RotateCcw,
  X,
} from 'lucide-react';
import { ALL_QUESTIONS } from './questionsData';
import { AnswerRecord, OptionKey, TestMode } from './types';

interface QuestionMapProps {
  currentQuestionId: number;
  mode: TestMode;
  testFinished: boolean;
  draftSelections: Record<number, OptionKey>;
  initialAnswers: Record<number, AnswerRecord>;
  flaggedIds: number[];
  onSelectQuestion: (questionId: number) => void;
  onFinishTest: () => void;
  onRequestReset: () => void;
}

export const QuestionMap: React.FC<QuestionMapProps> = ({
  currentQuestionId,
  mode,
  testFinished,
  draftSelections,
  initialAnswers,
  flaggedIds,
  onSelectQuestion,
  onFinishTest,
  onRequestReset,
}) => {
  const readingQuestions = ALL_QUESTIONS.filter((q) => q.section === 'reading');
  const listeningQuestions = ALL_QUESTIONS.filter((q) => q.section === 'listening');

  const revealedMode = mode === 'practice' || testFinished;

  const answeredCount = ALL_QUESTIONS.filter(
    (q) => Boolean(initialAnswers[q.id]?.checked || draftSelections[q.id])
  ).length;

  const correctCount = ALL_QUESTIONS.filter(
    (q) => initialAnswers[q.id]?.checked && initialAnswers[q.id]?.isCorrect
  ).length;

  const incorrectCount = ALL_QUESTIONS.filter(
    (q) => initialAnswers[q.id]?.checked && !initialAnswers[q.id]?.isCorrect
  ).length;

  const renderTile = (qId: number, level: string) => {
    const isCurrent = qId === currentQuestionId;
    const isFlagged = flaggedIds.includes(qId);
    const graded = initialAnswers[qId];
    const hasDraft = Boolean(draftSelections[qId]);

    let tileClasses =
      'bg-[#E2E8F0] text-[#334155] border-[#CBD5E1] hover:bg-[#CBD5E1]';
    let statusLabel = 'Unanswered';
    let indicator: React.ReactNode = null;

    if (isCurrent) {
      tileClasses =
        'bg-[#2563EB] text-white border-[#1D4ED8] ring-2 ring-[#93C5FD] shadow-sm';
      statusLabel = 'Current question';
    } else if (isFlagged && !(revealedMode && graded?.checked)) {
      tileClasses =
        'bg-[#FACC15] text-[#0B2545] border-[#EAB308] hover:bg-[#FDE047] font-bold';
      statusLabel = 'Flagged for review';
      indicator = <Bookmark className="w-2.5 h-2.5 fill-current absolute top-1 right-1" />;
    } else if (revealedMode && graded?.checked) {
      if (graded.isCorrect) {
        tileClasses =
          'bg-[#10B981] text-white border-[#059669] hover:bg-[#059669]';
        statusLabel = 'Correct';
        indicator = <Check className="w-2.5 h-2.5 stroke-[3] absolute top-1 right-1" />;
      } else {
        tileClasses =
          'bg-[#EF4444] text-white border-[#DC2626] hover:bg-[#DC2626]';
        statusLabel = 'Incorrect';
        indicator = <X className="w-2.5 h-2.5 stroke-[3] absolute top-1 right-1" />;
      }
    } else if (!revealedMode && (graded?.checked || hasDraft)) {
      tileClasses =
        'bg-[#DBEAFE] text-[#1E3A8A] border-[#60A5FA] hover:bg-[#BFDBFE] font-semibold';
      statusLabel = 'Answered';
      indicator = <Check className="w-2.5 h-2.5 absolute top-1 right-1 text-[#1D4ED8]" />;
    }

    return (
      <button
        key={qId}
        type="button"
        onClick={() => onSelectQuestion(qId)}
        title={`Q${qId} (${level}) — ${statusLabel}${isFlagged ? ' · Flagged' : ''}`}
        aria-label={`Question ${qId}, level ${level}, ${statusLabel}`}
        className={`relative h-10 rounded-lg border text-sm font-semibold tabular-nums flex items-center justify-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${tileClasses}`}
      >
        <span>{qId}</span>
        {indicator}
        {isFlagged && (isCurrent || (revealedMode && graded?.checked)) && (
          <span
            className="w-2 h-2 rounded-full bg-[#FACC15] border border-[#0B2545]/40 absolute -top-0.5 -right-0.5"
            aria-hidden="true"
          />
        )}
      </button>
    );
  };

  return (
    <aside className="bg-white rounded-2xl border border-[#CFE2F7] shadow-sm p-5 sticky top-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
        <div>
          <h2 className="text-base font-bold text-[#0B2545]">
            Question Map · 1–36
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Հարցերի քարտեզ · {answeredCount}/36 պատասխանված
          </p>
        </div>
        <span className="text-sm font-bold font-mono-tabular text-[#1D4ED8]">
          {Math.round((answeredCount / 36) * 100)}%
        </span>
      </div>

      {/* Progress Bar */}
      <div className="mt-3 mb-4">
        <div className="w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
          <div
            className="h-full bg-[#1D4ED8] rounded-full transition-all duration-300"
            style={{ width: `${Math.round((answeredCount / 36) * 100)}%` }}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] tabular-nums">
          {revealedMode ? (
            <>
              <span className="text-[#059669] font-semibold">
                ✓ {correctCount} Correct · Ճիշտ
              </span>
              <span className="text-[#DC2626] font-semibold">
                ✕ {incorrectCount} Wrong · Սխալ
              </span>
            </>
          ) : (
            <span>
              Placement Mode · Գնահատականը կբացվի ավարտից հետո
            </span>
          )}
        </div>
      </div>

      {/* Part 1: Reading 1-18 */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-xs font-semibold text-[#0B2545] mb-2">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>Reading · Ընթերցանություն</span>
          </span>
          <span className="text-[#64748B] font-normal">1–18</span>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {readingQuestions.map((q) => renderTile(q.id, q.level))}
        </div>
      </div>

      {/* Part 2: Listening 19-36 */}
      <div className="mb-5">
        <div className="flex items-center justify-between text-xs font-semibold text-[#0B2545] mb-2">
          <span className="inline-flex items-center gap-1.5">
            <Headphones className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>Listening · Լսողական</span>
          </span>
          <span className="text-[#64748B] font-normal">19–36</span>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {listeningQuestions.map((q) => renderTile(q.id, q.level))}
        </div>
      </div>

      {/* Color Legend */}
      <div className="pt-4 border-t border-[#E2E8F0] grid grid-cols-2 gap-y-2 gap-x-2 text-xs text-[#334155]">
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-[#2563EB] shrink-0" />
          <span>Current · Ընթացիկ</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-[#10B981] shrink-0" />
          <span>Correct · Ճիշտ</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-[#EF4444] shrink-0" />
          <span>Wrong · Սխալ</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-[#FACC15] border border-[#EAB308] shrink-0" />
          <span>Review · Նշված ({flaggedIds.length})</span>
        </div>
        <div className="flex items-center gap-2 col-span-2">
          <span className="w-3.5 h-3.5 rounded bg-[#E2E8F0] border border-[#CBD5E1] shrink-0" />
          <span>Unanswered · Առանց պատասխանի</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-5 pt-4 border-t border-[#E2E8F0] flex flex-col gap-2">
        <button
          type="button"
          onClick={onFinishTest}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133868] text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
        >
          <Flag className="w-4 h-4 text-[#FACC15]" />
          <span>
            {testFinished
              ? 'View Results · Տեսնել արդյունքները'
              : 'Finish Test · Ավարտել թեստը'}
          </span>
        </button>

        <button
          type="button"
          onClick={onRequestReset}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#FEF2F2] text-[#475569] hover:text-[#DC2626] border border-[#CBD5E1] hover:border-[#FECACA] font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset · Սկսել նորից</span>
        </button>
      </div>
    </aside>
  );
};
