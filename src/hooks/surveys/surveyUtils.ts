import type { AvailableSurveyDTO, SurveyStatus, QuestionType, TargetGender } from '@/types/survey.types';

// ─── Label maps ───────────────────────────────────────────────────────────────

export const STATUS_LABELS: Record<SurveyStatus, string> = {
  DRAFT: 'Borrador',
  PENDING_REVIEW: 'En revisión',
  APPROVED: 'Aprobada',
  REJECTED: 'Rechazada',
  ACTIVE: 'Activa',
  PAUSED: 'Pausada',
  SUSPENDED: 'Suspendida',
  COMPLETED: 'Completada',
};

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  SINGLE_CHOICE: 'Opción única',
  MULTIPLE_CHOICE: 'Opción múltiple',
  TEXT: 'Texto libre',
  RATING: 'Calificación (1-5)',
  YES_NO: 'Sí / No',
};

export const GENDER_LABELS: Record<TargetGender, string> = {
  MALE: 'Hombres',
  FEMALE: 'Mujeres',
  ALL: 'Todos',
};

// ─── Status badge colors (Tailwind) ───────────────────────────────────────────

export const STATUS_COLORS: Record<SurveyStatus, string> = {
  DRAFT:           'bg-zinc-100 text-zinc-600',
  PENDING_REVIEW:  'bg-yellow-50 text-yellow-700',
  APPROVED:        'bg-teal-50 text-teal-700',
  REJECTED:        'bg-red-50 text-red-600',
  ACTIVE:          'bg-emerald-50 text-emerald-700',
  PAUSED:          'bg-amber-50 text-amber-700',
  SUSPENDED:       'bg-purple-50 text-purple-700',
  COMPLETED:       'bg-blue-50 text-blue-700',
};

// ─── Error helpers ────────────────────────────────────────────────────────────

/**
 * The backend sends the "suspended" message in inconsistent shapes/languages
 * depending on the endpoint (some plain axios errors, some SurveyApiError,
 * English or Spanish text) — this matches the "suspend" root across all of
 * them instead of relying on any single exact string.
 */
export function isSuspendedSurveyError(error: unknown): boolean {
  const err = error as { message?: string; response?: { data?: { message?: string } } } | null;
  const msg = err?.response?.data?.message ?? err?.message;
  return typeof msg === 'string' && /suspend/i.test(msg);
}

// ─── Reward formatting ────────────────────────────────────────────────────────

export function formatReward(amount: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Recompensas de encuestas para el consumidor se pagan en llaves, no en COP. */
export function formatKeys(amount: number): string {
  return amount.toLocaleString('es-CO');
}

// ─── Date formatting ──────────────────────────────────────────────────────────

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

// ─── Progress ─────────────────────────────────────────────────────────────────

export function getResponseProgress(
  count: number,
  max: number | null,
): number {
  if (!max) return 0;
  return Math.min(Math.round((count / max) * 100), 100);
}

// ─── Scarcity / urgency ───────────────────────────────────────────────────────

/** Cupos restantes, o null si la encuesta no tiene límite de respuestas. */
export function getSpotsRemaining(
  maxResponses: number | null,
  responseCount: number | null,
): number | null {
  if (maxResponses == null) return null;
  return Math.max(maxResponses - (responseCount ?? 0), 0);
}

const CLOSING_SOON_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Texto tipo "Cierra en 3 días" cuando `endsAt` cae dentro de la ventana de "cierra pronto"
 * (7 días). Devuelve null si no hay fecha límite, si ya cerró, o si falta más de una semana.
 */
export function getClosingSoonLabel(endsAt: string | null): string | null {
  if (!endsAt) return null;

  const msLeft = new Date(endsAt).getTime() - Date.now();
  if (msLeft <= 0 || msLeft > CLOSING_SOON_THRESHOLD_MS) return null;

  const daysLeft = Math.ceil(msLeft / (24 * 60 * 60 * 1000));
  return daysLeft <= 1 ? 'Cierra hoy' : `Cierra en ${daysLeft} días`;
}


// ─── Progreso y llamado a la acción ────────────────────────────────────────────

export type SurveyCtaLabel = 'Responder' | 'Continuar' | 'Ver mis respuestas';

/** "Responder" (nueva), "Continuar" (en progreso) o "Ver mis respuestas" (completada). */
export function getSurveyCtaLabel(survey: AvailableSurveyDTO): SurveyCtaLabel {
  if (survey.responseStatus === 'IN_PROGRESS') return 'Continuar';
  if (survey.responseStatus === 'COMPLETED') return 'Ver mis respuestas';
  return 'Responder';
}

/** "3 de 8 respondidas" + el porcentaje para la barra; null si no hay progreso que mostrar. */
export function getSurveyProgressLabel(
  survey: AvailableSurveyDTO,
): { text: string; percent: number } | null {
  if (survey.responseStatus !== 'IN_PROGRESS' || survey.answeredQuestions == null) return null;
  const percent = getResponseProgress(survey.answeredQuestions, survey.totalQuestions);
  return { text: `${survey.answeredQuestions} de ${survey.totalQuestions} respondidas`, percent };
}

const SURVEY_CAMPAIGNS = [
  {
    sponsorName: 'Supermercados Ara',
    bannerUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=960&q=80',
    matches: /compra|mercado|supermercado|café|cafe|alimenta|domicilio|consumo|hogar/,
  },
  {
    sponsorName: 'Tech Colombia',
    bannerUrl: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=960&q=80',
    matches: /tecnolog|celular|aplicaci|digital|redes|dispositivo|internet/,
  },
  {
    sponsorName: 'Cine & Ocio',
    bannerUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=960&q=80',
    matches: /entreten|cine|concierto|ocio|música|musica|serie|película|pelicula/,
  },
  {
    sponsorName: 'Vive Colombia',
    bannerUrl: 'https://images.unsplash.com/photo-1511988617509-a57c8a288659?auto=format&fit=crop&w=960&q=80',
    matches: /salud|viaje|turismo|moda|deporte|experiencia|transporte|movilidad|bienestar|educaci/,
  },
] as const;

export function withSurveyCampaignDefaults(
  survey: AvailableSurveyDTO,
  index: number,
): AvailableSurveyDTO {
  const searchText = `${survey.categoryName ?? ''} ${survey.title}`.toLocaleLowerCase('es');
  const fallback = SURVEY_CAMPAIGNS.find((campaign) => campaign.matches.test(searchText))
    ?? SURVEY_CAMPAIGNS[index % SURVEY_CAMPAIGNS.length];

  return {
    ...survey,
    bannerUrl: survey.bannerUrl || survey.brandImageUrl || fallback.bannerUrl,
    sponsorName: survey.sponsorName || fallback.sponsorName,
  };
}

// ─── Tiempo estimado ───────────────────────────────────────────────────────────

export function estimateSurveyMinutes(totalQuestions: number): number {
  return Math.max(1, Math.round(totalQuestions * 0.25));
}

// ─── Accesibilidad ─────────────────────────────────────────────────────────────

/** "Encuesta {título}, {N} llaves, {M} minutos" — aria-label de la tarjeta completa. */
export function buildSurveyAriaLabel(survey: AvailableSurveyDTO): string {
  const minutes = estimateSurveyMinutes(survey.totalQuestions);
  return `Encuesta ${survey.title}, ${survey.totalRewardKeys} llaves, ${minutes} minuto${minutes === 1 ? '' : 's'}`;
}
