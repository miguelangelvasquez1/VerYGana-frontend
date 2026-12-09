'use client';

import { useState } from 'react';
import Sidebar from "@/components/consumer/ads/Sidebar";
import VideoAdPlayer from "@/components/consumer/ads/VideoAdPlayer";
import { useXpReward } from '@/hooks/useXpReward';
import { XpRewardToast } from '@/components/levels/XpRewardToast';

export default function AdPage() {
  const { rewardData, showReward, dismiss } = useXpReward();
  // Nodo real donde VideoAdPlayer pinta (vía portal) el canvas del "modo ambiente". Vive aquí,
  // como hijo directo de la fila, para que cubra el fondo completo detrás de la tarjeta y el
  // video por igual. Antes ese canvas vivía dentro de VideoAdPlayer y escapaba por `position:
  // absolute` hasta esta fila, pero bastaba que un ancestro intermedio (p.ej. <main>) tuviera
  // `position: relative` para cortar el escape a mitad de camino: el canvas quedaba atrapado
  // en la columna del video y la izquierda se veía como un bloque sólido aparte. useState (no
  // useRef) porque el callback ref dispara un re-render al montar, y VideoAdPlayer necesita ese
  // nodo ya listo para poder pintar el portal dentro de él.
  const [ambientHost, setAmbientHost] = useState<HTMLDivElement | null>(null);

  return (
    <div data-immersive className="relative flex h-full min-h-0 w-full flex-col overflow-hidden">
      {/* El reproductor ocupa el espacio disponible bajo la navegación. `data-immersive` activa
          `full-bleed` (globals.css): el contenedor de contenido del layout deja de compartir alto
          con el <Footer> y toma el 100% del alto bajo la navbar, igual que /pet y /games/play. Sin
          esto, el pie general competía por alto con el video y lo dejaba más corto de lo que
          parecía (faltaba este atributo: la página ya traía el comentario pero nunca lo activaba).
          Este contenedor es `flex-1` de un padre `flex-col` (no una altura fija en `lg:`, como
          antes con `calc(100dvh-76px)`): ese número asumía un navbar de 76px exactos, y si el
          navbar medía distinto (otro breakpoint, zoom del navegador), la fila de abajo quedaba más
          corta que el alto real y dejaba ver, debajo, el fondo claro del <main> del layout — la
          franja blanca entre el video y el pie. Con `flex-1` este contenedor siempre toma el 100%
          de lo que el layout le da, sin adivinar un número. El fondo oscuro de marca vive aquí (no
          solo en la fila de abajo) para que, aunque algo cambie de alto, nunca se vea un claro de
          por medio. */}
      <div className="relative flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-gradient-to-b from-[#0b1440] via-[#071029] to-black text-white">

        {/* En el celular el contenido va fuera de flujo (absolute): así el alto del medio no empuja al <main> del
            layout más allá de la pantalla; la página mide lo que le deja el layout, ni más ni menos.
            Esta fila lleva el fondo oscuro base; el canvas del modo ambiente se pinta encima, en
            `ambientHost`, sin padding propio para que llegue hasta el borde real de la fila. */}
        <div className="relative isolate w-full h-full flex-1 overflow-hidden max-lg:absolute max-lg:inset-0 bg-gradient-to-br from-[#0b1440] via-[#071029] to-black">

          {/* Fondo ambiente: hijo directo y real de esta fila (ya no escapado desde dentro del
              video), así cubre el 100% del ancho por igual detrás de la tarjeta y del video.
              `z-[-1]` explícito (no basta con el orden en el DOM) para que quede, sin ambigüedad,
              por debajo de la tarjeta y del video sin importar cómo stackee cada uno. */}
          <div ref={setAmbientHost} className="absolute inset-0 z-[-1] overflow-hidden" aria-hidden="true" />

          <div className="relative z-10 mx-auto flex h-full w-full max-w-[1800px] min-w-0 flex-1 items-center justify-center gap-4 px-0 sm:gap-6 md:px-6 xl:gap-8 2xl:gap-12">
            {/* Panel flotante (oculto en celular/tableta): ancho fijo y `shrink-0`, en fila con el video para
                que nunca se superpongan. El panel transparente deja que el fondo ambiente se
                vea a través suyo; la tarjeta de Sidebar, translúcida, flota
                encima de ese color. `flex items-center` la centra verticalmente en el lateral. */}
            <div className="relative hidden w-80 shrink-0 items-center bg-transparent lg:flex lg:py-8 2xl:w-96">
              <Sidebar />
            </div>

            {/* El video toma el espacio restante; el espacio de la barra inferior móvil lo reserva el layout. */}
            <main className="relative h-full min-w-0 flex-1 py-2 sm:py-4 lg:py-6 2xl:py-8">
              <VideoAdPlayer onXpReward={showReward} ambientContainer={ambientHost} />
            </main>
          </div>
        </div>

        <XpRewardToast data={rewardData} onDismiss={dismiss} />
      </div>
    </div>
  );
}
