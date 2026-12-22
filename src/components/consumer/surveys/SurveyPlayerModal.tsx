'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import {
  X, ChevronRight, Loader2, Trophy,
  Tag, HelpCircle, AlertCircle, Building2, Users, Clock,
} from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useQueryClient } from '@tanstack/react-query';
import { useSurveyDetail, useStartSurvey, useSubmitSurvey } from '@/hooks/surveys/useSurvey';
import { formatKeys, formatDate, getSpotsRemaining, isSuspendedSurveyError } from '@/hooks/surveys/surveyUtils';
import { levelService } from '@/services/LevelService';
import { levelKeys } from '@/hooks/useLevelProfile';
import type { LevelProfile } from '@/types/level';
import { resolveLevelUp } from '@/utils/levelUp';
import QuestionRenderer from './QuestionRenderer';
import SurveyCompletionScreen from './SurveyCompletionScreen';
import type { XpRewardData } from '@/components/levels/XpRewardToast';

import type {
  AnswerRequest,
  AvailableSurveyDTO,
  SubmissionResult,
  SurveyDetailDTO,
  SurveySessionDTO,
} from '@/types/survey.types';

interface Props {
  surveyId: number;
  onClose: () => void;
  showReward?: (data: XpRewardData) => void;
  /** Siguiente encuesta recomendada a ofrecer en la pantalla de "completada"; null si no hay otra. */
  nextSurvey?: AvailableSurveyDTO | null;
  /** Abre `nextSurvey` sin cerrar primero este modal (el padre decide qué id queda activo). */
  onStartNext?: (nextSurveyId: number) => void;
  /** Se llama justo al enviar con éxito (antes de que la persona cierre la pantalla de
   * "completada"), para quien necesite reaccionar al envío en sí y no al cierre del modal
   * — p. ej. la misión del home, que no tiene forma de distinguir "cerró tras completarla" de
   * "canceló antes de empezar" solo con `onClose`. */
  onSubmitted?: (result: SubmissionResult) => void;
}

type Phase = 'preview' | 'questions' | 'done';

// ─── Main modal ───────────────────────────────────────────────────────────────

