'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface ReferralStatCardProps {
  icon: LucideIcon;
  iconBg?: string;
  iconColor?: string;
  /** Overrides iconBg/iconColor with raw CSS colors — used when the color is computed at runtime (e.g. per referral tier) and can't be a static Tailwind class. */
  iconStyle?: { background: string; color: string };
  value: string | number;
  label: string;
  badge?: string;
}

export default function ReferralStatCard({
  icon: Icon,
  iconBg,
  iconColor,
  iconStyle,
  value,
  label,
  badge,
}: ReferralStatCardProps) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 10 },
        show:   { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.23, 1, 0.32, 1] } },
      }}
      whileHover={reduce ? undefined : { y: -3 }}
      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
      className="bg-white rounded-xl p-3.5 shadow-sm border flex items-center gap-3"
    >
      <div
        className={`p-2 rounded-lg shrink-0 ${iconBg ?? ''}`}
        style={iconStyle ? { background: iconStyle.background } : undefined}
      >
        <Icon
          className={`w-4 h-4 ${iconColor ?? ''}`}
          style={iconStyle ? { color: iconStyle.color } : undefined}
        />
      </div>
      <div className="min-w-0">
        <h3 className="text-lg font-bold text-gray-900 leading-tight" style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.01em' }}>{value}</h3>
        <p className="text-gray-500 text-xs leading-tight">{label}</p>
      </div>
      {badge && (
        <span className="ml-auto shrink-0 text-xs font-semibold text-[#03548C] bg-[#03548C]/10 px-2.5 py-1 rounded-full" style={{ fontVariantNumeric: 'tabular-nums' }}>{badge}</span>
      )}
    </motion.div>
  );
}
