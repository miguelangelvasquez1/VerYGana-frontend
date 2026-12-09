"use client";

import { useEffect, useState } from "react";
import { getConsumerProfile, getConsumerInitialData } from "@/services/ConsumerService";
import type { ConsumerProfileResponseDTO, ConsumerInitialDataResponseDTO } from "@/types/Consumer.types";
import {
  Loader2, Mail, Phone, MapPin, Building2, Shield, AlertTriangle,
  Copy, Check, Info, ShoppingBag, Smartphone, Sparkles,
  Pencil, ChevronRight, Package,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useLevelProfile } from "@/hooks/useLevelProfile";
import { usePurchases } from "@/hooks/usePurchases";
import { formatPesos } from "@/utils/currency";
import { PurchaseStatus } from "@/types/purchases/purchase.types";
import { levelTheme, levelMetalGradient, levelGlowOverlay, hexToRgba } from "@/components/levels/levelTheme";
import { ProfileMobileNav } from "@/components/consumer/profile/ProfileAccountNav";
import { buttonClass, BUTTON_SIZE, BUTTON_RADIUS, BUTTON_FONT } from "@/components/ui/buttonScale";

function getInitials(name: string, lastName: string) {
  return `${name?.charAt(0) ?? ""}${lastName?.charAt(0) ?? ""}`.toUpperCase();
}

// El backend devuelve el departamento/municipio en mayúsculas ("ANTIOQUIA"); esto es solo
// presentación, no cambia lo que se envía de vuelta al editar.
function toTitleCase(value: string): string {
  return value
    .toLowerCase()
    .split(" ")
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");
}

// "3219806868" / "+57 321 980 6868" / etc. → "321 980 6868". Si no reconoce el formato
// (no son 10 dígitos, con o sin el "57" del país), muestra el valor tal cual llega.
function formatPhoneCO(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  const local = digits.length === 12 && digits.startsWith("57") ? digits.slice(2) : digits;
  if (local.length !== 10) return raw;
  return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
}

function StatusBadge({ state }: { state: string }) {
  const isActive = state === "ACTIVE";
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
        isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-green-500" : "bg-red-500"}`} />
      {isActive ? "Activo" : state}
    </span>
  );
}

