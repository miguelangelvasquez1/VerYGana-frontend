"use client";

import { useState } from "react";
import { FileText, ArrowDownLeft, ArrowUpRight, Calendar, Check, ChevronLeft, ChevronRight, Copy } from "lucide-react";
import {
    KeyTransactionResponseDTO,
    KeyTransactionType,
    KEY_TRANSACTION_LABELS,
    isPositiveKeyType,
} from "@/types/KeyTransaction.types";
import { formatColombiaDate, formatColombiaDateTime } from "@/utils/keys";
import { groupByReference } from "@/utils/keyTransactionGroups";
import { KeyTxFilters } from "@/hooks/useTransactions";

interface Props {
    transactions: KeyTransactionResponseDTO[];
    loading: boolean;
    filters: KeyTxFilters;
    totalPages: number;
    onPageChange: (page: number) => void;
}

interface DeltaLine {
    value: number;
    label: string;
    // true = no mueve el saldo disponible (ya se descontó al reservar).
    neutral?: boolean;
}

const getDeltas = (tx: KeyTransactionResponseDTO): DeltaLine[] => {
    // El pago confirmado llega con purchaseKeysDelta null: el monto sale del
    // saldo bloqueado, que ya se había restado del disponible en la reserva.
    if (tx.type === KeyTransactionType.DEBIT_COPAYMENT) {
        const blocked = tx.blockedPurchaseKeysDelta ?? tx.purchaseKeysDelta ?? 0;
        return [{ value: blocked, label: 'reservadas', neutral: tx.purchaseKeysDelta == null }];
    }

    const p = tx.purchaseKeysDelta ?? 0;
    const c = tx.connectivityKeysDelta ?? 0;
    const parts: DeltaLine[] = [];
    if (p !== 0) parts.push({ value: p, label: 'compra' });
    if (c !== 0) parts.push({ value: c, label: 'conex.' });
    return parts.length > 0 ? parts : [{ value: 0, label: 'llaves' }];
};

const getDetail = (tx: KeyTransactionResponseDTO): string | null => {
    switch (tx.type) {
        case KeyTransactionType.DEBIT_COPAYMENT:
            return 'Estas llaves ya se habían descontado de tu saldo al reservarlas.';
        case KeyTransactionType.CREDIT_COPAYMENT_REFUND:
            return tx.expiredAt ? `Estas llaves vencen el ${formatColombiaDate(tx.expiredAt)}.` : null;
        default:
            return null;
    }
};

function mergedDeltas(txs: KeyTransactionResponseDTO[]): DeltaLine[] {
    const byLabel = new Map<string, DeltaLine>();
    for (const tx of txs) {
        for (const d of getDeltas(tx)) {
            const existing = byLabel.get(d.label);
            if (existing) existing.value += d.value;
            else byLabel.set(d.label, { ...d });
        }
    }
    return [...byLabel.values()];
}

function truncateReference(ref: string): string {
    return ref.length > 14 ? `${ref.slice(0, 6)}…${ref.slice(-4)}` : ref;
}

function CopyReferenceButton({ reference }: { reference: string }) {
    const [copied, setCopied] = useState(false);

    return (
        <button
            type="button"
            onClick={async () => {
                await navigator.clipboard.writeText(reference);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
            }}
            aria-label="Copiar referencia"
            title={reference}
            className="inline-flex items-center gap-1 text-gray-400 hover:text-gray-600 cursor-pointer"
        >
            <span className="font-mono text-xs">{truncateReference(reference)}</span>
            {copied ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
        </button>
    );
}

const KeyTransactionList = ({ transactions, loading, filters, totalPages, onPageChange }: Props) => {
    const currentPage = filters.page ?? 0;

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <div className="w-8 h-8 border-4 border-[#03548C] border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (transactions.length === 0) {
        return (
            <div className="text-center py-20">
                <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
                    <FileText className="w-8 h-8 text-gray-300" />
                </div>
                <p className="text-gray-400 font-medium">No hay movimientos disponibles</p>
            </div>
        );
    }

    const groups = groupByReference(transactions);

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-20">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 divide-y divide-gray-100">
                {groups.map(({ key, txs }) => {
                    const main = txs[0];
                    const positive = isPositiveKeyType(main.type);
                    const deltas = mergedDeltas(txs);
                    const detail = getDetail(main);
                    const label = txs.every(t => t.type === main.type)
                        ? (KEY_TRANSACTION_LABELS[main.type] ?? main.type)
                        : 'Varios movimientos';

                    return (
                        <div key={key} className="flex items-center gap-3 px-4 py-3">
                            <div className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center ${
                                positive ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-500'
                            }`}>
                                {positive
                                    ? <ArrowDownLeft className="w-4 h-4" />
                                    : <ArrowUpRight className="w-4 h-4" />
                                }
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="font-semibold text-gray-900 text-sm truncate">{label}</p>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5 text-xs text-gray-400">
                                    <span className="flex items-center gap-1">
                                        <Calendar className="w-3 h-3" />
                                        {formatColombiaDateTime(main.createdAt)}
                                    </span>
                                    {main.referenceId && <CopyReferenceButton reference={main.referenceId} />}
                                </div>
                                {detail && <p className="text-xs text-gray-500 mt-0.5">{detail}</p>}
                                {main.reason && <p className="text-xs text-gray-500 mt-0.5">{main.reason}</p>}
                            </div>

                            <div className="text-right shrink-0 whitespace-nowrap">
                                {deltas.map(({ value, label: deltaLabel, neutral }, i) => (
                                    <span key={deltaLabel} className={`text-sm font-bold ${
                                        neutral ? 'text-gray-500' : value >= 0 ? 'text-green-600' : 'text-red-500'
                                    }`}>
                                        {i > 0 && <span className="text-gray-300 mx-1">·</span>}
                                        {value > 0 ? '+' : ''}{value.toLocaleString('es-CO')}
                                        <span className="text-xs font-medium ml-0.5 text-gray-400">{deltaLabel}</span>
                                    </span>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>

            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-4">
                    <button
                        onClick={() => onPageChange(currentPage - 1)}
                        disabled={currentPage === 0}
                        aria-label="Página anterior"
                        className="min-h-11 min-w-11 flex items-center justify-center rounded-xl bg-white shadow-md hover:shadow-lg disabled:opacity-40 hover:bg-gray-50 transition cursor-pointer"
                    >
                        <ChevronLeft className="w-5 h-5 text-gray-600" />
                    </button>
                    <span className="text-sm font-semibold text-gray-600 bg-white shadow-md px-4 py-2 rounded-xl">
                        {currentPage + 1} / {totalPages}
                    </span>
                    <button
                        onClick={() => onPageChange(currentPage + 1)}
                        disabled={currentPage + 1 >= totalPages}
                        aria-label="Página siguiente"
                        className="min-h-11 min-w-11 flex items-center justify-center rounded-xl bg-white shadow-md hover:shadow-lg disabled:opacity-40 hover:bg-gray-50 transition cursor-pointer"
                    >
                        <ChevronRight className="w-5 h-5 text-gray-600" />
                    </button>
                </div>
            )}

        </div>
    );
};

export default KeyTransactionList;
