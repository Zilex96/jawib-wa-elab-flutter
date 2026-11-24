import { Question, ActiveQuestionPayload, GAME_RULES } from '@jawib/shared';

export interface ActiveQuestionTracker {
  question: Question;
  failedPlayerIds: Set<string>;
  consumed: boolean;
  retired: boolean;
}

/**
 * Creates a sanitized ActiveQuestionPayload to send to the player.
 * Randomly shuffles the 4 options order without changing option IDs or correctness.
 * NEVER includes correctOptionId or explanation.
 */
export function createPlayerQuestionPayload(
  question: Question,
  categoryNameAr: string,
  rng: () => number = Math.random
): ActiveQuestionPayload {
  // Shuffle options order
  const shuffledOptions = [...question.options];
  for (let i = shuffledOptions.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffledOptions[i], shuffledOptions[j]] = [shuffledOptions[j], shuffledOptions[i]];
  }

  const hasMedia = question.mediaType !== 'text';
  const hasMediaDelay = question.mediaType === 'video' || question.mediaType === 'youtube';

  return {
    questionId: question.id,
    categoryId: question.categoryId,
    categoryNameAr,
    difficulty: question.difficulty,
    prompt: question.prompt,
    options: shuffledOptions.map((opt) => ({ id: opt.id, text: opt.text })),
    mediaType: question.mediaType,
    mediaUrl: question.mediaUrl,
    youtubeVideoId: question.youtubeVideoId,
    clipStartSeconds: question.clipStartSeconds,
    clipEndSeconds: question.clipEndSeconds,
    timeLimitSeconds: GAME_RULES.QUESTION_TIMEOUT_SECONDS,
    hasMediaDelay,
  };
}

/**
 * Checks if the question should retire because all active circle players have failed it.
 * "إذا أخفق جميع اللاعبين المشاركين في دورة انتقاله مرة واحدة، استبعده من البطولة واختر سؤالًا جديدًا للدور التالي"
 */
export function shouldRetireQuestion(
  failedPlayerIds: Set<string>,
  activePlayerIds: string[]
): boolean {
  if (activePlayerIds.length === 0) return true;
  return activePlayerIds.every((id) => failedPlayerIds.has(id));
}

/**
 * Balanced category question selector.
 * Cycles through the chosen categories to ensure equal representation.
 */
export class QuestionBankManager {
  private questions: Question[] = [];
  private consumedQuestionIds: Set<string> = new Set();
  private categoryCycleIndex: number = 0;

  constructor(initialQuestions: Question[]) {
    this.questions = [...initialQuestions];
  }

  setQuestions(questions: Question[]): void {
    this.questions = [...questions];
    this.consumedQuestionIds.clear();
  }

  resetTournamentUsage(): void {
    this.consumedQuestionIds.clear();
    this.categoryCycleIndex = 0;
  }

  consumeQuestion(questionId: string): void {
    this.consumedQuestionIds.add(questionId);
  }

  /**
   * Selects the next question with balanced category representation.
   */
  selectNextQuestion(
    selectedCategoryIds: string[],
    rng: () => number = Math.random
  ): Question | null {
    if (selectedCategoryIds.length === 0) return null;

    // Filter available (unconsumed) questions in the selected categories
    const available = this.questions.filter(
      (q) => selectedCategoryIds.includes(q.categoryId) && !this.consumedQuestionIds.has(q.id)
    );

    if (available.length === 0) {
      return null; // Bank exhausted!
    }

    // Pick target category in a round-robin balanced order
    const validCategoriesWithQuestions = selectedCategoryIds.filter((catId) =>
      available.some((q) => q.categoryId === catId)
    );

    if (validCategoriesWithQuestions.length === 0) return null;

    const chosenCategoryId =
      validCategoriesWithQuestions[
        this.categoryCycleIndex % validCategoriesWithQuestions.length
      ];
    this.categoryCycleIndex++;

    const categoryQuestions = available.filter((q) => q.categoryId === chosenCategoryId);
    const randomIndex = Math.floor(rng() * categoryQuestions.length);
    const selected = categoryQuestions[randomIndex];

    return selected;
  }
}
