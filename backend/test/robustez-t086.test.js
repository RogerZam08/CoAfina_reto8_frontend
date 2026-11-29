'use strict';

// T-086: robustez del backend para la demo pública.
process.env.NODE_ENV = 'test';
delete process.env.DB_HOST;
delete process.env.CONTRIBUTIONS_WRITE;

const assert = require('node:assert/strict');
const test = require('node:test');

const db = require('../config/db');
const { createApp } = require('../lib/create-app');
const { resetSnapshotStore } = require('../lib/snapshot-store');
const { _internals } = require('../views/api-view');

async function withServer(fn) {
  resetSnapshotStore();
  _internals.invalidateCatalogCache();
  _internals.resetSqlPageBreaker();
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('PostgreSQL caído: la página SQL se intenta una vez y luego responde la copia de respaldo sin esperar', async () => {
  const original = { isDbConfigured: db.isDbConfigured, query: db.query };
  let sqlCalls = 0;
  db.isDbConfigured = () => true;
  db.query = async () => {
    sqlCalls += 1;
    throw new Error('connect ETIMEDOUT (simulado)');
  };
  try {
    await withServer(async (base) => {
      let callsAfterFirstPage = 0;
      for (let page = 1; page <= 4; page += 1) {
        const resp = await fetch(`${base}/api/artworks?page=${page}&limit=200`);
        assert.equal(resp.status, 200);
        const body = await resp.json();
        assert.equal(body.source, 'snapshot');
        assert.equal(body.page, page);
        assert.ok(body.items.length > 0);
        if (page === 1) callsAfterFirstPage = sqlCalls;
      }
      // La página 1 intenta PostgreSQL (página SQL + cargador del catálogo, que cachea la copia de respaldo);
      // las páginas 2–4 ya no tocan PostgreSQL: antes cada una esperaba el connectionTimeout.
      assert.ok(callsAfterFirstPage > 0);
      assert.equal(sqlCalls, callsAfterFirstPage, `páginas 2–4 tocaron PostgreSQL ${sqlCalls - callsAfterFirstPage} veces`);
    });
  } finally {
    db.isDbConfigured = original.isDbConfigured;
    db.query = original.query;
    _internals.resetSqlPageBreaker();
    _internals.invalidateCatalogCache();
  }
});

test('Ficha: /api/artworks/:id lleva Cache-Control y ETag, y responde 304 con If-None-Match', async () => {
  await withServer(async (base) => {
    const list = await (await fetch(`${base}/api/artworks?page=1&limit=1`)).json();
    const id = list.items[0].id;
    const resp = await fetch(`${base}/api/artworks/${encodeURIComponent(id)}`);
    assert.equal(resp.status, 200);
    assert.match(resp.headers.get('cache-control') || '', /public, max-age=60/);
    const etag = resp.headers.get('etag');
    assert.ok(etag);
    const again = await fetch(`${base}/api/artworks/${encodeURIComponent(id)}`, { headers: { 'If-None-Match': etag } });
    assert.equal(again.status, 304);
  });
});

test('Parámetros raros: limit/page fuera de rango, q como lista y aportes cerrados', async () => {
  await withServer(async (base) => {
    const big = await (await fetch(`${base}/api/artworks?page=1&limit=999999`)).json();
    assert.equal(big.limit, 200);
    const neg = await (await fetch(`${base}/api/artworks?page=-3&limit=-5`)).json();
    assert.equal(neg.page, 1);
    assert.equal(neg.limit, 24);
    const huge = await (await fetch(`${base}/api/artworks?page=99999999999999999999&limit=24`)).json();
    assert.equal(huge.page, huge.totalPages);
    const arr = await fetch(`${base}/api/artworks?q[]=a&q[]=b&page=1`);
    assert.equal(arr.status, 200);
    const post = await fetch(`${base}/api/artworks/${encodeURIComponent(big.items[0].id)}/contributions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ autor_nombre: 'Prueba', contenido: 'Texto de prueba' }),
    });
    assert.equal(post.status, 403);
  });
});
