// La procesión camina ~14 s; el gesto «Entrar al archivo» llega al final de la locución y
// los últimos segundos recorren el Inicio con un desplazamiento lento (nunca queda quieto).
await T.run(20800, [[0, 0], [16000, 0], [20800, 70]], [
  [14500, () => [...document.querySelectorAll('button')].find(b => /Entrar al archivo/.test(b.innerText))?.click()],
]);
