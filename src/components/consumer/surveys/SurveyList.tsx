'use client';

import React, { Suspense, useMemo, useRef, useState } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, ChevronLeft, ChevronRight, Inbox, Sparkles } from 'lucide-react';
import { useAllAvailableSurveys } from '@/hooks/surveys/useSurvey';
import SurveyCard, { FeaturedSurveyCard } from './SurveyCard';
import SurveyCardSkeleton from './SurveyCardSkeleton';
import SurveyPlayerModal from './SurveyPlayerModal';
import { useXpReward } from '@/hooks/useXpReward';
import { XpRewardToast } from '@/components/levels/XpRewardToast';

type SortMode = 'recommended' | 'keys' | 'fast';

/** Encuestas por página en escritorio. Paginar aquí es del cliente, sobre lo ya traído: ver la
 * nota en `useAllAvailableSurveys` sobre por qué no se pagina contra el backend de verdad. */
const GRID_PAGE_SIZE = 9;

/** Bajo este total, "Ordenar por" no aporta nada y solo agrega ruido. */
const MIN_SURVEYS_FOR_SORT = 3;

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: 'recommended', label: 'Recomendadas' },
  { value: 'keys', label: 'Más llaves' },
  { value: 'fast', label: 'Más rápidas' },
];

function SurveyListContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Página en la URL (1-indexada, como se ve: ?page=2), para que el botón atrás del navegador
  // funcione y el enlace se pueda compartir. Es paginación de cliente (ver useAllAvailableSurveys),
  // pero vivir en la URL no depende de eso: solo decide qué porción del arreglo ya cargado se ve.
  const pageParam = Number(searchParams.get('page'));
  const page1 = Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1;

  const [activeSurveyId, setActiveSurveyId] = useState<number | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>('recommended');
  const { rewardData, showReward, dismiss } = useXpReward();
  const listTopRef = useRef<HTMLDivElement>(null);

  const { data, isLoading, isError, isRefetching, refetch } = useAllAvailableSurveys();
  const allSurveys = useMemo(() => data?.surveys ?? [], [data]);
  const totalElements = data?.totalElements ?? 0;

  // Orden + "completadas siempre al final" — ambos en el cliente, sobre todo lo ya cargado: el
  // contrato real de /surveys no acepta un parámetro de orden (ver useAllAvailableSurveys).
  const sorted = useMemo(() => {
    const out = [...allSurveys];
    if (sortMode === 'keys') out.sort((a, b) => b.totalRewardKeys - a.totalRewardKeys);
    else if (sortMode === 'fast') out.sort((a, b) => a.totalQuestions - b.totalQuestions);
    out.sort((a, b) => Number(a.responseStatus === 'COMPLETED') - Number(b.responseStatus === 'COMPLETED'));
    return out;
  }, [allSurveys, sortMode]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / GRID_PAGE_SIZE));
  const visible = sorted.slice((page1 - 1) * GRID_PAGE_SIZE, page1 * GRID_PAGE_SIZE);

  function goToPage(nextPage1: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextPage1 <= 1) params.delete('page');
    else params.set('page', String(nextPage1));
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    listTopRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function handleSortChange(mode: SortMode) {
    setSortMode(mode);
    goToPage(1);
  }

  // Encuesta a sugerir al terminar una: la primera del orden recomendado que no sea la que se
  // acaba de responder ni esté ya completada. Se recalcula con los datos ya cargados.
  function nextSurveyFor(surveyId: number) {
    return allSurveys.find((s) => s.id !== surveyId && s.responseStatus !== 'COMPLETED') ?? null;
  }

  return (
    <div
      ref={listTopRef}
      className="font-[family-name:var(--font-plex-sans)] mx-auto max-w-7xl scroll-mt-4 space-y-6 px-6 py-8 lg:px-8"
    >

      {/* Orden — alineado al borde derecho del mismo contenedor que la rejilla. Chips de categoría:
          no se construyeron todavía (fuera de alcance de esta vuelta); cuando se agreguen, van aquí
          a la izquierda, ocultos si solo hay una categoría, siguiendo la misma regla que "Ordenar por". */}
      {!isLoading && !isError && totalElements >= MIN_SURVEYS_FOR_SORT && (
        <div className="flex items-center justify-end gap-2">
          <label htmlFor="survey-sort" className="text-sm font-medium text-gray-600">
            Ordenar por
          </label>
          <select
            id="survey-sort"
            value={sortMode}
            onChange={(e) => handleSortChange(e.target.value as SortMode)}
            className="min-h-11 cursor-pointer rounded-xl border-2 border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 focus:border-[#03548C] focus:outline-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      )}

      {/* Loading: skeletons de tarjeta, no un spinner. Se ve una sola vez (al traer todo), no en
          cada cambio de página u orden — esos quedan instantáneos porque ya está todo en memoria. */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: GRID_PAGE_SIZE }).map((_, i) => (
            <SurveyCardSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-red-100 bg-red-50 p-8 text-center">
          <AlertCircle className="h-8 w-8 text-red-500" aria-hidden="true" />
          <p className="text-sm font-medium text-red-700">
            No pudimos cargar las encuestas. Intenta de nuevo más tarde.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isRefetching}
            className="cursor-pointer min-h-11 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
          >
            {isRefetching ? 'Reintentando…' : 'Reintentar'}
          </button>
        </div>
      )}

      {/* Vacío: ya respondió todas las disponibles */}
      {!isLoading && !isError && totalElements === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-gray-200 py-20 text-center">
          <Inbox className="h-10 w-10 text-gray-400" aria-hidden="true" />
          <p className="max-w-xs text-sm font-semibold text-gray-700">
            Respondiste todas por hoy. Vuelve mañana para ganar más llaves.
          </p>
          <div className="flex items-center gap-4 text-sm font-semibold">
            <Link href="/games" className="text-[#03548C] hover:underline">
              Ir a Juegos
            </Link>
            <Link href="/raffles" className="text-[#03548C] hover:underline">
              Ir a Rifas
            </Link>
          </div>
        </div>
      )}

      {/* Una sola disponible en total: tarjeta destacada y centrada, no una tarjeta suelta en una esquina */}
      {!isLoading && !isError && totalElements === 1 && allSurveys[0] && (
        <div className="space-y-5 py-4">
          <FeaturedSurveyCard
            survey={allSurveys[0]}
            onStart={() => setActiveSurveyId(allSurveys[0].id)}
          />
          <div className="mx-auto flex max-w-[560px] items-start gap-3 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#03548C]/10 text-[#03548C]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-gray-900">Pronto habrá más encuestas.</p>
              <p className="mt-0.5 text-sm text-gray-600">Mientras tanto, gana llaves en Juegos o Rifas.</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Link
                  href="/games"
                  className="inline-flex min-h-9 items-center justify-center rounded-lg border border-gray-200 px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Ir a Juegos
                </Link>
                <Link
                  href="/raffles"
                  className="inline-flex min-h-9 items-center justify-center rounded-lg border border-gray-200 px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Ir a Rifas
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dos o más en total: rejilla + paginación numerada */}
      {!isLoading && !isError && totalElements >= 2 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visible.map((survey) => (
              <SurveyCard
                key={survey.id}
                survey={survey}
                onStart={() => setActiveSurveyId(survey.id)}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="flex items-center justify-center gap-2" aria-label="Paginación de encuestas">
              <button
                type="button"
                disabled={page1 <= 1}
                onClick={() => goToPage(page1 - 1)}
                aria-label="Página anterior"
                className="cursor-pointer flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-gray-200 text-gray-500 hover:border-[#03548C]/30 hover:bg-[#03548C]/5 hover:text-[#03548C] disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:bg-transparent disabled:hover:text-gray-500 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm font-medium text-gray-700">
                Página {page1} de {totalPages}
              </span>
              <button
                type="button"
                disabled={page1 >= totalPages}
                onClick={() => goToPage(page1 + 1)}
                aria-label="Página siguiente"
                className="cursor-pointer flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-gray-200 text-gray-500 hover:border-[#03548C]/30 hover:bg-[#03548C]/5 hover:text-[#03548C] disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:bg-transparent disabled:hover:text-gray-500 transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          )}
        </>
      )}

      {/* Modal para responder — key={activeSurveyId} fuerza un remonte limpio al pasar de una
          encuesta a la siguiente sugerida, en vez de reusar el estado interno de la anterior. */}
      {activeSurveyId !== null && (
        <SurveyPlayerModal
          key={activeSurveyId}
          surveyId={activeSurveyId}
          nextSurvey={nextSurveyFor(activeSurveyId)}
          onClose={() => setActiveSurveyId(null)}
          onStartNext={(nextId) => setActiveSurveyId(nextId)}
          showReward={showReward}
        />
      )}

      <XpRewardToast data={rewardData} onDismiss={dismiss} />
    </div>
  );
}

function SurveyListFallback() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-6 py-8 lg:px-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: GRID_PAGE_SIZE }).map((_, i) => (
          <SurveyCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

export default function SurveyList() {
  return (
    <Suspense fallback={<SurveyListFallback />}>
      <SurveyListContent />
    </Suspense>
  );
}
