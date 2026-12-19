import React from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  Headphones,
  Info,
  PlayCircle,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import { calculateAssessment } from './scoring';
import { AnswerRecord, NavTab, TestMode } from './types';

interface ResultsViewProps {
  mode: TestMode;
  testFinished: boolean;
  initialAnswers: Record<number, AnswerRecord>;
  mistakePracticeAnswers: Record<number, AnswerRecord>;
  translationHintsUsedInPlacement: number;
  elapsedSeconds: number;
  onNavigate: (tab: NavTab) => void;
  onFinishTest: () => void;
  onRequestReset: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ResultsView: React.FC<ResultsViewProps> = ({
  mode,
  testFinished,
  initialAnswers,
  mistakePracticeAnswers,
  translationHintsUsedInPlacement,
  elapsedSeconds,
  onNavigate,
  onFinishTest,
  onRequestReset,
}) => {
  const result = calculateAssessment(
    initialAnswers,
    mode,
    translationHintsUsedInPlacement
  );

  const mistakePracticeTotal = Object.keys(mistakePracticeAnswers).length;
  const mistakePracticeMastered = Object.values(mistakePracticeAnswers).filter(
    (r) => r.isCorrect
  ).length;

  // If user is in Placement Mode and hasn't finished yet, offer Finish button first
  if (mode === 'placement' && !testFinished) {
    return (
      <div className="bg-white rounded-2xl border border-[#CFE2F7] shadow-sm p-8 text-center max-w-2xl mx-auto animate-fade-slide">
        <div className="w-12 h-12 rounded-xl bg-[#EBF5FF] text-[#1D4ED8] flex items-center justify-center mx-auto mb-4">
          <Award className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-[#0B2545]">
          Ready to See Your CEFR Level? · Պատրա՞ստ եք տեսնել ձեր արդյունքը
        </h2>
        <p className="mt-2 text-sm text-[#475569] leading-relaxed">
          You are currently in Placement Test mode. Finish the test to grade all answered questions, determine your approximate CEFR level, and unlock detailed Armenian explanations.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('full_test')}
            className="px-5 py-2.5 rounded-xl bg-[#EBF5FF] hover:bg-[#DBEAFE] text-[#1D4ED8] font-semibold text-sm cursor-pointer"
          >
            Continue Test · Շարունակել թեստը
          </button>
          <button
            type="button"
            onClick={onFinishTest}
            className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133868] text-white font-semibold text-sm cursor-pointer"
          >
            Finish &amp; Calculate Level · Ավարտել և ստանալ արդյունքը
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-slide">
      {/* Main CEFR Assessment Hero */}
      <section className="rounded-2xl bg-[#0B2545] text-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="text-xs sm:text-sm font-medium text-[#93C5FD]">
              CEFR Assessment Summary · Արդյունքների ամփոփում · Time: {formatDuration(elapsedSeconds)}
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white [text-wrap:balance]">
              {result.estimatedLevel === 'INSUFFICIENT' ? (
                <span className="text-[#FACC15]">Insufficient Data</span>
              ) : result.estimatedLevel === 'PRE_A1' ? (
                <span className="text-[#FACC15]">Pre-A1</span>
              ) : (
                <>
                  Estimated Level:{' '}
                  <span className="text-[#FACC15]">{result.estimatedLevel}</span>
                </>
              )}
            </h1>
            <div className="text-base sm:text-lg font-semibold text-[#E0F2FE]">
              {result.estimatedTitleEn}
            </div>
            <div className="text-sm sm:text-base text-[#BFDBFE]">
              {result.estimatedTitleHy}
            </div>

            {result.isPreliminary && (
              <div className="mt-3 rounded-xl bg-[#FACC15]/15 border border-[#FACC15]/50 p-3.5 text-xs sm:text-sm text-[#FEF9C3] flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold text-[#FACC15]">
                    Preliminary Result · Նախնական արդյունք
                  </div>
                  <p>{result.preliminaryReasonEn}</p>
                  <p className="text-[#FEF08A]">{result.preliminaryReasonHy}</p>
                </div>
              </div>
            )}
          </div>

          {/* Score Ring / Summary Tile */}
          <div className="bg-[#133868] rounded-2xl border border-white/15 p-5 min-w-[230px] text-center space-y-2 shrink-0">
            <div className="text-xs font-medium text-[#93C5FD]">
              Total Score · Ընդհանուր միավոր
            </div>
            <div className="text-4xl sm:text-5xl font-extrabold font-mono-tabular text-[#FACC15]">
              {result.totalScore}
              <span className="text-xl text-[#93C5FD] font-semibold">/36</span>
            </div>
            <div className="text-sm font-semibold text-white tabular-nums">
              {result.percentage}% Correct · Ճիշտ պատասխաններ
            </div>
            <div className="text-xs text-[#CBD5E1] tabular-nums">
              Answered: {result.answeredCount}/36 · Wrong: {result.incorrectCount}
            </div>
          </div>
        </div>

        {/* EF SET Disclaimer */}
        <div className="mt-6 pt-4 border-t border-white/15 flex items-start gap-2.5 text-xs text-[#CBD5E1]">
          <Info className="w-4 h-4 text-[#93C5FD] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            This result is an approximate estimate of Reading and Listening skills and is not an official EF SET certificate. ·{' '}
            <span className="text-[#E0F2FE]">
              Այս արդյունքը ընթերցանության և լսողական ընկալման մոտավոր գնահատական է և չի հանդիսանում պաշտոնական EF SET վկայական։
            </span>
          </p>
        </div>
      </section>

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#CFE2F7] p-5 shadow-sm">
          <div className="text-xs font-semibold text-[#475569]">
            Reading · Ընթերցանություն
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono-tabular text-[#0B2545]">
              {result.readingScore}/18
            </span>
            <BookOpen className="w-5 h-5 text-[#1D4ED8]" />
          </div>
          <div className="mt-2 w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
            <div
              className="h-full bg-[#1D4ED8] rounded-full"
              style={{ width: `${Math.round((result.readingScore / 18) * 100)}%` }}
            />
          </div>
          <div className="mt-1.5 text-xs text-[#64748B] tabular-nums">
            {Math.round((result.readingScore / 18) * 100)}% accuracy
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#CFE2F7] p-5 shadow-sm">
          <div className="text-xs font-semibold text-[#475569]">
            Listening · Լսողական
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono-tabular text-[#0B2545]">
              {result.listeningScore}/18
            </span>
            <Headphones className="w-5 h-5 text-[#0284C7]" />
          </div>
          <div className="mt-2 w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
            <div
              className="h-full bg-[#0284C7] rounded-full"
              style={{ width: `${Math.round((result.listeningScore / 18) * 100)}%` }}
            />
          </div>
          <div className="mt-1.5 text-xs text-[#64748B] tabular-nums">
            {Math.round((result.listeningScore / 18) * 100)}% accuracy
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#CFE2F7] p-5 shadow-sm">
          <div className="text-xs font-semibold text-[#475569]">
            Completed · Պատասխանված
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono-tabular text-[#0B2545]">
              {result.answeredCount}/36
            </span>
            <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
          </div>
          <div className="mt-2 w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
            <div
              className="h-full bg-[#10B981] rounded-full"
              style={{ width: `${Math.round((result.answeredCount / 36) * 100)}%` }}
            />
          </div>
          <div className="mt-1.5 text-xs text-[#64748B] tabular-nums">
            {Math.round((result.answeredCount / 36) * 100)}% of test
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#CFE2F7] p-5 shadow-sm">
          <div className="text-xs font-semibold text-[#475569]">
            Mistake Practice · Կրկնություն
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono-tabular text-[#0B2545]">
              {mistakePracticeMastered}/{result.incorrectCount}
            </span>
            <TrendingUp className="w-5 h-5 text-[#CA8A04]" />
          </div>
          <div className="mt-2 w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
            <div
              className="h-full bg-[#FACC15] rounded-full"
              style={{
                width:
                  result.incorrectCount > 0
                    ? `${Math.round((mistakePracticeMastered / result.incorrectCount) * 100)}%`
                    : '100%',
              }}
            />
          </div>
          <div className="mt-1.5 text-xs text-[#64748B] tabular-nums">
            {mistakePracticeTotal > 0
              ? `${mistakePracticeMastered} mistakes fixed separately`
              : result.incorrectCount > 0
                ? 'Ready to practice mistakes'
                : 'Zero mistakes to fix'}
          </div>
        </div>
      </section>

      {/* Chart + Level Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Visual SVG Bar Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#CFE2F7] p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-lg font-bold text-[#0B2545]">
                Score by CEFR Level · Արդյունքներն ըստ մակարդակների
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                Each level has 6 questions (3 Reading + 3 Listening). Dashed line marks the 5/6 threshold.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#1D4ED8]" />
                Reading
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#FACC15] border border-[#EAB308]" />
                Listening
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 600 260"
              className="w-full min-w-[420px] h-auto"
              role="img"
              aria-label="Bar chart showing CEFR A1 to C2 scores out of 6"
            >
              {/* Horizontal grid lines 0..6 */}
              {[0, 1, 2, 3, 4, 5, 6].map((val) => {
                const y = 215 - val * 30;
                const isThreshold = val === 5;
                return (
                  <g key={val}>
                    <line
                      x1="44"
                      y1={y}
                      x2="584"
                      y2={y}
                      stroke={isThreshold ? '#10B981' : '#E2E8F0'}
                      strokeWidth={isThreshold ? 1.5 : 1}
                      strokeDasharray={isThreshold ? '5 4' : undefined}
                    />
                    <text
                      x="32"
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill={isThreshold ? '#059669' : '#64748B'}
                      fontWeight={isThreshold ? '700' : '500'}
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              <text
                x="582"
                y="58"
                textAnchor="end"
                fontSize="10"
                fill="#059669"
                fontWeight="700"
              >
                5/6 CEFR Target
              </text>

              {/* Stacked Reading + Listening Bars */}
              {result.levelBreakdown.map((item, idx) => {
                const x = 68 + idx * 86;
                const barWidth = 48;
                const readingHeight = item.readingCorrect * 30;
                const listeningHeight = item.listeningCorrect * 30;
                const totalHeight = readingHeight + listeningHeight;
                const readingY = 215 - readingHeight;
                const listeningY = readingY - listeningHeight;

                return (
                  <g key={item.level}>
                    {/* Background capacity bar */}
                    <rect
                      x={x}
                      y={35}
                      width={barWidth}
                      height={180}
                      rx={8}
                      fill="#F1F5F9"
                    />
                    {/* Reading segment (bottom) */}
                    {readingHeight > 0 && (
                      <rect
                        x={x}
                        y={readingY}
                        width={barWidth}
                        height={readingHeight}
                        rx={listeningHeight === 0 ? 6 : 0}
                        fill="#1D4ED8"
                      />
                    )}
                    {/* Listening segment (top) */}
                    {listeningHeight > 0 && (
                      <rect
                        x={x}
                        y={listeningY}
                        width={barWidth}
                        height={listeningHeight}
                        rx={6}
                        fill="#FACC15"
                      />
                    )}
                    {/* Total label above bar */}
                    <text
                      x={x + barWidth / 2}
                      y={Math.max(24, 215 - totalHeight - 7)}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      fill="#0B2545"
                    >
                      {item.totalCorrect}/6
                    </text>
                    {/* X-axis CEFR label */}
                    <text
                      x={x + barWidth / 2}
                      y="236"
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      fill="#0B2545"
                    >
                      {item.level}
                    </text>
                    <text
                      x={x + barWidth / 2}
                      y="251"
                      textAnchor="middle"
                      fontSize="10"
                      fill="#64748B"
                    >
                      {item.nameHy.split(' ')[0]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Detailed A1-C2 Breakdown Table */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#CFE2F7] p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#0B2545] mb-4">
            Level Breakdown · Մակարդակների մանրամասն աղյուսակ
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                  <th className="py-2 pr-2 font-semibold">Level</th>
                  <th className="py-2 px-2 font-semibold text-center">Read</th>
                  <th className="py-2 px-2 font-semibold text-center">Listen</th>
                  <th className="py-2 pl-2 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {result.levelBreakdown.map((lvl) => (
                  <tr key={lvl.level}>
                    <td className="py-3 pr-2">
                      <div className="font-bold text-[#0B2545]">
                        {lvl.level} · {lvl.nameEn}
                      </div>
                      <div className="text-xs text-[#64748B]">{lvl.nameHy}</div>
                    </td>
                    <td className="py-3 px-2 text-center font-mono-tabular text-[#1D4ED8] font-semibold">
                      {lvl.readingCorrect}/3
                    </td>
                    <td className="py-3 px-2 text-center font-mono-tabular text-[#0B2545] font-semibold">
                      {lvl.listeningCorrect}/3
                    </td>
                    <td className="py-3 pl-2 text-right font-mono-tabular">
                      <span
                        className={`font-bold ${
                          lvl.passedThreshold
                            ? 'text-[#059669]'
                            : lvl.totalCorrect >= 4
                              ? 'text-[#CA8A04]'
                              : 'text-[#DC2626]'
                        }`}
                      >
                        {lvl.totalCorrect}/6
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Strengths & Weaknesses */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#CFE2F7] p-6 shadow-sm">
          <h2 className="text-base sm:text-lg font-bold text-[#065F46] mb-3">
            Strengths · Ուժեղ կողմեր
          </h2>
          {result.strengths.length > 0 ? (
            <ul className="space-y-3">
              {result.strengths.map((item, idx) => (
                <li
                  key={idx}
                  className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3.5 text-sm"
                >
                  <div className="font-semibold text-[#064E3B]">{item.en}</div>
                  <div className="text-[#065F46] mt-0.5">{item.hy}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#475569]">
              Complete more questions to highlight your strongest English skills. · Ավարտեք ավելի շատ հարցեր՝ ձեր ուժեղ կողմերը տեսնելու համար։
            </p>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#CFE2F7] p-6 shadow-sm">
          <h2 className="text-base sm:text-lg font-bold text-[#991B1B] mb-3">
            Areas to Improve · Թույլ կողմեր
          </h2>
          {result.weaknesses.length > 0 ? (
            <ul className="space-y-3">
              {result.weaknesses.map((item, idx) => (
                <li
                  key={idx}
                  className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3.5 text-sm"
                >
                  <div className="font-semibold text-[#7F1D1D]">{item.en}</div>
                  <div className="text-[#991B1B] mt-0.5">{item.hy}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#475569]">
              No major weak areas detected based on your answered questions. · Առայժմ լուրջ թույլ կողմեր չեն հայտնաբերվել։
            </p>
          )}
        </div>
      </section>

      {/* Personalized Armenian Study Recommendations */}
      <section className="bg-white rounded-2xl border border-[#CFE2F7] p-6 shadow-sm">
        <h2 className="text-lg font-bold text-[#0B2545]">
          Առաջարկություններ ուսումնասիրության համար · Study Recommendations
        </h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {result.recommendationsHy.map((rec, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-[#F8FBFF] border border-[#DBEAFE] p-4 space-y-1.5"
            >
              <div className="text-xs font-bold text-[#1D4ED8]">
                Focus: {rec.focusLevel}
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[#0B2545]">
                {rec.titleHy}
              </h3>
              <p className="text-sm text-[#334155] leading-relaxed">
                {rec.detailHy}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex flex-wrap items-center gap-3">
          {result.incorrectCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('mistakes')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0B2545] font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <PlayCircle className="w-4 h-4" />
              <span>Practice My Mistakes · Կրկնել սխալները ({result.incorrectCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('full_test')}
            className="px-5 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            Review Questions · Վերանայել հարցերը
          </button>
        </div>

        <button
          type="button"
          onClick={onRequestReset}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0B2545] hover:bg-[#133868] text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4 text-[#FACC15]" />
          <span>Retake Test · Սկսել նորից</span>
        </button>
      </div>
    </div>
  );
};
