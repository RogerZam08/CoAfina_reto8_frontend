const hint = () => {
  const m = document.querySelector('main').innerText;
  const opts = [...document.querySelectorAll('main button')].filter(b => /\n/.test(b.innerText) && !/Siguiente|Consultar|Piedra|Oro|Barro/.test(b.innerText));
  const pref = /Suiza/.test(m) ? 'Zürich' : /Estados Unidos/.test(m) ? 'Cleveland' : /Chile/.test(m) ? 'Santiago' : '';
  (opts.find(b => pref && b.innerText.includes(pref)) || opts[0])?.click();
};
const next = T.click('button', 'Siguiente pieza');
const quiz = () => {
  const sec = [...document.querySelectorAll('main section, main div')].find(e => /PREGUNTA 0/.test(e.innerText) && e.querySelectorAll('button').length >= 3 && e.innerText.length < 900);
  [...(sec?.querySelectorAll('button') || [])].find(b => !/Siguiente|Consultar/.test(b.innerText))?.click();
};
await T.run(26800, [[0, 0], [14500, 170], [18500, 620], [26800, 1000]], [
  [1500, hint], [4200, next], [6200, hint], [8900, next], [10900, hint], [13600, next],
  [19000, quiz], [21500, quiz], [24000, quiz],
]);
