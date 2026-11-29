#!/usr/bin/env node
'use strict';

/**
 * Aplica `data/correcciones-t076.json` (T-076) de forma idempotente.
 *
 *   node scripts/aplicar-correcciones.js            → snapshot (data/catalog-snapshot.json)
 *   node scripts/aplicar-correcciones.js --db       → PostgreSQL (variables DB_*; tabla objetos, clave external_id)
 *   node scripts/aplicar-correcciones.js --dry-run  → muestra qué cambiaría sin escribir
 *
 * Cada campo solo cambia si hoy vale `antes`; si ya vale `despues` no hace nada; si vale otra cosa
 * (alguien lo editó) lo deja y avisa. Ejecútalo después de `build-snapshot` o `import-snapshot`.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CORRECCIONES = path.join(ROOT, 'data/correcciones-t076.json');
const SNAPSHOT = path.join(ROOT, 'data/catalog-snapshot.json');

const iguales = (a, b) => (a ?? null) === (b ?? null);

/** Devuelve {cambios, saltados} sobre un objeto plano `actual` según la entrada. */
function planificar(actual, entrada) {
  const cambios = {};
  const saltados = [];
  for (const [campo, nuevo] of Object.entries(entrada.despues)) {
    if (iguales(actual[campo], nuevo)) continue;
    if (iguales(actual[campo], entrada.antes[campo])) cambios[campo] = nuevo;
    else saltados.push(`${campo}: vale ${JSON.stringify(actual[campo])}, no ${JSON.stringify(entrada.antes[campo])}`);
  }
  return { cambios, saltados };
}

function aplicarSnapshot(correcciones, { dryRun = false, snapshotPath = SNAPSHOT } = {}) {
  const { computeCompleteness, resolveEra } = require('../lib/artwork-mapper');
  const snapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
  const informe = [];
  for (const entrada of correcciones) {
    const obra = snapshot.artworks.find((a) => a.id === entrada.id);
    if (!obra) { informe.push({ id: entrada.id, estado: 'no está en el snapshot' }); continue; }
    const { cambios, saltados } = planificar(obra, entrada);
    if (Object.keys(cambios).length) {
      Object.assign(obra, cambios);
      if ('date_start' in cambios || 'date_end' in cambios) obra.era = resolveEra(obra.date_start, obra.date_end);
      Object.assign(obra, computeCompleteness(obra));
    }
    informe.push({ id: entrada.id, cambios, saltados });
  }
  if (!dryRun) fs.writeFileSync(snapshotPath, JSON.stringify(snapshot, null, 2) + '\n');
  return informe;
}

const COLUMNAS = { date_label: 'fecha', date_start: 'date_start', date_end: 'date_end', wikidata_qid: 'wikidata_qid', source_url: 'url_objeto', culture: 'estilo_cultura' };

async function aplicarDb(correcciones, { dryRun = false } = {}) {
  const db = require('../config/db');
  const client = await db.connect();
  const informe = [];
  try {
    await client.query('BEGIN');
    for (const entrada of correcciones) {
      const { rows } = await client.query('SELECT fecha, date_start, date_end, wikidata_qid, url_objeto, estilo_cultura FROM objetos WHERE external_id = $1 FOR UPDATE', [entrada.id]);
      if (!rows.length) { informe.push({ id: entrada.id, estado: 'no está en la base de datos' }); continue; }
      const fila = rows[0];
      const actual = { date_label: fila.fecha, date_start: fila.date_start, date_end: fila.date_end, wikidata_qid: fila.wikidata_qid, source_url: fila.url_objeto, culture: fila.estilo_cultura };
      const { cambios, saltados } = planificar(actual, entrada);
      const campos = Object.keys(cambios);
      if (campos.length && !dryRun) {
        const sets = campos.map((c, i) => {
          if (!Object.hasOwn(COLUMNAS, c)) throw new Error(`Campo no permitido en correcciones: ${c}`);
          return `${COLUMNAS[c]} = $${i + 2}`;
        }).join(', ');
        await client.query(`UPDATE objetos SET ${sets} WHERE external_id = $1`, [entrada.id, ...campos.map((c) => cambios[c])]);
      }
      informe.push({ id: entrada.id, cambios, saltados });
    }
    await client.query(dryRun ? 'ROLLBACK' : 'COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
  return informe;
}

function imprimir(titulo, informe) {
  console.log(`${titulo}:`);
  for (const r of informe) {
    const n = r.cambios ? Object.keys(r.cambios).length : 0;
    console.log(`  ${r.id}: ${r.estado || (n ? `${n} campo(s) → ${Object.keys(r.cambios).join(', ')}` : 'ya estaba aplicado')}${r.saltados?.length ? ` · SALTADO ${r.saltados.join('; ')}` : ''}`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const { correcciones } = JSON.parse(fs.readFileSync(CORRECCIONES, 'utf8'));
  if (args.includes('--db')) {
    require('dotenv').config({ quiet: true });
    imprimir(`PostgreSQL${dryRun ? ' (simulación)' : ''}`, await aplicarDb(correcciones, { dryRun }));
    await require('../config/db').endPool();
  } else {
    imprimir(`Snapshot${dryRun ? ' (simulación)' : ''}`, aplicarSnapshot(correcciones, { dryRun }));
  }
}

module.exports = { planificar, aplicarSnapshot, aplicarDb };

if (require.main === module) main().catch((err) => { console.error(err.message); process.exitCode = 1; });
