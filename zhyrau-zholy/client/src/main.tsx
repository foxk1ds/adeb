import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Шрифттер жинаққа кіреді (CDN жоқ), қазақ әріптерін толық қамтиды.
import '@fontsource/yeseva-one/400.css';
import '@fontsource/literata/400.css';
import '@fontsource/literata/600.css';
import '@fontsource/literata/400-italic.css';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
