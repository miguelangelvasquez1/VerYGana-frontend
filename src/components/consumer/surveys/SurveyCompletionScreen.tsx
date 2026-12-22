'use client';

import React from 'react';
import Image from 'next/image';
import { Star, ChevronRight } from 'lucide-react';
import { formatKeys, formatDateTime, estimateSurveyMinutes } from '@/hooks/surveys/surveyUtils';
import type { AvailableSurveyDTO, SubmissionResult } from '@/types/survey.types';

interface Props {
  result: SubmissionResult;
  onClose: () => void;
  /** Siguiente encuesta recomendada a ofrecer; null si no queda ninguna otra disponible. */
  nextSurvey?: AvailableSurveyDTO | null;
  onStartNext?: () => void;
}

export default function SurveyCompletionScreen({ result, onClose, nextSurvey, onStartNext }: Props) {
  const { reward } = result;

  return (
    <div className="flex flex-col items-center justify-center gap-6 px-8 py-12 text-center">
      {/* Celebration icon */}
      <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-amber-50 shadow-xl shadow-amber-100">
        <Image src="/logos/llave.png" alt="Recompensa" width={64} height={64} />

        {/* Orbiting stars */}
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <Star
            key={deg}
            className="absolute h-3 w-3 fill-amber-300 text-amber-300 animate-spin"
            style={{
              transform: `rotate(${deg}deg) translateX(48px)`,
              animationDuration: '8s',
            }}
          />
        ))}
      </div>

      {/* Message */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          +{formatKeys(reward.amountKeys)} llaves añadidas
        </h2>
        <p className="mt-2 text-sm text-gray-600 max-w-xs">{result.message}</p>
      </div>

      {/* Reward card */}
      <div className="w-full rounded-2xl bg-linear-to-br from-[#0b1440] to-[#03548C] p-5 text-white shadow-lg shadow-[#03548C]/20">
        <p className="text-xs font-medium text-white/60 uppercase tracking-wider mb-1">
          Tu recompensa
        </p>
        <p className="text-3xl font-black">
          {formatKeys(reward.amountKeys)} llaves
        </p>
        <p className="mt-2 text-xs text-white/60">
          {reward.status === 'PROCESSED'
            ? 'Acreditada exitosamente'
            : 'Pendiente de procesamiento'}
          {reward.grantedAt && ` · ${formatDateTime(reward.grantedAt)}`}
        </p>
      </div>

      {/* Status indicator */}
      <div
        className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold ${
          reward.status === 'PROCESSED'
            ? 'bg-emerald-50 text-emerald-700'
            : reward.status === 'FAILED'
              ? 'bg-red-50 text-red-600'
              : 'bg-amber-50 text-amber-600'
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            reward.status === 'PROCESSED'
              ? 'bg-emerald-500'
              : reward.status === 'FAILED'
                ? 'bg-red-500'
                : 'bg-amber-500 animate-pulse'
          }`}
        />
        {reward.status === 'PROCESSED'
          ? 'Recompensa acreditada'
          : reward.status === 'FAILED'
            ? 'Error al procesar — contáctanos'
            : 'Procesando recompensa…'}
      </div>

      {/* Siguiente encuesta recomendada */}
      {nextSurvey && onStartNext && (
        <button
          onClick={onStartNext}
          className="w-full min-h-11 flex items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-left transition-colors hover:border-[#03548C]/30 hover:bg-[#03548C]/5 cursor-pointer"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold uppercase tracking-wide text-gray-500">
              Siguiente recomendada
            </span>
            <span className="block truncate text-sm font-semibold text-gray-900">
              {nextSurvey.title}
            </span>
            <span className="block text-xs text-gray-600">
              +{formatKeys(nextSurvey.totalRewardKeys)} llaves · ≈ {estimateSurveyMinutes(nextSurvey.totalQuestions)} min
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#03548C]" aria-hidden="true" />
        </button>
      )}

      {/* Close */}
      <button
        onClick={onClose}
        className={`min-h-11 rounded-xl px-8 py-3 text-sm font-semibold transition-all cursor-pointer active:scale-95 ${
          nextSurvey && onStartNext
            ? 'border border-gray-200 text-gray-700 hover:bg-gray-50'
            : 'bg-[#0b1440] text-white hover:bg-[#03548C]'
        }`}
      >
        Continuar
      </button>
    </div>
  );
}