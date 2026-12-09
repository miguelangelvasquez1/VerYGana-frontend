import axios, { AxiosError } from 'axios';
import type {
  Page,
  SurveyResponse,
  SurveySummary,
  AvailableSurveyDTO,
  SurveyDetailDTO,
  StartSurveyResponse,
  CreateSurveyRequest,
  UpdateSurveyRequest,
  SubmitSurveyRequest,
  SubmissionResult,
  UserRewardsSummary,
  SurveyStatus,
  SurveyResponseDetail,
  SurveyAnalytics,
  AdminSurveySummary,
  SurveyAdminDetailDTO,
  SurveyCommercialDetailDTO,
} from '@/types/survey.types';
import { PagedResponse } from '@/types/Generic.types';
import type { BudgetIncreaseResponse, IncreaseSurveyBudgetRequest } from '@/types/BudgetIncrease.types';
import apiClient from '@/lib/api/client';

// ─── User endpoints ───────────────────────────────────────────────────────────

export const surveyService = {
  /**
   * Ranked list of active surveys for the logged-in user. No acepta orden ni filtro — su
   * contrato es solo `page`/`size` — así que "Más llaves"/"Más rápidas" y el agregado del hero se
   * resuelven en el cliente, sobre todas las páginas ya traídas (ver `useAllAvailableSurveys`), no
   * mandando un parámetro que el backend ignoraría. Este repo solo puede tocar el front: no hay
   * forma de pedirle al backend que agregue ese soporte desde aquí.
   *
   * Con `NEXT_PUBLIC_MOCK_SURVEYS` activo en desarrollo, responde con datos de prueba
   * (`src/mocks/surveys.ts`) en vez de llamar a la API real — ver ese archivo para los modos
   * disponibles. La condición de abajo se escribe literal (no detrás de una función) a propósito:
   * así el minificador de Next reconoce `NODE_ENV === 'development'` como `false` en producción y
   * elimina toda la rama, `import()` de los mocks incluido, del build de producción.
   */
  getAvailableSurveys: async (
    page = 0,
    size = 10,
  ): Promise<PagedResponse<AvailableSurveyDTO>> => {
    if (process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_MOCK_SURVEYS) {
      const { getMockAvailableSurveysPage } = await import('@/mocks/surveys');
      return getMockAvailableSurveysPage(page, size);
    }
    const { data } = await apiClient.get('/surveys', { params: { page, size } });
    return data;
  },

  /** Survey detail for preview (no questions) */
  getSurveyDetail: async (surveyId: number): Promise<SurveyDetailDTO> => {
    const { data } = await apiClient.get(`/surveys/${surveyId}`);
    return data;
  },

  /** Creates or resumes an active session for a survey */
  startSurvey: async (surveyId: number): Promise<StartSurveyResponse> => {
    const { data } = await apiClient.post(`/surveys/${surveyId}/start`);
    return data;
  },

  /** Submit answers and collect reward */
  submitSurvey: async (
    payload: SubmitSurveyRequest,
  ): Promise<SubmissionResult> => {
    const { data } = await apiClient.post('/surveys/submit', payload);
    return data;
  },

  /** User's reward history and total earned */
  getRewardsSummary: async (): Promise<UserRewardsSummary> => {
    const { data } = await apiClient.get('/surveys/rewards/summary');
    return data;
  },
};

// ─── commercial endpoints ──────────────────────────────────────────────────────────

