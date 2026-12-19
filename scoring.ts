import { ALL_QUESTIONS, CEFR_LEVELS } from './questionsData';
import {
  AnswerRecord,
  AssessmentResult,
  CEFRLevel,
  LevelScoreSummary,
  TestMode,
} from './types';

export function calculateAssessment(
  initialAnswers: Record<number, AnswerRecord>,
  mode: TestMode,
  translationHintsUsedInPlacement: number
): AssessmentResult {
  const totalQuestions = ALL_QUESTIONS.length;
  let totalScore = 0;
  let answeredCount = 0;
  let incorrectCount = 0;
  let readingScore = 0;
  let listeningScore = 0;

  for (const q of ALL_QUESTIONS) {
    const rec = initialAnswers[q.id];
    if (rec && rec.checked) {
      answeredCount += 1;
      if (rec.isCorrect) {
        totalScore += 1;
        if (q.section === 'reading') readingScore += 1;
        else listeningScore += 1;
      } else {
        incorrectCount += 1;
      }
    }
  }

  const levelBreakdown: LevelScoreSummary[] = CEFR_LEVELS.map((lvl) => {
    let readingCorrect = 0;
    let listeningCorrect = 0;
    let lvlAnswered = 0;

    for (const qId of lvl.questionIds) {
      const rec = initialAnswers[qId];
      if (rec && rec.checked) {
        lvlAnswered += 1;
        if (rec.isCorrect) {
          if (qId <= 18) readingCorrect += 1;
          else listeningCorrect += 1;
        }
      }
    }

    const totalCorrect = readingCorrect + listeningCorrect;
    return {
      level: lvl.level,
      nameEn: lvl.nameEn,
      nameHy: lvl.nameHy,
      questionIds: lvl.questionIds,
      readingCorrect,
      readingTotal: 3,
      listeningCorrect,
      listeningTotal: 3,
      totalCorrect,
      totalQuestions: 6,
      answeredCount: lvlAnswered,
      passedThreshold: totalCorrect >= 5,
    };
  });

  // CEFR algorithm:
  // Determine approximate level by the highest level where the student answered
  // at least 5 of 6 correctly AND demonstrated solid performance (>= 4 of 6) on all previous levels.
  // If fewer than 12 questions answered (or fewer than half of the test when no clear level is established),
  // report insufficient data instead of guessing.
  let estimatedLevel: CEFRLevel | 'PRE_A1' | 'INSUFFICIENT' = 'INSUFFICIENT';
  let estimatedTitleEn = 'Insufficient Data for Level Estimate';
  let estimatedTitleHy = 'Բավարար տվյալներ չկան մակարդակը գնահատելու համար';

  const hasEnoughAnswersForAssessment = answeredCount >= 18;
  const a1Answered = levelBreakdown[0].answeredCount;

  if (hasEnoughAnswersForAssessment) {
    let highestQualified: CEFRLevel | null = null;
    for (let i = 0; i < levelBreakdown.length; i++) {
      const current = levelBreakdown[i];
      const allPreviousSolid = levelBreakdown
        .slice(0, i)
        .every((prev) => prev.totalCorrect >= 4);

      if (current.totalCorrect >= 5 && allPreviousSolid) {
        highestQualified = current.level;
      }
    }

    if (highestQualified) {
      const meta = CEFR_LEVELS.find((l) => l.level === highestQualified)!;
      estimatedLevel = highestQualified;
      estimatedTitleEn = `${meta.level} — ${meta.nameEn}`;
      estimatedTitleHy = `${meta.level} — ${meta.nameHy}`;
    } else if (a1Answered >= 5) {
      estimatedLevel = 'PRE_A1';
      estimatedTitleEn = 'Pre-A1 — Foundation Needed';
      estimatedTitleHy = 'Նախասկսնակ (մինչև A1) — Անհրաժեշտ է հիմնարար պատրաստություն';
    }
  } else {
    estimatedLevel = 'INSUFFICIENT';
    estimatedTitleEn = 'Incomplete Test — Not Enough Answers Yet';
    estimatedTitleHy = 'Թեստն անավարտ է — Մակարդակի գնահատման համար բավարար պատասխաններ չկան';
  }

  const isPreliminary =
    mode === 'practice' || translationHintsUsedInPlacement > 0 || answeredCount < totalQuestions;

  let preliminaryReasonEn = '';
  let preliminaryReasonHy = '';

  if (mode === 'practice') {
    preliminaryReasonEn =
      'Preliminary result: completed in Practice Mode with instant feedback and Armenian translations.';
    preliminaryReasonHy =
      'Նախնական արդյունք․ թեստն անցկացվել է ուսուցման ռեժիմում (Practice Mode)՝ ակնթարթային բացատրություններով և հայերեն թարգմանություններով։';
  } else if (translationHintsUsedInPlacement > 0) {
    preliminaryReasonEn = `Preliminary result: Armenian translation hints were opened ${translationHintsUsedInPlacement} time(s) during the Placement Test.`;
    preliminaryReasonHy = `Նախնական արդյունք․ թեստի ընթացքում հայերեն թարգմանության հուշումը բացվել է ${translationHintsUsedInPlacement} անգամ։`;
  } else if (answeredCount < totalQuestions) {
    preliminaryReasonEn = `Preliminary result: ${answeredCount} of ${totalQuestions} questions were completed.`;
    preliminaryReasonHy = `Նախնական արդյունք․ պատասխանվել է ${totalQuestions} հարցից ${answeredCount}-ին։`;
  }

  // Strengths & Weaknesses
  const strengths: Array<{ en: string; hy: string }> = [];
  const weaknesses: Array<{ en: string; hy: string }> = [];

  if (answeredCount > 0) {
    const readingPct = Math.round((readingScore / 18) * 100);
    const listeningPct = Math.round((listeningScore / 18) * 100);

    if (readingScore >= 12) {
      strengths.push({
        en: `Strong reading comprehension (${readingScore}/18 · ${readingPct}%)`,
        hy: `Ընթերցանության լավ հմտություն (${readingScore}/18 · ${readingPct}%)`,
      });
    } else if (readingScore < 9 && answeredCount >= 6) {
      weaknesses.push({
        en: `Reading comprehension needs reinforcement (${readingScore}/18 · ${readingPct}%)`,
        hy: `Ընթերցանության հմտությունն ամրապնդման կարիք ունի (${readingScore}/18 · ${readingPct}%)`,
      });
    }

    if (listeningScore >= 12) {
      strengths.push({
        en: `Confident listening comprehension (${listeningScore}/18 · ${listeningPct}%)`,
        hy: `Լսողական ընկալման վստահ մակարդակ (${listeningScore}/18 · ${listeningPct}%)`,
      });
    } else if (listeningScore < 9 && answeredCount >= 19) {
      weaknesses.push({
        en: `Listening accuracy needs regular audio practice (${listeningScore}/18 · ${listeningPct}%)`,
        hy: `Լսողական ընկալումը կանոնավոր աուդիո պարապմունքների կարիք ունի (${listeningScore}/18 · ${listeningPct}%)`,
      });
    }

    if (Math.abs(readingScore - listeningScore) >= 4 && answeredCount >= 18) {
      if (readingScore > listeningScore) {
        strengths.push({
          en: 'Reading is currently stronger than Listening.',
          hy: 'Ընթերցանության արդյունքը ներկայումս ավելի բարձր է, քան լսողական ընկալումը։',
        });
        weaknesses.push({
          en: 'Focus extra time on spoken English and listening for detail.',
          hy: 'Ավելի շատ ժամանակ հատկացրեք բանավոր անգլերեն լսելուն և մանրամասներ որսալուն։',
        });
      } else {
        strengths.push({
          en: 'Listening comprehension outperforms Reading.',
          hy: 'Լսողական ընկալման արդյունքը գերազանցում է ընթերցանությանը։',
        });
        weaknesses.push({
          en: 'Spend more time analysing longer texts and vocabulary in context.',
          hy: 'Ավելի շատ ժամանակ տրամադրեք տեքստերի վերլուծությանը և համատեքստային բառապաշարին։',
        });
      }
    }

    const strongLevels = levelBreakdown.filter((l) => l.totalCorrect >= 5);
    const weakLevels = levelBreakdown.filter(
      (l) => l.answeredCount > 0 && l.totalCorrect <= 3
    );

    if (strongLevels.length > 0) {
      const labels = strongLevels.map((l) => l.level).join(', ');
      strengths.push({
        en: `High mastery achieved at CEFR level(s): ${labels}.`,
        hy: `Բարձր արդյունք է գրանցվել հետևյալ մակարդակներում՝ ${labels}։`,
      });
    }

    if (weakLevels.length > 0) {
      const labels = weakLevels.map((l) => l.level).join(', ');
      weaknesses.push({
        en: `Noticeable gaps detected at CEFR level(s): ${labels}.`,
        hy: `Հստակ բացեր են նկատվել հետևյալ մակարդակներում՝ ${labels}։`,
      });
    }
  }

  // Personalized Armenian Recommendations
  const recommendationsHy: Array<{ titleHy: string; detailHy: string; focusLevel: string }> = [];

  const firstWeakLevel = levelBreakdown.find((l) => l.totalCorrect < 5);

  if (!hasEnoughAnswersForAssessment) {
    recommendationsHy.push({
      titleHy: 'Ավարտեք բոլոր 36 առաջադրանքները',
      detailHy:
        'Ձեր A1–C2 մակարդակը ճշգրիտ որոշելու համար անհրաժեշտ է պատասխանել և՛ ընթերցանության (1–18), և՛ լսողական ընկալման (19–36) բոլոր հարցերին։',
      focusLevel: 'A1–C2',
    });
  } else if (firstWeakLevel) {
    const recMap: Record<CEFRLevel, { titleHy: string; detailHy: string }> = {
      A1: {
        titleHy: 'Ամրապնդեք A1 հիմնարար բառապաշարն ու ժամանակաձևերը',
        detailHy:
          'Կենտրոնացեք Present Simple ժամանակաձևի, օրվա ժամերի, առօրյա բայերի և պարզ հարցական բառերի (Where, When, What, How) վրա։ Լսեք կարճ ձայնագրություններ դանդաղ (0.75x) արագությամբ։',
      },
      A2: {
        titleHy: 'Զարգացրեք A2 անցյալ ժամանակաձևերը և առօրյա պատմությունները',
        detailHy:
          'Աշխատեք Past Simple և Past Continuous ժամանակաձևերի, պատճառահետևանքային կապերի (because, instead, too + ածական) և ժամային արտահայտությունների վրա։',
      },
      B1: {
        titleHy: 'Խորացրեք B1 համատեքստային բառապաշարն ու վերաձևակերպումը',
        detailHy:
          'Սովորեք ճանաչել հոմանիշներն ու վերաձևակերպումները (օրինակ՝ initially = at first, gradually = little by little, acquire skills = learn skills) և ուշադրություն դարձրեք although/however կապերին։',
      },
      B2: {
        titleHy: 'Աշխատեք B2 կապող բառերի և հիմնական գաղափարի վերլուծության վրա',
        detailHy:
          'Ուսումնասիրեք հակադրական շաղկապները (nevertheless, rather than, despite) և սովորեք տարբերել տեքստի ընդհանուր գաղափարը մասնակի մանրամասներից։',
      },
      C1: {
        titleHy: 'Զարգացրեք C1 եզրակացություն անելու և ենթատեքստը հասկանալու հմտությունը',
        detailHy:
          'Կարդացեք վերլուծական հոդվածներ և լսեք մասնագիտական ելույթներ՝ ուշադրություն դարձնելով հեղինակի մտահոգությանը, նուրբ բառապաշարին (undermine, competence) և մոդալ բայերին։',
      },
      C2: {
        titleHy: 'Կատարելագործեք C2 քննադատական ընթերցանությունը և ակադեմիական նրբերանգները',
        detailHy:
          'Վերլուծեք խոսողի վերաբերմունքը, թաքնված ենթադրությունները և հավասարակշռված փաստարկները ակադեմիական էսսեներում ու փոդքասթերում։',
      },
    };
    const r = recMap[firstWeakLevel.level];
    recommendationsHy.push({
      titleHy: r.titleHy,
      detailHy: r.detailHy,
      focusLevel: firstWeakLevel.level,
    });
  } else {
    recommendationsHy.push({
      titleHy: 'Պահպանեք C2 բարձր մակարդակը իրական աղբյուրներով',
      detailHy:
        'Դուք գերազանց արդյունք եք ցուցաբերել բոլոր մակարդակներում։ Շարունակեք կարդալ ակադեմիական հոդվածներ, լսել բանավեճեր և կիրառել լեզուն բարդ մասնագիտական միջավայրում։',
      focusLevel: 'C2',
    });
  }

  if (incorrectCount > 0) {
    recommendationsHy.push({
      titleHy: `Վերանայեք և կրկնեք ձեր ${incorrectCount} սխալները`,
      detailHy:
        'Անցեք «Իմ սխալները» (My Mistakes) բաժին, ուսումնասիրեք յուրաքանչյուր սխալի հայերեն բացատրությունը և անցեք սխալների կրկնության թեստը՝ բացերը լրացնելու համար։',
      focusLevel: 'Review',
    });
  }

  if (listeningScore < readingScore && answeredCount >= 18) {
    recommendationsHy.push({
      titleHy: 'Ուժեղացրեք լսողական ընկալումը',
      detailHy:
        'Կրկին լսեք 19–36 ձայնագրությունները նախ դանդաղ (0.75x), ապա նորմալ (1.0x) արագությամբ, այնուհետև բացեք տեքստը և ստուգեք անծանոթ բառերը՝ սեղմելով դրանց վրա։',
      focusLevel: 'Listening',
    });
  } else if (readingScore < listeningScore && answeredCount >= 18) {
    recommendationsHy.push({
      titleHy: 'Ուժեղացրեք ընթերցանության ճշգրտությունը',
      detailHy:
        'Վերընթերցեք 1–18 տեքստերը, սեղմեք անծանոթ անգլերեն բառերի վրա՝ հայերեն թարգմանությունը տեսնելու համար, և ուշադրություն դարձրեք տեքստային ապացույցներին։',
      focusLevel: 'Reading',
    });
  }

  return {
    totalScore,
    totalQuestions,
    answeredCount,
    incorrectCount,
    percentage: Math.round((totalScore / totalQuestions) * 100),
    readingScore,
    readingTotal: 18,
    listeningScore,
    listeningTotal: 18,
    levelBreakdown,
    estimatedLevel,
    estimatedTitleEn,
    estimatedTitleHy,
    isPreliminary,
    preliminaryReasonEn,
    preliminaryReasonHy,
    strengths,
    weaknesses,
    recommendationsHy,
  };
}
