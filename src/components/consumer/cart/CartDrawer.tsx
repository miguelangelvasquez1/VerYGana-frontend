'use client';

import React, { useEffect, useState } from 'react';
import { X, ShoppingBag } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useCart } from '@/context/CartContext';
import { CartItem } from './CartItem';

const TRANSITION_MS = 220;

export function CartDrawer() {
  const router = useRouter();
  const { status } = useSession();
  const { cart, cartSummary, isCartOpen, closeCart } = useCart();

  const [shouldRender, setShouldRender] = useState(isCartOpen);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isCartOpen) {
      setShouldRender(true);
      const raf = requestAnimationFrame(() => setIsVisible(true));
      return () => cancelAnimationFrame(raf);
    }

    setIsVisible(false);
    const timeout = setTimeout(() => setShouldRender(false), TRANSITION_MS);
    return () => clearTimeout(timeout);
  }, [isCartOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };

    if (isCartOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isCartOpen, closeCart]);

  const handleCheckout = () => {
    closeCart();
    if (status !== 'authenticated') {
      router.push('/login?callbackUrl=%2Fcheckout');
      return;
    }
    router.push('/checkout');
  };

  if (!shouldRender) return null;

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-[#061838]/35 backdrop-blur-[2px] transition-opacity duration-200 ease-out ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={closeCart}
      />

      <div
        className={`fixed top-3 right-3 bottom-3 sm:top-4 sm:right-4 sm:bottom-4 w-[calc(100vw-1.5rem)] max-w-md rounded-[28px] overflow-hidden border border-[#d4e4f4]/85 shadow-[0_20px_50px_rgba(6,24,56,0.25),inset_0_1px_1px_rgba(255,255,255,0.9)] z-50 flex flex-col bg-[#e8f1fb]/85 backdrop-blur-2xl backdrop-saturate-150 transition-transform duration-[220ms] ease-out will-change-transform ${
          isVisible ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="relative overflow-hidden rounded-b-[24px] shadow-lg bg-[#0B4F9F] backdrop-blur-xl border-b border-white/25 px-5 pt-5 pb-5">
          <div className="pointer-events-none absolute -top-10 -right-10 w-56 h-56 rounded-full bg-[#00a4ff]/20 blur-3xl" />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-white/15 border border-white/25 backdrop-blur-md">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Carrito de Compras</h2>
                {cartSummary.itemCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#00a4ff]/20 border border-[#00a4ff]/40 text-[#7dd3fc] text-xs font-bold">
                    {cartSummary.itemCount}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={closeCart}
              className="cursor-pointer w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-center transition-all"
              aria-label="Cerrar carrito"
            >
              <X className="w-4.5 h-4.5 text-white" />
            </button>
          </div>
        </div>

        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-transparent">
            <div className="w-20 h-20 rounded-full bg-blue-50 text-[#0B4F9F] flex items-center justify-center mb-4">
              <ShoppingBag className="w-9 h-9" />
            </div>
            <h3 className="text-lg font-bold text-[#0b1f3a] mb-2">
              Tu carrito está vacío
            </h3>
            <p className="text-sm text-[#526985] max-w-[240px] mx-auto mb-6">
              Agrega productos para comenzar tu compra
            </p>
            <button
              onClick={() => { closeCart(); router.push('/products'); }}
              className="min-h-11 px-6 py-2.5 bg-[#0B4F9F] hover:bg-[#092454] text-white font-semibold rounded-full shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer lg:min-h-0"
            >
              Explorar Productos
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-4 pt-6 pb-2 space-y-3 bg-transparent">
              {cart.map((item, index) => (
                <CartItem key={item.productId} item={item} isFirst={index === 0} />
              ))}
            </div>

            <div className="m-3 p-4 rounded-2xl bg-[#f2f7fd]/92 backdrop-blur-xl border border-[#d6e5f4]/90 shadow-[0_-4px_20px_rgba(6,24,56,0.08)] space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-[#526985]">
                  <span>Items ({cartSummary.itemCount})</span>
                  <span>${cartSummary.subtotal.toLocaleString('es-CO')}</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-[#0b1f3a]">
                  <span>Total</span>
                  <span className="text-[#0B4F9F]">${cartSummary.total.toLocaleString('es-CO')}</span>
                </div>
              </div>

              <button
                onClick={handleCheckout}
                className="cursor-pointer w-full min-h-11 py-3 bg-[#0B4F9F] hover:bg-[#092454] text-white font-semibold rounded-full transition-colors"
              >
                Finalizar Compra
              </button>

              <button
                onClick={closeCart}
                className="cursor-pointer w-full min-h-11 py-2 text-[#0B4F9F] hover:text-[#092454] font-medium transition-colors lg:min-h-0"
              >
                Continuar Comprando
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
