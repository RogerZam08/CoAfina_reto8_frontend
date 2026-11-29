// Ayudante de coreografía: se inyecta en la página antes de cada toma (solo lectura, sin tocar la web).
window.T = (() => {
  const T = {};
  const M = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);
  T.M = M;
  T.sleep = ms => new Promise(r => setTimeout(r, ms));
  // Posición de un elemento (por selector o por texto de un selector) con un margen superior.
  T.Y = (sel, text, off = 110) => () => {
    const el = text ? [...document.querySelectorAll(sel)].find(e => e.innerText.includes(text)) : document.querySelector(sel);
    return el ? el.getBoundingClientRect().top + scrollY - off : scrollY;
  };
  T.F = f => () => f * M();
  T.click = (sel, text) => () => {
    const el = text ? [...document.querySelectorAll(sel)].find(e => e.innerText.trim().startsWith(text) || e.innerText.includes(text)) : document.querySelector(sel);
    el?.click();
  };
  // run(total, keys, actions): scroll continuo por fotogramas clave [ms, y] con cosenoidal;
  // actions [ms, fn] se disparan una vez. Termina a los `total` ms.
  T.run = (total, keys, actions = []) => new Promise(done => {
    const t0 = performance.now();
    const acts = [...actions].sort((a, b) => a[0] - b[0]);
    const val = v => typeof v === 'function' ? v() : v;
    let from = null;
    const frame = now => {
      const t = now - t0;
      while (acts.length && acts[0][0] <= t) { try { acts.shift()[1](); } catch (e) {} }
      if (keys.length) {
        let i = keys.findIndex(k => k[0] > t);
        if (i === -1) i = keys.length;
        if (i === 0) { if (from === null) from = scrollY; }
        const prev = i === 0 ? null : keys[i - 1];
        const next = i === keys.length ? null : keys[i];
        let y;
        if (!next) y = val(prev[1]);
        else if (!prev) y = scrollY;
        else {
          const p = (t - prev[0]) / (next[0] - prev[0]);
          const e = (1 - Math.cos(Math.PI * Math.min(1, p))) / 2;
          const a = val(prev[1]), b = val(next[1]);
          y = a + (b - a) * e;
        }
        scrollTo({ top: y, behavior: 'instant' });
      }
      t < total ? requestAnimationFrame(frame) : done(true);
    };
    requestAnimationFrame(frame);
  });
  return T;
})();
