"use client";

import { useEffect, useState } from "react";
import { getFavorites } from "@/services/ProductService";
import ConsumerProductCard from "@/components/consumer/products/ConsumerProductCard";
import { ProductSummaryResponseDTO } from "@/types/products/Product.types";
import { Heart, Loader2 } from "lucide-react";
import SectionBanner from "@/components/consumer/profile/SectionBanner";
import EmptyState from "@/components/consumer/profile/EmptyState";

export default function FavoritesPage() {
  const [products, setProducts] = useState<ProductSummaryResponseDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const favorites = await getFavorites(0);
        setProducts(favorites.data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <SectionBanner
        icon={Heart}
        breadcrumb="Mi perfil · Actividad"
        title="Mis favoritos"
        description="Productos que guardaste del marketplace."
      />

      {/* ══════════════ CONTENT ══════════════ */}
      <div className="px-4 sm:px-6 lg:px-8 py-10">

        {/* Loading */}
        {loading && (
          <div className="flex justify-center items-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-[#03548C]" />
          </div>
        )}

        {/* Empty state */}
        {!loading && products.length === 0 && (
          <EmptyState
            icon={Heart}
            title="Sin favoritos aún"
            description="Explora el marketplace y guarda los productos que más te gusten."
            action={{ label: "Explorar productos", href: "/products" }}
          />
        )}

        {/* Grid de productos: columnas según el ancho disponible del contenido (no del viewport),
            porque junto al menú lateral del perfil ese ancho ya no coincide con los puntos de
            quiebre de pantalla completa que usa el marketplace. */}
        {!loading && products.length > 0 && (
          <div
            className="grid gap-3 sm:gap-4"
            style={{ gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}
          >
            {products.map((product) => (
              <ConsumerProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
