const M0 = () => T.M();
await T.run(22800, [[0, 0], [1500, 25], [11500, () => M0() - 40], [15500, () => M0()], [22800, 0]], [
  [12500, () => [...document.querySelectorAll('footer button')].find(b => b.innerText.trim() === 'EN')?.click()],
  [16200, () => [...document.querySelectorAll('footer button')].find(b => b.innerText.trim() === 'ES')?.click()],
]);
