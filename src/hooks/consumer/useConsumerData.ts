import { useQuery } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { getConsumerInitialData } from '@/services/ConsumerService';

export const consumerKeys = {
  data: () => ['consumer', 'initialData'] as const,
};

export function useConsumerData() {
  const { status } = useSession();

  return useQuery({
    queryKey: consumerKeys.data(),
    queryFn: getConsumerInitialData,
    // Sin esto, un visitante sin sesión (páginas públicas como /home o /products)
    // dispara igual la petición, que responde 401 y el interceptor de apiClient
    // lo manda a /login — rompiendo la página pública para quien no ha iniciado sesión.
    enabled: status === 'authenticated',
  });
}
