"use client";

import { Loader2, Package, ShoppingBag } from "lucide-react";
import { usePurchases } from "@/hooks/usePurchases";
import PurchaseCard from "@/components/purchases/PurchaseCard";
import SectionBanner from "@/components/consumer/profile/SectionBanner";
import EmptyState from "@/components/consumer/profile/EmptyState";

const PurchasesPage = () => {
  const { purchases, loading } = usePurchases();

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-24 lg:pb-0">
      <SectionBanner
        icon={ShoppingBag}
        breadcrumb="Mi perfil · Actividad"
        title="Mis compras"
        description="Consulta el estado de tus pedidos, los productos adquiridos y el detalle de cada pago."
      />

      {/* CONTENT */}
      <main className="px-4 sm:px-6 lg:px-8 py-6">

        {loading && (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#03548C]" />
            <p className="text-sm">Cargando compras...</p>
          </div>
        )}

        {!loading && purchases.length === 0 && (
          <EmptyState
            icon={Package}
            title="Aún no has realizado compras"
            description="Cuando compres un producto, aparecerá aquí."
            action={{ label: "Ir al marketplace", href: "/products" }}
          />
        )}

        {!loading && purchases.length > 0 && (
          <div className="flex flex-col gap-4">
            {purchases.map((purchase) => (
              <PurchaseCard key={purchase.id} purchase={purchase} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default PurchasesPage;
