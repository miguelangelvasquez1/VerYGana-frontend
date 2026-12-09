'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { Suspense, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSession } from 'next-auth/react';
import { getGameRewards, init } from '@/services/GameService';
import { RewardCardResponseDTO } from '@/types/games/game.types';
import { useCart } from '@/context/CartContext';
import { markGameMissionDoneToday } from '@/hooks/home/useDailyMissions';

function PlayGameContent() {
  const searchParams = useSearchParams();
  const encodedUrl = searchParams.get('url');
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const router = useRouter();
  const { addItem, openCart } = useCart();
  const { data: session } = useSession();
  const publicId = session?.user?.publicId;

  const [loading, setLoading] = useState(true);
  const [iframeUrl, setIframeUrl] = useState<string | null>(null);
  const [shouldRotate, setShouldRotate] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [gameHeight, setGameHeight] = useState<number | null>(null);

  useEffect(() => {
    if (!encodedUrl) return;
    setIframeUrl(decodeURIComponent(encodedUrl));
    setLoading(false);
  }, [encodedUrl]);

  useEffect(() => {
    const BOTTOM_NAV_H = 64; // h-16

    const update = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const mobile = w < 1024;
      const portrait = h > w;
      setIsMobile(mobile);
      setShouldRotate(mobile && portrait);

      // main.getBoundingClientRect().top = altura del navbar (sin depender del contenido).
      // Usar clientHeight crea dependencia circular: el fallback 100vh empuja main a 100vh
      // y la medición devuelve ese valor incorrecto.
      const main = document.querySelector('main');
      const navbarH = main ? main.getBoundingClientRect().top + window.scrollY : 0;
      setGameHeight(h - navbarH - (mobile ? BOTTOM_NAV_H : 0));
    };

    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      let data = event.data;

      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }

      if (!data || typeof data !== 'object') return;

      if (data.type === 'GAME_LOADED') {
        const sessionToken: string = data.sessionToken;
        if (!sessionToken || !iframeRef.current?.contentWindow) return;

        try {
          const rewards: RewardCardResponseDTO[] = await getGameRewards(sessionToken);

          const products = rewards.map((r) => ({
            id: String(r.id),
            name: r.name,
            imageUrl: r.imageUrl,
            imageMessage: r.imageMessage,
            commercial: r.commercial,
            regularPrice: r.regularPrice,
            keysMessage: r.keysMessage,
            rating: r.rating,
          }));

          iframeRef.current.contentWindow.postMessage(
            {
              type: 'PRODUCTS_DATA',
              popupTitle: '¡Canjea tus llaves por estos combos exclusivos!',
              products,
            },
            '*'
          );
        } catch (err) {
          console.error('Error fetching game rewards', err);
          iframeRef.current.contentWindow.postMessage(
            { type: 'PRODUCTS_DATA', popupTitle: '', products: [] },
            '*'
          );
        }
      }

      if (data.type === 'PRODUCT_CLICKED') {
        const p = data.product;
        if (!p) return;

        try {
          // El juego debería mandar snake_case (contrato original), pero hoy manda
          // camelCase en este evento — se acepta cualquiera de los dos formatos
          // para no depender de que el otro equipo despliegue su fix.
          addItem({
            id: Number(p.id),
            name: p.name,
            imageUrl: p.imageUrl ?? p.image_url,
            price: Number(p.regularPrice ?? p.regular_price),
            maxKeysAllowed: Number(p.maxKeysAllowed ?? p.max_keys_allowed),
            minCashCents: Number(p.minCashCents ?? p.min_cash_cents),
            stock: Number(p.stock),
            categoryName: p.categoryName ?? p.category_name,
          });
          openCart();
          // Única señal real de que la persona reclamó un premio jugando (no solo
          // entró y salió): marca la misión "Juego" del home como hecha hoy.
          if (publicId) markGameMissionDoneToday(publicId);
        } catch (err: any) {
          console.error('Error agregando producto del juego al carrito', err);
          toast.error(err?.message || 'No se pudo agregar el producto al carrito.');
        }
      }

      if (data.type === 'GAME_FINISHED') {
        try {
          setLoading(true);
          // El iframe siempre continúa en modo campañas patrocinadas: el
          // backend decide qué campaña sigue, nunca se le pide un gameId puntual.
          const response = await init({ sponsored: true });
          setIframeUrl(response.url);
        } catch (err) {
          console.error('Error cargando una nueva campaña tras GAME_FINISHED', err);
          toast.error('No se pudo cargar otro juego. Vuelve a intentarlo.');
        } finally {
          setLoading(false);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [addItem, openCart, publicId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ height: gameHeight ?? '100vh' }}>
        <p className="text-lg font-semibold">Cargando juego...</p>
      </div>
    );
  }

  // Móvil portrait: rotamos el iframe para que el juego aparezca en horizontal
  if (shouldRotate) {
    return (
      <>
        <div className="fixed inset-0 z-[60] bg-black">
          <iframe
            ref={iframeRef}
            src={iframeUrl!}
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: '100dvh',
              height: '100dvw',
              transform: 'translate(-50%, -50%) rotate(-90deg)',
              border: 'none',
            }}
            allowFullScreen
          />
        </div>

        {/* Botón volver – en portrait top-right = landscape top-left */}
        <button
          type="button"
          onClick={() => router.push('/games')}
          className="fixed z-[70] bg-black/60 backdrop-blur-sm text-white rounded-full min-h-11 min-w-11 flex items-center justify-center shadow-lg cursor-pointer active:bg-black/80"
          style={{ top: '12px', right: '12px' }}
          aria-label="Volver a juegos"
        >
          <ArrowLeft className="w-5 h-5 -rotate-90" />
        </button>
      </>
    );
  }

  return (
    <>
      {/* El alto va en una variable CSS y no en línea: así la variante `immersive` (celular en horizontal,
          pantalla completa sin barras) puede anularlo con `h-auto` + `inset-0`. */}
      <div
        data-immersive
        className="relative w-full h-(--game-h) bg-black overflow-hidden immersive:fixed immersive:inset-0 immersive:z-30 immersive:h-auto"
        style={{ '--game-h': gameHeight === null ? '100vh' : `${gameHeight}px` } as CSSProperties}
      >
        <iframe
          ref={iframeRef}
          src={iframeUrl!}
          className="w-full h-full border-0"
          allowFullScreen
        />

        {/* Botón volver escritorio: relativo al área del juego, no al viewport, para no tapar el navbar del sitio */}
        {!isMobile && (
          <button
            type="button"
            onClick={() => router.push('/games')}
            className="absolute top-4 left-4 z-50 flex items-center gap-1.5 bg-black/70 backdrop-blur-sm text-white rounded-full px-3 py-2 text-sm font-medium shadow-lg hover:bg-black/80 transition-colors cursor-pointer"
            aria-label="Volver a juegos"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver
          </button>
        )}
      </div>

      {/* Botón volver móvil: encima del bottom nav; en pantalla completa (horizontal) va arriba a la izquierda */}
      {isMobile && (
        <button
          type="button"
          onClick={() => router.push('/games')}
          className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-4 z-50 immersive:bottom-auto immersive:top-[max(0.75rem,env(safe-area-inset-top))] immersive:left-[max(0.75rem,env(safe-area-inset-left))] flex items-center gap-1.5 min-h-11 bg-black/70 backdrop-blur-sm text-white rounded-full px-4 py-2 text-sm font-medium shadow-lg cursor-pointer active:bg-black/90"
          aria-label="Volver a juegos"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver
        </button>
      )}
    </>
  );
}

// useSearchParams exige un límite de Suspense para que `next build` pueda prerenderizar la página.
export default function PlayGamePage() {
  return (
    <Suspense fallback={null}>
      <PlayGameContent />
    </Suspense>
  );
}
