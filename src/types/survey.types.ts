// ─── Enums ────────────────────────────────────────────────────────────────────

export type SurveyStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'ACTIVE'
  | 'PAUSED'
  | 'SUSPENDED'
  | 'COMPLETED';

export type RewardStatus = 'PENDING' | 'PROCESSED' | 'FAILED';

export type QuestionType =
  | 'SINGLE_CHOICE'
  | 'MULTIPLE_CHOICE'
  | 'TEXT'
  | 'RATING'
  | 'YES_NO';

export type TargetGender = 'MALE' | 'FEMALE' | 'ALL';

export type ResponseStatus = 'IN_PROGRESS' | 'COMPLETED' | 'REWARDED';

// ─── Core Entities ────────────────────────────────────────────────────────────

export interface OptionResponse {
  id: number;
  text: string;
  orderIndex: number;
}

export interface QuestionResponse {
  id: number;
  text: string;
  type: QuestionType;
  required: boolean;
  orderIndex: number;
  options: OptionResponse[];
}

export interface SurveyResponse {
  id: number;
  title: string;
  description: string | null;
  rewardAmountPerQuestionCents: number;
  responseCount: number;
  maxResponses: number | null;
  status: SurveyStatus;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  categoryNames: string[];
  municipalityNames: string[];
  minAge: number | null;
  maxAge: number | null;
  targetGender: TargetGender | null;
  questions: QuestionResponse[];
  rejectionReason: string | null;
}

export interface SurveySummary {
  id: number;
  title: string;
  description: string | null;
  rewardAmountPerQuestionCents: number;
  maxResponses: number | null;
  totalQuestions: number;
  status: SurveyStatus;
  alreadyCompleted: boolean;
  totalResponses: number;
  createdAt: string;
}

/** Estado de una encuesta disponible respecto al usuario — ver nota en `categoryName` más abajo. */
export type AvailableSurveyResponseStatus = 'NEW' | 'IN_PROGRESS' | 'COMPLETED';

export interface AvailableSurveyDTO {
  id: number;
  title: string;
  description: string | null;
  totalRewardKeys: number;
  totalQuestions: number;
  maxResponses: number | null;
  responseCount: number | null;
  endsAt: string | null;
  /**
   * Campos opcionales que HOY el backend real de `GET /surveys` no manda (medido 2026-11:
   * el endpoint ya excluye las completadas y no expone progreso ni categoría de cara al
   * consumidor). Solo los puebla el generador de datos de prueba (`src/mocks/surveys.ts`,
   * detrás de `NEXT_PUBLIC_MOCK_SURVEYS`) para poder diseñar y probar estos estados de la
   * tarjeta (`getSurveyCtaLabel`/`getSurveyProgressLabel` en `surveyUtils.ts`) sin esperar al
   * backend. Si el backend los agrega de verdad, la UI ya sabe usarlos sin cambios.
   */
  categoryName?: string;
  responseStatus?: AvailableSurveyResponseStatus;
  /** Preguntas ya respondidas; solo tiene sentido con `responseStatus === 'IN_PROGRESS'`. */
  answeredQuestions?: number;
  /** Fecha de la respuesta; solo tiene sentido con `responseStatus === 'COMPLETED'`. */
  answeredAt?: string | null;
  /** Señal explícita de recomendación; si falta, la tarjeta cae de vuelta a la posición (top 3). */
  isRecommended?: boolean;
  /** Imagen de marca/patrocinador para la cabecera de la tarjeta; sin ella, un degradado de marca. */
  brandImageUrl?: string | null;
  bannerUrl?: string | null;
  sponsorName?: string | null;
}

// ─── Reward ───────────────────────────────────────────────────────────────────

export interface RewardInfo {
  rewardId: number;
  amountKeys: number;
  status: RewardStatus;
  grantedAt: string;
}

export interface UserRewardsSummary {
  completedSurveys: number;
  totalRewardsEarned: number;
  recentRewards: RewardInfo[];
}

export interface SubmissionResult {
  sessionId: number;
  status: ResponseStatus;
  reward: RewardInfo;
  message: string;
}

// ─── Request Payloads ─────────────────────────────────────────────────────────

export interface AnswerRequest {
  questionId: number;
  textAnswer?: string;
  selectedOptionId?: number;
  selectedOptionIds?: number[];
}

export interface SubmitSurveyRequest {
  sessionId: number;
  answers: AnswerRequest[];
}

export interface SurveyDetailDTO {
  id: number;
  title: string;
  description: string | null;
  totalRewardKeys: number;
  maxResponses: number | null;
  responseCount: number | null;
  status: SurveyStatus;
  startsAt: string | null;
  endsAt: string | null;
  categoryNames: string[];
  totalQuestions: number;
  companyName: string | null;
}

export interface SurveySessionDTO {
  id: number;
  title: string;
  description: string | null;
  rewardAmountPerQuestionCents: number;
  questions: QuestionResponse[];
}

export interface StartSurveyResponse {
  sessionId: number;
  expiresAt: string;
  survey: SurveySessionDTO;
}

