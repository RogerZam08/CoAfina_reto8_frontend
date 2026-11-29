await T.run(36800, [[0, 0], [9000, 70], [10500, 150], [19000, 280], [20800, T.Y('h2', 'Origen', 120)], [26000, T.Y('h2', 'Origen', -80)], [36800, T.Y('h2', 'Lo que consta', 100)]], [
  [2000, T.click('button', '02 ·')],
  [4000, T.click('button', '03 ·')],
  [6000, T.click('button', '04 ·')],
  [8000, T.click('button', 'Escuchar ficha')],
  [12500, T.click('button', 'Ampliar')],
  // Dentro de la sala de inspección: acercar, restablecer y cerrar, para que siempre haya movimiento.
  [13800, T.click('[role=dialog] button', '200%')],
  [15200, () => document.querySelector('[role=dialog] button[aria-label="Restablecer encuadre"]')?.click()],
  [16300, () => document.querySelector('[role=dialog] button[aria-label="Acercar imagen"]')?.click()],
  [17400, () => { (document.querySelector('[role=dialog] button[aria-label*="errar"], button[aria-label*="errar"]'))?.click(); }],
]);
