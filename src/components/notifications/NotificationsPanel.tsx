// components/notifications/NotificationsPanel.tsx
'use client';

import React, { useRef, useCallback, useState } from "react";
import Link from "next/link";
import { Bell, Loader2, ChevronDown, ChevronUp, X, Gift, type LucideIcon } from "lucide-react";
import { NotificationResponseDTO } from "@/types/Generic.types";

const MESSAGE_TRUNCATE_LENGTH = 100;

interface Props {
    notifications: NotificationResponseDTO[];
    unreadCount: number;
    loading: boolean;
    hasMore: boolean;
    isOpen: boolean;
    onToggle: () => void;
    onMarkAllAsRead: () => void;
    onLoadMore: () => void;
    menuRef: React.RefObject<HTMLDivElement | null>;
    variant?: 'dark' | 'light';
    // Si devuelve una ruta, el título y el mensaje de esa notificación llevan allí. Sin la prop, no hay enlaces.
    getNotificationHref?: (notification: NotificationResponseDTO) => string | null;
}

// No hay un catálogo documentado de `notification.type` en el front — el único valor real
// visto hasta hoy es "INFO" (fixture de notificaciones de e2e); el resto es ilustrativo, tal
// como se pidió ("por ejemplo"). Cualquier tipo no reconocido cae en el degradado azul de
// "sistema", así que un valor real del backend que no esté aquí no rompe nada, solo no
// recibe un color distinto.
function getNotificationVisual(type: string): { Icon: LucideIcon; gradient: string } {
    const normalized = type.toUpperCase();
    if (normalized.includes('BONUS') || normalized.includes('BONO') || normalized.includes('RAFFLE') || normalized.includes('SORTEO') || normalized.includes('GIFT')) {
        return { Icon: Gift, gradient: 'from-amber-400 to-amber-500' };
    }
    return { Icon: Bell, gradient: 'from-[#0066CC] to-sky-500' };
}

function NotificationItem({
    notification, href, onNavigate,
}: {
    notification: NotificationResponseDTO;
    href: string | null;
    onNavigate: () => void;
}) {
    const [expanded, setExpanded] = useState(false);

    const isLong = notification.message.length > MESSAGE_TRUNCATE_LENGTH;
    const displayMessage =
        expanded || !isLong
            ? notification.message
            : notification.message.slice(0, MESSAGE_TRUNCATE_LENGTH) + "…";

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
        if (diffMin < 1) return "Ahora";
        if (diffMin < 60) return `Hace ${diffMin} min`;
        const diffH = Math.floor(diffMin / 60);
        if (diffH < 24) return `Hace ${diffH}h`;
        return date.toLocaleDateString("es-CO", { day: "numeric", month: "short" });
    };

    const { Icon, gradient } = getNotificationVisual(notification.type);

    const content = (
        <>
            <div className="flex items-start justify-between gap-2">
                <p className={`text-[13.5px] leading-snug ${notification.isRead ? "text-slate-700 font-medium" : "text-slate-900 font-semibold"}`}>
                    {notification.title}
                </p>
                <span className="text-[11px] font-medium text-slate-400 shrink-0">
                    {formatDate(notification.createdAt)}
                </span>
            </div>
            <p className="text-[12.5px] text-slate-600 leading-relaxed mt-0.5 whitespace-pre-wrap wrap-break-word">
                {displayMessage}
            </p>
        </>
    );

    return (
        <div className="rounded-2xl bg-white/95 hover:bg-white border border-slate-200/60 p-3 shadow-[0_2px_8px_rgba(0,0,0,0.03)] transition-all duration-200">
            <div className="flex items-start gap-3">
                <span className={`w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 shadow-xs bg-gradient-to-br ${gradient} text-white`}>
                    <Icon className="w-4.5 h-4.5" />
                </span>

                <div className="flex-1 min-w-0">
                    {href ? (
                        <Link href={href} onClick={onNavigate} className="block rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0066CC]">
                            {content}
                        </Link>
                    ) : content}
                    {isLong && (
                        <button
                            type="button"
                            onClick={() => setExpanded((v) => !v)}
                            className="inline-flex items-center gap-0.5 mt-1 text-[12px] font-medium text-[#0066CC] hover:text-[#0052A3] transition-colors cursor-pointer"
                        >
                            {expanded
                                ? <><ChevronUp className="w-3 h-3" />Ver menos</>
                                : <><ChevronDown className="w-3 h-3" />Ver más</>
                            }
                        </button>
                    )}
                </div>

                {!notification.isRead && (
                    <span className="w-2 h-2 rounded-full bg-[#0066CC] shrink-0 mt-1.5 transition-opacity duration-300" />
                )}
            </div>
        </div>
    );
}

