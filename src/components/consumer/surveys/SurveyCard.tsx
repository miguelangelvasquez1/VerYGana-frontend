'use client';

import React from 'react';
import Image from 'next/image';
import { Clock, ChevronRight } from 'lucide-react';
import {
  formatKeys,
  getSurveyCtaLabel,
  getSurveyProgressLabel,
  getClosingSoonLabel,
  estimateSurveyMinutes,
  buildSurveyAriaLabel,
} from '@/hooks/surveys/surveyUtils';
import type { AvailableSurveyDTO } from '@/types/survey.types';

interface Props {
  survey: AvailableSurveyDTO;
  onStart: () => void;
}

export default function SurveyCard({ survey, onStart }: Props) {
  const minutes = estimateSurveyMinutes(survey.totalQuestions);
  const ctaLabel = getSurveyCtaLabel(survey);
  const progress = getSurveyProgressLabel(survey);
  const closingSoon = getClosingSoonLabel(survey.endsAt);
  const isCompleted = survey.responseStatus === 'COMPLETED';

  return (
    <div
      className={`group relative flex flex-col overflow-hidden rounded-2xl border transition-shadow duration-200 ${
        isCompleted
          ? 'border-gray-200 bg-gray-50'
          : 'border-gray-100 bg-white shadow-sm hover:shadow-lg hover:border-[#0B4F9F]/20 motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:-translate-y-0.5'
      }`}
    >
      {/* Única área interactiva real: cubre toda la tarjeta (clic en cualquier parte) y es
          navegable por teclado (Tab la alcanza, Enter/Espacio la activa, por ser un <button>
          nativo). El CTA visible de abajo es decorativo (aria-hidden): un segundo <button>
          anidado aquí sería HTML inválido (botón dentro de botón) y anunciaría la acción dos
          veces a un lector de pantalla. Completada: sin pantalla de "ver mis respuestas" todavía
          (no existe ese endpoint), así que queda deshabilitada en vez de simular una acción falsa. */}
      <button
        type="button"
        onClick={onStart}
        disabled={isCompleted}
        aria-label={buildSurveyAriaLabel(survey)}
        className="absolute inset-0 z-20 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9F] focus-visible:ring-offset-2 disabled:cursor-default"
      />

      <div className="relative h-36 shrink-0 overflow-hidden">
        {survey.bannerUrl || survey.brandImageUrl ? (
          <Image
            src={survey.bannerUrl || survey.brandImageUrl || ''}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
              isCompleted ? 'grayscale' : ''
            }`}
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#061838] to-[#0B4F9F]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#061838]/90 via-[#061838]/35 to-black/20" />
        <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-slate-900 shadow-sm backdrop-blur-md">
          {survey.sponsorName || 'VerYGana'}
        </span>
        <div className="absolute bottom-3 left-3 flex items-center gap-2">
          <Image src="/logos/llave.png" alt="" aria-hidden="true" width={24} height={24} className="object-contain" />
          <span className="text-base font-extrabold text-white drop-shadow">
            +{formatKeys(survey.totalRewardKeys)} Llaves
          </span>
        </div>
      </div>

      <div className="relative flex flex-1 flex-col gap-2 bg-white p-5">
        <h3 className={`text-base font-bold leading-snug line-clamp-2 ${isCompleted ? 'text-gray-600' : 'text-slate-900'}`}>
          {survey.title}
        </h3>

        {survey.description && (
          <p className={`line-clamp-2 text-xs font-normal leading-[1.5] ${isCompleted ? 'text-gray-500' : 'text-slate-500'}`}>
            {survey.description}
          </p>
        )}

        {/* Progreso: solo si está en progreso y el backend (o el mock) lo informa */}
        {progress && (
          <div className="space-y-1">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
              <div className="h-full rounded-full bg-[#0B4F9F]" style={{ width: `${progress.percent}%` }} />
            </div>
            <p className="text-[13px] font-medium text-gray-600">{progress.text}</p>
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-gray-600">
            <span className="flex items-center gap-1 whitespace-nowrap text-[13px] font-medium">
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ≈ {minutes} min
            </span>
            {closingSoon && (
              <span className="whitespace-nowrap text-[13px] font-semibold text-red-600">{closingSoon}</span>
            )}
          </div>

          <span
            aria-hidden="true"
            className={`inline-flex w-full shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full px-5 py-2 text-sm font-semibold transition-colors sm:w-auto ${
              isCompleted
                ? 'border border-gray-300 bg-white text-gray-700'
                : 'bg-[#0B4F9F] text-white group-hover:bg-[#093E7D]'
            }`}
          >
            {ctaLabel}
            {!isCompleted && <ChevronRight className="h-4 w-4" aria-hidden="true" />}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Tarjeta destacada ──────────────────────────────────────────────────────────

/**
 * Variante grande y centrada para cuando solo hay una encuesta disponible: mismo header de color,
 * más grande, con descripción completa (sin line-clamp) y un CTA más visible.
 */
export function FeaturedSurveyCard({ survey, onStart }: { survey: AvailableSurveyDTO; onStart: () => void }) {
  const minutes = estimateSurveyMinutes(survey.totalQuestions);
  const ctaLabel = getSurveyCtaLabel(survey);
  const progress = getSurveyProgressLabel(survey);
  const closingSoon = getClosingSoonLabel(survey.endsAt);
  const isCompleted = survey.responseStatus === 'COMPLETED';

  return (
    <div
      className={`group relative mx-auto flex w-full max-w-[560px] flex-col overflow-hidden rounded-3xl border transition-shadow duration-200 ${
        isCompleted ? 'border-gray-200 bg-gray-50' : 'border-gray-100 bg-white shadow-lg hover:shadow-xl'
      }`}
    >
      <button
        type="button"
        onClick={onStart}
        disabled={isCompleted}
        aria-label={buildSurveyAriaLabel(survey)}
        className="absolute inset-0 z-10 rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#03548C] focus-visible:ring-offset-2 disabled:cursor-default"
      />

      <div className="relative h-36 shrink-0 overflow-hidden">
        {survey.bannerUrl || survey.brandImageUrl ? (
          <Image
            src={survey.bannerUrl || survey.brandImageUrl || ''}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 560px"
            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
              isCompleted ? 'grayscale' : ''
            }`}
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#061838] to-[#0B4F9F]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#061838]/90 via-[#061838]/35 to-black/20" />
        <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-slate-900 shadow-sm backdrop-blur-md">
          {survey.sponsorName || 'VerYGana'}
        </span>
        <div className="absolute bottom-3 left-3 flex items-center gap-2">
          <Image src="/logos/llave.png" alt="" aria-hidden="true" width={24} height={24} className="object-contain" />
          <span className="text-base font-extrabold text-white drop-shadow">
            +{formatKeys(survey.totalRewardKeys)} Llaves
          </span>
        </div>
      </div>

      <div className="relative flex flex-col gap-3 bg-white p-5">
        <h3 className={`text-base font-bold leading-snug ${isCompleted ? 'text-gray-600' : 'text-slate-900'}`}>
          {survey.title}
        </h3>

        {survey.description && (
          <p className={`line-clamp-2 text-xs font-normal leading-[1.5] ${isCompleted ? 'text-gray-500' : 'text-slate-500'}`}>
            {survey.description}
          </p>
        )}

        {progress && (
          <div className="space-y-1.5">
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
              <div className="h-full rounded-full bg-[#03548C]" style={{ width: `${progress.percent}%` }} />
            </div>
            <p className="text-sm font-medium text-gray-600">{progress.text}</p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 text-gray-600">
          <span className="flex items-center gap-1 whitespace-nowrap text-[13px] font-medium">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ≈ {minutes} min
          </span>
          {closingSoon && (
            <span className="whitespace-nowrap text-[13px] font-semibold text-red-600">{closingSoon}</span>
          )}
          <span
            aria-hidden="true"
            className={`inline-flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
            isCompleted
              ? 'border border-gray-300 bg-white text-gray-700'
              : 'bg-[#0B4F9F] text-white group-hover:bg-[#093E7D]'
            }`}
          >
            {ctaLabel}
            {!isCompleted && <ChevronRight className="h-4 w-4" aria-hidden="true" />}
          </span>
        </div>
      </div>
    </div>
  );
}