export default function SurveyPlayerModal({ surveyId, onClose, showReward, nextSurvey, onStartNext, onSubmitted }: Props) {
  const { data: session } = useSession()
  const queryClient = useQueryClient();
  const [phase, setPhase]             = useState<Phase>('preview');
  const [sessionId, setSessionId]     = useState<number | null>(null);
  const [sessionSurvey, setSessionSurvey] = useState<SurveySessionDTO | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers]         = useState<Map<number, AnswerRequest>>(new Map());
  const [validationError, setValidationError] = useState<string | null>(null);
  const [result, setResult]           = useState<SubmissionResult | null>(null);
  // Set on successful submit — the survey list shrinks (the completed
  // survey drops out of "available") while this modal is still open, so
  // on close we scroll to top instead of restoring the old position,
  // which could now point at empty space that used to hold that card.
  const didSubmitRef = useRef(false);

  // Locks background scroll without `overflow:hidden`. Toggling
  // `overflow:hidden` on <body> removes the scrollbar, which reflows page
  // width, and restoring it relies on the browser remembering a scroll
  // position that may no longer be valid if the page content changed
  // underneath (e.g. the list re-rendering shorter after a submit) — both
  // are exactly the kind of thing that leaves stray empty space and
  // throws off anything relying on the viewport being the containing
  // block (backdrop blur, centering) once unlocked. Pinning the body via
  // `position: fixed` instead avoids all of that: the page literally
  // cannot reflow while locked, and we control the restored scroll
  // position explicitly.
  useEffect(() => {
    const scrollY = window.scrollY;
    const body = document.body;
    const prev = {
      position: body.style.position,
      top:      body.style.top,
      bottom:   body.style.bottom,
      left:     body.style.left,
      right:    body.style.right,
      width:    body.style.width,
    };

    body.style.position = 'fixed';
    body.style.top      = `-${scrollY}px`;
    // Without an explicit `bottom`, a fixed box with only `top` set sizes
    // itself to its content's *layout* height — and on this app's root
    // layout, that's a fixed `h-dvh` wrapper (exactly one viewport tall),
    // not the true (taller, overflowing) page height. That left body's
    // box short by `scrollY` px at the bottom whenever the page had been
    // scrolled — an uncovered gap the size of the old scroll offset,
    // which is exactly the "space below everything" bug. Pinning `bottom`
    // too forces the box to stretch across the full viewport regardless.
    body.style.bottom   = '0';
    body.style.left     = '0';
    body.style.right    = '0';
    body.style.width    = '100%';

    return () => {
      body.style.position = prev.position;
      body.style.top      = prev.top;
      body.style.bottom   = prev.bottom;
      body.style.left     = prev.left;
      body.style.right    = prev.right;
      body.style.width    = prev.width;
      window.scrollTo(0, didSubmitRef.current ? 0 : scrollY);
    };
  }, []);

  const detailQuery    = useSurveyDetail(surveyId, phase !== 'preview');
  const startMutation  = useStartSurvey();
  const submitMutation = useSubmitSurvey(surveyId);

  const questions = sessionSurvey?.questions ?? [];
  const totalQ    = questions.length;
  const currentQ  = questions[currentStep];

  // ── Answers ──────────────────────────────────────────────────────────────

  const setAnswer = useCallback((questionId: number, answer: Partial<AnswerRequest>) => {
    setAnswers((prev) => {
      const next = new Map(prev);
      next.set(questionId, { questionId, ...answer });
      return next;
    });
    setValidationError(null);
  }, []);

  const currentAnswer = currentQ ? answers.get(currentQ.id) : undefined;

  // ── Validation ───────────────────────────────────────────────────────────

  function validateStep(): boolean {
    if (!currentQ || !currentQ.required) return true;
    const ans = answers.get(currentQ.id);
    if (!ans) { setValidationError('Esta pregunta es obligatoria'); return false; }

    switch (currentQ.type) {
      case 'TEXT':
        if (!ans.textAnswer?.trim()) { setValidationError('Por favor escribe tu respuesta'); return false; }
        break;
      case 'RATING':
        if (!ans.textAnswer) { setValidationError('Por favor selecciona una calificación'); return false; }
        break;
      case 'SINGLE_CHOICE':
        if (!ans.selectedOptionId) { setValidationError('Por favor selecciona una opción'); return false; }
        break;
      case 'YES_NO':
        if (!ans.textAnswer) { setValidationError('Por favor selecciona una opción'); return false; }
        break;
      case 'MULTIPLE_CHOICE':
        if (!ans.selectedOptionIds?.length) { setValidationError('Por favor selecciona al menos una opción'); return false; }
        break;
    }
    return true;
  }

  // ── Navigation ───────────────────────────────────────────────────────────

  const goNext = () => { if (validateStep() && currentStep < totalQ - 1) setCurrentStep((s) => s + 1); };
  const goPrev = () => { if (currentStep > 0) setCurrentStep((s) => s - 1); };

  // ── Handlers ─────────────────────────────────────────────────────────────

  function handleStart() {
    startMutation.mutate(surveyId, {
      onSuccess: (data: { sessionId: number; survey: SurveySessionDTO }) => {
        setSessionId(data.sessionId);
        setSessionSurvey(data.survey);
        setPhase('questions');
      },
    });
  }

  async function handleSubmit() {
    if (!validateStep() || !sessionId) return;
    try {
      const res = await submitMutation.mutateAsync({
        sessionId,
        answers: Array.from(answers.values()),
      });
      didSubmitRef.current = true;
      setResult(res);
      setPhase('done');
      onSubmitted?.(res);

      const token = session?.accessToken as string | undefined;
      if (token && showReward) {
        // Nivel previo (cache) para detectar subida de nivel al comparar con el nuevo
        const prevProfile = queryClient.getQueryData<LevelProfile>(levelKeys.profile());
        const prevLevel = prevProfile?.currentLevel;

        Promise.all([
          levelService.getProfile(token),
          levelService.getHistory(token, 0, 1),
        ]).then(([profile, history]) => {
          queryClient.setQueryData(levelKeys.profile(), profile);
          const latest = history.content[0];
          if (!latest) return;

          showReward({
            activityType: 'SURVEY_COMPLETED',
            xpEarned:     latest.xpEarned,
            multiplier:   latest.multiplierApplied,
            xpTotal:      profile.xpTotal,
            xpToNextLevel: profile.xpToNextLevel,
            ...resolveLevelUp(prevLevel, profile.currentLevel),
          });
        }).catch(() => {/* non-critical */});
      }
    } catch { /* handled by mutation.isError */ }
  }

  const isLastStep = currentStep === totalQ - 1;

  if (phase === 'questions') {
    return (
      <>
        {typeof document !== 'undefined' &&
          createPortal(
            <div className="fixed inset-0 z-40 bg-gradient-to-b from-[#061838]/80 via-[#061838]/88 to-[#061838]/95 backdrop-blur-lg" />,
            document.body,
          )}
        <div className="fixed inset-x-0 top-20 bottom-0 z-50 overflow-y-auto">
          <div className="flex min-h-[calc(100dvh-5rem)] items-center justify-center p-4">
          <div className="relative w-full max-w-lg">
            <div className="absolute inset-0 -z-10 -rotate-[1.5deg] scale-[0.97] rounded-[32px] bg-white/40 backdrop-blur-sm" />
            <div className="absolute inset-0 -z-10 rotate-[1.5deg] scale-[0.97] rounded-[32px] bg-white/40 backdrop-blur-sm" />

            <div className="relative z-10 w-full rounded-[32px] border border-white/60 bg-white p-7 shadow-[0_25px_60px_rgba(6,24,56,0.45)] animate-screenIn sm:p-8">
              <div className="flex items-center gap-3">
                <div className="flex flex-1 gap-1.5">
                  {Array.from({ length: totalQ }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-1.5 flex-1 rounded-full ${i <= currentStep ? 'bg-[#0B4F9F]' : 'bg-slate-200'}`}
                    />
                  ))}
                </div>
                <button
                  onClick={onClose}
                  aria-label="Cerrar"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {currentQ && (
                <div key={currentQ.id} className="mt-6 animate-questionIn">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9F]">
                    PREGUNTA {currentStep + 1} DE {totalQ}
                  </p>
                  <h2 className="mt-2 text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
                    {currentQ.text}
                    {currentQ.required && <span className="ml-1 text-[#0B4F9F]">*</span>}
                  </h2>

                  <div className="mt-6">
                    <QuestionRenderer
                      question={currentQ}
                      answer={currentAnswer}
                      onChange={setAnswer}
                      error={validationError}
                    />
                  </div>
                </div>
              )}

              {submitMutation.isError && (
                <p className="mt-5 text-center text-xs text-red-500">
                  {isSuspendedSurveyError(submitMutation.error)
                    ? 'Esta encuesta fue suspendida por un administrador y ya no acepta respuestas.'
                    : 'Error al enviar la encuesta. Intenta de nuevo.'}
                </p>
              )}

              <div className="mt-8 flex items-center justify-between gap-3">
                <button
                  onClick={goPrev}
                  disabled={currentStep === 0}
                  className="cursor-pointer text-sm font-medium text-slate-500 hover:text-slate-700 disabled:opacity-40 disabled:cursor-default transition-colors"
                >
                  Anterior
                </button>
                {isLastStep ? (
                  <button
                    onClick={handleSubmit}
                    disabled={submitMutation.isPending}
                    className="cursor-pointer flex items-center gap-2 rounded-full bg-[#0B4F9F] px-7 py-3 text-sm font-semibold text-white shadow-md hover:bg-[#093E7D] disabled:opacity-60 transition-colors"
                  >
                    {submitMutation.isPending
                      ? <Loader2 className="h-4 w-4 animate-spin" />
                      : <Trophy className="h-4 w-4" />}
                    {submitMutation.isPending ? 'Enviando…' : 'Finalizar'}
                  </button>
                ) : (
                  <button
                    onClick={goNext}
                    className="cursor-pointer flex items-center gap-2 rounded-full bg-[#0B4F9F] px-7 py-3 text-sm font-semibold text-white shadow-md hover:bg-[#093E7D] transition-colors"
                  >
                    Siguiente
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
        </div>
      </>
    );
  }

  return (
    /* ── Preview / Done: compact centered dialog over a dimmed backdrop ──── */
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={phase === 'done' ? onClose : undefined}
      />
      <div className="relative z-10 flex max-h-[95vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="h-1.5 w-full shrink-0 bg-linear-to-r from-[#0b1440] to-[#03548C]" />

        {phase === 'done' && result && (
          <SurveyCompletionScreen
            result={result}
            onClose={onClose}
            nextSurvey={nextSurvey ?? null}
            onStartNext={
              nextSurvey && onStartNext ? () => onStartNext(nextSurvey.id) : undefined
            }
          />
        )}

        {phase === 'preview' && (
          <PreviewScreen
            survey={detailQuery.data ?? null}
            isLoading={detailQuery.isLoading}
            isStarting={startMutation.isPending}
            startError={startMutation.isError ? startMutation.error : null}
            onStart={handleStart}
            onClose={onClose}
          />
        )}
      </div>
    </div>
  );
}

// ─── Preview screen ───────────────────────────────────────────────────────────

function PreviewScreen({
  survey,
  isLoading,
  isStarting,
  startError,
  onStart,
  onClose,
}: {
  survey: SurveyDetailDTO | null;
  isLoading: boolean;
  isStarting: boolean;
  startError: Error | null;
  onStart: () => void;
  onClose: () => void;
}) {
  const errorMessage = startError ? getStartErrorMessage(startError) : null;
  const spotsRemaining = survey ? getSpotsRemaining(survey.maxResponses, survey.responseCount) : null;

  return (
    <>
      {/* Header */}
      <div className="flex items-start justify-between px-6 pb-5 pt-6">
        <div className="min-w-0 flex-1">
          {isLoading ? (
            <div className="h-5 w-40 animate-pulse rounded-lg bg-gray-100" />
          ) : (
            <>
              <h2 className="text-xl font-black leading-snug text-gray-900">
                {survey?.title}
              </h2>
              {survey?.companyName && (
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gray-50 px-2.5 py-1 text-xs font-semibold text-gray-500">
                  <Building2 className="h-3.5 w-3.5" />
                  Patrocinado por {survey.companyName}
                </span>
              )}
            </>
          )}
        </div>
        <button
          onClick={onClose}
          aria-label="Cerrar"
          className="cursor-pointer ml-3 flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-gray-400 hover:bg-gray-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-6 pb-5 space-y-5">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-[#03548C]" />
          </div>
        ) : survey ? (
          <>
            {/* Reward highlight */}
            <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-[#0b1440] via-[#03548C] to-[#0b1440] p-5 text-white shadow-lg shadow-[#03548C]/20">
              <div className="pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-full bg-white/10" />
              <div className="pointer-events-none absolute -bottom-10 -left-6 h-24 w-24 rounded-full bg-white/5" />
              <div className="relative flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-white/60">
                    Recompensa total
                  </p>
                  <p className="mt-1 text-3xl font-black">{formatKeys(survey.totalRewardKeys)} llaves</p>
                  <p className="mt-1 text-xs text-white/60">
                    {survey.totalQuestions} preguntas
                  </p>
                </div>
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <Image src="/logos/llave.png" alt="Llaves" width={28} height={28} className="object-contain" />
                </div>
              </div>
            </div>

            {/* Description */}
            {survey.description && (
              <p className="text-sm text-gray-600 leading-relaxed">
                {survey.description}
              </p>
            )}

            {/* Meta grid */}
            <div className="grid grid-cols-2 gap-3">
              <MetaCard
                icon={<HelpCircle className="h-4 w-4" />}
                label="Preguntas"
                value={String(survey.totalQuestions)}
                tone="blue"
              />
              {survey.categoryNames.length > 0 && (
                <MetaCard
                  icon={<Tag className="h-4 w-4" />}
                  label="Categorías"
                  value={survey.categoryNames.join(', ')}
                  tone="purple"
                />
              )}
              {spotsRemaining !== null && (
                <MetaCard
                  icon={<Users className="h-4 w-4" />}
                  label="Cupos disponibles"
                  value={String(spotsRemaining)}
                  tone="orange"
                />
              )}
              {survey.endsAt && (
                <MetaCard
                  icon={<Clock className="h-4 w-4" />}
                  label="Disponible hasta"
                  value={formatDate(survey.endsAt)}
                  tone="red"
                />
              )}
            </div>

            {/* Start error */}
            {errorMessage && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-xs text-red-600">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}
          </>
        ) : null}
      </div>

      {/* Footer */}
      {!isLoading && survey && (
        <div className="shrink-0 flex items-center gap-3 border-t border-gray-100 px-6 py-4">
          <button
            onClick={onClose}
            className="cursor-pointer min-h-11 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all"
          >
            Cancelar
          </button>
          <button
            onClick={onStart}
            disabled={isStarting}
            className="cursor-pointer flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#03548C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0b1440] disabled:opacity-60 active:scale-95 transition-all"
          >
            {isStarting
              ? <><Loader2 className="h-4 w-4 animate-spin" /> Iniciando…</>
              : <><Trophy className="h-4 w-4" /> Iniciar encuesta</>}
          </button>
        </div>
      )}
    </>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const META_TONE_CLASSES = {
  blue:   'bg-[#03548C]/10 text-[#03548C]',
  purple: 'bg-purple-50 text-purple-600',
  orange: 'bg-orange-50 text-orange-600',
  red:    'bg-red-50 text-red-600',
} as const;

function MetaCard({
  icon,
  label,
  value,
  tone = 'blue',
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone?: keyof typeof META_TONE_CLASSES;
}) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
      <div className={`mb-2 inline-flex h-7 w-7 items-center justify-center rounded-lg ${META_TONE_CLASSES[tone]}`}>
        {icon}
      </div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">{label}</p>
      <p className="text-sm font-semibold text-gray-800 truncate">{value}</p>
    </div>
  );
}

function getStartErrorMessage(error: Error): string {
  if (isSuspendedSurveyError(error)) return 'Esta encuesta fue suspendida por un administrador.';
  const status = (error as unknown as { status?: number }).status;
  if (status === 409) return 'Ya completaste esta encuesta anteriormente.';
  if (status === 400) return 'Esta encuesta no está disponible en este momento.';
  return 'No se pudo iniciar la encuesta. Intenta de nuevo.';
}
