import { describe, expect, it } from 'vitest';
import {
  isMobileBarItemActive,
  MOBILE_BAR_ITEMS,
  MOBILE_MENU_ITEMS,
  MOBILE_MORE_ITEMS,
} from '@/components/bars/mobileNav';

// CA-6, CA-7 y CA-8 de la spec 013: la barra inferior del celular y el menú de Perfil.
//
// MOBILE_BAR_ITEMS y MOBILE_MORE_ITEMS ya no están escritos a mano acá: se derivan de la
// fuente única de navegación (navItems.ts), compartida con el navbar ancho, el navbar xl
// (prioritarios + "Más") y el footer.

const bar = (label: string) => MOBILE_BAR_ITEMS.find((item) => item.label === label)!;

describe('barra inferior del celular', () => {
  it('muestra, en orden, Inicio, Rifas, Juegos y Productos (Perfil es el botón "Más")', () => {
    expect(MOBILE_BAR_ITEMS.map((item) => item.label)).toEqual([
      'Inicio',
      'Rifas',
      'Juegos',
      'Productos',
    ]);
  });

  it('Juegos lleva a /games; Mascota y Anuncios ya no están en la barra (viven en "Más")', () => {
    expect(bar('Juegos').href).toBe('/games');
    expect(MOBILE_BAR_ITEMS.map((item) => item.label)).not.toContain('Mascota');
    expect(MOBILE_BAR_ITEMS.map((item) => item.label)).not.toContain('Anuncios');
  });

  it('Juegos se marca activo en /games y en sus subrutas, y no en /gamesx ni /home', () => {
    const juegos = bar('Juegos');
    expect(isMobileBarItemActive('/games', juegos)).toBe(true);
    expect(isMobileBarItemActive('/games/play', juegos)).toBe(true);
    expect(isMobileBarItemActive('/gamesx', juegos)).toBe(false);
    expect(isMobileBarItemActive('/home', juegos)).toBe(false);
  });

  it('los demás elementos siguen con comparación exacta', () => {
    expect(isMobileBarItemActive('/products', bar('Productos'))).toBe(true);
    expect(isMobileBarItemActive('/products/1', bar('Productos'))).toBe(false);
    expect(isMobileBarItemActive('/home', bar('Inicio'))).toBe(true);
    expect(isMobileBarItemActive('/raffles', bar('Rifas'))).toBe(true);
  });
});

describe('botón "Más" de la barra inferior del celular', () => {
  const entries = MOBILE_MORE_ITEMS.map((item) => [item.label, item.href]);

  it('agrupa Mi Perfil, Mascota, Anuncios y Encuestas — lo que no entra en la barra', () => {
    expect(entries).toEqual([
      ['Mi Perfil', '/explore/profile'],
      ['Mascota', '/pet'],
      ['Anuncios', '/ads'],
      ['Encuestas', '/surveys'],
    ]);
  });

  it('no repite ningún ítem que ya está en la barra inferior', () => {
    const barLabels = MOBILE_BAR_ITEMS.map((item) => item.label);
    const moreLabels = MOBILE_MORE_ITEMS.map((item) => item.label);
    expect(moreLabels.some((label) => barLabels.includes(label))).toBe(false);
  });
});

describe('menú de Perfil del celular', () => {
  const entries = MOBILE_MENU_ITEMS.map((item) => [item.label, item.href]);

  it('agrega Rifas hacia /raffles', () => {
    expect(entries).toContainEqual(['Rifas', '/raffles']);
  });

  it('pone Rifas justo después de Juegos', () => {
    const labels = MOBILE_MENU_ITEMS.map((item) => item.label);
    expect(labels.indexOf('Rifas')).toBe(labels.indexOf('Juegos') + 1);
  });

  it('conserva Juegos y los enlaces de antes con sus destinos', () => {
    expect(entries).toContainEqual(['Juegos', '/games']);
    expect(entries).toEqual(
      expect.arrayContaining([
        ['Mi Perfil', '/explore/profile'],
        ['Juegos', '/games'],
        ['Encuestas', '/surveys'],
        ['Foro', '/forum'],
        ['Soporte', '/support'],
      ]),
    );
    expect(MOBILE_MENU_ITEMS).toHaveLength(6);
  });

  it('ya no lista por separado Mi Nivel, Mis compras, Mis favoritos, Mis participaciones ni Mis Referidos: viven como accesos rápidos dentro de Mi Perfil', () => {
    const labels = MOBILE_MENU_ITEMS.map((item) => item.label);
    expect(labels).not.toContain('Mi Nivel');
    expect(labels).not.toContain('Mis compras');
    expect(labels).not.toContain('Mis favoritos');
    expect(labels).not.toContain('Mis participaciones');
    expect(labels).not.toContain('Mis Referidos');
  });
});
