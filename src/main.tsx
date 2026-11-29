import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Si se publica una versión nueva con la página abierta, los trozos viejos ya no existen y la
// navegación (p. ej. «Entrar al archivo») se queda colgada. Vite avisa con este evento: recargamos
// una sola vez para traer la versión nueva.
window.addEventListener('vite:preloadError', (event) => {
  const key = 'amatohtli:reloaded-after-deploy';
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, '1');
  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById('root')!).render(<App />);
