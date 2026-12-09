'use client';

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartHandshake, Mail, MapPin } from "lucide-react";
import { BUTTON_SIZE, BUTTON_RADIUS, BUTTON_FONT } from "@/components/ui/buttonScale";
import { NAV_ITEMS } from "@/components/bars/navItems";

// Subconjunto de la fuente única de navegación, para no saturar la columna del pie: nombres,
// orden e íconos salen de ahí (antes este archivo tenía su propio arreglo, con "Marketplace"
// en vez de "Productos" y un orden distinto al del navbar). Inicio usa "/" en vez de "/home"
// porque el pie también lo ven visitantes sin sesión (`guest`).
const FOOTER_NAV_HREFS = ['/home', '/raffles', '/products', '/ads'] as const;

const footerNavItems = FOOTER_NAV_HREFS.map((href) => {
  const item = NAV_ITEMS.find((n) => n.href === href)!;
  return { ...item, href: href === '/home' ? '/' : href, needsSession: href !== '/home' };
});

// "Historias de Impacto" no es uno de los 7 ítems oficiales de navegación — es propio del pie,
// así que se mantiene aparte, al final.
const FOOTER_LINKS = [
  ...footerNavItems,
  { href: '/forum', label: 'Historias de Impacto', Icon: HeartHandshake, needsSession: true },
];

// En celular cada enlace mide 44 px de alto (py-3); desde `md:` queda con el aspecto de siempre.
// Fuente sans del cuerpo del sitio (IBM Plex Sans), no la ancha de los títulos (ver globals.css:
// `body` hereda Days One por defecto).
const BODY_FONT = 'font-[family-name:var(--font-plex-sans)]';
const LINK_CLASS =
  `flex min-h-11 items-center gap-2 py-3 text-gray-300 transition duration-200 hover:translate-x-1 hover:text-white active:text-white md:min-h-0 md:py-0 ${BODY_FONT}`;

export default function Footer({ guest = false }: { guest?: boolean }) {
  const pathname = usePathname();
  const links = FOOTER_LINKS.filter((link) => !(guest && link.needsSession));

  return (
      <footer className="w-full bg-gradient-to-br from-[#080f32] via-[#0b2448] to-[#03548C] text-white py-8">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
        {/* Company Info */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Image src="/logos/logoDorado.png" alt="VERyGANA" width={52} height={52} className="object-contain" />
            <h3 className="text-xl font-bold">VERyGANA</h3>
          </div>
          <p className={`max-w-sm text-sm leading-relaxed text-gray-300 ${BODY_FONT}`}>
            Tu plataforma integral donde puedes participar en rifas emocionantes, comprar productos increíbles,
            recargar tu celular y descubrir historias de impacto social en nuestra comunidad.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h4 className={`mb-4 text-sm font-semibold uppercase tracking-wider text-[#1EA5BD] ${BODY_FONT}`}>Navegación</h4>
          <ul className="space-y-1 text-sm md:space-y-2.5">
            {links.map(({ href, label, Icon }) => (
              <li key={href}>
                <Link href={href} aria-current={pathname === href ? 'page' : undefined} className={LINK_CLASS}><Icon size={15} />{label}</Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Social Media & Contact */}
        <div>
          <h4 className={`mb-4 text-sm font-semibold uppercase tracking-wider text-[#1EA5BD] ${BODY_FONT}`}>Contacto</h4>
          <div className={`space-y-3 text-sm text-gray-300 ${BODY_FONT}`}>
            <p className="flex items-center gap-2"><Mail size={15} className="shrink-0 text-[#1EA5BD]" />soporte@VERyGANA.com</p>
            <p className="flex items-center gap-2 text-xs text-gray-300"><MapPin size={15} className="shrink-0 text-[#1EA5BD]" />Armenia, Quindío - Colombia</p>
          </div>
          <a
            href="mailto:soporte@VERyGANA.com"
            className={`mt-5 inline-flex min-h-11 md:min-h-0 md:h-10 items-center justify-center ${BUTTON_RADIUS} ${BUTTON_SIZE.md} ${BUTTON_FONT} bg-[#1EA5BD] text-[#080f32] transition duration-200 hover:bg-[#36c4d8] hover:shadow-lg hover:shadow-[#1EA5BD]/20 active:bg-[#36c4d8]`}
          >
            Contáctanos
          </a>
        </div>
      </div>
      <div className="mx-auto mt-7 max-w-7xl border-t border-white/15 px-6 pt-4 lg:px-8">
        <p className={`text-center text-xs text-gray-400 md:text-left ${BODY_FONT}`}>© 2026 VERyGANA. Todos los derechos reservados.</p>
      </div>
    </footer>
  );
}
