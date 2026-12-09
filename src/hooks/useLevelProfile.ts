import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { levelService } from '@/services/LevelService'
import type { LevelProfile } from '@/types/level'
import { LEVEL_ORDER, levelTheme } from '@/components/levels/levelTheme'

// Query key shared with every flow that earns XP (surveys, ads, referrals,
// purchases…) — after fetching a fresh profile from /api/levels/me for the
// XP reward toast, those flows push it into this same cache entry so the
// navbar's XP bar updates immediately, without a second fetch.
export const levelKeys = {
  profile: () => ['levelProfile'] as const,
}

export function useLevelProfile() {
  const { data: session } = useSession()
  const token = (session as any)?.accessToken as string | undefined

  const { data: profile, isLoading: loading } = useQuery<LevelProfile>({
    queryKey: levelKeys.profile(),
    queryFn: () => levelService.getProfile(token!),
    enabled: !!token,
    staleTime: 60_000,
  })

  // Mismos tokens de color por nivel que usa el resto de la app (levelColorTokens.ts vía
  // levelTheme.ts) — antes este hook tenía su propia paleta aparte (LEVEL_COLORS), que podía
  // quedar desincronizada de la del hero/badges. `bar`/`badge`/`text` son solo un alias del
  // shape que ya consumía NavBar.tsx (accent/soft/on).
  const t = levelTheme(profile?.currentLevel)
  const colors = { bar: t.accent, badge: t.soft, text: t.on }

  const xpMax = profile ? profile.xpTotal + profile.xpToNextLevel : 1000
  const pct = profile ? Math.min((profile.xpTotal / xpMax) * 100, 100) : 0
  const label = profile ? t.label : ''

  // Nombre del siguiente nivel (p. ej. "Oro" si currentLevel es PLATA), para mostrar
  // "Plata → Oro · 2.066 / 4.000 XP" en vez de solo el nivel actual. Mismo LEVEL_ORDER que ya
  // usa /explore/gamification; null en Diamante (nivel máximo).
  const lvIndex = profile ? LEVEL_ORDER.indexOf(profile.currentLevel) : -1
  const nextLevelKey = profile && lvIndex >= 0 && lvIndex < LEVEL_ORDER.length - 1 ? LEVEL_ORDER[lvIndex + 1] : null
  const nextLevelLabel = nextLevelKey ? levelTheme(nextLevelKey).label : null

  return { profile: profile ?? null, loading, colors, pct, label, xpMax, nextLevelKey, nextLevelLabel }
}
