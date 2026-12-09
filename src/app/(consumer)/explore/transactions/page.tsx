'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useKeyTransactions } from '@/hooks/useTransactions';
import KeyTransactionStats from '@/components/transactions/KeyTransactionStats';
import KeyTransactionFilters from '@/components/transactions/KeyTransactionFilters';
import KeyTransactionList from '@/components/transactions/KeyTransactionList';
import SectionBanner from '@/components/consumer/profile/SectionBanner';
import { Key } from 'lucide-react';
import { KeyTransactionType } from '@/types/KeyTransaction.types';

// Mapa best-effort de categoría (como la usan las tarjetas de llaves de /explore/profile) a un
// tipo de movimiento concreto. El filtro de esta página elige un solo tipo a la vez: no existe
// una forma exacta de decir "todo lo de compra" o "todo lo de conectividad", así que se usa el
// tipo más representativo de cada categoría.
const CATEGORY_TYPE: Record<string, KeyTransactionType> = {
  purchase: KeyTransactionType.DEBIT_COPAYMENT,
  connectivity: KeyTransactionType.DEBIT_CONNECTION_RECHARGE,
};

const WalletHistoryContent = () => {
    const { transactions, stats, totalPages, loading, filters, setFilters } = useKeyTransactions();
    const searchParams = useSearchParams();

    // Preselecciona el tipo al llegar desde "?category=purchase|connectivity" (tarjetas de
    // llaves del perfil). Solo al entrar: si la persona cambia el filtro después, no se vuelve
    // a forzar.
    useEffect(() => {
        const category = searchParams.get('category');
        const type = category ? CATEGORY_TYPE[category] : undefined;
        if (type) setFilters(prev => ({ ...prev, type, page: 0 }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="flex flex-col min-h-screen bg-gray-50">

            <SectionBanner
                icon={Key}
                breadcrumb="Mi perfil · Recompensas"
                title="Historial de llaves"
                description="Consulta todos los movimientos de llaves de tu cuenta: ganancias, usos y expiraciones."
            />

            <main className="flex-1">
                <KeyTransactionStats stats={stats} />

                <KeyTransactionFilters filters={filters} onChange={setFilters} />

                <KeyTransactionList
                    transactions={transactions}
                    loading={loading}
                    filters={filters}
                    totalPages={totalPages}
                    onPageChange={page => setFilters(prev => ({ ...prev, page }))}
                />
            </main>

        </div>
    );
};

// useSearchParams exige un límite de Suspense para que `next build` pueda prerenderizar la página.
const WalletHistoryPage = () => (
    <Suspense fallback={null}>
        <WalletHistoryContent />
    </Suspense>
);

export default WalletHistoryPage;
