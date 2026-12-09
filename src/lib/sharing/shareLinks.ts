export type SharePlatform = 'whatsapp' | 'facebook' | 'twitter' | 'email';

// URL pública del front para construir enlaces compartibles (p. ej. el enlace de referido), en vez
// de confiar en lo que devuelva la API: ésta puede traer el host con el que se construyó en el
// servidor (p. ej. "localhost" en desarrollo), que no es necesariamente el host desde el que el
// usuario está viendo el front. `NEXT_PUBLIC_SITE_URL` es la misma URL que `NEXTAUTH_URL`, pero
// expuesta al navegador; si no está configurada, se usa el origen actual del navegador.
export function getPublicSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/+$/, '');
  if (typeof window !== 'undefined') return window.location.origin;
  return '';
}

// URLs de "compartir a" por plataforma: cada una abre su propio compositor con el
// mensaje y el enlace ya rellenos, sin pasar por la API de esa red social.
export function buildShareUrls(message: string, link: string): Record<SharePlatform, string> {
  const text = `${message} ${link}`;

  return {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(text)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`,
    email: `mailto:?subject=${encodeURIComponent(message)}&body=${encodeURIComponent(text)}`,
  };
}
