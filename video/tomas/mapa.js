const radio = txt => () => [...document.querySelectorAll('input[type=radio]')].find(r => (r.closest('label')?.innerText || '').includes(txt))?.click();
await T.run(26800, [[0, 0], [14000, 150], [18000, T.F(0.3)], [26800, T.F(0.55)]], [
  [2000, radio('Mesoamérica')],
  [5500, radio('Andes')],
  [9000, radio('sin registrar')],
  [12000, radio('Mesoamérica')],
  [21500, T.click('button', 'Mostrar 24')],
]);
