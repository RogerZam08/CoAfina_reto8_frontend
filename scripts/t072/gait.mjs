// T-072 · Cinemática del paso de las figurillas (una sola fuente para el artifact y para el CSS).
// u ∈ [0,1) = fracción del ciclo (dos pasos). Cada paso: aterriza plano, carga el peso sobre un pie
// (gira sobre el borde de ese pie, el otro se levanta), y en el vuelo avanza un paso con aceleración y
// asentamiento. Paso 0 apoya el pie delantero (pivote 78 %), paso 1 el trasero (pivote 22 %).
export const GAITS = {
  // A · Caminar como juguete: continuo, apoyo 55 % / vuelo 45 % del paso.
  toy: { stance: 0.55, tilt: 5, lift: 0.014, squash: 0.045, lagMax: 2.4, poses: 0 },
  // B · Barro en stop-motion: two26 (12 poses, 1,59 s) + huyml (apoyo 50 % / vuelo 50 %).
  clay: { stance: 0.5, tilt: 6, lift: 0.018, squash: 0.05, lagMax: 3, poses: 12 },
};
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const sine = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * x));

/** Pose sin el retraso de la parte alta. x en pasos (0–2) acumulado en el ciclo. */
function base(u, g) {
  const uu = ((u % 1) + 1) % 1;
  const k = uu < 0.5 ? 0 : 1;
  const s = uu * 2 - k;
  const st = g.stance;
  // Carga del peso: 0 → tilt durante el apoyo; vuelve a 0 en el vuelo.
  const load = s < st ? sine((s - 0.08) / (st - 0.08)) : 1 - sine((s - st) / (1 - st));
  const fly = s < st ? 0 : (s - st) / (1 - st);
  const x = k + ease(fly);
  const lift = s < st ? 0 : Math.sin(Math.PI * fly);
  const sq = s < 0.14 ? Math.sin(Math.PI * (s / 0.14)) : 0;
  return { k, s, x, load, lift, sq };
}

/** Retraso secundario de la parte alta: muelle amortiguado empujado por la aceleración del cuerpo. */
function lagTable(g, n = 960) {
  const pos = (u) => base(u, g).x + 2 * Math.floor(u);
  const ang = (u) => { const b = base(u, g); return (b.k === 0 ? 1 : -1) * b.load * g.tilt; };
  const dt = 1 / n;
  let phi = 0, w = 0;
  const om = 2 * Math.PI * 3.2, ze = 0.32;
  const out = new Float64Array(n);
  for (let c = 0; c < 6; c++) for (let i = 0; i < n; i++) {
    const u = i / n;
    const ax = (pos(u + dt) - 2 * pos(u) + pos(u - dt)) / (dt * dt);
    const aa = (ang(u + dt) - 2 * ang(u) + ang(u - dt)) / (dt * dt);
    const acc = -om * om * phi - 2 * ze * om * w - ax * 0.06 - aa * 0.0035;
    w += acc * dt; phi += w * dt;
    if (c === 5) out[i] = phi;
  }
  let m = 0; for (const v of out) m = Math.max(m, Math.abs(v));
  for (let i = 0; i < n; i++) out[i] = (out[i] / (m || 1)) * g.lagMax;
  return out;
}
const lagCache = new Map();

/** Pose completa en u. dx = desvío respecto al carril lineal, en pasos (×S px). */
export function pose(u, g) {
  if (g.poses) u = Math.floor((((u % 1) + 1) % 1) * g.poses) / g.poses;
  const b = base(u, g);
  if (!lagCache.has(g)) lagCache.set(g, lagTable(g));
  const lag = lagCache.get(g);
  const uu = ((u % 1) + 1) % 1;
  const hi = lag[Math.floor(uu * lag.length) % lag.length];
  const rotR = b.k === 0 ? b.load * g.tilt : 0;
  const rotL = b.k === 1 ? -b.load * g.tilt : 0;
  return {
    dx: b.x - 2 * uu,
    dy: -b.lift * g.lift,
    rotR, rotL,
    sy: 1 - b.sq * g.squash,
    sx: 1 + b.sq * g.squash * 0.35,
    hi,
    shadow: 1 - 0.14 * b.load - 0.2 * b.lift,
    shadowX: (b.k === 0 ? 1 : -1) * b.load * 0.08,
  };
}

/** CSS @keyframes muestreados (el navegador interpola en línea recta entre muestras). */
export function keyframesCss(name, g, n = 32) {
  const rows = { surge: [], rock: [], rock2: [], squash: [], hi: [], shadow: [] };
  for (let i = 0; i <= n; i++) {
    const p = pose(i / n, g);
    const pct = `${+((i / n) * 100).toFixed(3)}%`;
    rows.surge.push(`${pct}{transform:translateX(calc(var(--st,0px)*${p.dx.toFixed(4)}))}`);
    rows.rock.push(`${pct}{transform:translateY(${(p.dy * 100).toFixed(2)}%) rotate(${p.rotR.toFixed(2)}deg)}`);
    rows.rock2.push(`${pct}{transform:rotate(${p.rotL.toFixed(2)}deg)}`);
    rows.squash.push(`${pct}{transform:scale(${p.sx.toFixed(4)},${p.sy.toFixed(4)})}`);
    rows.hi.push(`${pct}{transform:rotate(${p.hi.toFixed(2)}deg)}`);
    rows.shadow.push(`${pct}{transform:translateX(${(p.shadowX * 100).toFixed(1)}%) scaleX(${p.shadow.toFixed(3)});opacity:${(0.55 + 0.45 * p.shadow).toFixed(3)}}`);
  }
  return Object.entries(rows).map(([k, v]) => `@keyframes ${name}-${k}{${v.join('')}}`).join('\n');
}

if (process.argv[1] && process.argv[1].endsWith('gait.mjs')) {
  const which = process.argv[2] ?? 'toy';
  console.log(keyframesCss('pz', GAITS[which], Number(process.argv[3] ?? 32)));
}