export const surveyAdminService = {

  getCostPerQuestion: async (): Promise<number> => {
    try {
      const { data } = await apiClient.get('/surveys/cost-per-question');
      // backend may return { costPerQuestion: n }, { cost: n }, or a plain number
      if (typeof data === 'number') return data;
      return data?.costPerQuestion ?? data?.cost ?? 0;
    } catch {
      return 0;
    }
  },

  /** Full detail for a survey owned by the current commercial user */
  getCommercialSurveyDetail: async (
    surveyId: number,
  ): Promise<SurveyCommercialDetailDTO> => {
    const { data } = await apiClient.get(`/surveys/commercial/${surveyId}`);
    return data;
  },

  /** Create a survey in DRAFT status */
  createSurvey: async (
    payload: CreateSurveyRequest,
  ): Promise<SurveyResponse> => {
    try {
      const { data } = await apiClient.post('/surveys', payload);
      return data;
    } catch (err) {
      handleError(err);
    }
  },

  /** Partial update — only sent fields are changed */
  updateSurvey: async (
    surveyId: number,
    payload: UpdateSurveyRequest,
  ): Promise<SurveyCommercialDetailDTO> => {
    try {
      const { data } = await apiClient.put(`/surveys/${surveyId}`, payload);
      return data;
    } catch (err) {
      handleError(err);
    }
  },

  /**
   * PATCH /surveys/:id/commercial-status?status=
   * Lets the owning commercial change their own published survey's status
   * (ACTIVE ⇄ PAUSED). Rejects status=DRAFT, or surveys owned by someone
   * else (403).
   */
  updateSurveyStatus: async (
    surveyId: number,
    status: SurveyStatus,
  ): Promise<SurveyResponse> => {
    try {
      const { data } = await apiClient.patch(
        `/surveys/${surveyId}/commercial-status`,
        null,
        { params: { status } },
      );
      return data;
    } catch (err) {
      handleError(err);
    }
  },

  /**
   * POST /surveys/:id/increase-budget
   * Buys more response slots (at the survey's own price per question) for an ACTIVE, PAUSED or
   * COMPLETED survey and charges the wallet; a COMPLETED survey is reopened. `expectedMaxResponses`
   * is the quota being displayed: if it already changed (another increase) the backend answers 409
   * without charging. Errors are left as raw axios errors so callers can branch on the status.
   */
  increaseSurveyBudget: async (
    surveyId: number,
    request: IncreaseSurveyBudgetRequest,
  ): Promise<BudgetIncreaseResponse> => {
    const { data } = await apiClient.post(`/surveys/${surveyId}/increase-budget`, request);
    return data;
  },

  /**
   * PATCH /surveys/:id/submit
   * Sends a DRAFT survey to admin review. DRAFT → PENDING_REVIEW.
   */
  submitForReview: async (surveyId: number): Promise<SurveyResponse> => {
    try {
      const { data } = await apiClient.patch(`/surveys/${surveyId}/submit`);
      return data;
    } catch (err) {
      handleError(err);
    }
  },

  /** Get all surveys (admin sees all statuses) */
  getAllSurveys: async (
    page = 0,
    size = 10,
    status?: SurveyStatus,
  ): Promise<PagedResponse<SurveySummary>> => {
    const { data } = await apiClient.get('/surveys/commercial', {
      params: { page, size, ...(status && { status }) },
    });
    return data;
  },

  // ── Responses ─────────────────────────────────────────────────────────────
 
  /**
   * GET /api/v1/admin/surveys/:surveyId/responses?page=&size=
   * Paginated list of individual user responses.
   */
  getSurveyResponses: async (
    surveyId: number,
    page = 0,
    size = 20,
  ): Promise<PagedResponse<SurveyResponseDetail>> => {
    try {
      const { data } = await apiClient.get<PagedResponse<SurveyResponseDetail>>(
        `/surveys/${surveyId}/responses`,
        { params: { page, size } },
      );
      return data;
    } catch (err) {
      handleError(err);
    }
  },
 
  // ── Analytics ─────────────────────────────────────────────────────────────
 
  /**
   * GET /api/v1/admin/surveys/:surveyId/analytics
   * Aggregated stats per question (option percentages, avg rating, text samples).
   */
  getSurveyAnalytics: async (surveyId: number): Promise<SurveyAnalytics> => {
    try {
      const { data } = await apiClient.get<SurveyAnalytics>(
        `/surveys/${surveyId}/analytics`,
      );
      return data;
    } catch (err) {
      handleError(err);
    }
  },
 
  // ── Export ────────────────────────────────────────────────────────────────
 
  /**
   * GET /api/v1/admin/surveys/:surveyId/responses/export?format=csv|xlsx
   * Triggers a browser file download.
   */
  exportResponses: async (
    surveyId: number,
    surveyTitle: string,
    format: 'csv' | 'xlsx',
  ): Promise<void> => {
    try {
      const response = await apiClient.get(
        `/surveys/${surveyId}/responses/export`,
        { params: { format }, responseType: 'blob' },
      );
 
      const mimeType = format === 'xlsx'
        ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        : 'text/csv;charset=utf-8;';
 
      const blob = new Blob([response.data], { type: mimeType });
      const url  = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const slug = surveyTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase();
 
      link.href     = url;
      link.download = `encuesta_${surveyId}_${slug}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      handleError(err);
    }
  },

// ----------------Admin----------------------

/**
   * GET /api/v1/admin/surveys?page=&size=&status=
   * Paginated list of all surveys, optionally filtered by status.
   */
  getSurveys: async (
    page = 0,
    size = 15,
    status?: SurveyStatus,
  ): Promise<PagedResponse<AdminSurveySummary>> => {
    try {
      const { data } = await apiClient.get<PagedResponse<AdminSurveySummary>>(
        '/surveys/admin',
        { params: { page, size, ...(status && { status }) } },
      );
      return data;
    } catch (err) {
      handleError(err);
    }
  },
 
  /**
   * GET /api/v1/admin/surveys/:id
   * Full survey detail (metadata + targeting + questions).
   */
  getSurveyAdminDetail: async (surveyId: number): Promise<SurveyAdminDetailDTO> => {
    try {
      const { data } = await apiClient.get<SurveyAdminDetailDTO>(
        `/surveys/admin/${surveyId}`,
      );
      return data;
    } catch (err) {
      handleError(err);
    }
  },
 
  /**
   * PATCH /surveys/:id/publish (rol COMMERCIAL)
   * APPROVED → ACTIVE. Responde 400 si el estado no es APPROVED.
   */
  publishSurvey: async (surveyId: number): Promise<SurveyResponse> => {
    try {
      const { data } = await apiClient.patch<SurveyResponse>(
        `/surveys/${surveyId}/publish`,
      );
      return data;
    } catch (err) {
      handleError(err);
    }
  },

  /**
   * PATCH /api/v1/admin/surveys/:id/status?status=
   * Moderación de admin: SUSPENDED (bloquea, ya no reembolsa presupuesto) o
   * PAUSED (solo para revertir una suspensión: SUSPENDED → PAUSED).
   */
  updateStatus: async (
    surveyId: number,
    status: SurveyStatus,
  ): Promise<SurveyResponse> => {
    try {
      const { data } = await apiClient.patch<SurveyResponse>(
        `/surveys/${surveyId}/status`,
        null,
        { params: { status } },
      );
      return data;
    } catch (err) {
      handleError(err);
    }
  },

  /**
   * POST /surveys/admin/:id/approve (rol ADMIN)
   * PENDING_REVIEW → APPROVED.
   */
  approveSurvey: async (surveyId: number): Promise<SurveyResponse> => {
    try {
      const { data } = await apiClient.post<SurveyResponse>(
        `/surveys/admin/${surveyId}/approve`,
      );
      return data;
    } catch (err) {
      handleError(err);
    }
  },

  /**
   * POST /surveys/admin/:id/reject (rol ADMIN)
   * PENDING_REVIEW → REJECTED. Devuelve el presupuesto completo a la wallet
   * del comercial. Terminal: no se puede reactivar ni editar.
   */
  rejectSurvey: async (surveyId: number, reason: string): Promise<SurveyResponse> => {
    try {
      const { data } = await apiClient.post<SurveyResponse>(
        `/surveys/admin/${surveyId}/reject`,
        { reason },
      );
      return data;
    } catch (err) {
      handleError(err);
    }
  },

};

export class SurveyApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly detail?: string,
  ) {
    super(message);
    this.name = 'SurveyApiError';
  }
}
 
function handleError(err: unknown): never {
  if (err instanceof AxiosError && err.response) {
    const { status, data } = err.response;
    // Some endpoints return RFC7807-style { title, detail }, others plain
    // Spring Boot error bodies { error, message } — prefer whichever has
    // the actual human-readable text over the generic axios message.
    throw new SurveyApiError(
      data?.title ?? data?.message ?? data?.error ?? 'Error en la solicitud',
      status,
      data?.detail,
    );
  }
  throw err;
}