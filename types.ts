export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type SkillSection = 'reading' | 'listening';

export type OptionKey = 'A' | 'B' | 'C' | 'D';

export type TestMode = 'placement' | 'practice';

export type NavTab =
  | 'home'
  | 'reading'
  | 'listening'
  | 'full_test'
  | 'mistakes'
  | 'results';

export type SpeechSpeed = 'normal' | 'slow';

export interface PassageSentence {
  en: string;
  hy: string;
}

export interface PassageGroup {
  id: string;
  section: SkillSection;
  level: CEFRLevel;
  titleEn: string;
  titleHy: string;
  instructionEn: string;
  instructionHy: string;
  fullTextEn: string;
  fullTextHy: string;
  sentences: PassageSentence[];
}

export interface QuestionOption {
  key: OptionKey;
  en: string;
  hy: string;
}

export interface TestQuestion {
  id: number;
  passageId: string;
  section: SkillSection;
  level: CEFRLevel;
  questionEn: string;
  questionHy: string;
  options: QuestionOption[];
  correctOption: OptionKey;
  evidenceEn: string;
  evidenceHy: string;
  ruleOrTipEn: string;
  ruleOrTipHy: string;
  correctExplanationHy: string;
  wrongExplanationsHy: Record<OptionKey, string>;
}

export interface AnswerRecord {
  selectedOption: OptionKey;
  isCorrect: boolean;
  checked: boolean;
  answeredAt: number;
}

export interface PersistedTestState {
  mode: TestMode;
  currentQuestionId: number;
  /** Draft selection before clicking Check Answer in practice mode, or submitted choice in placement mode */
  draftSelections: Record<number, OptionKey>;
  /** Initial graded answers — never overwritten by mistake practice so first-attempt accuracy stays pure */
  initialAnswers: Record<number, AnswerRecord>;
  /** Separate tracking for re-practicing mistakes */
  mistakePracticeAnswers: Record<number, AnswerRecord>;
  flaggedIds: number[];
  elapsedSeconds: number;
  testFinished: boolean;
  translationHintsUsedInPlacement: number;
  speechSpeed: SpeechSpeed;
  listenedPassageIds: string[];
}

export interface LevelScoreSummary {
  level: CEFRLevel;
  nameEn: string;
  nameHy: string;
  questionIds: number[];
  readingCorrect: number;
  readingTotal: number;
  listeningCorrect: number;
  listeningTotal: number;
  totalCorrect: number;
  totalQuestions: number;
  answeredCount: number;
  passedThreshold: boolean;
}

export interface AssessmentResult {
  totalScore: number;
  totalQuestions: number;
  answeredCount: number;
  incorrectCount: number;
  percentage: number;
  readingScore: number;
  readingTotal: number;
  listeningScore: number;
  listeningTotal: number;
  levelBreakdown: LevelScoreSummary[];
  estimatedLevel: CEFRLevel | 'PRE_A1' | 'INSUFFICIENT';
  estimatedTitleEn: string;
  estimatedTitleHy: string;
  isPreliminary: boolean;
  preliminaryReasonEn: string;
  preliminaryReasonHy: string;
  strengths: Array<{ en: string; hy: string }>;
  weaknesses: Array<{ en: string; hy: string }>;
  recommendationsHy: Array<{ titleHy: string; detailHy: string; focusLevel: string }>;
}
