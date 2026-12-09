'use client'

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { getRoleHomePath } from "@/lib/auth/roleRedirect";
import Footer from "@/components/Footer";
import NavBarNoAuth from "@/components/bars/NavBarNoAuth";
import GuestHome from "@/components/consumer/home/GuestHome";

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const roleHomePath = status === 'authenticated' ? getRoleHomePath(session?.user?.role) : null;

  // Si ya hay una sesión activa, no mostramos la portada de visitante:
  // mandamos directo al panel que le corresponde a su rol.
  useEffect(() => {
    if (roleHomePath) router.replace(roleHomePath);
  }, [roleHomePath, router]);

  // Mientras se resuelve la sesión, o mientras se redirige a un usuario
  // autenticado a su panel, no renderizamos la portada de visitante.
  if (status === 'loading' || roleHomePath) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#03548C]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <NavBarNoAuth />
      <GuestHome />
      <Footer guest />
    </div>
  );
}
