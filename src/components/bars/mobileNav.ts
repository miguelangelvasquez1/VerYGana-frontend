import {
  ClipboardList,
  Gamepad2,
  Gift,
  Headset,
  MessageSquare,
  UserCircle,
} from "lucide-react";
import { PRIORITY_NAV_ITEMS, SECONDARY_NAV_ITEMS, type NavItem } from "./navItems";

// Navegación del celular: datos y lógica pura, sin JSX, para poder probarla en Vitest.

// Barra inferior (<768px, máximo 5 franjas: 4 + "Más"). Los 4 prioritarios de la fuente
// única (Inicio, Rifas, Juegos, Productos) — mismo orden relativo que en escritorio.
// Perfil no está aquí: es el botón "Más", que abre el menú.
export const MOBILE_BAR_ITEMS: readonly NavItem[] = PRIORITY_NAV_ITEMS;

export type MobileBarItem = NavItem;

// Menú de perfil del celular: incluye las páginas que la barra inferior no alcanza (rifas, encuestas,
// foro) además de Mi Perfil, que ahora es el único punto de entrada a compras, favoritos,
// participaciones, referidos y nivel (están ahí dentro, como accesos rápidos).
export const MOBILE_MENU_ITEMS = [
  { href: "/explore/profile", label: "Mi Perfil", Icon: UserCircle },
  { href: "/games", label: "Juegos", Icon: Gamepad2 },
  { href: "/raffles", label: "Rifas", Icon: Gift },
  { href: "/surveys", label: "Encuestas", Icon: ClipboardList },
  { href: "/forum", label: "Foro", Icon: MessageSquare },
  { href: "/support", label: "Soporte", Icon: Headset },
] as const;

/** Juegos se marca activo en /games y sus subrutas; los demás, solo en su ruta exacta. */
export function isMobileBarItemActive(pathname: string, item: Pick<MobileBarItem, "href">): boolean {
  if (item.href === "/games") return pathname === "/games" || pathname.startsWith("/games/");
  return pathname === item.href;
}

// Botón "Más" de la barra inferior (<768px): Mi Perfil + los 3 secundarios de la fuente
// única (Mascota, Anuncios, Encuestas) — Inicio, Rifas, Juegos y Productos ya están en la
// barra. Foro/Soporte viven dentro de Mi Perfil. "Cerrar sesión" va aparte en NavBar.tsx (es
// una acción, no un enlace, así que no encaja en esta lista de solo href+label+Icon).
export const MOBILE_MORE_ITEMS: readonly NavItem[] = [
  { href: "/explore/profile", label: "Mi Perfil", Icon: UserCircle, priority: false },
  ...SECONDARY_NAV_ITEMS,
];
