import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { ArtworkObject } from './schema';
import { buildTransparencySeals, isOpenLicense } from './transparency-seals';
import {
  ANONYMOUS_AUTHOR,
  fetchContributions,
  parseContributionList,
  postContribution,
  toContributionPayload,
  validateContribution,
  type ContributionDraft,
} from './contributions';

const objects = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'data/objects.json'), 'utf8')
) as ArtworkObject[];

const draft = (over: Partial<ContributionDraft> = {}): ContributionDraft => ({
  autor_nombre: '',
  comunidad_o_rol: '',
  tipo: 'contexto_cultural',
  idioma: 'es',
  contenido: 'Se usaba en ceremonias de la cosecha.',
  referencia_url: '',
  ...over,
});

test('sellos: cinco por pieza, en el mismo orden, ES y EN', () => {
  for (const obj of objects) {
    const es = buildTransparencySeals(obj, 'es');
    const en = buildTransparencySeals(obj, 'en');
    assert.deepEqual(es.map((s) => s.id), ['source', 'permalink', 'license', 'date', 'inventory']);
    assert.deepEqual(es.map((s) => s.verified), en.map((s) => s.verified));
  }
});

test('sellos: un campo ausente se declara ausente, no se completa', () => {
  const base = objects[0];
  const seals = buildTransparencySeals(
    { ...base, wikidata_qid: null, date_start: null, inventory_number: '', license: 'Todos los derechos reservados' },
    'es'
  );
  const byId = Object.fromEntries(seals.map((s) => [s.id, s]));
  assert.equal(byId.permalink.verified, false);
  assert.equal(byId.permalink.label, 'Sin enlace permanente');
  assert.equal(byId.date.label, 'Fecha sin registrar');
  assert.equal(byId.inventory.verified, false);
  assert.equal(byId.license.label, 'Licencia sin confirmar');
});

test('sellos: licencias abiertas reconocidas', () => {
  assert.ok(isOpenLicense('CC0 1.0'));
  assert.ok(isOpenLicense('CC BY 3.0'));
  assert.ok(isOpenLicense('Public domain'));
  assert.ok(!isOpenLicense('© Museo'));
});

test('aportes: validación igual al backend (contenido 5–2000, URL http/https)', () => {
  assert.deepEqual(validateContribution(draft()), {});
  assert.equal(validateContribution(draft({ contenido: 'abc' })).contenido, 'content_short');
  assert.equal(validateContribution(draft({ contenido: 'x'.repeat(2001) })).contenido, 'content_long');
  assert.equal(validateContribution(draft({ referencia_url: 'javascript:alert(1)' })).referencia_url, 'url_invalid');
  assert.equal(validateContribution(draft({ autor_nombre: 'A' })).autor_nombre, 'author_short');
});

test('aportes: sin nombre se envía como Anónimo; vacíos opcionales no viajan', () => {
  const payload = toContributionPayload(draft());
  assert.equal(payload.autor_nombre, ANONYMOUS_AUTHOR);
  assert.ok(!('referencia_url' in payload));
  assert.ok(!('comunidad_o_rol' in payload));
});

test('aportes: lista tolerante y errores del backend con su mensaje', async () => {
  assert.deepEqual(parseContributionList({ items: [{ contenido: '' }, null] }), []);
  const ok = (async () =>
    new Response(JSON.stringify({ items: [{ id: 1, autor_nombre: 'Ana', tipo: 'memoria_oral', contenido: 'Hola mundo' }] }), {
      status: 200,
    })) as typeof fetch;
  const list = await fetchContributions('x', { fetchImpl: ok });
  assert.equal(list[0].autor_nombre, 'Ana');

  const bad = (async () =>
    new Response(JSON.stringify({ message: 'contenido es obligatorio' }), { status: 400 })) as typeof fetch;
  await assert.rejects(postContribution('x', draft(), { fetchImpl: bad }), (err: Error & { status?: number }) => {
    assert.equal(err.status, 400);
    assert.match(err.message, /contenido/);
    return true;
  });
});
