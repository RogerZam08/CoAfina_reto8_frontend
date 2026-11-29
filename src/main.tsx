import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { applyRoomMode, readRoomMode } from '../lib/room-mode';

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

// T-073: el modo de sala (Jade por defecto) se aplica antes del primer pintado, en cualquier ruta.
applyRoomMode(readRoomMode());

createRoot(document.getElementById('root')!).render(<App />);
