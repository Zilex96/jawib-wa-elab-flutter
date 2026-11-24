export type QuestionDifficulty = 'easy' | 'medium' | 'hard';
export type MediaType = 'text' | 'image' | 'video' | 'youtube';
export type QuestionStatus = 'draft' | 'published' | 'archived';

export interface QuestionOption {
  id: string; // 'opt_1', 'opt_2', 'opt_3', 'opt_4'
  text: string;
}

export interface Question {
  id: string;
  categoryId: string;
  language: string; // 'ar'
  difficulty: QuestionDifficulty;
  prompt: string;
  options: [QuestionOption, QuestionOption, QuestionOption, QuestionOption];
  correctOptionId: string;
  explanation?: string;
  sourceReference?: string;
  mediaType: MediaType;
  mediaAssetId?: string;
  mediaUrl?: string;
  youtubeVideoId?: string;
  clipStartSeconds?: number;
  clipEndSeconds?: number;
  status: QuestionStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  icon: string;
  color: string;
  enabled: boolean;
  questionCount?: number;
}

/**
 * Sanitized question payload sent ONLY to the active player.
 * NEVER leaks correctOptionId, explanation, or sources during gameplay.
 */
export interface ActiveQuestionPayload {
  questionId: string;
  categoryId: string;
  categoryNameAr: string;
  difficulty: QuestionDifficulty;
  prompt: string;
  options: Array<{ id: string; text: string }>;
  mediaType: MediaType;
  mediaUrl?: string;
  youtubeVideoId?: string;
  clipStartSeconds?: number;
  clipEndSeconds?: number;
  timeLimitSeconds: number; // usually 10s
  hasMediaDelay: boolean; // whether 10s countdown waits for media to finish
  deadline?: number; // server timestamp in ms
}
