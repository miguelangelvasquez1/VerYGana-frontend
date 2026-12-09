'use client';

import { Mail, Facebook, Twitter } from 'lucide-react';
import { buildShareUrls, type SharePlatform } from '@/lib/sharing/shareLinks';

interface ReferralShareButtonsProps {
  referralLink: string;
}

// WhatsApp no está aquí: ya tiene su propio botón principal en el bloque de invitar (Resumen),
// así que repetirlo en esta grilla secundaria solo duplicaría el mismo canal dos veces.
const PLATFORMS = [
  { key: 'facebook', label: 'Facebook', Icon: Facebook, bg: 'bg-blue-100',   text: 'text-blue-600'   },
  { key: 'twitter',  label: 'Twitter',  Icon: Twitter,  bg: 'bg-sky-100',    text: 'text-sky-600'    },
  { key: 'email',    label: 'Email',    Icon: Mail,     bg: 'bg-purple-100', text: 'text-purple-600' },
] as const satisfies readonly { key: SharePlatform; label: string; Icon: unknown; bg: string; text: string }[];

type Platform = (typeof PLATFORMS)[number]['key'];

export default function ReferralShareButtons({ referralLink }: ReferralShareButtonsProps) {
  const share = (platform: Platform) => {
    const urls = buildShareUrls('¡Únete usando mi código de referido y obtén descuentos!', referralLink);
    window.open(urls[platform], '_blank');
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {PLATFORMS.map(({ key, label, Icon, bg, text }) => (
        <button
          key={key}
          onClick={() => share(key)}
          className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
        >
          <div className={`w-10 h-10 ${bg} rounded-full flex items-center justify-center`}>
            <Icon className={`w-5 h-5 ${text}`} />
          </div>
          <span className="font-medium text-gray-700">{label}</span>
        </button>
      ))}
    </div>
  );
}