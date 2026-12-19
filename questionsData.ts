import { LISTENING_PASSAGES, LISTENING_QUESTIONS } from './listeningQuestions';
import { READING_PASSAGES, READING_QUESTIONS } from './readingQuestions';
import { CEFRLevel, PassageGroup, TestQuestion } from './types';

export const ALL_PASSAGES: PassageGroup[] = [
  ...READING_PASSAGES,
  ...LISTENING_PASSAGES,
];

export const ALL_QUESTIONS: TestQuestion[] = [
  ...READING_QUESTIONS,
  ...LISTENING_QUESTIONS,
];

export const PASSAGE_BY_ID: Record<string, PassageGroup> = ALL_PASSAGES.reduce(
  (acc, passage) => {
    acc[passage.id] = passage;
    return acc;
  },
  {} as Record<string, PassageGroup>
);

export const QUESTION_BY_ID: Record<number, TestQuestion> = ALL_QUESTIONS.reduce(
  (acc, q) => {
    acc[q.id] = q;
    return acc;
  },
  {} as Record<number, TestQuestion>
);

export const CEFR_LEVELS: Array<{
  level: CEFRLevel;
  nameEn: string;
  nameHy: string;
  descriptionEn: string;
  descriptionHy: string;
  questionIds: number[];
}> = [
  {
    level: 'A1',
    nameEn: 'Beginner',
    nameHy: 'Սկսնակ',
    descriptionEn: 'Everyday words, simple personal details, and short familiar sentences.',
    descriptionHy: 'Առօրյա բառեր, պարզ անձնական տեղեկություններ և կարճ ծանոթ նախադասություններ։',
    questionIds: [1, 2, 3, 19, 20, 21],
  },
  {
    level: 'A2',
    nameEn: 'Elementary',
    nameHy: 'Տարրական',
    descriptionEn: 'Routine situations, past events, travel schedules, and everyday conversations.',
    descriptionHy: 'Առօրյա իրավիճակներ, անցյալ իրադարձություններ, ուղևորություններ և պարզ խոսակցություններ։',
    questionIds: [4, 5, 6, 22, 23, 24],
  },
  {
    level: 'B1',
    nameEn: 'Intermediate',
    nameHy: 'Միջին',
    descriptionEn: 'Work experiences, personal decisions, main ideas, and contextual vocabulary.',
    descriptionHy: 'Աշխատանքային փորձ, անձնական որոշումներ, հիմնական գաղափարներ և համատեքստային բառապաշար։',
    questionIds: [7, 8, 9, 25, 26, 27],
  },
  {
    level: 'B2',
    nameEn: 'Upper-intermediate',
    nameHy: 'Միջինից բարձր',
    descriptionEn: 'Complex arguments, linking words, implied outcomes, and urban/social topics.',
    descriptionHy: 'Բարդ փաստարկներ, կապող բառեր, ենթադրյալ արդյունքներ և հասարակական թեմաներ։',
    questionIds: [10, 11, 12, 28, 29, 30],
  },
  {
    level: 'C1',
    nameEn: 'Advanced',
    nameHy: 'Առաջադեմ',
    descriptionEn: 'Implicit meaning, subtle tone, analytical texts, and professional discourse.',
    descriptionHy: 'Ենթատեքստային իմաստ, նրբերանգներ, վերլուծական տեքստեր և մասնագիտական խոսք։',
    questionIds: [13, 14, 15, 31, 32, 33],
  },
  {
    level: 'C2',
    nameEn: 'Proficiency',
    nameHy: 'Գերազանց տիրապետում',
    descriptionEn: 'Academic nuance, critical judgement, abstract concepts, and balanced argumentation.',
    descriptionHy: 'Ակադեմիական նրբերանգներ, քննադատական դատողություն, վերացական գաղափարներ և հավասարակշռված փաստարկում։',
    questionIds: [16, 17, 18, 34, 35, 36],
  },
];

export const TEST_DURATION_SECONDS = 50 * 60; // 50 minutes
