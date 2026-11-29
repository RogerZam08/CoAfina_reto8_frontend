T.ring(T.find('#scorecard-heading'), 2600, 7600);
T.ring(T.find('#recommendations-heading'), 8200, 12600);
T.ring(T.find('#validador-museos'), 16200, 20200);
await T.run(26800, [[0, 0], [2500, T.Y('#scorecard-heading', '', 100)], [8000, T.Y('#recommendations-heading', '', 80)], [13000, T.Y('#validator-heading', '', 80)], [16000, T.Y('#validador-museos', '', 60)], [26800, T.Y('#validador-museos', '', -420)]], [
  [14500, T.click('button', 'Ejemplo CSV')],
  [20500, T.click('button', 'Ejemplo JSON')],
]);
