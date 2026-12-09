"use client";

import React, { useState } from "react";
import { Heart, Minus, Plus } from "lucide-react";
import { ProductResponseDTO } from "@/types/products/Product.types";
import { useAuth } from "@/hooks/useAuth";
import { useFavorites } from "@/hooks/useFavorites";
import { AddToCartButton } from "./AddToCartButton";
import ProductImageGallery from "@/components/shared/products/ProductImageGallery";
import ProductInfoCard from "@/components/shared/products/ProductInfoCard";
import ProductReviews from "@/components/shared/products/ProductReviews";
import { useActiveKeyPromotions } from "@/hooks/keys/useKeyPromotions";
import { KeyPromotionNotice } from "./KeyPromotionBadge";

interface Props {
  product: ProductResponseDTO;
}

const ProductDetailConsumer: React.FC<Props> = ({ product }) => {
  // Esta página es pública (quien no tiene sesión también puede verla); `false` evita que
  // useAuth lo mande a /login solo por no estar autenticado.
  const { role } = useAuth(false);
  const { isFavorite, toggleFavorite } = useFavorites();
  const [quantity, setQuantity] = useState(1);
  const { byProductId } = useActiveKeyPromotions();
  const promotion = byProductId.get(product.id);

  const favoriteButton =
    role === "CONSUMER" ? (
      <button
        onClick={() => toggleFavorite(product.id)}
        className="absolute top-4 right-4 bg-white p-3 rounded-full shadow-md hover:scale-110 transition cursor-pointer"
      >
        <Heart
          className={`w-6 h-6 ${
            isFavorite(product.id)
              ? "fill-red-500 text-red-500"
              : "text-gray-400"
          }`}
        />
      </button>
    ) : null;

  const cartFooter = (
    <div className="space-y-4">
      {promotion && <KeyPromotionNotice promotion={promotion} />}
      {product.stock > 0 && (
        <div className="flex items-center gap-4">
          <span className="text-sm font-semibold text-gray-700">Cantidad</span>
          <div
            className="flex items-center border-2 rounded-xl overflow-hidden"
            style={{ borderColor: "#014C92" }}
          >
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Disminuir cantidad"
              className="min-h-11 min-w-11 flex items-center justify-center hover:bg-blue-50 active:bg-blue-50 transition cursor-pointer"
              style={{ color: "#014C92" }}
            >
              <Minus className="w-4 h-4" />
            </button>
            <span
              className="px-5 py-2 font-bold text-sm border-x-2"
              style={{ borderColor: "#014C92", color: "#014C92" }}
            >
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
              aria-label="Aumentar cantidad"
              className="min-h-11 min-w-11 flex items-center justify-center hover:bg-blue-50 active:bg-blue-50 transition cursor-pointer"
              style={{ color: "#014C92" }}
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      <AddToCartButton product={product} quantity={quantity} variant="primary" />
    </div>
  );

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <ProductImageGallery product={product} overlay={favoriteButton} />
        <ProductInfoCard product={product} footer={cartFooter} />
      </div>
      <ProductReviews reviews={product.reviews} />
    </div>
  );
};

export default ProductDetailConsumer;
