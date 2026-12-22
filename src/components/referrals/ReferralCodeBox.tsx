'use client';

import toast from 'react-hot-toast';
import { Copy } from 'lucide-react';

interface ReferralCodeBoxProps {
  referralCode: string;
  referralLink: string;
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const el = document.createElement('textarea');
    el.value = text;
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    return true;
  } catch (e) {
    console.error('Error al copiar:', e);
    return false;
  }
}

// Jerarquía: "Copiar código" es un botón de ícono junto al código (acción secundaria rápida);
// "Copiar link" es el botón con borde (secundario); el CTA principal (WhatsApp) vive en el
// bloque que envuelve a este componente. El feedback de copiado usa el sistema de toasts
// del proyecto (react-hot-toast) en vez de un estado local por botón.
export default function ReferralCodeBox({ referralCode, referralLink }: ReferralCodeBoxProps) {
  const copyCode = async () => {
    if (await copyToClipboard(referralCode)) toast.success('¡Código copiado!');
  };

  const copyLink = async () => {
    if (await copyToClipboard(referralLink)) toast.success('¡Link copiado!');
  };

  return (
    <div className="space-y-3">
      <div className="bg-gray-50 rounded-lg p-5 text-center">
        <div className="flex items-center justify-center gap-1.5">
          <span className="text-3xl font-bold text-[#03548C] tracking-widest font-mono">
            {referralCode}
          </span>
          <button
            type="button"
            onClick={copyCode}
            aria-label="Copiar código"
            title="Copiar código"
            className="shrink-0 min-h-11 min-w-11 flex items-center justify-center rounded-lg text-[#03548C] hover:bg-[#03548C]/10 transition-colors cursor-pointer"
          >
            <Copy className="w-5 h-5" />
          </button>
        </div>
        <div className="text-gray-500 text-sm break-all mt-1">{referralLink}</div>
      </div>

      <button
        type="button"
        onClick={copyLink}
        className="w-full inline-flex items-center justify-center gap-2 min-h-11 px-4 py-3 border-2 border-[#03548C] text-[#03548C] font-medium rounded-lg hover:bg-[#03548C]/5 transition-colors cursor-pointer"
      >
        <Copy className="w-4 h-4" />
        Copiar link
      </button>
    </div>
  );
}