// Tooltip accesible por hover/foco — mismo patrón ligero en CSS que usa la barra superior.
function InfoTooltip({ text }: { text: string }) {
  return (
    <span className="relative inline-flex group">
      <Info className="w-3.5 h-3.5 text-white/90 cursor-help" aria-hidden="true" />
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-10 mt-2 w-56 -translate-x-1/2 rounded-md bg-[#0b1440] px-3 py-2 text-left text-xs font-normal leading-snug text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}

// Botón de copiar con confirmación momentánea ("Copiado") en vez de solo un cambio de ícono.
function CopyIdButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const el = document.createElement("textarea");
      el.value = value;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <span className="relative inline-flex group">
      <button
        type="button"
        onClick={copy}
        aria-label="Copiar ID completo"
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#03548C]"
      >
        {copied ? <Check className="w-4 h-4 text-green-300" /> : <Copy className="w-4 h-4" />}
      </button>
      <span
        role="tooltip"
        className={`pointer-events-none absolute left-1/2 top-full z-10 mt-1 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#0b1440] px-2.5 py-1.5 text-xs font-medium text-white shadow-lg transition-opacity duration-150 ${
          copied ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
        }`}
      >
        {copied ? "¡Copiado!" : "Copiar ID"}
      </span>
    </span>
  );
}

// Fila de Contacto/Ubicación con su ícono de edición rápida (va al mismo lugar que "Editar
// perfil"; no es una edición en línea con guardado propio — eso sería una función nueva, no un
// refinamiento de estilo).
function InfoRow({
  icon,
  bg,
  label,
  value,
}: {
  icon: React.ReactNode;
  bg: string;
  label: string;
  value: string;
}) {
  return (
    <div className="group flex items-center gap-3">
      <div className={`w-11 h-11 ${bg} rounded-xl flex items-center justify-center shrink-0`}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-[family-name:var(--font-plex-sans)] text-[13px] text-gray-500">{label}</p>
        <p className="font-[family-name:var(--font-plex-sans)] text-[15px] font-semibold text-gray-800 truncate">{value}</p>
      </div>
      <Link
        href="/explore/profile/edit"
        aria-label={`Editar ${label.toLowerCase()}`}
        className="shrink-0 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-gray-300 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 hover:bg-gray-100 hover:text-[#03548C] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03548C] focus-visible:opacity-100"
      >
        <Pencil className="w-4 h-4" />
      </Link>
    </div>
  );
}

const PURCHASE_STATUS_LABEL: Record<PurchaseStatus, { label: string; className: string }> = {
  [PurchaseStatus.PENDING]: { label: "Pendiente", className: "bg-amber-100 text-amber-700" },
  [PurchaseStatus.PROCCESSING]: { label: "En proceso", className: "bg-blue-100 text-blue-700" },
  [PurchaseStatus.COMPLETED]: { label: "Completado", className: "bg-green-100 text-green-700" },
  [PurchaseStatus.FAILED]: { label: "Fallido", className: "bg-red-100 text-red-700" },
};

export default function ConsumerProfilePage() {
  const [profile, setProfile] = useState<ConsumerProfileResponseDTO | null>(null);
  const [initialData, setInitialData] = useState<ConsumerInitialDataResponseDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const { profile: levelProfile, pct: lvPct, xpMax: lvXpMax, nextLevelKey, nextLevelLabel } = useLevelProfile();
  const { purchases: recentPurchases, loading: loadingPurchases } = usePurchases();
  const lv = levelTheme(levelProfile?.currentLevel);

  useEffect(() => {
    async function loadProfile() {
      try {
        const [profileData, initData] = await Promise.all([
          getConsumerProfile(),
          getConsumerInitialData(),
        ]);
        setProfile(profileData);
        setInitialData(initData);
      } catch (err) {
        console.error("Error cargando perfil:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-60">
        <Loader2 className="animate-spin w-8 h-8 text-[#03548C]" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex flex-col items-center justify-center h-60 gap-2 text-red-500">
        <AlertTriangle className="w-8 h-8" />
        <p className="text-sm font-medium">Error cargando el perfil. Intenta de nuevo.</p>
      </div>
    );
  }

  // Compra + conectividad son el desglose del total; si no alcanzan a cubrirlo (hay otra fuente
  // de llaves que estas dos categorías no explican, p. ej. bonos), se muestra la diferencia en
  // vez de ocultarla — así los números siempre suman al total que se ve arriba.
  const purchaseKeys = initialData?.purchaseKeys ?? 0;
  const connectivityKeys = initialData?.connectivityKeys ?? 0;
  const totalKeys = initialData?.totalAvailableKeys ?? 0;
  const otherKeys = Math.max(0, totalKeys - purchaseKeys - connectivityKeys);

  const shortId = profile.publicId.length > 4 ? profile.publicId.slice(-4) : profile.publicId;
  const department = profile.department ? toTitleCase(profile.department) : "—";
  const municipality = profile.municipalityName ? toTitleCase(profile.municipalityName) : "—";
  const nextLv = nextLevelKey ? levelTheme(nextLevelKey) : null;

  return (
    <>
      {/* Hero Header: azul marino → azul de marca + un brillo radial del color del nivel en la
          esquina superior derecha (tokens en levelColorTokens.ts). El nivel es acento — ring del
          avatar, badge, barra de XP — no reemplaza el fondo. */}
      <div
        className="relative overflow-hidden text-white"
        style={{ background: `${levelGlowOverlay(levelProfile?.currentLevel)}, linear-gradient(to right, #0b1440, #03548C, #0b1440)` }}
      >
        <div className="px-4 sm:px-6 lg:px-8 pt-14 sm:pt-16 pb-8 sm:pb-10">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {/* Avatar: anillo metálico del nivel (con brillo animado) + glow suave alrededor */}
            <div
              className="level-shine relative overflow-hidden p-2 rounded-full shadow-lg shrink-0"
              style={{
                background: levelMetalGradient(levelProfile?.currentLevel),
                boxShadow: `0 0 24px ${hexToRgba(lv.accent, 0.4)}`,
              }}
            >
              <div className="relative w-24 h-24 rounded-full border-2 border-white/60 overflow-hidden bg-white/20 backdrop-blur-sm flex items-center justify-center">
                {initialData?.avatarUrl ? (
                  <img
                    src={initialData.avatarUrl}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-3xl font-extrabold select-none">
                    {getInitials(profile.name, profile.lastName)}
                  </span>
                )}
              </div>
            </div>

            <div className="text-center sm:text-left flex-1 min-w-0">
              <h1 className="text-[40px] leading-tight font-extrabold tracking-tight">
                {profile.name} {profile.lastName}
              </h1>
              {/* ID acortado (el UUID completo es ruido visual) con copiar + confirmación */}
              <div className="flex items-center justify-center sm:justify-start gap-0.5 mt-1">
                <p className="font-[family-name:var(--font-plex-sans)] text-white/90 text-sm">ID …{shortId}</p>
                <CopyIdButton value={profile.publicId} />
              </div>
              <div className="flex flex-wrap gap-2 mt-2 justify-center sm:justify-start items-center">
                <StatusBadge state={profile.accountStatus || profile.userState} />
                {/* Chip sólido (no translúcido): se lee bien sin importar el color del nivel */}
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white text-gray-700">
                  <Shield className="w-3 h-3" />
                  {profile.role === "CONSUMER" ? "Beneficiario" : profile.role}
                </span>
                {profile.role === "CONSUMER" && (
                  <InfoTooltip text="Tu rol en la plataforma: participas en rifas, compras en el marketplace y ganas llaves por tu actividad." />
                )}
              </div>

              {/* Nivel: insignia con degradado metálico + brillo, y barra de XP en el color del
                  nivel (tokens de levelColorTokens.ts, cambian solos según el nivel del backend). */}
              {levelProfile && (
                <Link
                  href="/explore/gamification"
                  className="block mt-4 max-w-sm mx-auto sm:mx-0 rounded-xl bg-white/10 hover:bg-white/15 transition-colors px-4 py-3"
                >
                  {/* Fila superior: badge a la izquierda, XP actual/meta a la derecha */}
                  <div className="flex justify-between items-center mb-1.5">
                    <span
                      className="level-shine relative overflow-hidden text-xs font-bold px-2.5 py-1 rounded-full"
                      style={{ background: levelMetalGradient(levelProfile.currentLevel), color: lv.onGrad }}
                    >
                      {lv.label}
                    </span>
                    <span
                      className="font-[family-name:var(--font-plex-sans)] text-sm font-semibold text-white"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {levelProfile.xpTotal.toLocaleString('es-CO')} / {lvXpMax.toLocaleString('es-CO')} XP
                    </span>
                  </div>
                  {/* Barra: degradado del nivel + shimmer sutil cada ~4s (prefers-reduced-motion
                      lo apaga, ver globals.css) */}
                  <div className="h-3 rounded-full bg-black/40 overflow-hidden">
                    <div
                      className="level-progress-shimmer relative h-full rounded-full overflow-hidden transition-all duration-700"
                      style={{ width: `${lvPct}%`, background: levelMetalGradient(levelProfile.currentLevel) }}
                    />
                  </div>
                  {/* Fila inferior: siguiente nivel (con su propio mini badge) a la izquierda,
                      XP restante a la derecha */}
                  <div className="flex justify-between items-center mt-1.5">
                    {nextLv && nextLevelLabel ? (
                      <span className="font-[family-name:var(--font-plex-sans)] inline-flex items-center gap-1.5 text-xs text-white">
                        Siguiente:
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                          style={{ background: levelMetalGradient(nextLevelKey ?? undefined), color: nextLv.onGrad }}
                        >
                          {nextLevelLabel}
                        </span>
                      </span>
                    ) : (
                      <span className="font-[family-name:var(--font-plex-sans)] text-xs text-white">Nivel máximo</span>
                    )}
                    <span className="font-[family-name:var(--font-plex-sans)] text-[13px] text-white/75">
                      {nextLevelLabel ? `Faltan ${levelProfile.xpToNextLevel.toLocaleString('es-CO')} XP` : '¡Felicidades!'}
                    </span>
                  </div>
                </Link>
              )}
            </div>

            <div className="shrink-0">
              <Link
                href="/explore/profile/edit"
                className={buttonClass('md', 'secondary')}
              >
                <Pencil className="w-4 h-4" />
                Editar perfil
              </Link>
            </div>
          </div>
        </div>

        {/* Wave bottom */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 40" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 40 C360 0 1080 0 1440 40 L1440 40 L0 40 Z" fill="#f9fafb" />
          </svg>
        </div>
      </div>

      <div className="pt-6 pb-28 lg:pb-0 space-y-6">
        {/* Móvil: menú de cuenta como lista vertical, justo debajo del encabezado (en escritorio,
            el layout compartido de /explore ya pone el menú lateral) */}
        <ProfileMobileNav />

        {/* Llaves: una tarjeta principal (el total) + el desglose dentro, no tres tarjetas del
            mismo tamaño compitiendo por atención (Gestalt: jerarquía). */}
        {initialData && (
          <div className="rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            {/* Bloque principal: mismo lenguaje visual del widget de llaves del header (degradado
                azul marino → azul, llave dorada) y de la cabecera "Recompensa" de encuestas
                (etiqueta blanco/75% 12px con tracking). */}
            <div className="relative overflow-hidden bg-linear-to-br from-[#0b1440] to-[#03548C] p-6">
              {/* Brillo dorado sutil detrás del ícono */}
              <div
                className="pointer-events-none absolute -top-8 left-2 w-40 h-40 rounded-full"
                style={{ background: 'radial-gradient(circle, rgba(255,215,0,0.15), transparent 70%)' }}
              />
              <div className="relative flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="relative w-11 h-11 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                    <Image src="/logos/llave.png" alt="" width={24} height={24} className="object-contain" />
                  </div>
                  <div>
                    <p className="font-[family-name:var(--font-plex-sans)] text-xs font-semibold uppercase tracking-wider text-white/75">
                      Llaves disponibles
                    </p>
                    <p className="font-[family-name:var(--font-days-one)] text-[36px] leading-none font-bold text-yellow-300" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {totalKeys.toLocaleString("es-CO")}
                    </p>
                  </div>
                </div>
                <Link
                  href="/raffles"
                  className={`${BUTTON_RADIUS} ${BUTTON_SIZE.md} ${BUTTON_FONT} inline-flex items-center justify-center gap-2 bg-yellow-400 text-[#0b1440] hover:bg-yellow-300 transition-colors shrink-0`}
                >
                  Usar en rifas
                </Link>
              </div>
            </div>

            {/* Desglose: fondo claro, pero en la misma familia dorada/ámbar del bloque principal. */}
            <div className="p-6 pt-5">
              <div className={`grid grid-cols-1 ${otherKeys > 0 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
                <Link
                  href="/explore/transactions?category=purchase"
                  className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 hover:bg-gray-100 hover:border-[#c9a227]/40 hover:shadow-md px-4 py-3 transition-all cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5 text-amber-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-[family-name:var(--font-plex-sans)] text-[13px] text-gray-500">Llaves de compra</p>
                    <p className="text-[24px] leading-none font-bold text-[#0b1440]" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {purchaseKeys.toLocaleString("es-CO")}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300 ml-auto shrink-0" />
                </Link>

                <Link
                  href="/explore/transactions?category=connectivity"
                  className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 hover:bg-gray-100 hover:border-[#c9a227]/40 hover:shadow-md px-4 py-3 transition-all cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
                    <Smartphone className="w-5 h-5 text-amber-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-[family-name:var(--font-plex-sans)] text-[13px] text-gray-500">Llaves de conectividad</p>
                    <p className="text-[24px] leading-none font-bold text-[#0b1440]" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {connectivityKeys.toLocaleString("es-CO")}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300 ml-auto shrink-0" />
                </Link>

                {otherKeys > 0 && (
                  <Link
                    href="/explore/transactions"
                    className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 hover:bg-gray-100 hover:border-[#c9a227]/40 hover:shadow-md px-4 py-3 transition-all cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5 text-amber-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-[family-name:var(--font-plex-sans)] text-[13px] text-gray-500">Otras llaves</p>
                      <p className="text-[24px] leading-none font-bold text-[#0b1440]" style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {otherKeys.toLocaleString("es-CO")}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300 ml-auto shrink-0" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Info grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Contacto */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
            <h2 className="font-[family-name:var(--font-plex-sans)] text-xs font-bold text-gray-500 uppercase tracking-[0.08em]">
              Información de contacto
            </h2>
            <InfoRow icon={<Mail className="w-5 h-5 text-[#03548C]" />} bg="bg-[#03548C]/10" label="Email" value={profile.email} />
            <InfoRow icon={<Phone className="w-5 h-5 text-[#03548C]" />} bg="bg-[#03548C]/10" label="Teléfono" value={formatPhoneCO(profile.phoneNumber)} />
          </div>

          {/* Ubicación */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
            <h2 className="font-[family-name:var(--font-plex-sans)] text-xs font-bold text-gray-500 uppercase tracking-[0.08em]">
              Ubicación
            </h2>
            <InfoRow icon={<Building2 className="w-5 h-5 text-[#00a4ff]" />} bg="bg-[#00a4ff]/10" label="Departamento" value={department} />
            <InfoRow icon={<MapPin className="w-5 h-5 text-[#00a4ff]" />} bg="bg-[#00a4ff]/10" label="Municipio" value={municipality} />
          </div>
        </div>

        {/* Actividad reciente: últimas compras, con enlace a verlas todas. Llena el espacio
            vacío que quedaba antes del pie sin inventar una fuente de datos nueva. */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-[family-name:var(--font-plex-sans)] text-xs font-bold text-gray-500 uppercase tracking-[0.08em]">
              Actividad reciente
            </h2>
            <Link
              href="/explore/purchases"
              className="font-[family-name:var(--font-plex-sans)] inline-flex items-center gap-1 text-sm font-semibold text-[#03548C] hover:underline"
            >
              Ver todo
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {loadingPurchases && (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-[#03548C]" />
            </div>
          )}

          {/* Vacío compacto (~32px de padding vertical): uno grande se lee como error de carga. */}
          {!loadingPurchases && recentPurchases.length === 0 && (
            <div className="flex flex-col items-center gap-1.5 py-8 text-center">
              <Package className="w-7 h-7 text-gray-300" />
              <p className="font-[family-name:var(--font-plex-sans)] text-sm font-semibold text-gray-600 mt-1">Aún no tienes actividad</p>
              <p className="font-[family-name:var(--font-plex-sans)] text-[13px] text-gray-500">Participa en una rifa o haz tu primera compra</p>
              <Link href="/raffles" className={`${buttonClass('sm', 'primary')} mt-2`}>
                Explorar rifas
              </Link>
            </div>
          )}

          {!loadingPurchases && recentPurchases.length > 0 && (
            <div className="divide-y divide-gray-100">
              {recentPurchases.slice(0, 5).map((purchase) => {
                const status = PURCHASE_STATUS_LABEL[purchase.status];
                return (
                  <div key={purchase.id} className="flex items-center gap-3 py-3">
                    <div className="w-9 h-9 rounded-lg bg-[#03548C]/10 flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-4 h-4 text-[#03548C]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-[family-name:var(--font-plex-sans)] text-sm font-medium text-gray-800">
                        {purchase.totalItems} producto{purchase.totalItems === 1 ? '' : 's'}
                      </p>
                      <p className="font-[family-name:var(--font-plex-sans)] text-xs text-gray-400">
                        {new Date(purchase.createdAt).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <span className={`shrink-0 font-[family-name:var(--font-plex-sans)] text-xs font-semibold px-2.5 py-1 rounded-full ${status.className}`}>
                      {status.label}
                    </span>
                    <p className="font-[family-name:var(--font-plex-sans)] text-sm font-semibold text-gray-800 shrink-0 w-24 text-right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${formatPesos(purchase.totalCents)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
