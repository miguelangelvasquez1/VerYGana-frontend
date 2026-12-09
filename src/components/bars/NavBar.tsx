'use client';

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  User,
  UserCircle,
  ShoppingBag,
  LogOut,
  Smartphone,
  Menu,
  ChevronRight,
  Sparkles,
} from "lucide-react";

import { useConsumerData } from "@/hooks/consumer/useConsumerData";
import { useConsumerProfile } from "@/hooks/consumer/useConsumerProfile";
import { CartButton } from "../consumer/cart/CartButton";
import { useNotifications } from "@/hooks/useNotifications";
import { NotificationPanel } from "../notifications/NotificationsPanel";
import { useLogout } from '@/hooks/useLogout';
import { useLevelProfile } from '@/hooks/useLevelProfile'
import { XpRewardToast } from '@/components/levels/XpRewardToast'
import { useXpReward } from '@/hooks/useXpReward'
import { isMobileBarItemActive, MOBILE_BAR_ITEMS, MOBILE_MENU_ITEMS, MOBILE_MORE_ITEMS } from './mobileNav'
import { NAV_ITEMS } from './navItems'

// Anillo de foco consistente para todo lo navegable de esta barra (WCAG 2.4.7).
const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0075c4]";

/** Tooltip accesible por hover/foco, para cuando el ítem solo muestra ícono (rango xl, 1280–1535px). */
function IconTooltip({ label }: { label: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-1/2 top-full z-10 mt-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#0b1440] px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 2xl:hidden"
    >
      {label}
    </span>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  // Esta barra también se renderiza en páginas públicas (/home, /products, /pet…) para quien
  // no tiene sesión: billetera, carrito, notificaciones y perfil no aplican ahí — se cambian
  // por "Iniciar sesión" / "Crear cuenta", igual que en la landing de visitante.
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";

  const { profile: levelProfile, colors: lvColors, pct: lvPct, label: lvLabel, xpMax: lvXpMax, nextLevelLabel } = useLevelProfile()
  // UI state
  const [openMenu, setOpenMenu] = useState(false);
  const [isKeyWalletOpen, setIsKeyWalletOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const { logout } = useLogout();
  const {
    notifications,
    unreadCount,
    loading,
    hasMore,
    markAllAsRead,
    loadMore,
  } = useNotifications();

  const { data: consumer, isLoading: loadingUser } = useConsumerData();
  // /consumers/initialData solo trae el nombre; el apellido viene de /consumers/profile.
  const { data: consumerProfile } = useConsumerProfile();
  const fullName = consumer?.name
    ? [consumer.name, consumerProfile?.lastName].filter(Boolean).join(' ')
    : undefined;

  // El desglose (compra + conectividad) tiene que sumar exactamente el total que se ve arriba:
  // son campos independientes que manda la API, no algo que el front calcule, así que si no
  // alcanzan a cubrirlo se muestra la diferencia como "Otras" en vez de dejar un total que no
  // cuadra con lo que se ve debajo.
  const purchaseKeys = consumer?.purchaseKeys ?? 0;
  const connectivityKeys = consumer?.connectivityKeys ?? 0;
  const totalKeys = consumer?.totalAvailableKeys ?? 0;
  const otherKeys = Math.max(0, totalKeys - purchaseKeys - connectivityKeys);

  // refs independientes
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const mobileProfileSheetRef = useRef<HTMLDivElement | null>(null);
  const keyWalletMenuRefDesktop = useRef<HTMLDivElement | null>(null);
  const keyWalletMenuRefMobile = useRef<HTMLDivElement | null>(null);
  const notificationsMenuRefDesktop = useRef<HTMLDivElement | null>(null);
  const notificationsMenuRefMobile = useRef<HTMLDivElement | null>(null);
  const { rewardData, dismiss } = useXpReward()



  // click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node | null;
      // La hoja del celular no cuelga de `profileMenuRef`: sin esta guarda, el `mousedown` de un toque en uno de
      // sus enlaces la cerraba antes del clic y el enlace no navegaba.
      if (
        profileMenuRef.current && !profileMenuRef.current.contains(target) &&
        !mobileProfileSheetRef.current?.contains(target)
      )
        setOpenMenu(false);
      if (
        keyWalletMenuRefDesktop.current && !keyWalletMenuRefDesktop.current.contains(target) &&
        keyWalletMenuRefMobile.current && !keyWalletMenuRefMobile.current.contains(target)
      )
        setIsKeyWalletOpen(false);
      if (
        notificationsMenuRefDesktop.current && !notificationsMenuRefDesktop.current.contains(target) &&
        notificationsMenuRefMobile.current && !notificationsMenuRefMobile.current.contains(target)
      )
        setIsNotificationsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Esc cierra el desplegable de llaves abierto (click afuera ya lo hacía arriba).
  useEffect(() => {
    if (!isKeyWalletOpen) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setIsKeyWalletOpen(false);
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isKeyWalletOpen]);

  // Esc cierra el menú "Más" (Rifas/Encuestas) de la barra inferior del celular.
  useEffect(() => {
    if (!isMoreOpen) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setIsMoreOpen(false);
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isMoreOpen]);

  // Texto de la barra de nivel, reutilizado por el dropdown de escritorio y la hoja móvil:
  // "Plata → Oro · 2.066 / 4.000 XP" con valores reales de /api/levels/me (xpTotal/xpToNextLevel),
  // nunca inventados. En Diamante (nextLevelLabel null) no hay "→" porque no hay siguiente nivel.
  const levelProgressText = levelProfile
    ? `${lvLabel}${nextLevelLabel ? ` → ${nextLevelLabel}` : ''} · ${levelProfile.xpTotal.toLocaleString('es-CO')} / ${lvXpMax.toLocaleString('es-CO')} XP`
    : '';

  // `title` de la barra de progreso de nivel: cuánto falta para el siguiente nivel, con el
  // dato real de la API (`xpToNextLevel`, nunca inventado). En Diamante (nextLevelLabel null)
  // no hay "siguiente nivel", así que el texto lo dice en vez de prometer un XP que falta.
  const levelProgressTitle = levelProfile
    ? nextLevelLabel
      ? `Te faltan ${levelProfile.xpToNextLevel.toLocaleString('es-CO')} XP para ${nextLevelLabel}`
      : 'Nivel máximo alcanzado'
    : undefined;

  return (
    <>
      {/* ---------- DESKTOP NAV (top) — ≥1280px (xl): aquí viven las dos variantes "ícono con
          tooltip + pill activo" (xl, 1280–1535) y "ícono + etiqueta" (2xl, ≥1536) ---------- */}
      <nav className="hidden xl:block sticky top-0 z-50 w-full bg-linear-to-r from-[#004b8d] via-[#0075c4] to-[#004b8d] text-white shadow-lg">
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-6 py-2">
          {/* LOGO: ≥1440 logo+nombre+tagline, 1280–1439 logo+nombre, <1280 (otra barra) solo logo.
              La columna de la grilla a la izquierda nunca se encoge (shrink-0), así que la nav del
              centro jamás se solapa con esto. */}
          <Link
            href="/"
            className="flex items-center gap-3 shrink-0 cursor-pointer opacity-100 transition-all duration-200 hover:scale-105 hover:opacity-90"
          >
            <Image src="/logos/logoDorado.png" alt="VERyGANA" width={52} height={52} className="object-contain shrink-0" />
            <div className="leading-tight">
              <p className="text-base font-extrabold text-white tracking-tight">VERyGANA</p>
              <p className="hidden min-[1440px]:block text-[10px] text-white/90 font-medium tracking-wide">La alegria de ganar</p>
            </div>
          </Link>

          {/* NAV BUTTONS — columna central (1fr): centrados en el espacio que quede entre el logo
              y el bloque de llaves/usuario, sin solaparse con ninguno de los dos.
              xl (1280–1535): el activo es una píldora blanca con ícono+etiqueta; los demás son
              círculos limpios solo-ícono con tooltip. 2xl+ (≥1536): los 7 con ícono+etiqueta. */}
          <div className="flex items-center justify-center gap-2 2xl:gap-3 min-w-0">
            {NAV_ITEMS.map(({ href, label, Icon }) => {
              const isActive = pathname === href;
              return (
                <div key={href} className="relative group">
                  <Link
                    href={href}
                    aria-current={isActive ? "page" : undefined}
                    aria-label={label}
                    className={[
                      "relative inline-flex min-h-11 items-center justify-center gap-2 rounded-full py-2 transition-all duration-200",
                      "w-11 px-0 2xl:w-auto 2xl:px-4",
                      isActive
                        ? "xl:w-auto xl:px-4 bg-white text-[#00a4ff] font-bold shadow-lg scale-105"
                        : "bg-white/15 text-white font-medium hover:bg-white/20 hover:scale-105 backdrop-blur-sm",
                      FOCUS_RING,
                    ].join(' ')}
                  >
                    <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span className={`whitespace-nowrap 2xl:inline hidden ${isActive ? 'xl:inline' : ''}`}>{label}</span>
                  </Link>
                  {/* El activo ya muestra su etiqueta en el pill (xl+): el tooltip repetiría lo
                      mismo, así que solo va en los inactivos. */}
                  {!isActive && <IconTooltip label={label} />}
                </div>
              );
            })}
          </div>

          {/* -------- WALLET + CART + NOTIFS + USER (o Iniciar sesión / Crear cuenta) -------- */}
          {!isAuthenticated ? (
            <div className="flex items-center gap-2 2xl:gap-3 shrink-0">
              <Link
                href="/login"
                className={`inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-white/15 hover:bg-white/25 px-4 py-2 text-sm font-semibold transition-colors ${FOCUS_RING}`}
              >
                Iniciar sesión
              </Link>
              <Link
                href="/register"
                className={`inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-linear-to-r from-[#b8860b] via-[#FFD700] to-[#c9a227] hover:brightness-110 px-4 py-2 text-sm font-bold text-gray-900 transition-all ${FOCUS_RING}`}
              >
                Crear cuenta
              </Link>
            </div>
          ) : (
          <div className="flex items-center gap-4 2xl:gap-6 shrink-0">
            {/* CART BUTTON */}
            <CartButton />

            {/* NOTIFICATIONS */}
            <NotificationPanel
              notifications={notifications}
              unreadCount={unreadCount}
              loading={loading}
              hasMore={hasMore}
              isOpen={isNotificationsOpen}
              onToggle={() => setIsNotificationsOpen((v) => !v)}
              onMarkAllAsRead={markAllAsRead}
              onLoadMore={loadMore}
              menuRef={notificationsMenuRefDesktop}
            />

            {/* Separador sutil: todo lo de la izquierda (carrito, notificaciones) son acciones;
                lo de la derecha (llaves, perfil) es la cuenta del usuario — Ley de proximidad. */}
            <div aria-hidden="true" className="h-6 w-px bg-white/15 mx-1" />

            {/* Llaves + Perfil agrupados con un gap más corto: ambos pertenecen a la cuenta. */}
            <div className="flex items-center gap-2">
            {/* KEY WALLET — en xl (1280–1535) solo ícono + número; "Llaves disponibles" pasa al tooltip */}
            <div className="relative group" ref={keyWalletMenuRefDesktop}>
              <button
                onClick={() => setIsKeyWalletOpen((v) => !v)}
                aria-label={`${loadingUser ? '…' : (consumer?.totalAvailableKeys ?? 0).toLocaleString('es-CO')} llaves disponibles`}
                aria-haspopup="true"
                aria-expanded={isKeyWalletOpen}
                className={`cursor-pointer flex items-center gap-2 min-h-11 rounded-full px-3.5 py-1.5 bg-white/10 hover:bg-white/15 border border-white/10 transition-all ${FOCUS_RING}`}
              >
                <Image
                  src="/logos/llave.png"
                  alt=""
                  width={28}
                  height={28}
                  className="object-contain drop-shadow-md"
                />

                <div className="flex flex-col items-center leading-tight">
                  <span className="text-yellow-300 font-extrabold text-sm">
                    {loadingUser
                      ? "..."
                      : (consumer?.totalAvailableKeys ?? 0).toLocaleString("es-CO")}
                  </span>

                  <span className="text-[11px] text-gray-200 hidden 2xl:inline">
                    Llaves disponibles
                  </span>
                </div>
              </button>
              {!isKeyWalletOpen && <IconTooltip label="Llaves disponibles" />}

              {/* POPOVER: material translúcido tipo Apple (vibrancy) — separado del pill por
                  8px, sin flechita; esquinas muy redondeadas y sombra multicapa suave. */}
              <div
                onMouseDown={(e) => e.stopPropagation()}
                className={`absolute right-0 top-[calc(100%+8px)] w-[310px] overflow-hidden rounded-[22px] bg-white/85 backdrop-blur-2xl backdrop-saturate-150 ring-1 ring-black/5 border border-white/60 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.28)] transition-all duration-300 ${isKeyWalletOpen
                  ? "opacity-100 scale-100 pointer-events-auto"
                  : "opacity-0 scale-95 pointer-events-none"
                  }`}
              >
                <div className="p-3.5">
                  {/* BALANCE HERO: micro-tarjeta compacta, estilo Apple Wallet. */}
                  <div className="flex items-center justify-between rounded-2xl bg-gradient-to-br from-[#0055B8] to-[#0B1F48] p-3.5 text-white shadow-sm">
                    <div className="flex flex-col">
                      <span className="text-[11px] font-medium tracking-wider text-sky-200/90 uppercase">Balance total</span>
                      <span className="text-sm font-semibold text-white">Llaves disponibles</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Image src="/logos/llave.png" alt="" width={22} height={22} className="object-contain" />
                      <span className="tabular-nums text-2xl font-bold tracking-tight text-amber-300">
                        {loadingUser
                          ? "..."
                          : (consumer?.totalAvailableKeys ?? 0).toLocaleString("es-CO")}
                      </span>
                    </div>
                  </div>

                  {/* LISTA AGRUPADA estilo iOS: un solo contenedor, separado por líneas finas —
                      compra en ámbar, conectividad en azul de marca, "Otras" en índigo. */}
                  <div className="mt-2.5 rounded-2xl bg-white/90 border border-slate-200/70 divide-y divide-slate-100 overflow-hidden">
                    <Link
                      href="/explore/transactions?category=purchase"
                      onClick={() => setIsKeyWalletOpen(false)}
                      className="group flex items-center justify-between px-3 py-2.5 hover:bg-slate-100/70 active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="shrink-0 w-7 h-7 rounded-lg bg-amber-500 text-white shadow-xs flex items-center justify-center">
                          <ShoppingBag className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-[13.5px] font-medium text-slate-800 whitespace-nowrap">Llaves de Compra</span>
                      </div>
                      <div className="flex items-center shrink-0">
                        <span className="text-[13.5px] font-semibold tabular-nums text-slate-500 mr-1.5">
                          {loadingUser ? "..." : purchaseKeys.toLocaleString("es-CO")}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </Link>

                    <Link
                      href="/explore/transactions?category=connectivity"
                      onClick={() => setIsKeyWalletOpen(false)}
                      className="group flex items-center justify-between px-3 py-2.5 hover:bg-slate-100/70 active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="shrink-0 w-7 h-7 rounded-lg bg-[#0066CC] text-white shadow-xs flex items-center justify-center">
                          <Smartphone className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-[13.5px] font-medium text-slate-800 whitespace-nowrap">Llaves de Conectividad</span>
                      </div>
                      <div className="flex items-center shrink-0">
                        <span className="text-[13.5px] font-semibold tabular-nums text-slate-500 mr-1.5">
                          {loadingUser ? "..." : connectivityKeys.toLocaleString("es-CO")}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </Link>

                    {!loadingUser && otherKeys > 0 && (
                      <Link
                        href="/explore/transactions"
                        onClick={() => setIsKeyWalletOpen(false)}
                        className="group flex items-center justify-between px-3 py-2.5 hover:bg-slate-100/70 active:scale-[0.99] transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="shrink-0 w-7 h-7 rounded-lg bg-indigo-500 text-white shadow-xs flex items-center justify-center">
                            <Sparkles className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-[13.5px] font-medium text-slate-800 whitespace-nowrap">Otras llaves</span>
                        </div>
                        <div className="flex items-center shrink-0">
                          <span className="text-[13.5px] font-semibold tabular-nums text-slate-500 mr-1.5">
                            {otherKeys.toLocaleString("es-CO")}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </Link>
                    )}
                  </div>

                  {/* ACCIÓN: fila minimalista estilo Apple, sin cápsula ni divisor. */}
                  <Link
                    href="/explore/transactions"
                    onClick={() => setIsKeyWalletOpen(false)}
                    className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#0066CC] hover:bg-sky-500/10 active:bg-sky-500/15 transition-colors"
                  >
                    Ver historial de transacciones
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* PROFILE MENU — en xl (1280–1535) solo avatar + barra de nivel; el nombre completo
                queda en el dropdown (ya lo muestra en su encabezado) */}
            <div className="relative" ref={profileMenuRef}>
              <button
                onClick={() => setOpenMenu((v) => !v)}
                aria-haspopup="true"
                aria-expanded={openMenu}
                aria-label={`Menú de ${loadingUser ? 'perfil' : fullName ?? 'perfil'}`}
                className={`cursor-pointer flex items-center gap-3 min-h-11 hover:bg-white/10 px-3 py-2 rounded-full transition-all ${FOCUS_RING}`}
              >
                <div className="w-10 h-10 rounded-full border-2 border-white overflow-hidden flex items-center justify-center shrink-0">
                  {consumer?.avatarUrl ? (
                    <Image src={consumer.avatarUrl} alt="" width={40} height={40} className="object-cover w-full h-full" />
                  ) : (
                    <User className="text-white w-5 h-5" />
                  )}
              </div>
                <div className="min-w-0">
                <div className="font-semibold leading-tight">
                  {loadingUser ? "Cargando..." : fullName ?? "Usuario"}
                </div>
                {/* Mini barra de XP */}
                {levelProfile && (
                  <div className="flex items-center gap-1.5 mt-1">
                    <div className="w-20 h-1.5 rounded-full bg-white/20 overflow-hidden" title={levelProgressTitle}>
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${lvPct}%`, background: lvColors.bar }}
                      />
                    </div>
                    <span className="text-[10px] text-white font-medium">{lvLabel}</span>
                  </div>
                )}
              </div>
              </button>

              <div
                onMouseDown={(e) => e.stopPropagation()}
                className={`absolute right-0 mt-2 w-64 bg-white text-black rounded-2xl shadow-2xl border border-gray-100 transition-all duration-300 ${openMenu ? "opacity-100 scale-100 pointer-events-auto" : "opacity-0 scale-95 pointer-events-none"}`}
              >
                <div className="bg-linear-to-r from-[#0b1440] via-[#03548C] to-[#0b1440] p-4 rounded-t-2xl text-white">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-white/20 rounded-full overflow-hidden flex items-center justify-center shrink-0">
                      {consumer?.avatarUrl ? (
                        <Image src={consumer.avatarUrl} alt="" width={48} height={48} className="object-cover w-full h-full" />
                      ) : (
                        <User className="w-6 h-6" />
                      )}
                  </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate">
                        {loadingUser ? "..." : fullName ?? "Usuario"}
                      </div>
                      <div className="text-xs text-white/90">Beneficiario</div>
                    </div>
                  </div>
                  {/* Barra de nivel: "Plata → Oro · 2.066 / 4.000 XP" con valores reales */}
                  {levelProfile && (
                    <div className="mt-3">
                      <div className="flex justify-between items-center mb-1">
                        <span
                          className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                          style={{ background: lvColors.badge, color: lvColors.text }}
                        >
                          {lvLabel}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/25 overflow-hidden" title={levelProgressTitle}>
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${lvPct}%`, background: lvColors.bar }}
                        />
                      </div>
                      <p className="text-[11px] text-white mt-1 text-right">
                        {levelProgressText}
                      </p>
                    </div>
                  )}
                </div>
                <div className="py-2">
                  <Link href="/explore/profile" className="flex items-center gap-3 px-4 py-3 hover:bg-[#00a4ff]/10 hover:text-[#00a4ff] transition-all group">
                    <UserCircle className="w-5 h-5 text-gray-400 group-hover:text-[#00a4ff]" />
                    <span>Mi Perfil</span>
                  </Link>
                  <div className="border-t border-gray-100 mt-2 pt-2">
                    <button className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 hover:text-red-700 transition-all cursor-pointer"
                      onClick={async () => {
                        setOpenMenu(false);
                        await logout();
                      }}
                    >
                      <LogOut className="w-5 h-5" />
                      <span>Cerrar Sesión</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
            </div>
          </div>
          )}
        </div>
      </nav>

      {/* ---------- TOP BAR <1280px — cubre dos rangos: <768 (móvil, nav en la barra inferior)
          y 768–1279 (tablet/laptop chica, nav en el menú hamburguesa de aquí) ---------- */}
      <div data-app-bar="top" className="xl:hidden immersive:hidden immersive-portrait:hidden sticky top-0 z-50 w-full bg-linear-to-r from-[#004b8d] via-[#0075c4] to-[#004b8d] text-white shadow-lg">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            {/* Hamburguesa: solo 768–1279 (≥768px); <768 ya tiene la barra inferior fija */}
            {isAuthenticated && (
              <button
                onClick={() => setOpenMenu(true)}
                aria-label="Abrir menú de navegación"
                aria-haspopup="true"
                aria-expanded={openMenu}
                className={`hidden md:inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-white/10 transition-colors ${FOCUS_RING}`}
              >
                <Menu className="w-6 h-6" aria-hidden="true" />
              </button>
            )}
            <Link
              href="/"
              className="flex items-center gap-2.5 cursor-pointer opacity-100 transition-all duration-200 hover:scale-105 hover:opacity-90"
            >
              <Image src="/logos/logoDorado.png" alt="VERyGANA" width={42} height={42} className="object-contain shrink-0" />
              <div className="leading-tight">
                <p className="text-sm font-extrabold text-white tracking-tight">VERyGANA</p>
                <p className="text-[9px] text-white/90 font-medium tracking-wide">La alegria de ganar</p>
              </div>
            </Link>
          </div>
          {!isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className={`inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-white/15 px-3 py-2 text-xs font-semibold ${FOCUS_RING}`}
              >
                Entrar
              </Link>
              <Link
                href="/register"
                className={`inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-linear-to-r from-[#b8860b] via-[#FFD700] to-[#c9a227] px-3 py-2 text-xs font-bold text-gray-900 ${FOCUS_RING}`}
              >
                Crear cuenta
              </Link>
            </div>
          ) : (
          <div className="flex items-center gap-3">
            {/* CART */}
            <CartButton />

            {/* NOTIFICATIONS */}
            <NotificationPanel
              notifications={notifications}
              unreadCount={unreadCount}
              loading={loading}
              hasMore={hasMore}
              isOpen={isNotificationsOpen}
              onToggle={() => setIsNotificationsOpen((v) => !v)}
              onMarkAllAsRead={markAllAsRead}
              onLoadMore={loadMore}
              menuRef={notificationsMenuRefMobile}
            />

            {/* Separador sutil: carrito/notificaciones son acciones; las llaves son la cuenta. */}
            <div aria-hidden="true" className="h-6 w-px bg-white/15 mx-1" />

            {/* KEY WALLET */}
            <div className="relative" ref={keyWalletMenuRefMobile}>
              <button
                onClick={() => setIsKeyWalletOpen((v) => !v)}
                aria-label={`${loadingUser ? '…' : (consumer?.totalAvailableKeys ?? 0).toLocaleString('es-CO')} llaves disponibles`}
                className={`cursor-pointer flex items-center gap-2 min-h-11 rounded-full px-3.5 py-1.5 bg-white/10 hover:bg-white/15 border border-white/10 transition-all ${FOCUS_RING}`}
              >
                <Image
                  src="/logos/llave.png"
                  alt=""
                  width={28}
                  height={28}
                  className="object-contain drop-shadow-md"
                />

                <span className="text-yellow-300 font-extrabold text-sm">
                  {loadingUser
                    ? "..."
                    : (consumer?.totalAvailableKeys ?? 0).toLocaleString("es-CO")}
                </span>
              </button>

              <div
                onMouseDown={(e) => e.stopPropagation()}
                className={`fixed inset-x-4 top-16 w-[310px] mx-auto max-h-[calc(100dvh-9rem)] overflow-y-auto rounded-[22px] bg-white/85 backdrop-blur-2xl backdrop-saturate-150 ring-1 ring-black/5 border border-white/60 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.28)] transition-all duration-300 ${isKeyWalletOpen
                    ? "opacity-100 scale-100 pointer-events-auto"
                    : "invisible opacity-0 scale-95 pointer-events-none"
                  }`}
              >
                <div className="p-3.5">
                  {/* BALANCE HERO: micro-tarjeta compacta, estilo Apple Wallet. */}
                  <div className="flex items-center justify-between rounded-2xl bg-gradient-to-br from-[#0055B8] to-[#0B1F48] p-3.5 text-white shadow-sm">
                    <div className="flex flex-col">
                      <span className="text-[11px] font-medium tracking-wider text-sky-200/90 uppercase">Balance total</span>
                      <span className="text-sm font-semibold text-white">Llaves disponibles</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Image src="/logos/llave.png" alt="" width={22} height={22} className="object-contain" />
                      <span className="tabular-nums text-2xl font-bold tracking-tight text-amber-300">
                        {loadingUser
                          ? "..."
                          : (consumer?.totalAvailableKeys ?? 0).toLocaleString("es-CO")}
                      </span>
                    </div>
                  </div>

                  {/* LISTA AGRUPADA estilo iOS: un solo contenedor, separado por líneas finas —
                      compra en ámbar, conectividad en azul de marca, "Otras" en índigo. */}
                  <div className="mt-2.5 rounded-2xl bg-white/90 border border-slate-200/70 divide-y divide-slate-100 overflow-hidden">
                    <Link
                      href="/explore/transactions?category=purchase"
                      onClick={() => setIsKeyWalletOpen(false)}
                      className="group flex items-center justify-between px-3 py-2.5 hover:bg-slate-100/70 active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="shrink-0 w-7 h-7 rounded-lg bg-amber-500 text-white shadow-xs flex items-center justify-center">
                          <ShoppingBag className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-[13.5px] font-medium text-slate-800 whitespace-nowrap">Llaves de Compra</span>
                      </div>
                      <div className="flex items-center shrink-0">
                        <span className="text-[13.5px] font-semibold tabular-nums text-slate-500 mr-1.5">
                          {loadingUser ? "..." : purchaseKeys.toLocaleString("es-CO")}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </Link>

                    <Link
                      href="/explore/transactions?category=connectivity"
                      onClick={() => setIsKeyWalletOpen(false)}
                      className="group flex items-center justify-between px-3 py-2.5 hover:bg-slate-100/70 active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="shrink-0 w-7 h-7 rounded-lg bg-[#0066CC] text-white shadow-xs flex items-center justify-center">
                          <Smartphone className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-[13.5px] font-medium text-slate-800 whitespace-nowrap">Llaves de Conectividad</span>
                      </div>
                      <div className="flex items-center shrink-0">
                        <span className="text-[13.5px] font-semibold tabular-nums text-slate-500 mr-1.5">
                          {loadingUser ? "..." : connectivityKeys.toLocaleString("es-CO")}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </Link>

                    {!loadingUser && otherKeys > 0 && (
                      <Link
                        href="/explore/transactions"
                        onClick={() => setIsKeyWalletOpen(false)}
                        className="group flex items-center justify-between px-3 py-2.5 hover:bg-slate-100/70 active:scale-[0.99] transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="shrink-0 w-7 h-7 rounded-lg bg-indigo-500 text-white shadow-xs flex items-center justify-center">
                            <Sparkles className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-[13.5px] font-medium text-slate-800 whitespace-nowrap">Otras llaves</span>
                        </div>
                        <div className="flex items-center shrink-0">
                          <span className="text-[13.5px] font-semibold tabular-nums text-slate-500 mr-1.5">
                            {otherKeys.toLocaleString("es-CO")}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </Link>
                    )}
                  </div>

                  {/* ACCIÓN: fila minimalista estilo Apple, sin cápsula ni divisor. */}
                  <Link
                    href="/explore/transactions"
                    onClick={() => setIsKeyWalletOpen(false)}
                    className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#0066CC] hover:bg-sky-500/10 active:bg-sky-500/15 transition-colors"
                  >
                    Ver historial de transacciones
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

          </div>
          )}
        </div>
      </div>

      {/* ---------- BARRA INFERIOR — solo <768px; de 768 a 1279 la navegación vive en el menú
          hamburguesa (misma hoja de abajo, con los ítems principales agregados) ---------- */}
      <nav aria-label="Navegación inferior" data-app-bar="bottom" className="md:hidden immersive:hidden immersive-portrait:hidden fixed bottom-0 left-0 right-0 z-50 bg-linear-to-r from-[#0b1440] via-[#03548C] to-[#0b1440] shadow-lg pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 h-16">

          {MOBILE_BAR_ITEMS.map((item) => {
            const active = isMobileBarItemActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={item.label}
                className={`flex flex-col items-center justify-center min-h-11 active:bg-white/10 transition-colors ${FOCUS_RING}`}
              >
                <div className="flex flex-col items-center gap-0.5">
                  <div className={`p-1.5 rounded-full transition-all duration-200 ${active ? "bg-white/20" : ""}`}>
                    <item.Icon className={`w-5 h-5 transition-all duration-200 ${active ? "text-[#00a4ff]" : "text-white/80"}`} aria-hidden="true" />
                  </div>
                  <span className={`text-[10px] font-semibold transition-all duration-200 ${active ? "text-[#00a4ff]" : "text-white/80"}`}>{item.label}</span>
                </div>
              </Link>
            );
          })}

          {/* MÁS (o Entrar, sin sesión) — desplegable pequeño y liviano con Mi Perfil, Rifas,
              Encuestas y Cerrar sesión: las únicas páginas/acciones sin otro punto de entrada en
              el celular (Juegos ya está en la barra; Foro/Soporte viven dentro de Mi Perfil). */}
          {isAuthenticated ? (
            <div className="relative h-full flex items-center justify-center">
              <button
                type="button"
                onClick={() => setIsMoreOpen((v) => !v)}
                aria-label="Más opciones y perfil"
                aria-haspopup="true"
                aria-expanded={isMoreOpen}
                className={`cursor-pointer flex flex-col items-center justify-center min-h-11 w-full active:bg-white/10 transition-colors ${FOCUS_RING}`}
              >
                <div className="flex flex-col items-center gap-0.5">
                  <div className={`p-1.5 rounded-full transition-all duration-200 ${isMoreOpen ? "bg-white/20" : ""}`}>
                    <User className={`w-5 h-5 transition-all duration-200 ${isMoreOpen ? "text-[#00a4ff]" : "text-white/80"}`} aria-hidden="true" />
                  </div>
                  <span className={`text-[10px] font-semibold transition-all duration-200 ${isMoreOpen ? "text-[#00a4ff]" : "text-white/80"}`}>Más</span>
                </div>
              </button>

              {isMoreOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsMoreOpen(false)} />
                  <div
                    role="menu"
                    aria-label="Más"
                    className="absolute bottom-[calc(100%+10px)] right-0 z-50 w-48 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl"
                  >
                    {MOBILE_MORE_ITEMS.map(({ href, label, Icon }) => (
                      <Link
                        key={href}
                        href={href}
                        role="menuitem"
                        onClick={() => setIsMoreOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 active:bg-gray-100 transition-colors"
                      >
                        <Icon className="w-4 h-4 text-gray-400 shrink-0" aria-hidden="true" />
                        {label}
                      </Link>
                    ))}
                    <div className="border-t border-gray-100">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={async () => {
                          setIsMoreOpen(false);
                          await logout();
                        }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50 active:bg-red-100 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                        Cerrar sesión
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <Link href="/login" aria-label="Entrar" className={`flex flex-col items-center justify-center min-h-11 active:bg-white/10 transition-colors ${FOCUS_RING}`}>
              <div className="flex flex-col items-center gap-0.5">
                <div className="p-1.5 rounded-full">
                  <User className="w-5 h-5 text-white/80" aria-hidden="true" />
                </div>
                <span className="text-[10px] font-semibold text-white/80">Entrar</span>
              </div>
            </Link>
          )}

        </div>
      </nav>

      {/* MENÚ / PERFIL (HOJA COMPLETA) — <1280px: en <768 la abre el botón "Más" de la barra
          inferior; en 768–1279 la abre la hamburguesa de arriba. En ese rango 768–1279 incluye
          además los ítems principales de navegación (arriba del todo), porque ahí no existe la
          barra inferior que ya los tiene en móvil. */}
      <div
        className={`xl:hidden immersive:hidden immersive-portrait:hidden fixed inset-0 z-60 bg-black/50 transition-[opacity,visibility] duration-300 ${openMenu ? "opacity-100 pointer-events-auto" : "invisible opacity-0 pointer-events-none"}`}
        onClick={() => setOpenMenu(false)}
      >
        <div
          ref={mobileProfileSheetRef}
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación y perfil"
          className={`absolute bottom-0 left-0 right-0 max-h-[90dvh] overflow-y-auto bg-white rounded-t-3xl transition-transform duration-300 ${openMenu ? "translate-y-0" : "translate-y-full"}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-linear-to-r from-[#0b1440] via-[#03548C] to-[#0b1440] p-6 rounded-t-3xl text-white">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white/20 rounded-full overflow-hidden flex items-center justify-center shrink-0">
                {consumer?.avatarUrl ? (
                  <Image src={consumer.avatarUrl} alt="" width={64} height={64} className="object-cover w-full h-full" />
                ) : (
                  <User className="w-8 h-8" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-lg truncate">
                  {loadingUser ? "Cargando..." : fullName ?? "Usuario"}
                </div>
                <div className="text-sm text-white/90">Beneficiario</div>
              </div>
            </div>
            {/* Barra de nivel: "Plata → Oro · 2.066 / 4.000 XP" con valores reales */}
            {levelProfile && (
              <div className="mt-4">
                <div className="flex justify-between items-center mb-1.5">
                  <span
                    className="text-xs font-bold px-2.5 py-1 rounded-full"
                    style={{ background: lvColors.badge, color: lvColors.text }}
                  >
                    {lvLabel}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/25 overflow-hidden" title={levelProgressTitle}>
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${lvPct}%`, background: lvColors.bar }}
                  />
                </div>
                <p className="text-[11px] text-white mt-1.5 text-right">
                  {levelProgressText}
                </p>
              </div>
            )}
          </div>

          {/* Navegación principal: solo 768–1279 (en <768 ya está en la barra inferior fija) */}
          <nav aria-label="Navegación principal" className="hidden md:block py-2 border-b border-gray-100">
            {NAV_ITEMS.map(({ href, label, Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-4 px-6 py-4 min-h-11 transition-all group ${active ? 'bg-[#00a4ff]/10 text-[#00a4ff]' : 'hover:bg-[#00a4ff]/10 hover:text-[#00a4ff]'}`}
                  onClick={() => setOpenMenu(false)}
                >
                  <Icon className={`w-6 h-6 ${active ? 'text-[#00a4ff]' : 'text-gray-400 group-hover:text-[#00a4ff]'}`} aria-hidden="true" />
                  <span className="font-medium">{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="py-2 pb-20">
            {MOBILE_MENU_ITEMS.map(({ href, label, Icon }) => (
              <Link key={href} href={href} className="flex items-center gap-4 px-6 py-4 min-h-11 hover:bg-[#00a4ff]/10 active:bg-[#00a4ff]/20 transition-all group" onClick={() => setOpenMenu(false)}>
                <Icon className="w-6 h-6 text-gray-400 group-hover:text-[#00a4ff]" aria-hidden="true" />
                <span className="font-medium group-hover:text-[#00a4ff]">{label}</span>
              </Link>
            ))}
            <div className="border-t border-gray-200 mt-2 pt-2">
              <button className="w-full flex items-center gap-4 px-6 py-4 min-h-11 text-red-600 hover:bg-red-50 active:bg-red-100 transition-all cursor-pointer"
                onClick={async () => {
                  setOpenMenu(false);
                  await logout();
                }}
              >
                <LogOut className="w-6 h-6" aria-hidden="true" />
                <span className="font-medium">Cerrar Sesión</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <XpRewardToast data={rewardData} onDismiss={dismiss} />
    </>
  );
}
