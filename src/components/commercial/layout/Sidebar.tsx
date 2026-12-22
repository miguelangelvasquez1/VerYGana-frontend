'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { BudgetAndPlan } from './Header';
import {
  BarChart3,
  CreditCard,
  FileImage,
  Headset,
  Inbox,
  LayoutDashboard,
  Package,
  ClipboardList,
  X,
  LogOut,
  PawPrint,
  Lock,
  Palette,
  Handshake,
  Sprout,
  KeyRound,
} from 'lucide-react';
import { EffectivePlanStateResponseDTO, PlanCode } from '@/types/finance/plans/Plan.types';
import { useLogout } from '@/hooks/useLogout';
import { useProsperitySummary } from '@/hooks/prosperity/useProsperity';
import { isProsperityVisible } from '@/utils/prosperity';
import { PendingRequestsBadge } from '@/components/commercial/information-requests/PendingRequestsBadge';
import { INFORMATION_REQUESTS_PATH } from '@/lib/notifications/informationRequestNotifications';

// ─── Types ────────────────────────────────────────────────────────────────────

interface MenuItem {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  requiredPlans?: PlanCode[];
  lockIfUnavailable?: boolean;
  /** Prevents this item from being highlighted even when the path matches (used for action/create pages). */
  skipActive?: boolean;
  /** Only highlight on an exact pathname match — no matching of child routes (used for the root Dashboard link). */
  exactMatch?: boolean;
  /** Solo visible si el comercial tiene Saldo de Prosperidad (ACTIVE o FROZEN), sin importar el plan actual. */
  prosperityOnly?: boolean;
  /** Muestra la insignia de solicitudes de información que esperan respuesta. */
  pendingRequestsBadge?: boolean;
}

interface SidebarProps {
  onClose?: () => void;
  /** Para el bloque de presupuesto y plan del celular (D-5). */
  planState?: EffectivePlanStateResponseDTO | null;
  effectivePlan?: PlanCode | null;
  hasActivePlan?: boolean;
  pathname?: string;
}

// ─── Menu items ───────────────────────────────────────────────────────────────

const menuItems: MenuItem[] = [
  {
    href: '/commercial/dashboard', icon: LayoutDashboard, label: 'Inicio',
    requiredPlans: [PlanCode.BASIC, PlanCode.STANDARD, PlanCode.PREMIUM],
    lockIfUnavailable: true,
    exactMatch: true,
  },
  {
    href: '/commercial/products', icon: Package, label: 'Mis productos',
    requiredPlans: [PlanCode.BASIC, PlanCode.STANDARD],
    lockIfUnavailable: true,
  },
  {
    href: '/commercial/ads', icon: FileImage, label: 'Mis Anuncios',
    requiredPlans: [PlanCode.STANDARD, PlanCode.PREMIUM],
    lockIfUnavailable: true,
  },
  {
    href: '/commercial/branding', icon: Palette, label: 'Branding en Juegos',
    requiredPlans: [PlanCode.STANDARD, PlanCode.PREMIUM],
    lockIfUnavailable: true,
  },
  {
    href: '/commercial/surveys', icon: ClipboardList, label: 'Encuestas',
    requiredPlans: [PlanCode.STANDARD, PlanCode.PREMIUM],
    lockIfUnavailable: true,
  },
  {
    href: '/commercial/pets', icon: PawPrint, label: 'Mascotas',
    requiredPlans: [PlanCode.PREMIUM],
    lockIfUnavailable: true,
  },
  {
    href: '/commercial/allies', icon: Handshake, label: 'Aliados',
    requiredPlans: [PlanCode.PREMIUM],
    lockIfUnavailable: true,
  },
  {
    href: '/commercial/analytics', icon: BarChart3, label: 'Estadísticas',
    requiredPlans: [PlanCode.BASIC, PlanCode.STANDARD, PlanCode.PREMIUM],
    lockIfUnavailable: true,
  },
  { href: '/commercial/prosperity', icon: Sprout, label: 'Saldo de Prosperidad', prosperityOnly: true },
  // Solo los comerciales STANDARD reciben invitaciones a promociones de llaves (MP-12).
  { href: '/commercial/key-promotions', icon: KeyRound, label: 'Promociones de Llaves', requiredPlans: [PlanCode.STANDARD] },
  {
    href: '/commercial/billing', icon: CreditCard, label: 'Facturación',
    requiredPlans: [PlanCode.BASIC, PlanCode.STANDARD, PlanCode.PREMIUM],
    lockIfUnavailable: true,
  },
  {
    href: INFORMATION_REQUESTS_PATH, icon: Inbox, label: 'Solicitudes de información',
    pendingRequestsBadge: true,
  },
  { href: '/commercial/support', icon: Headset, label: 'Soporte' },
];