export interface CreateQuestionRequest {
  text: string;
  type: QuestionType;
  required: boolean;
  options?: string[];
}

export interface CreateSurveyRequest {
  title: string;
  description?: string;
  pricePerQuestionCents: number;
  maxResponses?: number;
  categoryIds: number[];
  municipalityCodes?: string[];
  minAge?: number;
  maxAge?: number;
  targetGender?: TargetGender;
  questions: CreateQuestionRequest[];
}

// ─── Pagination ───────────────────────────────────────────────────────────────

// ─── Survey Responses (Admin) ─────────────────────────────────────────────────
 
export interface SurveyAnswerDetail {
  questionId: number;
  questionText: string;
  questionType: QuestionType;
  textAnswer: string | null;
  selectedOptionText: string | null;
  selectedOptionTexts: string[];
}
 
export interface SurveyResponseDetail {
  id: number;
  userHash: string;
  status: ResponseStatus;
  completedAt: string | null;
  answers: SurveyAnswerDetail[];
}
 
// ─── Survey Analytics ─────────────────────────────────────────────────────────
 
export interface OptionStat {
  optionText: string;
  count: number;
  percentage: number;
}
 
export interface QuestionStat {
  questionId: number;
  questionText: string;
  questionType: QuestionType;
  totalAnswers: number;
  optionStats: OptionStat[];        // for SINGLE_CHOICE, MULTIPLE_CHOICE, YES_NO
  averageRating: number | null;     // for RATING
  textAnswers: string[];            // for TEXT (sample)
}
 
export interface SurveyAnalytics {
  surveyId: number;
  surveyTitle: string;
  totalResponses: number;
  questionStats: QuestionStat[];
}
 
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

// ─── Form State ───────────────────────────────────────────────────────────────

export interface QuestionFormState {
  id: string; // local uuid for list keys
  text: string;
  type: QuestionType;
  required: boolean;
  options: string[];
}

export interface SurveyFormState {
  title: string;
  description: string;
  rewardAmount: string;
  maxResponses: string;
  endsAt: string;
  categoryIds: number[];
  municipalityCodes: string[];
  minAge: string;
  maxAge: string;
  targetGender: TargetGender | '';
  /** ID of the selected SurveyConfig (fixed cost per response) */
  surveyConfigId: number | null;
  questions: QuestionFormState[];
}

export interface AdminSurveySummary {
  id: number;
  title: string;
  description: string | null;
  rewardAmountPerQuestionCents: number;
  totalResponses: number;
  totalQuestions: number;
  maxResponses: number | null;
  status: SurveyStatus;
  createdAt: string;
  startsAt: string | null;
  endsAt: string | null;
}

// ─── Admin Detail ─────────────────────────────────────────────────────────────

/** GET /surveys/admin/:id — full detail as seen by a system admin. */
export interface SurveyAdminDetailDTO {
  id: number;
  title: string;
  description: string | null;
  status: SurveyStatus;
  rewardAmountPerQuestionCents: number;
  maxResponses: number | null;
  responseCount: number;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  updatedAt: string;

  categoryNames: string[];
  municipalityNames: string[];
  minAge: number | null;
  maxAge: number | null;
  targetGender: TargetGender | null;

  totalQuestions: number;
  questions: QuestionResponse[];

  creatorPublicId: string | null;
  companyName: string | null;
  creatorEmail: string | null;

  totalSessions: number;
  activeSessions: number;
  completedSessions: number;
  expiredSessions: number;
  abandonedSessions: number;

  /** rewardPerQuestion × questionCount × maxResponses; null when maxResponses is open-ended */
  totalBudgetCents: number | null;
  /** rewardPerQuestion × questionCount × completedSessions */
  spentCents: number;
  /** completedSessions / maxResponses × 100 (or over totalSessions when open-ended) */
  completionRate: number;

  /** Motivo del rechazo — solo presente cuando status === 'REJECTED' */
  rejectionReason: string | null;
}

// ─── Commercial Detail ────────────────────────────────────────────────────────

export interface SurveyCommercialDetailDTO {
  id: number;
  title: string;
  description: string | null;
  status: SurveyStatus;
  rewardAmountPerQuestionCents: number;
  maxResponses: number | null;
  responseCount: number;
  startsAt: string | null;
  createdAt: string;
  categories: { id: number; name: string }[] | null;
  targetMunicipalities: { code: string; name: string; departmentCode: string; departmentName: string }[] | null;
  minAge: number | null;
  maxAge: number | null;
  targetGender: TargetGender | null;
  questions: QuestionResponse[];
  // Budget
  totalBudgetCents: number | null;
  /** Motivo del rechazo — solo presente cuando status === 'REJECTED' */
  rejectionReason: string | null;
}

// ─── Update Request ───────────────────────────────────────────────────────────

export interface UpdateSurveyRequest {
  title?: string | null;
  description?: string | null;
  categoryIds?: number[] | null;
  municipalityCodes?: string[] | null;
  minAge?: number | null;
  maxAge?: number | null;
  targetGender?: TargetGender | null;
}