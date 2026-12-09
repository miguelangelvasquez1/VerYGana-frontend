'use client';

// ========================================
// BOTÓN DEL CARRITO (Para la Navbar)
// ========================================

import React from 'react';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '@/context/CartContext';

export function CartButton() {
  const { cartSummary, toggleCart } = useCart();
  const count = cartSummary.itemCount;
  const cartAriaLabel =
    count === 0 ? 'Carrito de compras, vacío' : `Carrito, ${count} ${count === 1 ? 'producto' : 'productos'}`;

  return (
    <button
      onClick={toggleCart}
      className="relative inline-flex w-10 h-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/15 active:bg-white/20 transition-all cursor-pointer"
      aria-label={cartAriaLabel}
    >
      <ShoppingCart className="w-6 h-6 text-white" />

      {/* Burbuja con cantidad */}
      {count > 0 && (
        <span className="absolute -top-1 -right-1 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-white px-1 text-[11px] font-semibold leading-none tabular-nums text-[#005a9e] ring-2 ring-[#0075c4] shadow-sm">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  );
}