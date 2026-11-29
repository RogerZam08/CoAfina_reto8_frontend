// Fase 1: portal de datos abiertos (Met, LACMA, Berna con su estado). Fase 2: Colofón.
await T.run(12000, [[0, T.Y('#open-data-portal-heading', '', 100)], [12000, () => T.Y('#open-data-portal-heading', '', -900)()]], [
  [11800, T.click('footer a', 'Colofón')],
]);
await T.run(700, []);
await T.run(18100, [[0, 0], [18100, T.F(1)]]);
