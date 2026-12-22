'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Minus, Package, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { CartItem as CartItemType } from '@/types/cart.types';
import { useCart } from '@/context/CartContext';

interface CartItemProps {
  item: CartItemType;
  // Solo el primer ítem de la lista recibe el "peek" de descubrimiento del
  // gesto de swipe — ver CartDrawer, que pasa `index === 0`.
  isFirst?: boolean;
}

// Ancho del fondo rojo que queda detrás al deslizar: tope del swipe (px).
const SWIPE_MAX = 96;
// Proporción de SWIPE_MAX a partir de la cual, al soltar, el gesto se trata
// como "swipe completo" (abre la confirmación) en vez de solo revelar el fondo.
const FULL_SWIPE_RATIO = 0.85;
// Proporción a partir de la cual, al soltar sin llegar al swipe completo, la
// tarjeta se queda abierta (revelada) en vez de volver a cerrarse.
const OPEN_SWIPE_RATIO = 0.4;
// Umbral de movimiento (px) para decidir si el gesto es horizontal (swipe) o
// vertical/un clic normal — hasta no superarlo, no se bloquean los botones.
const AXIS_LOCK_THRESHOLD = 8;
// Debe calzar con la clase `duration-200` del wrapper: quita el ítem del carrito
// justo cuando termina la animación de salida, no antes (se vería un salto).
const REMOVE_ANIM_MS = 200;

// El "peek" enseña el gesto una sola vez — no en cada apertura del carrito: la
// tarjeta remonta cada vez que se abre el drawer (ver CartDrawer), así que sin
// este flag se repetiría en cada apertura.
const SWIPE_HINT_SEEN_KEY = 'cart_swipe_hint_seen_v1';
const PEEK_OFFSET = -48;
const PEEK_DELAY_MS = 500; // deja que termine la animación de apertura del drawer (220ms) con margen
const PEEK_HOLD_MS = 500;

