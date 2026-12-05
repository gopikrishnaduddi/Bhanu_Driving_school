import '@fontsource-variable/manrope';
import '@fontsource-variable/inter';
import './styles/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { loader } from './utils/loader';

// Fonts count towards the opening screen's progress, but never block it for long.
const fontsReady = document.fonts?.ready ?? Promise.resolve();
Promise.race([fontsReady, new Promise((resolve) => window.setTimeout(resolve, 2500))]).then(() => loader.complete('fonts'));

document.body.classList.add('grain');

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
