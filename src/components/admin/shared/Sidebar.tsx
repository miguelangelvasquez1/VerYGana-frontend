'use client';

import React, { useState, type Ref } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Users,
  Gift,
  BarChart3,
  Menu,
  X,
  Home,
  DollarSign,
  Bell,
  MonitorSmartphone,
  MessageSquare,
  TargetIcon,
  Palette,
  Headset,
  ShieldAlert,
  PawPrint,
  KeyRound,
  Award,
  Cog,
  Server,
} from 'lucide-react';

interface MenuItem {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  color?: string;
}

interface MenuGroup {
  section?: string;
  items: MenuItem[];
}

interface SidebarProps {
  className?: string;
  /** Por debajo de `lg` la barra es un cajón (D-11 de la spec 014). */
  isMobile?: boolean;
  open?: boolean;
  onClose?: () => void;
  /** Al elegir una entrada del cajón. */
  onNavigate?: () => void;
  drawerRef?: Ref<HTMLElement>;
}

const Sidebar: React.FC<SidebarProps> = ({
  className = '',
  isMobile = false,
  open = false,
  onClose,
  onNavigate,
  drawerRef,
}) => {
  const [isCollapsedDesktop, setIsCollapsed] = useState(false);
  // En el cajón nunca se colapsa: el botón de colapsar es solo de escritorio.
  const isCollapsed = isCollapsedDesktop && !isMobile;
  const pathname = usePathname();

  const menuGroups: MenuGroup[] = [
    {
      items: [
        {
          title: 'Dashboard',
          icon: Home,
          href: '/admin',
        },
      ],
    },
    {
      section: 'Gestión',
      items: [
        {
          title: 'Usuarios',
          icon: Users,
          href: '/admin/users',
        },
        {
          title: 'Anuncios',
          icon: MonitorSmartphone,
          href: '/admin/ads',
        },
        {
          title: 'Branding',
          icon: Palette,
          href: '/admin/branding',
        },
        {
          title: 'Mascotas',
          icon: PawPrint,
          href: '/admin/pet-requests',
          color: 'text-pink-500',
        },
        {
          title: 'Productos',
          icon: TargetIcon,
          href: '/admin/products',
        },
        {
          title: 'Sorteos',
          icon: Gift,
          href: '/admin/raffles',
        },
        {
          title: 'Encuestas',
          icon: BarChart3,
          href: '/admin/surveys',
        },
        {
          title: 'Foro',
          icon: MessageSquare,
          href: '/admin/forum',
        },
        {
          title: 'PQRS',
          icon: Headset,
          href: '/admin/pqrs',
        },
        {
          title: 'Eventos de seguridad',
          icon: ShieldAlert,
          href: '/admin/security-events',
        },
        {
          title: 'Finanzas',
          icon: DollarSign,
          href: '/admin/finance',
        },
        {
          title: 'Promociones de llaves',
          icon: KeyRound,
          href: '/admin/key-promotions',
        },
        {
          title: 'Reconocimientos',
          icon: Award,
          href: '/admin/recognitions',
        },
        {
          title: 'Configuración',
          icon: Cog,
          href: '/admin/config',
        },
        {
          title: 'Sistema',
          icon: Server,
          href: '/admin/system',
        },
      ],
    },
  ];

  return (
      <aside
          id="admin-sidebar"
          ref={drawerRef}
          // Por debajo de `lg` es un diálogo; cerrado, `inert` lo saca del orden de tabulación.
          {...(isMobile
            ? { role: 'dialog', 'aria-modal': open, 'aria-label': 'Menú', inert: !open }
            : {})}
          className={`bg-[#041521] shadow-lg flex flex-col transition-all duration-300 shrink-0 fixed inset-y-0 left-0 z-50 h-dvh lg:static lg:z-auto lg:h-screen ${
              open ? 'max-lg:translate-x-0' : 'max-lg:-translate-x-full'
          } ${
              isCollapsed
                  ? 'w-16 xl:w-20'
                  : 'w-60 xl:w-64'
          } ${className}`}
      >
        {/* Header Fijo adaptativo */}
        <div className="flex items-center justify-between p-4 border-b border-white/[0.07] h-16 shrink-0">
          {!isCollapsed && (
              <div className="flex items-center gap-2.5 overflow-hidden">
                <img
                    src="/logos/logoDorado.png"
                    alt="VERyGANA"
                    className="w-8 h-8 object-contain shrink-0"
                />
                <div className="leading-tight truncate">
                  <p className="text-base font-extrabold text-white tracking-tight">
                    VERyGANA
                  </p>
                  <p className="text-[10px] text-white/40 font-medium tracking-wide">
                    Panel administrativo
                  </p>
                </div>
              </div>
          )}
          {/* Cajón: cerrar. */}
          <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar menú"
              className="tap-icon shrink-0 rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
          {/* Escritorio: colapsar. */}
          <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className={`p-2 rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer max-lg:hidden ${
                  isCollapsed ? 'mx-auto' : ''
              }`}
              title={isCollapsed ? 'Expandir menú' : 'Colapsar menú'}
          >
            {isCollapsed ? <Menu className="w-5 h-5" /> : <X className="w-5 h-5" />}
          </button>
        </div>

        {/* Navegación con Scroll y Tamaños Dinámicos */}
        <div className="flex-1 overflow-y-auto py-3 px-2 scrollbar-thin scrollbar-thumb-white/10 hover:scrollbar-thumb-white/20">
          <nav className="space-y-4">
            {menuGroups.map((group, index) => (
                <div key={index} className="space-y-1">
                  {group.section && !isCollapsed && (
                      <p className="px-3 py-1.5 text-[11px] font-bold text-white/40 uppercase tracking-wider">
                        {group.section}
                      </p>
                  )}

                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                        pathname === item.href ||
                        (item.href !== '/admin' && pathname.startsWith(`${item.href}/`));

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={onNavigate}
                            title={isCollapsed ? item.title : undefined}
                            className={`tap flex items-center px-3 py-2 rounded-lg border-r-4 whitespace-nowrap text-sm font-medium transition-all duration-200 ${
                                isActive
                                    ? 'bg-white/10 border-admin-gold text-white font-semibold'
                                    : 'border-transparent text-white/60 hover:bg-white/5 hover:text-white'
                            }`}
                        >
                          <Icon
                              className={`shrink-0 w-5 h-5 ${
                                  isActive
                                      ? 'text-admin-gold'
                                      : item.color || 'text-admin-blue'
                              } ${isCollapsed ? 'mx-auto' : 'mr-3'}`}
                          />
                          {!isCollapsed && (
                              <span className="truncate">{item.title}</span>
                          )}
                        </Link>
                    );
                  })}
                </div>
            ))}
          </nav>
        </div>
      </aside>
  );
};

export default Sidebar;
