import test from 'node:test';
import assert from 'node:assert/strict';
import { routeTitle } from './route-titles.ts';

test('cada ruta interior tiene un título propio en ES y EN', () => {
  const paths = ['/home', '/map', '/collection', '/object/x', '/timeline', '/games', '/museums', '/colofon',
    '/derechos-de-autor', '/privacidad', '/aviso-legal'];
  for (const lang of ['es', 'en'] as const) {
    const titles = paths.map((p) => routeTitle(p, lang));
    assert.equal(new Set(titles).size, paths.length, `títulos repetidos en ${lang}`);
    for (const title of titles) assert.ok(title.startsWith('Amatohtli · '));
  }
});

test('el título cambia con el idioma y usa el nombre de la pieza en Detalle', () => {
  assert.equal(routeTitle('/map', 'es'), 'Amatohtli · Mapa');
  assert.equal(routeTitle('/map', 'en'), 'Amatohtli · Map');
  assert.equal(routeTitle('/object/abc', 'en', 'Seated figure'), 'Amatohtli · Seated figure');
  assert.equal(routeTitle('/object/abc', 'es', null), 'Amatohtli · Obra');
  assert.equal(routeTitle('/object/abc', 'en', '  '), 'Amatohtli · Artwork');
});