// ─── Component ────────────────────────────────────────────────────────────────

export function Sidebar({
  onClose,
  planState = null,
  effectivePlan = null,
  hasActivePlan = false,
  pathname = '',
}: SidebarProps) {

  const { logout } = useLogout();
  const { data: prosperity } = useProsperitySummary();

  // Usamos el pathname que viene del Layout (más estable)
  const isActive = useMemo(() => {
    return (item: MenuItem): boolean => {
      if (item.skipActive) return false;
      if (pathname === item.href) return true;
      if (item.exactMatch) return false;
      // List/section pages are active for any of their child paths
      return pathname.startsWith(item.href + '/');
    };
  }, [pathname]);

// =============

  const canAccess = (item: MenuItem): boolean => {
    if (!hasActivePlan) return false;
    if (!item.requiredPlans || item.requiredPlans.length === 0) return true;
    return effectivePlan != null && item.requiredPlans.includes(effectivePlan);
  };

  const isLocked = (item: MenuItem): boolean => {
    if (!item.lockIfUnavailable) return false;
    return !canAccess(item);
  };

  const showItem = (item: MenuItem): boolean => {
    if (item.prosperityOnly) return isProsperityVisible(prosperity?.status);
    if (item.requiredPlans && !item.lockIfUnavailable && !canAccess(item)) return false;
    return true;
  };

  return (
    <div className="bg-[#041521] text-white w-64 h-dvh flex flex-col border-r border-white/6">

      {/* ── Header ── */}
      <div className="px-4 py-4 border-b border-white/[0.07]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/logos/logoDorado.png"
              alt="VERyGANA"
              className="w-9 h-9 object-contain shrink-0"
            />
            <div className="leading-tight">
              <p className="text-base font-extrabold text-white tracking-tight">VERyGANA</p>
              <p className="text-[10px] text-white/40 font-medium tracking-wide">Activación de ventas</p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar menú"
              className="lg:hidden -my-2 -mr-2 flex size-11 items-center justify-center rounded-lg text-slate-500 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* ── Presupuesto y plan (D-5): en el celular el encabezado no los muestra ── */}
      <div className="sm:hidden mx-3 mt-3 flex flex-col items-stretch gap-2 rounded-xl bg-white p-2">
        <BudgetAndPlan planState={planState} inDrawer onNavigate={onClose} />
      </div>

      {/* ── Nav ── */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-0.5 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10">
        {menuItems.map((item) => {
          if (!showItem(item)) return null;

          const active = isActive(item)
          const locked = isLocked(item);
          const Icon = item.icon;

          return (
            <div key={item.href}>
              {locked ? (
                <div className="flex min-h-11 items-center px-3 py-2.5 rounded-lg text-slate-600 cursor-not-allowed select-none lg:min-h-0" aria-disabled="true">
                  <Icon className="w-4 h-4 mr-3 text-slate-700 shrink-0" />
                  <span className="text-sm font-medium flex-1">{item.label}</span>
                  <Lock className="w-3 h-3 text-slate-700" />
                </div>
              ) : (
                <Link
                  href={item.href}
                  onClick={onClose}
                  className={`
                    flex min-h-11 items-center px-3 py-2.5 rounded-lg transition-colors duration-100 group lg:min-h-0
                    ${active
                      ? 'bg-admin-blue/15 text-admin-blue border border-admin-blue/25'
                      : 'text-slate-400 hover:bg-white/6 hover:text-white border border-transparent'
                    }
                  `}
                >
                  <Icon className={`w-4 h-4 mr-3 shrink-0 transition-colors ${
                    active ? 'text-admin-blue' : 'text-slate-500 group-hover:text-slate-300'
                  }`} />
                  <span className="text-sm font-medium">{item.label}</span>
                  {item.pendingRequestsBadge && <PendingRequestsBadge variant="sidebar" />}
                </Link>
              )}
            </div>
          );
        })}
      </nav>

      {/* ── Footer ── */}
      <div className="p-3 border-t border-white/[0.07]">
        <button className="w-full flex min-h-11 items-center px-3 py-2 lg:min-h-0 text-slate-500 hover:text-white hover:bg-white/6 rounded-lg transition-colors text-sm group cursor-pointer"
          onClick={async () => {
            await logout();
          }}
        >
          <LogOut className="w-4 h-4 mr-3 group-hover:text-red-400 transition-colors" />
          Cerrar Sesión
        </button>
      </div>
    </div>
  );
}