import Navbar from "@/components/bars/NavBar";
import Footer from "@/components/Footer";


export default function ConsumerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col h-dvh">
      <Navbar />

      {/* flex-col + children en su propio flex-1: así, si el contenido de la página es más corto
          que la ventana, ESE hueco lo absorbe el bloque de contenido (se estira) y el pie queda
          pegado justo debajo, sin espacio vacío de por medio; si el contenido es más largo, el pie
          simplemente sigue después en el flujo normal, sin alterar nada.
          Reserva el alto de la barra inferior fija del celular (4rem) más el área segura del equipo
          — el pie queda dentro de esa misma reserva, así que tampoco él queda tapado al hacer scroll
          hasta el final. En modo inmersivo (/pet en vertical) el contenido pasa a `fixed` y cubre
          todo encima, así que el pie simplemente no se ve mientras tanto: no hace falta ocultarlo.
          `full-bleed` (/pet y /games/play, cualquier dispositivo): esas páginas llenan con `h-full`
          el 100% del alto bajo la navbar, igual que antes de que el pie fuera global — si además
          comparte ese alto con el pie (`flex-1`), se encoge. Con `flex-none h-full` deja de repartir
          espacio con el pie: recupera su alto completo y el pie queda justo debajo, fuera de la
          pantalla, alcanzable con scroll en vez de robarle alto al juego. */}
      <main className="flex flex-1 flex-col bg-gray-100 pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0 immersive:pb-0 immersive-portrait:pb-0 immersive-portrait:bg-[#231f20]">
        <div className="flex-1 full-bleed:flex-none full-bleed:h-full">{children}</div>
        <Footer />
      </main>
    </div>
  );
}