// ─────────────────────────────────────────────────────────────────────────────
// Tema visual de gamificación — paleta de marca VER Y GANAR
//
// Paleta base:
//   Azul oscuro      #0b1440
//   Azul medianoche  #03548C
//   Azul claro       #00a4ff  (gradiente → #0089d6)
//   Amarillo         #FFD700
//   Dorado           #c9a227
//
// Los niveles siguen una rampa cálida → fría: los primeros niveles usan el
// dorado/amarillo de la marca y los superiores los azules premium, de modo que
// "subir de nivel" se percibe como avanzar hacia el azul profundo (Diamante).
// El dorado se reserva como acento de recompensa del XP.
// ─────────────────────────────────────────────────────────────────────────────

export const BRAND = {
  azulOscuro:     '#0b1440',
  azulMedianoche: '#03548C',
  azulClaro:      '#00a4ff',
  azulClaroDark:  '#0089d6',
  amarillo:       '#FFD700',
  dorado:         '#c9a227',
  // Acentos de apoyo derivados
  xp:             '#c9a227', // color de recompensa (números "+XP")
  progreso:       '#00a4ff', // color de progreso / barras destacadas
} as const

import { LEVEL_COLOR_TOKENS, type LevelColorToken } from './levelColorTokens'

export const LEVEL_ORDER = ['BRONCE', 'PLATA', 'ORO', 'RUBI', 'ESMERALDA', 'DIAMANTE'] as const

export type LevelKey = (typeof LEVEL_ORDER)[number]

export type LevelTheme = LevelColorToken
// Alias de compatibilidad: el resto del código (navbar, gamification, referidos…) sigue
// importando LEVEL_THEME de aquí; el dato real vive en levelColorTokens.ts (archivo solo de
// colores, para ajustarlos sin tocar lógica).
export const LEVEL_THEME: Record<string, LevelTheme> = LEVEL_COLOR_TOKENS

export const levelTheme = (level?: string): LevelTheme =>
  LEVEL_THEME[level ?? ''] ?? LEVEL_THEME.BRONCE

// Puente para superficies que usan la etiqueta en español (p. ej. tiers de
// referidos: "Bronce", "Rubí"…) → clave del tema.
export const LEVEL_BY_LABEL: Record<string, string> = {
  Bronce: 'BRONCE', Plata: 'PLATA', Oro: 'ORO',
  'Rubí': 'RUBI', Esmeralda: 'ESMERALDA', Diamante: 'DIAMANTE',
}

export const tierTheme = (label?: string): LevelTheme =>
  levelTheme(LEVEL_BY_LABEL[label ?? ''])

// CSS `linear-gradient(...)` listo para inline styles
export const levelGradient = (level?: string, angle = 135): string => {
  const t = levelTheme(level)
  return `linear-gradient(${angle}deg, ${t.grad[0]}, ${t.grad[1]})`
}

// Superficie con "sheen" — reflejo especular sobre el gradiente base, para que
// el metal/gema se lea pulido y con volumen en lugar de un color plano.
export const levelSheen = (level?: string, angle = 135): string => {
  const t = levelTheme(level)
  return [
    'linear-gradient(120deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0) 26%, rgba(255,255,255,0) 72%, rgba(255,255,255,0.14) 100%)',
    `linear-gradient(${angle}deg, ${t.grad[0]}, ${t.grad[1]})`,
  ].join(', ')
}

// Degradado metálico de 3 tonos (claro/medio/oscuro), para encabezados de sección por nivel.
export const levelMetalGradient = (level?: string, angle = 135): string => {
  const t = levelTheme(level)
  return `linear-gradient(${angle}deg, ${t.metal[0]}, ${t.metal[1]}, ${t.metal[2]})`
}

// Igual que `levelSheen`, pero sobre el degradado metálico de 3 tonos.
export const levelMetalSheen = (level?: string, angle = 135): string => {
  const t = levelTheme(level)
  return [
    'linear-gradient(120deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0) 26%, rgba(255,255,255,0) 72%, rgba(255,255,255,0.14) 100%)',
    `linear-gradient(${angle}deg, ${t.metal[0]}, ${t.metal[1]}, ${t.metal[2]})`,
  ].join(', ')
}

export function hexToRgba(hex: string, alpha: number): string {
  const n = parseInt(hex.replace('#', ''), 16)
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

// Resplandor radial del color del nivel (tono metálico medio), para fundir con un fondo propio
// (p. ej. el azul marino del encabezado del perfil) sin reemplazarlo. 25–40% de opacidad — un
// brillo en la esquina, no una mancha — cubre aprox. el tercio derecho del encabezado.
export const levelGlowOverlay = (level?: string): string => {
  const t = levelTheme(level)
  return `radial-gradient(ellipse 70% 100% at 100% 0%, ${hexToRgba(t.metal[1], 0.4)} 0%, ${hexToRgba(t.metal[1], 0.25)} 45%, transparent 80%)`
}

// Nivel cuyo degradado metálico es claro de cabo a rabo (Oro es la excepción: su `onGrad`
// ya es oscuro pero conviene tratarlo igual aquí) → necesita texto oscuro en vez de blanco.
export const levelNeedsDarkText = (level?: string): boolean =>
  levelTheme(level).onGrad !== '#FFFFFF'

// Sombra interior de bisel para medallones (borde luminoso arriba, oscuro abajo)
export const MEDALLION_BEVEL =
  'inset 0 1px 1px rgba(255,255,255,0.45), inset 0 -2px 3px rgba(0,0,0,0.22)'

// ─── Actividades (fuentes de XP) — unificadas a azul + dorado ─────────────────

export interface ActivityTheme {
  label: string
  color: string // ícono / texto de acento
  bg:    string // fondo pálido del círculo de ícono
}

export const ACTIVITY_THEME: Record<string, ActivityTheme> = {
  SURVEY_COMPLETED: { label: 'Encuesta completada', color: '#03548C', bg: '#E6EEF6' },
  VIDEO_WATCHED:    { label: 'Video visto',          color: '#0089D6', bg: '#E1F2FC' },
  GAME_PLAYED:      { label: 'Partida jugada',       color: '#0B1440', bg: '#E6E9F2' },
  REFERRAL_ACTIVE:  { label: 'Referido activo',      color: '#C9A227', bg: '#F7EFD6' },
  PURCHASE:         { label: 'Compra realizada',     color: '#B98D12', bg: '#FBF4D6' },
}

export const activityTheme = (type?: string): ActivityTheme =>
  ACTIVITY_THEME[type ?? ''] ?? ACTIVITY_THEME.SURVEY_COMPLETED
