"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Star, Heart, Building2, Package } from "lucide-react";

import { ProductSummaryResponseDTO } from "@/types/products/Product.types";
import { AddToCartButton } from "./AddToCartButton";
import { useAuth } from "@/hooks/useAuth";
import { useFavorites } from "@/hooks/useFavorites";
import { useActiveKeyPromotions } from "@/hooks/keys/useKeyPromotions";
import { KeyPromotionBadge } from "./KeyPromotionBadge";
import { KeysDiscountTag } from "@/components/shared/KeysDiscountTag";
import { computeKeysCoverage, formatCopCents } from "@/utils/keys";

interface ConsumerProductCardProps {
  product: ProductSummaryResponseDTO;
}

const ConsumerProductCard: React.FC<ConsumerProductCardProps> = ({ product }) => {
  // Esta tarjeta también se usa en /products, página pública; `false` evita que useAuth
  // mande a /login a quien la mira sin sesión.
  const { role } = useAuth(false);
  const { isFavorite, toggleFavorite } = useFavorites();
  const { byProductId } = useActiveKeyPromotions();
  const promotion = byProductId.get(product.id);
  // Con promoción vigente el tope sube del ordinario al de la promoción.
  const keysPct = promotion ? Math.max(promotion.keysPct, product.maxKeysPct) : product.maxKeysPct;
  // Mejor caso para este producto (sin saldo de nadie en particular): "Con Llaves, desde $X".
  // El tope real para una compra concreta lo da siempre la cotización del checkout.
  const { hasCoverage, payWithKeysCents } = computeKeysCoverage(product);

  // `imageUrl` puede llegar vacío, nulo o roto (comercio sin foto subida, CDN caído):
  // `<Image>` de next/image lanza un error de consola con `src=""`, así que nunca se
  // renderiza sin validar primero.
  const hasValidImageUrl = typeof product.imageUrl === "string" && product.imageUrl.trim().length > 0;
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [product.imageUrl]);

  const showImage = hasValidImageUrl && !imgError;

  return (
    // Tarjeta con enlace extendido: un enlace vacío con `aria-label` cubre toda la tarjeta y navega al producto;
    // los controles interactivos (favorito, comercio, agregar) quedan por encima con `relative z-10`.
    <div className="relative bg-white border border-gray-300 rounded-2xl shadow-md hover:shadow-xl active:shadow-xl transition-all duration-300 hover:scale-[1.02] cursor-pointer overflow-hidden flex flex-col">
      {/* Image */}
      <div className="relative w-full aspect-square bg-gray-100 overflow-hidden">
        {showImage ? (
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover object-center"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200/70">
            <Package className="w-10 h-10 text-slate-400/80" />
          </div>
        )}

        <div className="absolute inset-0 bg-linear-to-t from-black/20 to-transparent" />

        {promotion && (
          <div className="absolute top-3 left-3 right-14">
            <KeyPromotionBadge promotion={promotion} />
          </div>
        )}

        <KeysDiscountTag pct={keysPct} special={!!promotion} />

        {role === "CONSUMER" && (
          <button
            type="button"
            onClick={() => toggleFavorite(product.id)}
            aria-label={isFavorite(product.id) ? "Quitar de favoritos" : "Agregar a favoritos"}
            className="absolute z-10 top-1.5 right-1.5 lg:top-3 lg:right-3 min-h-11 min-w-11 flex items-center justify-center lg:min-h-0 lg:min-w-0 lg:p-2 bg-white rounded-full shadow-md hover:scale-110 transition-transform cursor-pointer"
          >
            <Heart
              className={`w-5 h-5 ${
                isFavorite(product.id) ? "fill-red-500 text-red-500" : "text-gray-400"
              }`}
            />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="p-3 sm:p-4 space-y-2 sm:space-y-3 flex flex-col flex-1">
        <h3
          title={product.name}
          className="text-sm sm:text-base font-semibold text-gray-800 line-clamp-2 leading-snug"
        >
          {product.name}
        </h3>

        <p className="text-base sm:text-xl font-bold text-gray-900">
          {new Intl.NumberFormat("es-CO", {
            style: "currency",
            currency: "COP",
            minimumFractionDigits: 0,
          }).format(product.price)}
        </p>
        {hasCoverage && (
          <p className="text-xs sm:text-sm font-semibold text-green-700">
            Con Llaves, desde {formatCopCents(payWithKeysCents)}
          </p>
        )}

        {product.reviewCount > 0 ? (
          <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5 min-w-0">
            <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                    i < Math.round(product.averageRate ?? 0)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-gray-200"
                  }`}
                />
              ))}
            </div>
            <span className="text-xs sm:text-sm text-gray-600 font-medium whitespace-nowrap">
              {product.averageRate?.toFixed(1) ?? "0.0"}
            </span>
            <span className="text-xs sm:text-sm text-gray-400 whitespace-nowrap">
              ({product.reviewCount} {product.reviewCount === 1 ? "reseña" : "reseñas"})
            </span>
          </div>
        ) : (
          <p className="text-xs sm:text-sm text-gray-400">Sin reseñas</p>
        )}

        <div className="flex flex-wrap sm:flex-col items-start gap-1.5 sm:gap-1 w-full min-w-0">
          {product.companyName && (
            <Link
              href={`/commercial/${product.commercialPublicId}`}
              className="relative z-10 inline-flex items-center min-h-11 lg:min-h-0 min-w-0 max-w-full text-left"
            >
              <span
                title={product.companyName}
                className="text-xs font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 min-w-0 max-w-full border border-gray-200 bg-gray-50 text-gray-500 hover:bg-blue-50 hover:border-blue-200 hover:text-cyan-500 transition cursor-pointer"
              >
                <Building2 className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">{product.companyName}</span>
              </span>
            </Link>
          )}

          <p
            className={`text-xs font-semibold px-2 py-0.5 rounded-full w-fit whitespace-nowrap ${
              product.stock > 10
                ? "bg-green-100 text-green-700"
                : product.stock > 0
                ? "bg-yellow-100 text-yellow-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {product.stock > 0 ? `${product.stock} disponibles` : "Sin stock"}
          </p>
        </div>

        <div className="relative z-10 mt-auto pt-2">
          <AddToCartButton product={product} variant="primary" />
        </div>
      </div>

      <Link href={`/products/${product.id}`} aria-label={product.name} className="absolute inset-0 z-[1]" />
    </div>
  );
};

export default ConsumerProductCard;