export function NotificationPanel({
    notifications, unreadCount, loading, hasMore,
    isOpen, onToggle, onMarkAllAsRead, onLoadMore, menuRef,
    variant = 'dark', getNotificationHref,
}: Props) {

    const desktopListRef = useRef<HTMLDivElement>(null);
    const mobileListRef = useRef<HTMLDivElement>(null);

    const handleScroll = useCallback((el: HTMLDivElement | null) => {
        if (!el || loading || !hasMore) return;
        if (el.scrollHeight - el.scrollTop - el.clientHeight < 60) onLoadMore();
    }, [loading, hasMore, onLoadMore]);

    const handleToggle = () => {
        if (!isOpen) onMarkAllAsRead();
        onToggle();
    };

    const PanelHeader = () => (
        <div className="px-2 pt-1 pb-2.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
                <span className="text-[16px] font-bold tracking-tight text-slate-900">Notificaciones</span>
                {unreadCount > 0 && (
                    <span className="bg-[#0066CC]/10 text-[#0066CC] text-[11px] font-bold px-2 py-0.5 rounded-full">
                        {unreadCount}
                    </span>
                )}
            </div>
            {unreadCount > 0 ? (
                <button
                    type="button"
                    onClick={onMarkAllAsRead}
                    className="text-[12.5px] font-medium text-[#0066CC] hover:text-[#0052A3] transition-colors cursor-pointer"
                >
                    Marcar leídas
                </button>
            ) : (
                <button
                    onClick={handleToggle}
                    aria-label="Cerrar notificaciones"
                    className="inline-flex min-h-11 min-w-11 lg:min-h-7 lg:min-w-7 items-center justify-center rounded-full hover:bg-slate-100 active:bg-slate-200 transition cursor-pointer"
                >
                    <X className="w-4 h-4 text-slate-500" />
                </button>
            )}
        </div>
    );

    const ListContent = () => (
        <>
            {notifications.length === 0 && !loading && (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                    <Bell className="w-10 h-10 mb-3 opacity-30" />
                    <p className="text-sm">No tienes notificaciones aún</p>
                </div>
            )}
            {notifications.map((n) => (
                <NotificationItem
                    key={n.id}
                    notification={n}
                    href={getNotificationHref?.(n) ?? null}
                    onNavigate={onToggle}
                />
            ))}
            {loading && (
                <div className="flex justify-center py-4">
                    <Loader2 className="w-5 h-5 text-[#0066CC] animate-spin" />
                </div>
            )}
            {!hasMore && notifications.length > 0 && (
                <p className="pt-2 pb-1 text-center text-[11.5px] font-medium text-slate-400">
                    Ya viste todas las notificaciones
                </p>
            )}
        </>
    );

    return (
        <div className="relative" ref={menuRef}>

            {/* ── Campanita ── */}
            <button
                onClick={handleToggle}
                aria-label="Notificaciones"
                className={`cursor-pointer relative flex min-h-11 min-w-11 items-center justify-center gap-2 px-3 py-2 transition-all lg:min-h-0 lg:min-w-0 ${
                    variant === 'light'
                        ? 'rounded-lg hover:bg-gray-100'
                        : 'rounded-full bg-white/10 hover:bg-white/20'
                }`}
            >
                <Bell className={`w-5 h-5 ${variant === 'light' ? 'text-gray-500' : 'text-white'}`} />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs min-w-4.5 h-4.5 px-1 rounded-full flex items-center justify-center font-bold">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {/* ── DESKTOP: popover translúcido estilo Apple, separado 8px de la campana ── */}
            <div
                onMouseDown={(e) => e.stopPropagation()}
                className={`hidden sm:block absolute right-0 top-[calc(100%+8px)] w-[360px] max-w-[calc(100vw-24px)] overflow-hidden rounded-[24px] bg-white/85 backdrop-blur-2xl backdrop-saturate-150 border border-white/60 ring-1 ring-black/5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.25)] z-50 transition-all duration-300 p-3 ${
                    isOpen
                        ? 'opacity-100 scale-100 pointer-events-auto'
                        : 'opacity-0 scale-95 pointer-events-none'
                }`}
            >
                <PanelHeader />
                <div
                    ref={desktopListRef}
                    onScroll={() => handleScroll(desktopListRef.current)}
                    className="max-h-96 overflow-y-auto space-y-2 pr-0.5"
                >
                    <ListContent />
                </div>
            </div>

            {/* ── MOBILE: backdrop ── */}
            <div
                className={`sm:hidden fixed inset-0 bg-black/50 z-40 transition-[opacity,visibility] duration-300 ${
                    isOpen ? 'opacity-100 pointer-events-auto' : 'invisible opacity-0 pointer-events-none'
                }`}
                onClick={handleToggle}
            />

            {/* ── MOBILE: bottom sheet con el mismo material translúcido ── */}
            <div
                onMouseDown={(e) => e.stopPropagation()}
                className={`sm:hidden fixed inset-x-0 bottom-0 z-50 bg-white/85 backdrop-blur-2xl backdrop-saturate-150 border-t border-white/60 ring-1 ring-black/5 rounded-t-[24px] shadow-[0_-20px_50px_-12px_rgba(0,0,0,0.25)] overflow-hidden transition-[transform,visibility] duration-300 ${
                    isOpen ? 'translate-y-0' : 'invisible translate-y-full'
                }`}
            >
                {/* Drag handle */}
                <div className="flex justify-center pt-3 pb-1">
                    <div className="w-10 h-1 rounded-full bg-slate-300" />
                </div>

                <div className="px-3 pb-3">
                    <PanelHeader />
                    <div
                        ref={mobileListRef}
                        onScroll={() => handleScroll(mobileListRef.current)}
                        style={{ maxHeight: '65vh', overflowY: 'scroll', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
                        className="space-y-2 overscroll-contain pb-16"
                    >
                        <ListContent />
                    </div>
                </div>
            </div>

        </div>
    );
}
