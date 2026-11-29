# ADR 0003 — Qué minijuego sustituye al tablero 6×5

- **Estado:** aceptada (Kepler, 29-nov: el equipo decide)
- **Fecha:** 2026-11-28

## Contexto
Kepler no entiende el tablero 6×5 de la v9 (torre/alfil/caballo + captura shogi + Relay) y pide algo entendible en 10 s, sin leer reglas: una acción, una frase, un objetivo visible (§7.2). La §7.2 deja 3 opciones para que el equipo elija tras contrastarlas.

## Contraste (self-grill resumido)
| Opción | A favor | En contra (con historia) |
|---|---|---|
| 1. Rescate en el mapa (tocar figura amarilla) | Usa la multitud y la referencia de Don't Look Up (contagio medido en T-002) | Es "el Guardián de v7 en su forma más simple": v5–v7 Kepler lo rechazó 3 veces ("no se entiende", "clicker con temporizador"). El significado de "rescatar" una figura no conecta con las piezas. |
| 2. Arrastra la pieza a su casa | Ya existe y funciona (v8–v9: un solo viaje, tarjeta clavada en el origen); usa datos reales (origen → museo) y cuenta la historia del reto (patrimonio y repatriación digital); la §7.2 lo llama "la base más sólida" | Kepler dijo en v8 que "el flujo no le gusta"; en v9 se simplificó y mejoró. Le falta producción. |
| 3. Memoria de pares | Simple y usa las fotos reales | El Memorama se borró en v4 por ser idéntico al del otro equipo; reintroducirlo reabre esa decisión. |

## Decisión (propuesta)
**Opción 2 como juego único de Expedición**, con producción nueva: una figura de la multitud (las de T-015) carga la pieza y camina por el arco del mapa cuando la sueltas en su origen y luego en su museo. Frase única: "Lleva cada pieza a donde nació y a donde está hoy." Se borra el tablero 6×5 (`lib/guardian-game.ts` y su UI) y sus tests se sustituyen por los del juego de arrastre.

## Consecuencias
- T-016 empieza cuando T-015 entregue las figuras nuevas.
- La prueba de 10 s con una persona externa se registra en T-016/T-020; sin ella el ticket no se cierra.
- Si Kepler prefiere la opción 1, se reutiliza el contagio medido en T-002 (radio, cono, ritmo) y este ADR pasa a "reemplazado".

## Decisión vigente · 29 de noviembre de 2026
T-57 elige **Pasaporte de piezas**. Cada ronda reúne origen y museo en una ruta. Al acertar se estampa la foto y el jugador avanza a la siguiente pieza. El sexto sello abre un resumen con las fichas del catálogo. La prueba de T-040 registró 13 clics con un error frente a 19 en el recorrido anterior. La comprensión en diez segundos requiere observación con una persona nueva.
