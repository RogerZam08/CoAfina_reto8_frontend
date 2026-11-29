await T.run(18800, [[0, 0], [2000, 40], [5500, 380], [9500, 0], [11500, 420], [18800, 1500]], [
  [1500, T.click('button', '[ LISTADO ]')],
  [5000, T.click('button', '[ GALERÍA ]')],
  [9000, T.click('button', '[ GRILLA ]')],
]);
