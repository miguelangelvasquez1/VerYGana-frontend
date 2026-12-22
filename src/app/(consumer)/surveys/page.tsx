'use client';

import React from 'react';
import { ClipboardList } from 'lucide-react';
import Image from 'next/image';
import SurveyList from '@/components/consumer/surveys/SurveyList';
import { useAllAvailableSurveys } from '@/hooks/surveys/useSurvey';
import { formatKeys } from '@/hooks/surveys/surveyUtils';

export default function SurveysPage() {
  const { data, isLoading, isError } = useAllAvailableSurveys();
  const availableCount = data?.totalElements;
  const canEarnToday = data?.surveys.reduce((sum, s) => sum + s.totalRewardKeys, 0);
  const showStats = !isLoading && !isError;
  // Redundante con la tarjeta destacada cuando solo hay 1 disponible: ya muestra su propia
  // recompensa en grande, no hace falta repetir la suma al lado.
  const showCanEarnToday = showStats && availableCount !== 1;

  return (
    <div className="min-h-full flex flex-col bg-[#f4f7fb]">

      {/* HERO — a la mitad de alto que antes: título, frase corta en una sola línea (con padding
          de sobra para que nada toque la curva, probado a 375/768/1440px) */}
      <header className="bg-linear-to-r from-[#0b1440] via-[#03548C] to-[#0b1440] text-white">
        <div className="relative overflow-hidden">
          <div className="pointer-events-none absolute -top-8 -right-8 w-40 h-40 rounded-full bg-white/5" />
          <div className="pointer-events-none absolute -bottom-8 -left-6 w-32 h-32 rounded-full bg-white/5" />

          <div className="relative max-w-7xl mx-auto px-6 lg:px-8 pt-8 pb-14 text-center">
            <h1 className="text-2xl sm:text-3xl font-extrabold mb-2.5 leading-tight">
              Encuestas disponibles
            </h1>
            <p className="font-[family-name:var(--font-plex-sans)] text-white/90 text-[15px] sm:text-base font-medium leading-[1.5] text-balance max-w-[640px] mx-auto">
              Responde encuestas y gana llaves. Te mostramos primero las más relevantes.
            </p>
          </div>

          {/* Wave bottom */}
          <div className="absolute -bottom-px left-0 right-0 leading-0">
            <svg className="block" viewBox="0 0 1440 40" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M0 40 C360 0 1080 0 1440 40 L1440 40 L0 40 Z" fill="#f4f7fb" />
            </svg>
          </div>
        </div>
      </header>

      {/* Agregados del día: dos tarjetas compactas (~64px de alto) sobre el fondo claro, en el MISMO
          contenedor (max-w-7xl + el mismo padding responsivo) que la rejilla de abajo y el pie, para
          que los tres queden alineados — y que no le quiten protagonismo a las encuestas. */}
      {showStats && (
        <div className="max-w-7xl mx-auto w-full px-6 lg:px-8 pt-6">
          <div className="font-[family-name:var(--font-plex-sans)] grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className={`flex h-16 items-center gap-2 rounded-2xl border border-gray-100 bg-white px-4 shadow-sm ${showCanEarnToday ? '' : 'sm:col-span-2'}`}>
              <ClipboardList className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
              <span className="text-[13px] font-semibold whitespace-nowrap text-gray-600">Disponibles</span>
              <span className="ml-auto text-xl font-bold text-gray-900">{availableCount ?? 0}</span>
            </div>
            {showCanEarnToday && (
              <div className="flex h-16 items-center gap-2 rounded-2xl border border-gray-100 bg-white px-4 shadow-sm">
                <Image src="/logos/llave.png" alt="" aria-hidden="true" width={16} height={16} className="object-contain shrink-0" />
                <span className="text-[13px] font-semibold whitespace-nowrap text-gray-600">Puedes ganar hoy</span>
                <span className="ml-auto whitespace-nowrap text-xl font-bold text-amber-700">{formatKeys(canEarnToday ?? 0)} llaves</span>
              </div>
            )}
          </div>
        </div>
      )}

      <main className="flex-1">
        <SurveyList />
      </main>

    </div>
  );
}
