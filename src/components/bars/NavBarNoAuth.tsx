import Link from "next/link";
import Image from "next/image";

// Navbar para visitantes sin sesión (/ y /home sin sesión). No usa el Navbar real
// de consumidor: ese asume una cuenta (billetera, carrito, notificaciones) y aquí
// no hay ninguna. Misma marca (azul marino) que el resto del sitio.
export default function NavBarNoAuth() {
  return (
    <nav className="sticky top-0 z-50 w-full bg-linear-to-r from-[#0b1440] via-[#03548C] to-[#0b1440] text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="flex items-center gap-2 cursor-pointer opacity-100 transition-all duration-200 hover:scale-105 hover:opacity-90"
            >
              <Image src="/logos/logoDorado.png" alt="VERyGANA" width={40} height={40} className="object-contain shrink-0" />
              <span className="hidden sm:inline font-extrabold tracking-tight">VERyGANA</span>
            </Link>
            <div className="hidden md:flex items-center gap-6 text-sm font-semibold text-white/80">
              <a href="#recorrido" className="hover:text-white transition-colors">Gana llaves</a>
              <a href="#productos" className="hover:text-white transition-colors">Productos</a>
              <a href="#como-funciona" className="hover:text-white transition-colors">Cómo funciona</a>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-white/15 hover:bg-white/25 px-4 py-2 text-sm font-semibold transition-colors"
            >
              Iniciar sesión
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-linear-to-r from-[#b8860b] via-[#FFD700] to-[#c9a227] hover:brightness-110 px-4 py-2 text-sm font-bold text-gray-900 transition-all"
            >
              Crear cuenta
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
