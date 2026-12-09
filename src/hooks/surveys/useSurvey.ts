import {
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { surveyAdminService, surveyService } from '@/services/surveyService';
import { surveyKeys } from './surveyKeys';
import { consumerKeys } from '@/hooks/consumer/useConsumerData';
import type { AvailableSurveyDTO, SubmitSurveyRequest } from '@/types/survey.types';
import { withSurveyCampaignDefaults } from './surveyUtils';

// ─── Available surveys (ranked by profile match) ──────────────────────────────

/** Tamaño de página al recorrer `GET /surveys`; no hay endpoint de agregados ni de orden. */
const ALL_SURVEYS_PAGE_SIZE = 20;
/** Tope de páginas por seguridad (hasta 200 encuestas) para no encadenar peticiones sin fin. */
const ALL_SURVEYS_MAX_PAGES = 10;

export interface AllAvailableSurveysResult {
  /** En el orden que manda el backend: por cuánto coincide el perfil del usuario con cada una. */
  surveys: AvailableSurveyDTO[];
  totalElements: number;
}

/**
 * Trae TODAS las encuestas activas disponibles para el usuario (recorre páginas mientras el
 * backend diga `hasNext`), en vez de una página a la vez.
 *
 * Por qué no pagina "de verdad" contra el backend: el equipo de este repo solo puede tocar el
 * front — `GET /surveys` no acepta ni orden (`sortBy`) ni agregados, y no hay forma de pedirle al
 * backend que los agregue. Pedir cada página por separado serviría para mostrar las tarjetas, pero
 * dejaría "Más llaves"/"Más rápidas" sin hacer nada (el backend ignoraría el parámetro) y el hero
 * sin poder sumar las recompensas de todas. Trayendo todo una vez, el orden, el agregado del hero y
 * la paginación de la rejilla quedan resueltos enteramente en el cliente — funcionan sin depender
 * de ningún cambio de backend.
 */
async function fetchAllAvailableSurveys(): Promise<AllAvailableSurveysResult> {
  // El backend a veces devuelve la misma encuesta más de una vez (fila duplicada por un JOIN sin
  // DISTINCT) — deduplicamos por id, aquí y no en el componente.
  const seen = new Set<number>();
  const surveys: AvailableSurveyDTO[] = [];
  let totalElements = 0;
  let page = 0;

  while (page < ALL_SURVEYS_MAX_PAGES) {
    const res = await surveyService.getAvailableSurveys(page, ALL_SURVEYS_PAGE_SIZE);
    for (const survey of res.data) {
      if (seen.has(survey.id)) continue;
      seen.add(survey.id);
      surveys.push(survey);
    }
    totalElements = res.meta.totalElements;
    if (!res.meta.hasNext) break;
    page += 1;
  }

  return {
    surveys: surveys.map(withSurveyCampaignDefaults),
    totalElements,
  };
}

export function useAllAvailableSurveys() {
  return useQuery({
    queryKey: surveyKeys.lists(),
    queryFn: fetchAllAvailableSurveys,
    staleTime: 30_000,
  });
}

// ─── Survey detail ────────────────────────────────────────────────────────────

/**
 * Full survey with all questions. The server validates the user
 * hasn't already completed this survey (returns 409 if so).
 */
export function useSurveyDetail(surveyId: number, submitted = false) {
  return useQuery({
    queryKey: surveyKeys.detail(surveyId),
    queryFn: () => surveyService.getSurveyDetail(surveyId),
    // Disable entirely if id is invalid OR the survey was just submitted.
    // This prevents TanStack Query from refetching while the completion
    // screen is still visible inside the mounted SurveyPlayerModal.
    enabled: surveyId > 0 && !submitted,
    staleTime: 60_000,
    retry: (failureCount, error: unknown) => {
      if (
        error instanceof Error &&
        'status' in error &&
        (error as { status: number }).status === 409
      ) {
        return false;
      }
      return failureCount < 2;
    },
  });
}

// ─── Start survey session ─────────────────────────────────────────────────────

/**
 * Creates (or resumes) an active session for a survey.
 * Returns sessionId, expiresAt, and the full survey with questions.
 */
export function useStartSurvey() {
  return useMutation({
    mutationFn: (surveyId: number) => surveyService.startSurvey(surveyId),
  });
}

// ─── Submit survey ────────────────────────────────────────────────────────────

/**
 * Submits all answers in one request and collects the reward.
 * surveyId is passed separately for cache invalidation only (not sent to API).
 */
export function useSubmitSurvey(surveyId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SubmitSurveyRequest) =>
      surveyService.submitSurvey(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: surveyKeys.lists() });
      queryClient.removeQueries({ queryKey: surveyKeys.detail(surveyId) });
      queryClient.invalidateQueries({ queryKey: surveyKeys.rewards() });
      // La recompensa se acredita en llaves — refresca el contador del navbar.
      queryClient.invalidateQueries({ queryKey: consumerKeys.data() });
    },
  });
}

// ─── Rewards summary ──────────────────────────────────────────────────────────

/**
 * User's total rewards earned and recent reward history.
 * Shown in the RewardsBanner component at the top of the surveys page.
 */
export function useRewardsSummary() {
  return useQuery({
    queryKey: surveyKeys.rewardsSummary(),
    queryFn: surveyService.getRewardsSummary,
    staleTime: 60_000,
  }); 
}