export function CartItem({ item, isFirst = false }: CartItemProps) {
  const { updateQuantity, removeItem } = useCart();
  const [isUpdating, setIsUpdating] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmMounted, setConfirmMounted] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [imgError, setImgError] = useState(false);

  const [translateX, setTranslateX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // `imageUrl` puede llegar vacío, nulo o roto: sin esta validación, un `<img src="">`
  // queda renderizado igual y dispara una petición de red rota.
  const hasValidImageUrl = typeof item.imageUrl === 'string' && item.imageUrl.trim().length > 0;
  const showImage = hasValidImageUrl && !imgError;

  useEffect(() => {
    setImgError(false);
  }, [item.imageUrl]);

  const dragState = useRef<{
    startX: number;
    startY: number;
    baseX: number;
    axis: 'none' | 'horizontal' | 'vertical';
  } | null>(null);

  useEffect(() => {
    if (!showConfirm) {
      setConfirmMounted(false);
      return;
    }
    const raf = requestAnimationFrame(() => setConfirmMounted(true));
    return () => cancelAnimationFrame(raf);
  }, [showConfirm]);

  // Peek/nudge de descubrimiento: solo la primera tarjeta, solo en móvil
  // (mismo punto de corte que el indicador `md:hidden` de abajo), y solo la
  // primera vez que alguien abre el carrito en este navegador.
  useEffect(() => {
    if (!isFirst) return;
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(min-width: 768px)').matches) return;
    if (localStorage.getItem(SWIPE_HINT_SEEN_KEY)) return;

    localStorage.setItem(SWIPE_HINT_SEEN_KEY, '1');

    const peekOut = setTimeout(() => setTranslateX(PEEK_OFFSET), PEEK_DELAY_MS);
    const peekBack = setTimeout(() => setTranslateX(0), PEEK_DELAY_MS + PEEK_HOLD_MS);

    return () => {
      clearTimeout(peekOut);
      clearTimeout(peekBack);
    };
  }, [isFirst]);

  const handleIncrement = async () => {
    if (item.quantity >= item.stock) {
      toast.error(`Solo hay ${item.stock} unidades disponibles`);
      return;
    }

    setIsUpdating(true);
    try {
      updateQuantity(item.productId, item.quantity + 1);
    } catch (error) {
      console.error(error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDecrement = async () => {
    // En 1, "-" removería el producto en silencio (CartService.updateQuantity
    // borra con cantidad < 1): la única vía para eliminar es la confirmación.
    if (item.quantity <= 1) return;

    setIsUpdating(true);
    try {
      updateQuantity(item.productId, item.quantity - 1);
    } catch (error) {
      console.error(error);
    } finally {
      setIsUpdating(false);
    }
  };

  const openConfirm = () => {
    setTranslateX(0);
    setShowConfirm(true);
  };

  const closeConfirm = () => setShowConfirm(false);

  const confirmRemove = () => {
    setShowConfirm(false);
    setIsRemoving(true);
    setTimeout(() => removeItem(item.productId), REMOVE_ANIM_MS);
  };

  // Swipe-to-delete con Pointer Events: el mismo gesto sirve para touch (móvil)
  // y para arrastrar con el mouse (escritorio). Solo se vuelve "drag de la
  // tarjeta" si el movimiento supera AXIS_LOCK_THRESHOLD y es más horizontal
  // que vertical — por debajo de eso, un clic normal en +/-/eliminar sigue
  // funcionando igual. `touch-action: pan-y` deja que el navegador siga
  // haciendo scroll vertical mientras no se confirme que el gesto es horizontal.
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Los botones (eliminar, +/-) viven dentro de esta misma fila: si el gesto
    // arranca sobre uno, no se captura el pointer ni se arma el drag, para que
    // el clic normal del botón nunca se pierda — capturar el pointer en el
    // contenedor aunque el mousedown haya sido en un botón hijo era lo que
    // rompía el botón de eliminar en escritorio.
    if ((e.target as HTMLElement).closest('button')) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      baseX: translateX,
      axis: 'none',
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragState.current;
    if (!drag) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (drag.axis === 'none') {
      if (Math.abs(dx) < AXIS_LOCK_THRESHOLD && Math.abs(dy) < AXIS_LOCK_THRESHOLD) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
    }

    if (drag.axis !== 'horizontal') return;

    const next = Math.min(0, Math.max(-SWIPE_MAX, drag.baseX + dx));
    setTranslateX(next);
  };

  const endDrag = () => {
    const drag = dragState.current;
    dragState.current = null;
    setIsDragging(false);

    if (!drag || drag.axis !== 'horizontal') return;

    setTranslateX((current) => {
      const ratio = Math.abs(current) / SWIPE_MAX;
      if (ratio >= FULL_SWIPE_RATIO) {
        openConfirm();
        return 0;
      }
      if (ratio >= OPEN_SWIPE_RATIO) return -SWIPE_MAX;
      return 0;
    });
  };

  const handlePointerUp = () => endDrag();
  const handlePointerCancel = () => endDrag();

  const subtotal = item.price * item.quantity;
  // Controla la capa roja de fondo: oculta por defecto para que su rojo nunca
  // se note a través del fondo semitransparente de la tarjeta — solo se
  // muestra mientras hay desplazamiento real (arrastrando o revelada).
  const isRevealed = translateX < 0;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl transition-all duration-200 ${
        isRemoving ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
      }`}
    >
      {/* Fondo revelado al deslizar hacia la izquierda */}
      <div
        className={`absolute inset-0 flex items-center justify-end rounded-2xl bg-gradient-to-l from-red-600 to-red-500 pr-6 transition-opacity duration-150 ${
          isRevealed ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={openConfirm}
          className="flex flex-col items-center gap-0.5 text-white cursor-pointer"
          aria-label="Eliminar producto"
        >
          <Trash2 className="w-5 h-5" />
          <span className="text-[11px] font-semibold">Eliminar</span>
        </button>
      </div>

      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        style={{
          touchAction: 'pan-y',
          userSelect: isDragging ? 'none' : 'auto',
          transform: `translateX(${translateX}px)`,
          transition: isDragging ? 'none' : 'transform 220ms ease-out',
        }}
        className="relative flex flex-col gap-3 rounded-2xl bg-[#f8fbff]/90 hover:bg-white/95 backdrop-blur-md border border-[#d6e5f4]/90 p-3.5 shadow-[0_4px_16px_rgba(6,24,56,0.06)]"
      >
        {/* Handle sutil (solo móvil): refuerza que la tarjeta se puede arrastrar */}
        <div className="md:hidden pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 h-10 w-1 rounded-full bg-red-300/40" />

        {/* Zona superior: imagen, título/categoría y eliminar */}
        <div className="flex gap-3">
          {showImage ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              onError={() => setImgError(true)}
              className="w-20 h-20 shrink-0 object-cover rounded-xl"
            />
          ) : (
            <div className="w-20 h-20 shrink-0 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200/70 flex items-center justify-center">
              <Package className="w-7 h-7 text-slate-400/80" />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-[#0b1f3a] line-clamp-2 leading-snug pr-2">
              {item.name}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {item.categoryName}
            </p>
          </div>

          <button
            onClick={openConfirm}
            className="shrink-0 w-9 h-9 flex items-center justify-center rounded-xl bg-red-50/80 text-red-500 border border-red-100 hover:bg-red-500 hover:text-white hover:shadow-sm transition-all duration-200 cursor-pointer"
            aria-label="Quitar producto"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Zona inferior: precio/subtotal a la izquierda, cantidad a la derecha */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-[#526985]">${item.price.toLocaleString('es-CO')} c/u</p>
            <p className="text-base font-bold text-[#0b1f3a]">
              Subtotal: ${subtotal.toLocaleString('es-CO')}
            </p>
          </div>

          <div className="inline-flex items-center gap-1 rounded-full bg-[#edf5fd]/90 border border-[#cbdced]/80 p-1">
            <button
              onClick={handleDecrement}
              disabled={isUpdating || item.quantity <= 1}
              className="inline-flex w-7 h-7 items-center justify-center rounded-full text-[#164276] hover:bg-[#dcecff] active:bg-[#c6def8] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              aria-label="Disminuir cantidad"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <span className="w-6 text-center text-sm font-semibold text-[#164276]">
              {item.quantity}
            </span>

            <button
              onClick={handleIncrement}
              disabled={isUpdating || item.quantity >= item.stock}
              className="inline-flex w-7 h-7 items-center justify-center rounded-full text-[#164276] hover:bg-[#dcecff] active:bg-[#c6def8] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              aria-label="Aumentar cantidad"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {item.quantity === item.stock && (
          <p className="text-xs text-amber-600">
            ⚠️ Máximo disponible
          </p>
        )}
      </div>

      {showConfirm && typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`fixed inset-0 z-[70] flex items-center justify-center p-4 backdrop-blur-md bg-[#0B1938]/60 transition-opacity duration-200 ${
              confirmMounted ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={closeConfirm}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-sm rounded-3xl bg-white border border-white/60 shadow-2xl p-6 text-center transition-all duration-200 ${
                confirmMounted ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
              }`}
            >
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10">
                <Trash2 className="h-7 w-7 text-red-500" />
              </div>
              <h3 className="text-lg font-bold text-[#0b1f3a]">¿Quitar producto?</h3>
              <p className="mt-1.5 text-sm text-[#526985]">
                Vas a eliminar <span className="font-bold text-[#0b1f3a]">{item.name}</span> de tu carrito.
              </p>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={closeConfirm}
                  className="flex-1 rounded-full bg-gray-100 px-4 py-3 text-sm font-semibold text-[#0b1f3a] hover:bg-gray-200 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirmRemove}
                  className="flex-1 rounded-full bg-red-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-red-500/30 hover:bg-red-600 transition-colors cursor-pointer"
                >
                  Sí, eliminar
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
