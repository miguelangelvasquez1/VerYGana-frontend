'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, Flame, KeyRound, Target } from 'lucide-react';
import LiveRafflesCarousel from '@/components/consumer/raffles/LiveRafflesCarousel';
import { useConsumerData } from '@/hooks/consumer/useConsumerData';
import { useDailyMissions } from '@/hooks/home/useDailyMissions';
import { HomeMissionsSection } from './missions/HomeMissionsSection';
import { HomeProductsSection } from './HomeProductsSection';

// ─── Component ────────────────────────────────────────────────────────────────

export default function HomePage() {
  const [animateHero, setAnimateHero] = useState(false);
  const { data: consumer } = useConsumerData();
  const mission = useDailyMissions();

  useEffect(() => {
    const t = setTimeout(() => setAnimateHero(true), 50);
    return () => clearTimeout(t);
  }, []);

  return (
    <main className="min-h-screen bg-[#f4f7fb] pb-24 lg:pb-0">

      {/* ══════════════════════════════════════════════════════════════════════
          HERO
      ══════════════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-linear-to-r from-[#0b1440] via-[#03548C] to-[#0b1440]">
        {/* Decorative circles */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 w-72 h-72 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute top-1/2 right-1/4 w-48 h-48 rounded-full bg-[#0c5785]/20" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-10 lg:gap-12 items-center">

            {/* Left copy */}
            <div
              className={`text-white transition-all duration-700 ${
                animateHero ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
              }`}
            >
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight tracking-tight mb-5">
                Hola, <span className="text-[#FFD700]">{consumer?.name ?? '…'}</span>
              </h1>

              <div className="flex gap-3 mb-8">
                <HeroStat
                  icon={<KeyRound className="w-7 h-7 text-[#FFD700]" />}
                  label="Llaves"
                  value={(consumer?.totalAvailableKeys ?? 0).toLocaleString('es-CO')}
                />
                <HeroStat
                  icon={<StreakFlame active={mission.missionsDoneToday === mission.missionsTotal} />}
                  label="Racha"
                  value={`${mission.streakDays} día${mission.streakDays === 1 ? '' : 's'}`}
                />
                <HeroStat
                  icon={<Target className="w-7 h-7 text-[#FFD700]" />}
                  label="Misiones"
                  value={`${mission.missionsDoneToday}/${mission.missionsTotal}`}
                />
              </div>

              <a
                href="#recorrido"
                className="min-h-11 active:scale-95 inline-flex items-center gap-2 bg-linear-to-r from-[#b8860b] via-[#FFD700] to-[#c9a227] hover:brightness-110 text-gray-900 font-bold px-6 py-3 rounded-full shadow-lg hover:scale-105 transition-all cursor-pointer"
              >
                Misiones de hoy
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            {/* Right: sorteos en vivo, igual que el home de invitado */}
            <div
              className={`transition-all duration-700 delay-200 ${
                animateHero ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
              }`}
            >
              <LiveRafflesCarousel />
            </div>

          </div>
        </div>

        {/* Wave bottom */}
        <div className="absolute -bottom-px left-0 right-0 leading-0">
          <svg className="block" viewBox="0 0 1440 40" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 40 C360 0 1080 0 1440 40 L1440 40 L0 40 Z" fill="#f4f7fb" />
          </svg>
        </div>

      </section>

      <HomeMissionsSection mission={mission} />

      <HomeProductsSection availableKeys={consumer?.totalAvailableKeys ?? 0} />

    </main>
  );
}

// ─── HeroStat ─────────────────────────────────────────────────────────────────

function HeroStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex-1 min-w-[104px] flex flex-col items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-5 backdrop-blur-sm">
      {icon}
      <div className="text-center">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-blue-200">{label}</div>
        <div className="text-2xl font-extrabold text-white leading-tight">{value}</div>
      </div>
    </div>
  );
}

// Llama de la racha: roja y con el jitter de `.flame-flicker` (globals.css)
// solo cuando las 3 misiones de hoy ya están completas — no con una sola.
// Gris y quieta el resto del tiempo, aunque la racha (el número) venga de
// días anteriores: la llama avisa si hoy ya está "asegurado", no el histórico.
function StreakFlame({ active }: { active: boolean }) {
  return (
    <Flame
      className={
        active
          ? 'flame-flicker w-7 h-7 text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.65)]'
          : 'w-7 h-7 text-gray-400'
      }
      fill={active ? 'currentColor' : 'none'}
      strokeWidth={active ? 1.5 : 2}
    />
  );
}

