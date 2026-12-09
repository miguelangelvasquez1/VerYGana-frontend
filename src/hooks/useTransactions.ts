import { useEffect, useMemo, useState } from "react";
import {
    getMyKeyTransactions,
    getTotalEarnedKeys,
    getTotalUsedKeys,
    getTotalExpiredKeys,
    KeyTxParams,
} from "@/services/KeyTransactionService";
import { getConsumerAvailableKeys } from "@/services/ConsumerService";
import { KeyTransactionResponseDTO } from "@/types/KeyTransaction.types";
import { groupByReference } from "@/utils/keyTransactionGroups";

export type KeyTxFilters = KeyTxParams;

export interface KeyStats {
    availableKeys: number;
    totalEarned: number;
    totalUsed: number;
    totalExpired: number;
}

// Movimientos con la misma referencia se muestran como una sola fila (KeyTransactionList,
// groupByReference), así que "registros por página" tiene que contar filas visibles, no
// movimientos crudos: pedirle a la API una página de `size` movimientos crudos por cada página
// visible no garantiza `size` filas (algunas se fusionan). Por eso este hook trae todos los
// movimientos que calzan con fecha/tipo (en bloques de FETCH_CHUNK_SIZE, hasta el tope de
// seguridad) y pagina las filas ya agrupadas en el cliente.
const FETCH_CHUNK_SIZE = 100;
const MAX_FETCHED_TRANSACTIONS = 2000;

export const useKeyTransactions = () => {
    const [rawTransactions, setRawTransactions] = useState<KeyTransactionResponseDTO[]>([]);
    const [stats, setStats] = useState<KeyStats>({ availableKeys: 0, totalEarned: 0, totalUsed: 0, totalExpired: 0 });
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState<KeyTxFilters>({ page: 0, size: 20 });

    useEffect(() => {
        Promise.all([
            getConsumerAvailableKeys(),
            getTotalEarnedKeys(),
            getTotalUsedKeys(),
            getTotalExpiredKeys(),
        ])
            .then(([available, earned, used, expired]) =>
                setStats({ availableKeys: available, totalEarned: earned, totalUsed: used, totalExpired: expired })
            )
            .catch(console.error);
    }, []);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);

        (async () => {
            let page = 0;
            let all: KeyTransactionResponseDTO[] = [];
            while (!cancelled) {
                const res = await getMyKeyTransactions({
                    initialDate: filters.initialDate,
                    endDate: filters.endDate,
                    type: filters.type,
                    page,
                    size: FETCH_CHUNK_SIZE,
                });
                all = all.concat(res.data);
                if (!res.meta.hasNext || all.length >= MAX_FETCHED_TRANSACTIONS) break;
                page += 1;
            }
            if (!cancelled) setRawTransactions(all);
        })()
            .catch(() => { if (!cancelled) setRawTransactions([]); })
            .finally(() => { if (!cancelled) setLoading(false); });

        return () => { cancelled = true; };
        // Solo los filtros que la API aplica disparan un nuevo fetch; página y tamaño de
        // página solo re-paginan lo ya traído (más abajo), sin ir de nuevo a la red.
    }, [filters.initialDate, filters.endDate, filters.type]);

    const groups = useMemo(() => groupByReference(rawTransactions), [rawTransactions]);
    const pageSize = filters.size ?? 20;
    const totalPages = Math.max(1, Math.ceil(groups.length / pageSize));
    const currentPage = Math.min(filters.page ?? 0, totalPages - 1);

    const transactions = useMemo(() => {
        const pageGroups = groups.slice(currentPage * pageSize, currentPage * pageSize + pageSize);
        return pageGroups.flatMap((g) => g.txs);
    }, [groups, currentPage, pageSize]);

    return { transactions, stats, totalPages, loading, filters, setFilters };
};
