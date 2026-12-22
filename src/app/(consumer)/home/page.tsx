'use client';

import { useSession } from 'next-auth/react';
import HomePage from '@/components/consumer/home/HomePage';
import GuestHome from '@/components/consumer/home/GuestHome';

// /home es pública (decisión D-7): quien no ha iniciado sesión ve el recorrido
// guiado para visitantes en vez del panel de un consumidor ya registrado.
export default function Page() {
  const { status } = useSession();

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#03548C]" />
      </div>
    );
  }

  return status === 'authenticated' ? <HomePage /> : <GuestHome />;
}
