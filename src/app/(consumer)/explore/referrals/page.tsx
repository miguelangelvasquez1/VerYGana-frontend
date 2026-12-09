'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Users } from 'lucide-react';
import SectionBanner from '@/components/consumer/profile/SectionBanner';
import ReferralPageShell, { getTotalTickets } from '@/components/referrals/ReferralPageShell';
import { getReferralInfo, type ReferralInfoDTO } from '@/services/ReferralService';
import { useXpReward } from '@/hooks/useXpReward';
import { XpRewardToast } from '@/components/levels/XpRewardToast';
import { levelService } from '@/services/LevelService';
import { levelKeys } from '@/hooks/useLevelProfile';
import type { LevelProfile } from '@/types/level';
import { resolveLevelUp } from '@/utils/levelUp';

const SEEN_KEY = 'xp_seen_referral_txids';

function getSeenIds(): Set<number> {
  try {
    return new Set<number>(JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? '[]'));
  } catch { return new Set(); }
}

function markSeen(id: number) {
  const seen = getSeenIds();
  seen.add(id);
  sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen]));
}

export default function ReferralsPage() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [info, setInfo]   = useState<ReferralInfoDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { rewardData, showReward, dismiss } = useXpReward();

  const fetchInfo = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getReferralInfo();
      setInfo(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInfo();
  }, []);

  // Mostrar XP animation por referidos nuevos no vistos en esta sesión
  useEffect(() => {
    const token = (session as any)?.accessToken as string | undefined;
    if (!token) return;

    const prevLevel = queryClient.getQueryData<LevelProfile>(levelKeys.profile())?.currentLevel;
    Promise.all([
      levelService.getProfile(token),
      levelService.getHistory(token, 0, 10),
    ])
      .then(([profile, history]) => {
        queryClient.setQueryData(levelKeys.profile(), profile);
        const seen = getSeenIds();
        const newTx = history.content.find(
          tx => tx.activityType === 'REFERRAL_ACTIVE' && !seen.has(tx.id)
        );
        if (!newTx) return;

        markSeen(newTx.id);
        showReward({
          activityType: 'REFERRAL_ACTIVE',
          xpEarned: newTx.xpEarned,
          multiplier: newTx.multiplierApplied,
          xpTotal: profile.xpTotal,
          xpToNextLevel: profile.xpToNextLevel,
          ...resolveLevelUp(prevLevel, profile.currentLevel),
        });
      })
      .catch(() => {});
  }, [session]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen bg-gray-50">

      <SectionBanner
        icon={Users}
        breadcrumb="Mi perfil · Recompensas"
        title="Mis referidos"
        description="1 ticket de rifa por cada amigo que se registre."
        highlight={
          info && (
            <>
              <p className="text-xl md:text-2xl font-bold text-white leading-none" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {getTotalTickets(info.totalReferrals)}
              </p>
              <p className="font-[family-name:var(--font-plex-sans)] text-xs text-[#d6e4ff] mt-0.5">Tickets ganados</p>
            </>
          )
        }
      />

      {/* ══════════════ CONTENT ══════════════ */}
      {loading && (
        <div className="flex items-center justify-center py-32">
          <Loader2 className="w-8 h-8 animate-spin text-[#03548C]" />
        </div>
      )}

      {!loading && error && (
        <div className="flex flex-col items-center justify-center py-32 gap-4 text-center px-4">
          <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-2">
            <span className="text-2xl">⚠️</span>
          </div>
          <p className="text-gray-700 font-medium">No se pudo cargar tu información</p>
          <p className="text-sm text-gray-400">{error}</p>
          <button
            onClick={fetchInfo}
            className="min-h-11 px-6 py-2.5 bg-[#03548C] hover:bg-[#0b1440] text-white font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && info && (
        <ReferralPageShell info={info} />
      )}

      <XpRewardToast data={rewardData} onDismiss={dismiss} />
    </div>
  );
}
